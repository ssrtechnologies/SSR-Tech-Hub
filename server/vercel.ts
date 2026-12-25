import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from './app.ts';
import { hasAdmin } from './auth.ts';
import type { AppContext } from './context.ts';
import { openContext } from './start.ts';

/**
 * The same server for Vercel. Vercel publishes the screens itself and starts this only for /api addresses.
 * scripts/buildVercel.mjs packs this file.
 */
type Running = { ctx: AppContext; app: ReturnType<typeof createApp> };
let running: Promise<Running> | null = null;

class SetupError extends Error {}

async function start(): Promise<Running> {
  // Vercel has no disk of its own, so the project cannot fall back to saving in files.
  if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) {
    throw new SetupError(
      'The database is not connected. In Vercel, open Settings > Environment Variables, add FIREBASE_SERVICE_ACCOUNT_JSON, then redeploy.'
    );
  }
  const ctx = await openContext({ ...process.env, NODE_ENV: 'production' }, process.cwd());
  return { ctx, app: createApp(ctx) };
}

/** Turns a start-up failure into the next step. The full error goes only to the Vercel logs. */
export function explain(error: unknown): string {
  if (error instanceof SetupError) return error.message;
  const { message = '', code } = (error ?? {}) as { message?: string; code?: unknown };
  if (message.startsWith('FIREBASE_SERVICE_ACCOUNT_JSON')) return message;
  if (code === 5) return 'The Firestore database does not exist yet. In Firebase, open Firestore Database and press Create database.';
  if (code === 7 || code === 16 || /invalid_grant|PEM|DECODER|private key/i.test(message)) {
    return 'Firebase refused the key. Check that Firestore Database is created, then paste a new service account key in FIREBASE_SERVICE_ACCOUNT_JSON and redeploy.';
  }
  return 'The database could not be reached. The exact reason is in Vercel under Logs.';
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const reply = (status: number, body: unknown) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  };
  try {
    running ??= start();
    const { ctx, app } = await running;
    // Open /api/health in a browser to see what is still missing.
    if (req.url?.split('?')[0] === '/api/health' && !(await hasAdmin(ctx))) {
      const problem =
        'There is no admin account yet. In Vercel, add ADMIN_EMAIL and ADMIN_PASSWORD (10 or more characters), then redeploy.';
      return reply(200, { status: 'setup', service: 'ssr-tech-hub', error: problem });
    }
    app(req, res);
  } catch (error) {
    // The next request tries again, so a short network problem does not stay.
    running = null;
    console.error('[start]', error);
    reply(503, { status: 'setup', service: 'ssr-tech-hub', error: explain(error) });
  }
}
