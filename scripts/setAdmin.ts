/**
 * Creates the admin login, or gives an existing one a new password: npm run admin
 * The password is typed in this window only. It is stored in a protected form and never shown.
 */
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { checkPassword, findUserByEmail, setAdminPassword, SHORTEST_ADMIN_PASSWORD } from '../server/auth.ts';
import { loadConfig } from '../server/config.ts';
import { LocalDatabase, type Database } from '../server/db.ts';
import { loadEnvFile } from '../server/env.ts';
import { connectFirestore } from '../server/firestoreDb.ts';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
loadEnvFile(rootDir);
const config = loadConfig(process.env, rootDir);

const input = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
const lines = input[Symbol.asyncIterator]();
let hidden = false;
// While a password is typed, stars are shown instead of the letters.
const screen = input as unknown as { _writeToOutput?: (text: string) => void; line: string };
const write = screen._writeToOutput?.bind(input);
if (write) {
  screen._writeToOutput = (text) => {
    if (!hidden) return write(text);
    if (text.includes('\n')) return write('\r\n');
    readline.cursorTo(process.stdout, 0);
    readline.clearLine(process.stdout, 0);
    process.stdout.write(input.getPrompt() + '*'.repeat(screen.line.length));
  };
}

async function ask(question: string, secret = false): Promise<string> {
  input.setPrompt(question);
  hidden = false;
  input.prompt();
  hidden = secret;
  const { value, done } = await lines.next();
  hidden = false;
  if (done) stop('Stopped. Nothing was changed.');
  return String(value);
}

function stop(message: string): never {
  console.log(`\n${message}\n`);
  process.exit(1);
}

/** The website keeps local data in memory, so it would overwrite a change made beside it. */
async function siteIsRunning(): Promise<boolean> {
  try {
    const port = Number(process.env.PORT) || 3000;
    const reply = await fetch(`http://127.0.0.1:${port}/api/health`, { signal: AbortSignal.timeout(2000) });
    return ((await reply.json()) as { service?: string }).service === 'ssr-tech-hub';
  } catch {
    return false;
  }
}

console.log('\nSet the admin login for SSR Tech Hub\n');
if (!config.firestore && (await siteIsRunning())) {
  stop('The website is running. Go to its terminal, press Ctrl+C to stop it, then run "npm run admin" again.');
}

const suggested = config.bootstrapAdmin?.email ?? process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? '';
const email = ((await ask(suggested ? `Admin email (press Enter for ${suggested}): ` : 'Admin email: ')).trim() || suggested).toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) stop('This is not a full email address. Nothing was changed.');

let password = '';
while (!password) {
  const first = await ask(`New password (${SHORTEST_ADMIN_PASSWORD} or more characters): `, true);
  if (first.length < SHORTEST_ADMIN_PASSWORD) {
    console.log(`That has ${first.length} characters. Please use ${SHORTEST_ADMIN_PASSWORD} or more.`);
  } else if ((await ask('Type it again: ', true)) !== first) {
    console.log('The two passwords are different. Please try again.');
  } else password = first;
}
input.close();

const open = async (): Promise<Database> =>
  config.firestore ? connectFirestore(config.firestore) : new LocalDatabase(path.join(config.dataDir, 'db'));
const result = await setAdminPassword({ db: await open(), now: Date.now }, email, password);

// Opened again, so this proves that the login was really saved.
const saved = await findUserByEmail({ db: await open() }, email);
if (saved?.role !== 'admin' || !(await checkPassword(password, saved.passwordHash))) {
  stop('The login could not be saved. Check that this folder is not read-only.');
}
console.log(`\nDone. ${result === 'created' ? 'The admin account was created' : 'The new password was saved'} for ${email}.`);
console.log('Now run "npm run dev", choose Admin on the login window, and use this password.\n');
process.exit(0);
