/**
 * Tests the real settings one by one: npm run check
 * To also receive a test email: npm run check -- you@example.com
 * It never prints a password or key, and it changes no student data.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHORTEST_ADMIN_PASSWORD, type UserDoc } from '../server/auth.ts';
import { loadConfig } from '../server/config.ts';
import { LocalDatabase, type Database } from '../server/db.ts';
import { loadEnvFile } from '../server/env.ts';
import { connectFirestore } from '../server/firestoreDb.ts';
import { checkMailLogin, createMailer } from '../server/services/mail.ts';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
loadEnvFile(rootDir);
const testAddress = process.argv[2] ?? '';
let failed = 0;

const say = (mark: string, name: string, text: string) => console.log(`${mark}  ${name.padEnd(16)} ${text}`);
const good = (name: string, text: string) => say('OK  ', name, text);
const skip = (name: string, text: string) => say('--  ', name, text);
const bad = (name: string, error: unknown, help: string) => {
  failed += 1;
  say('FIX ', name, help);
  console.log(`      Reason: ${(error instanceof Error ? error.message : String(error)).split('\n')[0].slice(0, 200)}`);
};

const config = loadConfig(process.env, rootDir);
console.log('\nChecking your settings\n');

let db: Database = new LocalDatabase(path.join(config.dataDir, 'db'));
if (!config.firestore) {
  skip('Firebase', 'FIREBASE_SERVICE_ACCOUNT_JSON is empty, so data is saved on this computer only.');
} else {
  try {
    db = await connectFirestore(config.firestore);
    const probe = { id: `check_${Date.now()}`, at: new Date().toISOString() };
    await db.set('setupChecks', probe);
    if ((await db.get('setupChecks', probe.id))?.id !== probe.id) throw new Error('The saved record could not be read back.');
    await db.remove('setupChecks', probe.id);
    good('Firebase', 'Saving, reading and deleting work.');
  } catch (error) {
    bad('Firebase', error, 'Check that the Firestore database exists and that you pasted the whole key file.');
    db = new LocalDatabase(path.join(config.dataDir, 'db'));
  }
}

try {
  const admins = await db.list<UserDoc>('users', { where: { role: 'admin' } });
  if (admins.length > 0) good('Admin', `${admins.length} admin account${admins.length === 1 ? '' : 's'}.`);
  else if (config.bootstrapAdmin && config.bootstrapAdmin.password.length < SHORTEST_ADMIN_PASSWORD) {
    bad('Admin', 'ADMIN_PASSWORD is too short.', `It needs ${SHORTEST_ADMIN_PASSWORD} or more characters. Stop the site and run: npm run admin`);
  } else if (config.bootstrapAdmin) good('Admin', 'Will be created when the site starts.');
  else bad('Admin', 'There is no admin account.', 'Stop the site and run: npm run admin');
} catch (error) {
  bad('Admin', error, 'The accounts could not be read.');
}

if (config.siteUrl) good('Website address', config.siteUrl);
else bad('Website address', 'SITE_URL is empty or not a full address.', 'Set SITE_URL, for example https://ssrtechhub.in');

if (!config.mail) {
  skip('Email', `${config.mailProblem} Password links are not emailed.`);
} else {
  try {
    await checkMailLogin(config.mail);
    good('Email', `Login works for ${config.mail.user}.`);
    if (testAddress) {
      const mailer = createMailer(db, Date.now, config.mail);
      const sent = await mailer.send({
        to: testAddress,
        kind: 'Test',
        subject: 'Test email from SSR Tech Hub',
        heading: 'Email is working',
        lines: ['Password links, receipts, SSR Pass cards and certificates can now reach your students.'],
      });
      if (sent) good('Test email', `Sent to ${testAddress}. Check the spam folder too.`);
      else bad('Test email', 'The mail server refused it.', 'The reason is printed above.');
    }
  } catch (error) {
    bad('Email', error, 'For Gmail, SMTP_PASSWORD must be an app password, not your normal password.');
  }
}

if (!config.payments) {
  skip('Razorpay', 'Not connected. Students see "Join through WhatsApp".');
} else {
  try {
    const { keyId, keySecret, apiBase, mode, webhookSecret } = config.payments;
    const reply = await fetch(`${apiBase}/payments?count=1`, {
      headers: { Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}` },
      signal: AbortSignal.timeout(15_000),
    });
    if (!reply.ok) throw new Error(`Razorpay answered ${reply.status}.`);
    good('Razorpay', mode === 'live' ? 'Live keys work. Real money will be taken.' : 'Test keys work. No real money is taken.');
    if (!webhookSecret) skip('Webhook', 'RAZORPAY_WEBHOOK_SECRET is empty. Payments from closed browsers need a manual check.');
  } catch (error) {
    bad('Razorpay', error, 'Check that RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are from the same pair.');
  }
}

console.log(failed === 0 ? '\nNothing to fix.\n' : `\n${failed} to fix.\n`);
process.exit(failed === 0 ? 0 : 1);
