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

/** Sliding-window limiter kept in memory. It resets when the server restarts. */
export function createLimiter(max: number, windowMs: number, now: () => number) {
  const hits = new Map<string, number[]>();
  return {
    take(key: string): boolean {
      const time = now();
      if (hits.size > 5000) {
        for (const [name, list] of hits) {
          if (list.every((at) => time - at >= windowMs)) hits.delete(name);
        }
      }
      const recent = (hits.get(key) || []).filter((at) => time - at < windowMs);
      const allowed = recent.length < max;
      if (allowed) recent.push(time);
      hits.set(key, recent);
      return allowed;
    },
    reset(key: string): void {
      hits.delete(key);
    },
  };
}
