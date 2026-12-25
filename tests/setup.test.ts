import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { checkPassword, ensureBootstrapAdmin, findUserByEmail, hasAdmin, setAdminPassword } from '../server/auth.ts';
import { loadConfig } from '../server/config.ts';
import { createLimiter, type AppContext } from '../server/context.ts';
import { LocalDatabase } from '../server/db.ts';
import { loadEnvFile } from '../server/env.ts';
import { explain } from '../server/vercel.ts';

const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ssr-setup-'));
const EMAIL = 'office@example.com';

function site(password: string | null) {
  const db = new LocalDatabase(folder());
  return { db, now: Date.now, config: { bootstrapAdmin: password === null ? null : { email: EMAIL, password } } } as unknown as AppContext;
}
async function warnings(work: () => Promise<void> | void): Promise<string> {
  const original = console.warn;
  const said: string[] = [];
  console.warn = (text: string) => void said.push(text);
  try {
    await work();
  } finally {
    console.warn = original;
  }
  return said.join('\n');
}

describe('settings file', () => {
  const text = 'SSR_TEST_VALUE="hello"\r\nSSR_TEST_KEPT="file"\r\n';
  const encodings: [string, Buffer][] = [
    ['plain', Buffer.from(text)],
    ['UTF-8 with a mark (Notepad)', Buffer.from(`\uFEFF${text}`)],
    ['UTF-16 (PowerShell)', Buffer.from(`\uFEFF${text}`, 'utf16le')],
  ];
  for (const [name, bytes] of encodings) {
    it(`reads ${name} and keeps values set by the hosting`, () => {
      const dir = folder();
      fs.writeFileSync(path.join(dir, '.env'), bytes);
      delete process.env.SSR_TEST_VALUE;
      process.env.SSR_TEST_KEPT = 'hosting';
      loadEnvFile(dir);
      assert.deepEqual([process.env.SSR_TEST_VALUE, process.env.SSR_TEST_KEPT], ['hello', 'hosting']);
    });
  }

  it('explains a file named .env.txt', async () => {
    const dir = folder();
    fs.writeFileSync(path.join(dir, '.env.txt'), text);
    assert.match(await warnings(() => loadEnvFile(dir)), /named "\.env\.txt".*Rename/);
    assert.equal(await warnings(() => loadEnvFile(folder())), '', 'no file at all is normal on hosting');
  });
});

describe('admin login', () => {
  it('says how many characters are missing and creates nothing', async () => {
    const ctx = site('eightcha');
    assert.match(await warnings(() => ensureBootstrapAdmin(ctx)), /has 8 characters and needs 10.*npm run admin/);
    assert.equal(await hasAdmin(ctx), false);
  });

  it('keeps the first password and explains it when the setting is changed later', async () => {
    const ctx = site('first-password');
    await ensureBootstrapAdmin(ctx);
    assert.equal(await warnings(() => ensureBootstrapAdmin(ctx)), '', 'quiet when nothing is wrong');
    ctx.config.bootstrapAdmin!.password = 'second-password';
    assert.match(await warnings(() => ensureBootstrapAdmin(ctx)), /already has a different password.*npm run admin/);
    assert.equal(await checkPassword('first-password', (await findUserByEmail(ctx, EMAIL))!.passwordHash), true);
  });

  it('can be created, and can get a new password', async () => {
    const ctx = site(null);
    assert.equal(await setAdminPassword(ctx, EMAIL, 'first-password'), 'created');
    assert.equal(await setAdminPassword(ctx, EMAIL, 'second-password'), 'updated');
    const admin = (await findUserByEmail(ctx, EMAIL))!;
    assert.deepEqual([admin.role, admin.mustChangePassword, admin.emailVerified], ['admin', false, true]);
    assert.equal(await checkPassword('second-password', admin.passwordHash), true);
    assert.equal(await checkPassword('first-password', admin.passwordHash), false);
  });
});

describe('live site on Vercel', () => {
  const vercel = { NODE_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'ssr.example.app' };

  it('knows its own address, and a localhost address does not replace it', () => {
    const address = (more: NodeJS.ProcessEnv) => loadConfig({ ...vercel, ...more }, '/tmp').siteUrl;
    assert.equal(address({}), 'https://ssr.example.app');
    assert.equal(address({ SITE_URL: 'http://localhost:3000' }), 'https://ssr.example.app');
    assert.equal(address({ SITE_URL: 'https://ssrtechhub.in/' }), 'https://ssrtechhub.in');
  });

  it('accepts values that were pasted together with their quote marks', () => {
    const config = loadConfig(
      { ...vercel, ADMIN_EMAIL: `"${EMAIL}"`, ADMIN_PASSWORD: '"good-password"', FIREBASE_SERVICE_ACCOUNT_JSON: `'{"project_id":"x"}'` },
      '/tmp'
    );
    assert.deepEqual(config.bootstrapAdmin, { email: EMAIL, password: 'good-password' });
    assert.equal(config.firestore?.serviceAccountJson, '{"project_id":"x"}');
  });

  it('turns start-up failures into the next step without showing the technical error', () => {
    assert.match(explain({ code: 5, message: '5 NOT_FOUND: projects/secret-name' }), /Create database/);
    assert.match(explain({ code: 7, message: '7 PERMISSION_DENIED' }), /new service account key/);
    const unknown = explain(new Error('connect ECONNREFUSED secret-host'));
    assert.match(unknown, /under Logs/);
    assert.doesNotMatch(unknown, /secret-host/);
  });

  it('counts tries together when several copies of the server share the database', async () => {
    const db = new LocalDatabase(folder());
    const shared = { kind: 'firestore', tx: db.tx.bind(db), remove: db.remove.bind(db) } as unknown as AppContext['db'];
    let time = 0;
    const copy = () => createLimiter({ db: shared, now: () => time }, 'login', 3, 1000);
    const [one, two] = [copy(), copy()];
    assert.deepEqual([await one.take('a'), await two.take('a'), await one.take('a'), await two.take('a')], [true, true, true, false]);
    assert.equal(await two.take('b'), true, 'another person is not affected');
    time = 1001;
    assert.equal(await two.take('a'), true, 'opens again after the wait');
    await one.reset('a');
    assert.deepEqual([await two.take('a'), await two.take('a'), await two.take('a')], [true, true, true]);
  });
});
