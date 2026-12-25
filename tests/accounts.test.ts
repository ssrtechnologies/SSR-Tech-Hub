import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { createGoogleVerifier } from '../server/google.ts';
import { ADMIN, startTestServer, type TestServer } from './harness.ts';

const BOSS = { ...ADMIN, door: 'admin' };

describe('accounts', () => {
  let app: TestServer;
  let googleToken: (claims?: Record<string, unknown>, audience?: string) => Promise<string>;

  before(async () => {
    const { publicKey, privateKey } = await generateKeyPair('RS256');
    const keys = createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), kid: 'k1', alg: 'RS256' }] });
    googleToken = (claims = {}, audience = 'client-1') =>
      new SignJWT({ email: 'gita@example.com', email_verified: true, name: 'Gita', ...claims })
        .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
        .setSubject('google-1')
        .setIssuer('https://accounts.google.com')
        .setAudience(audience)
        .setExpirationTime('5m')
        .sign(privateKey);
    app = await startTestServer({ verifyGoogle: createGoogleVerifier('client-1', keys) });
  });
  after(() => app.close());

  it('registers, stays signed in, logs out and logs in again', async () => {
    const student = await app.student('ravi@example.com');
    assert.equal((await student.get('/api/auth/me')).body.user.email, 'ravi@example.com');
    const oldCookie = student.cookie();
    await student.post('/api/auth/logout');
    student.useCookie(oldCookie);
    assert.equal((await student.get('/api/auth/me')).body.user, null, 'the old session must be dead');
    const login = await student.post('/api/auth/login', { email: 'RAVI@example.com ', password: 'correct-horse' });
    assert.equal(login.status, 200);
  });

  it('never stores or returns the password', async () => {
    const student = await app.student('secret@example.com');
    const [user] = await app.ctx.db.list<any>('users', { where: { email: 'secret@example.com' } });
    assert.ok(!JSON.stringify(user).includes('correct-horse'));
    assert.ok(!JSON.stringify((await student.get('/api/auth/me')).body).includes('passwordHash'));
    const sessions = await app.ctx.db.list<any>('sessions');
    assert.ok(!sessions.some((item) => student.cookie().includes(item.id)), 'only a hash of the session is stored');
  });

  it('protects the session cookie', async () => {
    const guest = app.client();
    const plain = await guest.post('/api/auth/login', BOSS);
    assert.match(plain.headers.get('set-cookie')!, /HttpOnly.*SameSite=Lax/);
    const secure = await guest.post('/api/auth/login', BOSS, { 'X-Forwarded-Proto': 'https' });
    assert.match(secure.headers.get('set-cookie')!, /SameSite=Lax; Secure/);
    const embedded = await guest.post('/api/auth/login', BOSS, { 'X-Forwarded-Proto': 'https', 'X-SSR-Embedded': '1' });
    assert.match(embedded.headers.get('set-cookie')!, /SameSite=None; Secure; Partitioned/);
  });

  it('refuses duplicate emails, even when two requests arrive together', async () => {
    const body = { fullName: 'Two Tabs', email: 'twice@example.com', phone: '9876543210', password: 'correct-horse' };
    const results = await Promise.all([1, 2, 3].map(() => app.client().post('/api/auth/register', body)));
    assert.deepEqual(results.map((item) => item.status).sort(), [201, 409, 409]);
  });

  it('checks the form on the server', async () => {
    const bad = await app.client().post('/api/auth/register', { fullName: 'A', email: 'x', phone: '12', password: 'short' });
    assert.equal(bad.status, 400);
    assert.deepEqual(Object.keys(bad.body.fieldErrors).sort(), ['email', 'fullName', 'password', 'phone']);
  });

  it('does not let a visitor choose their own role', async () => {
    const guest = app.client();
    const result = await guest.post('/api/auth/register', {
      fullName: 'Sneaky', email: 'sneaky@example.com', phone: '9876543210', password: 'correct-horse', role: 'admin',
    });
    assert.equal(result.body.user.role, 'student');
    await guest.put('/api/auth/profile', { fullName: 'Sneaky', phone: '9876543210', role: 'admin' });
    assert.equal((await guest.get('/api/auth/me')).body.user.role, 'student');
  });

  it('slows down password guessing', async () => {
    await app.student('guess@example.com');
    const guest = app.client();
    const codes: number[] = [];
    for (let i = 0; i < 9; i += 1) {
      codes.push((await guest.post('/api/auth/login', { email: 'guess@example.com', password: 'wrong' })).status);
    }
    assert.equal(codes[0], 401);
    assert.equal(codes[8], 429);
    app.clock.time += 16 * 60 * 1000;
    assert.equal((await guest.post('/api/auth/login', { email: 'guess@example.com', password: 'correct-horse' })).status, 200);
  });

  it('blocks requests that do not come from our own pages', async () => {
    const student = await app.student();
    const response = await student.post('/api/auth/logout', {}, { 'X-SSR-Client': '' });
    assert.equal(response.status, 403);
  });

  it('ends sessions after their time limit', async () => {
    const student = await app.student();
    app.clock.time += 15 * 24 * 60 * 60 * 1000;
    assert.equal((await student.get('/api/auth/me')).body.user, null);
  });

  it('resets a password with a one-time link and signs out old devices', async () => {
    const student = await app.student('forgot@example.com');
    const admin = await app.admin();
    const { body } = await admin.post(`/api/admin/students/${student.id}/reset-link`);
    const token = body.path.split('#')[1];
    const guest = app.client();
    assert.equal((await guest.post('/api/auth/reset-password', { token, password: 'brand-new-pass' })).status, 200);
    assert.equal((await guest.post('/api/auth/reset-password', { token, password: 'again-again' })).status, 400);
    assert.equal((await student.get('/api/auth/me')).body.user, null);
    assert.equal((await guest.post('/api/auth/login', { email: 'forgot@example.com', password: 'brand-new-pass' })).status, 200);

    const late = (await admin.post(`/api/admin/students/${student.id}/reset-link`)).body.path.split('#')[1];
    app.clock.time += 61 * 60 * 1000;
    assert.equal((await guest.post('/api/auth/reset-password', { token: late, password: 'too-late-now' })).status, 400);
  });

  it('emails a password link that works once and saves the new password', async () => {
    const student = await app.student('lost@example.com');
    const guest = app.client();
    assert.equal((await guest.post('/api/auth/forgot-password', { email: 'LOST@example.com ' })).status, 200);
    assert.equal((await guest.post('/api/auth/forgot-password', { email: 'nobody@example.com' })).status, 200, 'same answer for strangers');
    assert.equal(app.inbox.mails.filter((item) => item.to === 'nobody@example.com').length, 0);
    const first = app.linkFor('lost@example.com', '/reset-password');
    await guest.post('/api/auth/forgot-password', { email: 'lost@example.com' });
    const second = app.linkFor('lost@example.com', '/reset-password');
    assert.notEqual(first, second);
    assert.equal((await guest.post('/api/auth/reset-password', { token: second, password: 'new-password-9' })).status, 200);
    assert.equal((await guest.post('/api/auth/reset-password', { token: first, password: 'other-password' })).status, 400, 'older links stop working');
    assert.equal((await student.get('/api/auth/me')).body.user, null, 'old devices are logged out');
    assert.equal((await guest.post('/api/auth/login', { email: 'lost@example.com', password: 'correct-horse' })).status, 401);
    const login = await guest.post('/api/auth/login', { email: 'lost@example.com', password: 'new-password-9' });
    assert.equal(login.body.user.emailVerified, true);
    const saved = JSON.stringify(await app.ctx.db.list('emails'));
    assert.ok(!saved.includes(second), 'private links are never kept in the email log');
    assert.equal((await guest.post('/api/auth/forgot-password', { email: 'lost@example.com' })).status, 200);
    assert.equal((await guest.post('/api/auth/forgot-password', { email: 'lost@example.com' })).status, 429, 'an inbox cannot be flooded');
  });

  it('confirms an email address, and never lets that link change a password', async () => {
    const student = await app.student('confirm@example.com');
    assert.equal((await student.get('/api/auth/me')).body.user.emailVerified, false);
    const token = app.linkFor('confirm@example.com', '/confirm-email');
    assert.equal((await student.post('/api/auth/reset-password', { token, password: 'sneaky-password' })).status, 400);
    assert.equal((await app.client().post('/api/auth/confirm-email', { token })).status, 200);
    assert.equal((await student.get('/api/auth/me')).body.user.emailVerified, true);
    assert.equal((await student.post('/api/auth/confirm-email', { token })).status, 400);
  });

  it('has three login doors and explains the right one only after the password', async () => {
    const student = await app.student('door@example.com');
    const guest = app.client();
    const wrongDoor = await guest.post('/api/auth/login', { door: 'faculty', email: student.email, password: 'correct-horse' });
    assert.equal(wrongDoor.status, 403);
    assert.match(wrongDoor.body.error, /Choose "Student"/);
    assert.equal((await guest.get('/api/auth/me')).body.user, null);
    const guess = await guest.post('/api/auth/login', { door: 'faculty', email: student.email, password: 'nope' });
    assert.equal(guess.body.error, 'The email or password is not correct.');
  });

  it('says so when email is not set up', async () => {
    const quiet = await startTestServer({ email: false });
    try {
      const student = await quiet.student('quiet@example.com');
      assert.equal((await student.get('/api/config')).body.emailEnabled, false);
      assert.equal((await quiet.client().post('/api/auth/forgot-password', { email: 'quiet@example.com' })).status, 503);
      const boss = await quiet.admin();
      const made = (await boss.post('/api/admin/people', { role: 'student', fullName: 'New Person', email: 'new@example.com', phone: '9876543210' })).body;
      assert.equal(made.emailed, false);
      assert.match(made.path, /^\/reset-password#/);
      assert.equal((await boss.post('/api/admin/emails/test')).status, 409);
    } finally {
      await quiet.close();
    }
  });

  it('changes a password only with the current one', async () => {
    const student = await app.student('change@example.com');
    const wrong = await student.put('/api/auth/password', { currentPassword: 'nope', newPassword: 'another-pass' });
    assert.equal(wrong.status, 400);
    const right = await student.put('/api/auth/password', { currentPassword: 'correct-horse', newPassword: 'another-pass' });
    assert.equal(right.status, 200);
    assert.ok((await student.get('/api/auth/me')).body.user, 'this device stays signed in');
  });

  it('signs in with Google and rejects forged or foreign tokens', async () => {
    const guest = app.client();
    const good = await guest.post('/api/auth/google', { credential: await googleToken() });
    assert.equal(good.status, 200);
    assert.equal(good.body.user.fullName, 'Gita');
    assert.equal((await guest.post('/api/auth/google', { credential: await googleToken({}, 'other-app') })).status, 401);
    assert.equal((await guest.post('/api/auth/google', { credential: await googleToken({ email_verified: false }) })).status, 401);
    const token = await googleToken();
    assert.equal((await guest.post('/api/auth/google', { credential: `${token.slice(0, -6)}AAAAAA` })).status, 401);
  });

  it('removes a stranger\'s password when the real Google owner signs in', async () => {
    const stranger = await app.student('owner@example.com');
    const owner = app.client();
    const result = await owner.post('/api/auth/google', {
      credential: await googleToken({ email: 'owner@example.com', sub: 'google-2' }),
    });
    assert.equal(result.status, 200);
    assert.equal((await stranger.get('/api/auth/me')).body.user, null);
    assert.equal((await app.client().post('/api/auth/login', { email: 'owner@example.com', password: 'correct-horse' })).status, 401);
  });

  it('keeps students and staff out of admin routes, and applies role changes at once', async () => {
    const student = await app.student();
    const guest = app.client();
    for (const url of ['/api/admin/overview', '/api/admin/students', '/api/admin/orders', '/api/admin/batches', '/api/admin/enquiries', '/api/admin/computers', '/api/faculty/home']) {
      assert.equal((await guest.get(url)).status, 401, url);
      assert.equal((await student.get(url)).status, 403, url);
    }
    const admin = await app.admin();
    await admin.patch(`/api/admin/students/${student.id}`, { role: 'staff' });
    assert.equal((await student.get('/api/auth/me')).body.user, null, 'old session is closed after a role change');
    await student.post('/api/auth/login', { door: 'admin', email: student.email, password: 'correct-horse' });
    assert.equal((await student.get('/api/admin/desk/search?q=asha')).status, 200);
    assert.equal((await student.get('/api/admin/students')).status, 403);
    await admin.patch(`/api/admin/students/${student.id}`, { disabled: true });
    assert.equal((await student.post('/api/auth/login', { door: 'admin', email: student.email, password: 'correct-horse' })).status, 403);
  });
});
