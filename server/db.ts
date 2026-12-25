import fs from 'node:fs';
import path from 'node:path';

export interface Doc {
  id: string;
}

export type WhereClause = Record<string, string | number | boolean>;

export interface ListOptions {
  /** Equality filters only, so no composite Firestore indexes are ever needed. */
  where?: WhereClause;
  orderBy?: string;
  desc?: boolean;
  limit?: number;
}

/** Inside a transaction every read must happen before the first write (Firestore rule). */
export interface Tx {
  get<T extends Doc>(collection: string, id: string): Promise<T | null>;
  find<T extends Doc>(collection: string, where: WhereClause): Promise<T[]>;
  set<T extends Doc>(collection: string, doc: T): void;
  remove(collection: string, id: string): void;
}

export interface Database {
  kind: 'local' | 'firestore';
  get<T extends Doc>(collection: string, id: string): Promise<T | null>;
  list<T extends Doc>(collection: string, options?: ListOptions): Promise<T[]>;
  set<T extends Doc>(collection: string, doc: T): Promise<void>;
  remove(collection: string, id: string): Promise<void>;
  tx<R>(work: (tx: Tx) => Promise<R>): Promise<R>;
}

type Fields = Record<string, unknown>;

export function matches(doc: Doc, where: WhereClause = {}): boolean {
  return Object.entries(where).every(([key, value]) => (doc as unknown as Fields)[key] === value);
}

export function sortAndLimit<T extends Doc>(docs: T[], options: ListOptions): T[] {
  const { orderBy, desc, limit } = options;
  if (orderBy) {
    docs.sort((a, b) => {
      const left = (a as unknown as Fields)[orderBy] as string | number;
      const right = (b as unknown as Fields)[orderBy] as string | number;
      const order = left < right ? -1 : left > right ? 1 : 0;
      return desc ? -order : order;
    });
  }
  return limit ? docs.slice(0, limit) : docs;
}

/**
 * Local database: one JSON file per collection, written atomically.
 * Good for development and for a single server with a permanent disk.
 * Hosts such as Cloud Run (AI Studio) erase their disk, so use Firestore there.
 */
export class LocalDatabase implements Database {
  kind = 'local' as const;
  private readonly dir: string;
  private readonly collections = new Map<string, Map<string, Doc>>();
  private queue: Promise<unknown> = Promise.resolve();

  constructor(dir: string) {
    this.dir = path.resolve(dir);
    fs.mkdirSync(this.dir, { recursive: true });
  }

  private file(collection: string): string {
    if (!/^[a-zA-Z]+$/.test(collection)) throw new Error(`Invalid collection name: ${collection}`);
    return path.join(this.dir, `${collection}.json`);
  }

  private load(collection: string): Map<string, Doc> {
    const cached = this.collections.get(collection);
    if (cached) return cached;

    const docs = new Map<string, Doc>();
    const file = this.file(collection);
    if (fs.existsSync(file)) {
      // A damaged file must stop the request. Treating it as empty would overwrite real data.
      let parsed: unknown;
      try {
        parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      } catch {
        throw new Error(`Database file ${file} is damaged. Restore it from a backup.`);
      }
      for (const doc of parsed as Doc[]) docs.set(doc.id, doc);
    }
    this.collections.set(collection, docs);
    return docs;
  }

  private persist(collection: string, docs: Map<string, Doc>): void {
    const file = this.file(collection);
    const temp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(temp, JSON.stringify([...docs.values()], null, 1), { mode: 0o600 });
    fs.renameSync(temp, file);
  }

  private exclusive<R>(work: () => Promise<R>): Promise<R> {
    const run = this.queue.then(work, work);
    this.queue = run.catch(() => undefined);
    return run;
  }

  async get<T extends Doc>(collection: string, id: string): Promise<T | null> {
    const doc = this.load(collection).get(id);
    return doc ? (structuredClone(doc) as T) : null;
  }

  async list<T extends Doc>(collection: string, options: ListOptions = {}): Promise<T[]> {
    const docs = [...this.load(collection).values()].filter((doc) => matches(doc, options.where));
    return structuredClone(sortAndLimit(docs, options)) as T[];
  }

  set(collection: string, doc: Doc): Promise<void> {
    return this.tx(async (tx) => tx.set(collection, doc));
  }

  remove(collection: string, id: string): Promise<void> {
    return this.tx(async (tx) => tx.remove(collection, id));
  }

  tx<R>(work: (tx: Tx) => Promise<R>): Promise<R> {
    return this.exclusive(async () => {
      const writes: { collection: string; id: string; doc: Doc | null }[] = [];
      const guard = () => {
        if (writes.length > 0) throw new Error('Transaction reads must come before writes.');
      };
      const result = await work({
        get: async <T extends Doc>(collection: string, id: string) => {
          guard();
          return this.get<T>(collection, id);
        },
        find: async <T extends Doc>(collection: string, where: WhereClause) => {
          guard();
          return this.list<T>(collection, { where });
        },
        set: (collection, doc) => {
          // JSON round trip drops undefined fields, exactly as Firestore is configured to.
          writes.push({ collection, id: doc.id, doc: JSON.parse(JSON.stringify(doc)) as Doc });
        },
        remove: (collection, id) => {
          writes.push({ collection, id, doc: null });
        },
      });

      const next = new Map<string, Map<string, Doc>>();
      for (const write of writes) {
        const docs = next.get(write.collection) ?? new Map(this.load(write.collection));
        if (write.doc) docs.set(write.id, write.doc);
        else docs.delete(write.id);
        next.set(write.collection, docs);
      }
      for (const [collection, docs] of next) {
        this.persist(collection, docs);
        this.collections.set(collection, docs);
      }
      return result;
    });
  }
}
