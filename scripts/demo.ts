/**
 * Runs the site with sample data: npm run demo
 * Everything is kept in the "data-demo" folder. Delete that folder to start again.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createApp } from '../server/app.ts';
import { loadConfig } from '../server/config.ts';
import type { AppContext } from '../server/context.ts';
import { LocalDatabase } from '../server/db.ts';
import { attachFrontend } from '../server/frontend.ts';
import { createMailer } from '../server/services/mail.ts';
import { addDemoData, DEMO_LOGINS } from './demoData.ts';

dotenv.config({ quiet: true });
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 3000;

const config = {
  ...loadConfig({ ...process.env, NODE_ENV: 'development', FIREBASE_SERVICE_ACCOUNT_JSON: '' }, rootDir),
  dataDir: path.join(rootDir, 'data-demo'),
  permanentDisk: true,
};
const db = new LocalDatabase(path.join(config.dataDir, 'db'));
// Demo emails are not sent. They are written in this window, so you can open their links.
const mailbox = { host: '', port: 0, user: '', password: '', from: 'SSR Technologies', siteUrl: `http://localhost:${port}` };
const ctx: AppContext = {
  config: { ...config, payments: config.payments?.mode === 'test' ? config.payments : null, googleClientId: '' },
  db,
  now: Date.now,
  mail: createMailer(db, Date.now, mailbox, async (mail) => {
    console.log(`\n--- Email to ${mail.to}: ${mail.subject}\n${mail.text}\n---`);
  }),
  verifyGoogle: null,
};
await addDemoData(ctx);
const app = createApp(ctx);
await attachFrontend(app, { rootDir, dataDir: config.dataDir, isProduction: false });
app.listen(port, '127.0.0.1', () => {
  console.log(`\nDemo site: http://localhost:${port}\n`);
  for (const [name, login] of Object.entries(DEMO_LOGINS)) {
    console.log(`${name.padEnd(10)} ${login.email.padEnd(22)} ${login.password}`);
  }
  console.log('\nThese are sample accounts. Never use them on the real website.\n');
});
