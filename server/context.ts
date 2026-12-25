import crypto from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { z } from 'zod';
import type { AppConfig } from './config.ts';
import type { Database } from './db.ts';
import type { Mailer } from './services/mail.ts';

export interface GoogleProfile {
  sub: string;
  email: string;
  name: string;
}

export interface AppContext {
  db: Database;
  config: AppConfig;
  now: () => number;
  mail: Mailer;
  verifyGoogle: ((credential: string) => Promise<GoogleProfile>) | null;
}

/** An error whose message is safe and useful to show to the person. */
export class HttpError extends Error {
  readonly status: number;
  readonly fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function route(work: (req: Request, res: Response) => Promise<unknown>): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    work(req, res).catch(next);
  };
}

export function parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join('.') || 'form';
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  const first = Object.values(fieldErrors)[0];
  throw new HttpError(400, first || 'Please check the form and try again.', fieldErrors);
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(12).toString('hex')}`;
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function iso(time: number): string {
  return new Date(time).toISOString();
}

/** Compares two strings without leaking where they differ. */
export function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Allows "max" tries for one key inside a time window.
 * With Firestore the tries are counted in the database, because hosts such as Vercel run several copies of the
 * server and each copy has its own memory. On one computer they are counted in memory and a restart clears them.
 */
export function createLimiter(ctx: Pick<AppContext, 'db' | 'now'>, name: string, max: number, windowMs: number) {
  const memory = new Map<string, number[]>();
  const shared = ctx.db.kind === 'firestore';
  // Emails and network addresses are stored only as a hash.
  const idOf = (key: string) => sha256(`${name}|${key}`);
  const count = (hits: number[], time: number) => {
    const recent = hits.filter((at) => time - at < windowMs);
    const allowed = recent.length < max;
    if (allowed) recent.push(time);
    return { allowed, recent };
  };
  return {
    async take(key: string): Promise<boolean> {
      const time = ctx.now();
      if (shared) {
        const id = idOf(key);
        return ctx.db.tx(async (tx) => {
          const saved = await tx.get<{ id: string; hits: number[] }>('limits', id);
          const { allowed, recent } = count(saved?.hits ?? [], time);
          if (allowed) tx.set('limits', { id, hits: recent });
          return allowed;
        });
      }
      if (memory.size > 5000) {
        for (const [id, hits] of memory) {
          if (hits.every((at) => time - at >= windowMs)) memory.delete(id);
        }
      }
      const { allowed, recent } = count(memory.get(key) ?? [], time);
      memory.set(key, recent);
      return allowed;
    },
    async reset(key: string): Promise<void> {
      if (shared) await ctx.db.remove('limits', idOf(key));
      else memory.delete(key);
    },
  };
}
