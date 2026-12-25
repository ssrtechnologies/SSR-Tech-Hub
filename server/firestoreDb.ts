import type { Firestore, Query } from '@google-cloud/firestore';
import { sortAndLimit, type Database, type Doc, type ListOptions, type Tx, type WhereClause } from './db.ts';

/** Permanent cloud database. The browser never talks to Firestore; only this server does. */
export class FirestoreDatabase implements Database {
  kind = 'firestore' as const;
  private readonly firestore: Firestore;

  constructor(firestore: Firestore) {
    this.firestore = firestore;
  }

  private query(collection: string, where: WhereClause = {}): Query {
    let query: Query = this.firestore.collection(collection);
    for (const [field, value] of Object.entries(where)) query = query.where(field, '==', value);
    return query;
  }

  async get<T extends Doc>(collection: string, id: string): Promise<T | null> {
    const snapshot = await this.firestore.collection(collection).doc(id).get();
    return snapshot.exists ? (snapshot.data() as T) : null;
  }

  async list<T extends Doc>(collection: string, options: ListOptions = {}): Promise<T[]> {
    const { where, orderBy, desc, limit } = options;
    let query = this.query(collection, where);
    const filtered = where !== undefined && Object.keys(where).length > 0;
    // A filter plus a sort needs a manual index in Firestore, so filtered lists are sorted here.
    if (!filtered) {
      if (orderBy) query = query.orderBy(orderBy, desc ? 'desc' : 'asc');
      if (limit) query = query.limit(limit);
    }
    const docs = (await query.get()).docs.map((item) => item.data() as T);
    return filtered ? sortAndLimit(docs, options) : docs;
  }

  async set(collection: string, doc: Doc): Promise<void> {
    await this.firestore.collection(collection).doc(doc.id).set(doc);
  }

  async remove(collection: string, id: string): Promise<void> {
    await this.firestore.collection(collection).doc(id).delete();
  }

  tx<R>(work: (tx: Tx) => Promise<R>): Promise<R> {
    return this.firestore.runTransaction((transaction) =>
      work({
        get: async <T extends Doc>(collection: string, id: string) => {
          const snapshot = await transaction.get(this.firestore.collection(collection).doc(id));
          return snapshot.exists ? (snapshot.data() as T) : null;
        },
        find: async <T extends Doc>(collection: string, where: WhereClause) => {
          const snapshot = await transaction.get(this.query(collection, where));
          return snapshot.docs.map((item) => item.data() as T);
        },
        set: (collection, doc) => {
          transaction.set(this.firestore.collection(collection).doc(doc.id), doc);
        },
        remove: (collection, id) => {
          transaction.delete(this.firestore.collection(collection).doc(id));
        },
      })
    );
  }
}

export async function connectFirestore(options: {
  serviceAccountJson: string;
  databaseId?: string;
}): Promise<FirestoreDatabase> {
  const { Firestore } = await import('@google-cloud/firestore');
  let account: { project_id?: string; client_email?: string; private_key?: string };
  try {
    account = JSON.parse(options.serviceAccountJson);
  } catch {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON. Paste the whole key file.');
  }
  if (!account.project_id || !account.client_email || !account.private_key) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is missing project_id, client_email or private_key.');
  }
  return new FirestoreDatabase(
    new Firestore({
      projectId: account.project_id,
      databaseId: options.databaseId || '(default)',
      credentials: { client_email: account.client_email, private_key: account.private_key },
      ignoreUndefinedProperties: true,
    })
  );
}
