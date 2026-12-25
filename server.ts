import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './server/app.ts';
import { ensureBootstrapAdmin } from './server/auth.ts';
import { loadConfig } from './server/config.ts';
import type { AppContext } from './server/context.ts';
import { LocalDatabase } from './server/db.ts';
import { loadEnvFile } from './server/env.ts';
import { connectFirestore } from './server/firestoreDb.ts';
import { attachFrontend } from './server/frontend.ts';
import { createGoogleVerifier } from './server/google.ts';
import { createMailer } from './server/services/mail.ts';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
loadEnvFile(rootDir);
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const config = loadConfig(process.env, rootDir);
  const db = config.firestore
    ? await connectFirestore(config.firestore)
    : new LocalDatabase(path.join(config.dataDir, 'db'));

  if (db.kind === 'local' && config.isProduction && !config.permanentDisk) {
    console.warn(
      '[database] Saving to this server\'s own disk. AI Studio and Cloud Run erase it on every restart. ' +
        'Add FIREBASE_SERVICE_ACCOUNT_JSON before real students use the site.'
    );
  }

  const ctx: AppContext = {
    db,
    config,
    now: Date.now,
    mail: createMailer(db, Date.now, config.mail),
    verifyGoogle: config.googleClientId ? createGoogleVerifier(config.googleClientId) : null,
  };
  await ensureBootstrapAdmin(ctx);

  const app = createApp(ctx);
  await attachFrontend(app, { rootDir, dataDir: config.dataDir, isProduction: config.isProduction });
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`SSR Tech Hub server running on http://localhost:${PORT}`);
  });
  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      // An old copy keeps answering the browser, so new code seems to have no effect.
      console.error(
        `\nPort ${PORT} is already in use. An older copy of the website is probably still running.\n` +
          'Close every other terminal that runs the site (press Ctrl+C in it), then start again.\n'
      );
    } else {
      console.error('Server startup error:', error);
    }
    process.exit(1);
  });
}

startServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});
