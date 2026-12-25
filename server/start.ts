import path from 'node:path';
import { ensureBootstrapAdmin } from './auth.ts';
import { loadConfig } from './config.ts';
import type { AppContext } from './context.ts';
import { LocalDatabase } from './db.ts';
import { connectFirestore } from './firestoreDb.ts';
import { createGoogleVerifier } from './google.ts';
import { createMailer } from './services/mail.ts';

/** Reads the settings, opens the database and makes sure the first admin exists. */
export async function openContext(env: NodeJS.ProcessEnv, rootDir: string): Promise<AppContext> {
  const config = loadConfig(env, rootDir);
  const db = config.firestore
    ? await connectFirestore(config.firestore)
    : new LocalDatabase(path.join(config.dataDir, 'db'));
  const ctx: AppContext = {
    db,
    config,
    now: Date.now,
    mail: createMailer(db, Date.now, config.mail),
    verifyGoogle: config.googleClientId ? createGoogleVerifier(config.googleClientId) : null,
  };
  await ensureBootstrapAdmin(ctx);
  return ctx;
}
