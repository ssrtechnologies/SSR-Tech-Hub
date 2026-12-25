import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { LocalDatabase } from '../server/db.ts';
import { startTestServer, type TestServer } from './harness.ts';

const enquiry = {
  fullName: 'Kiran Rao', email: 'kiran@example.com', phone: '9876543210', enquiryType: 'Program Information',
  programSlug: '', programTitle: '', message: 'Batch timings?', consent: true, pageSource: '/contact', website: '',
};
const program = {
  title: 'Python Programming Foundations', categorySlug: 'programming-foundations', shortDescription: 'Short', fullDescription: 'Full',
  level: 'Beginner', learningMode: 'Instructor-Led', duration: '3 months', fee: '₹12,000', technologies: ['Python'],
  eligibility: [], outcomes: ['Write programs'], curriculum: [{ title: 'Start', description: '', topics: ['Syntax'] }],
  published: true, featured: false, image: '',
};

describe('admin area', () => {
  let app: TestServer;
  let admin: Awaited<ReturnType<TestServer['admin']>>;
  before(async () => {
    app = await startTestServer();
    admin = await app.admin();
  });
  after(() => app.close());

  it('receives website enquiries and tracks them', async () => {
    const guest = app.client();
    const sent = await guest.post('/api/enquiries', enquiry, { 'X-SSR-Client': '' });
    assert.equal(sent.status, 201);
    assert.match(sent.body.referenceId, /^SSR-20270111-[0-9A-F]{4}$/);
    assert.equal((await guest.post('/api/enquiries', enquiry)).status, 409, 'double click');
    assert.equal((await guest.post('/api/enquiries', { ...enquiry, website: 'spam' })).status, 400);
    assert.equal((await guest.post('/api/enquiries', { ...enquiry, consent: false })).status, 400);
    const { enquiries } = (await admin.get('/api/admin/enquiries')).body;
    assert.equal(enquiries.length, 1);
    assert.equal(enquiries[0].ipHash, undefined);
    await admin.patch(`/api/admin/enquiries/${enquiries[0].id}`, { status: 'contacted' });
    assert.equal((await admin.get('/api/admin/overview')).body.newEnquiries, 0);
  });

  it('edits built-in courses, adds new ones, and keeps drafts private', async () => {
    const guest = app.client();
    await admin.put('/api/admin/programs/python-programming-foundations', program);
    const draft = await admin.put('/api/admin/programs/new-course?create=1', { ...program, title: 'New Course', published: false });
    assert.equal(draft.status, 200);
    assert.equal((await admin.put('/api/admin/programs/new-course?create=1', program)).status, 409);
    const { programs: shown } = (await guest.get('/api/catalog')).body;
    assert.deepEqual(shown.map((item: any) => item.slug), ['python-programming-foundations']);
    assert.equal(shown[0].fee, '₹12,000');
    const all = (await admin.get('/api/admin/programs')).body.programs;
    assert.equal(all.length, 10);
    assert.equal(all.find((item: any) => item.slug === 'python-programming-foundations').duration, '3 months');
    assert.equal((await admin.put('/api/admin/programs/Bad Slug', program)).status, 400);
  });

  it('adds categories, edits built-in ones, and never hides one that is in use', async () => {
    const category = { name: 'Artificial Intelligence', shortName: 'AI', description: 'Practical AI skills.', image: '', iconName: 'Layers', highlights: ['Prompting'], published: true };
    assert.equal((await admin.put('/api/admin/categories/artificial-intelligence?create=1', category)).status, 200);
    assert.equal((await admin.put('/api/admin/categories/artificial-intelligence?create=1', category)).status, 409);
    assert.equal((await app.client().get('/api/catalog')).body.categories.length, 1);
    const saved = await admin.put('/api/admin/programs/ai-basics?create=1', { ...program, title: 'AI Basics', categorySlug: 'artificial-intelligence' });
    assert.equal(saved.body.programs.find((item: any) => item.slug === 'ai-basics').categoryName, 'Artificial Intelligence');
    assert.equal((await admin.put('/api/admin/categories/artificial-intelligence', { ...category, published: false })).status, 409);
  });

  it('stores pictures, refuses other files, and keeps signatures private', async () => {
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    const send = async (data: Buffer, query = '') => {
      const response = await fetch(`${app.base}/api/admin/images${query}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream', 'X-SSR-Client': 'web', Cookie: admin.cookie() },
        body: new Uint8Array(data),
      });
      return { status: response.status, body: await response.json() };
    };
    assert.equal((await send(Buffer.from('<svg onload=alert(1)>'))).status, 400);
    const open = (await send(png)).body.image;
    const secret = (await send(png, '?secret=1')).body.image;
    const guest = app.client();
    assert.equal((await guest.get(open)).headers.get('content-type'), 'image/png');
    assert.equal((await guest.get(secret)).status, 404);
    assert.equal((await admin.get(secret)).status, 200);
  });

  it('prints an approval on certificates only with a confirmed reference', async () => {
    const settings = { issuerName: 'SSR Technologies', signatoryName: 'Director', signatoryTitle: 'Head', signatureImage: '', showScore: true };
    const save = (approval: Record<string, unknown>) =>
      admin.put('/api/admin/certificates/settings', { ...settings, approval: { confirmed: false, name: '', reference: '', logoImage: '', ...approval } });
    assert.equal((await save({ confirmed: true, name: 'AICTE' })).status, 400);
    assert.equal((await save({ confirmed: true, name: 'Approving body', reference: 'F.No. 1/2027' })).status, 200);
    const pdf = await admin.get('/api/admin/certificates/sample.pdf');
    assert.ok(String(pdf.body).startsWith('%PDF'));
    assert.equal((await app.client().get('/api/admin/certificates/sample.pdf')).status, 401);
  });

  it('cannot lock itself out', async () => {
    const { user } = (await admin.get('/api/auth/me')).body;
    assert.equal((await admin.patch(`/api/admin/students/${user.id}`, { role: 'student' })).status, 400);
  });

  it('answers bad requests clearly', async () => {
    const guest = app.client();
    assert.equal((await guest.get('/api/unknown')).status, 404);
    assert.equal((await guest.post('/api/auth/login', '{broken')).status, 400);
    assert.equal((await guest.post('/api/auth/login', JSON.stringify({ email: 'x'.repeat(70_000) }))).status, 413);
    assert.equal((await guest.get('/api/health')).body.status, 'ok');
  });
});

describe('local database', () => {
  it('keeps data after a restart and never replaces a damaged file', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ssr-db-'));
    const first = new LocalDatabase(dir);
    await first.set('users', { id: 'a', n: 1 } as any);
    await assert.rejects(first.tx(async (tx) => {
      tx.set('users', { id: 'a', n: 2 } as any);
      throw new Error('stop');
    }));
    const second = new LocalDatabase(dir);
    assert.deepEqual(await second.get('users', 'a'), { id: 'a', n: 1 }, 'a failed change leaves nothing behind');
    await Promise.all(Array.from({ length: 50 }, () => second.tx(async (tx) => {
      const doc = (await tx.get<any>('users', 'a'))!;
      tx.set('users', { ...doc, n: doc.n + 1 });
    })));
    assert.equal((await second.get<any>('users', 'a')).n, 51);
    fs.writeFileSync(path.join(dir, 'users.json'), '[{"id":');
    const third = new LocalDatabase(dir);
    await assert.rejects(third.get('users', 'a'), /damaged/);
    await assert.rejects(third.set('users', { id: 'b' }), /damaged/);
    assert.equal(fs.readFileSync(path.join(dir, 'users.json'), 'utf8'), '[{"id":');
    fs.rmSync(dir, { recursive: true });
  });
});
