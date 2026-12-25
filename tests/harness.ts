import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/app.ts';
import { ensureBootstrapAdmin } from '../server/auth.ts';
import type { AppContext } from '../server/context.ts';
import { LocalDatabase, type Database } from '../server/db.ts';
import { createMailer } from '../server/services/mail.ts';
import type { Assessment } from '../src/types/platform.ts';

export const KEY_SECRET = 'test_key_secret';
export const WEBHOOK_SECRET = 'test_webhook_secret';
export const SITE = 'https://hub.example.com';
export const ADMIN = { email: 'admin@example.com', password: 'admin-password-1' };

interface FakePayment {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
}

/** Stands in for Razorpay's API, so payment tests never touch the network. */
export async function startFakeRazorpay() {
  const payments = new Map<string, FakePayment>();
  const orders = new Map<string, { id: string; amount: number; capture?: string }>();
  const state = { down: false };

  const server = http.createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    const body = chunks.length > 0 ? JSON.parse(Buffer.concat(chunks).toString()) : null;
    const send = (status: number, data: unknown) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    };
    const expected = `Basic ${Buffer.from(`rzp_test_abc:${KEY_SECRET}`).toString('base64')}`;
    if (state.down) return send(503, { error: 'down' });
    if (req.headers.authorization !== expected) return send(401, { error: 'bad key' });

    const parts = (req.url || '').split('/').filter(Boolean).slice(1);
    if (req.method === 'POST' && parts[0] === 'orders') {
      const order = { ...body, id: `order_${crypto.randomBytes(7).toString('hex')}` };
      orders.set(order.id, order);
      return send(200, order);
    }
    if (parts[0] === 'orders' && parts[2] === 'payments') {
      return send(200, { items: [...payments.values()].filter((item) => item.order_id === parts[1]) });
    }
    const payment = payments.get(parts[1]);
    if (parts[0] === 'payments' && payment) {
      if (parts[2] === 'capture') payment.status = 'captured';
      return send(200, payment);
    }
    send(404, { error: 'not found' });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;

  return {
    apiBase: `http://127.0.0.1:${port}/v1`,
    orders,
    state,
    pay(orderId: string, change: Partial<FakePayment> = {}): FakePayment {
      const payment = {
        id: `pay_${crypto.randomBytes(7).toString('hex')}`,
        order_id: orderId,
        amount: orders.get(orderId)?.amount ?? 0,
        currency: 'INR',
        status: 'captured',
        ...change,
      };
      payments.set(payment.id, payment);
      return payment;
    },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

export function sign(orderId: string, paymentId: string, secret = KEY_SECRET): string {
  return crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
}

export async function startTestServer(options: {
  payments?: boolean;
  email?: boolean;
  verifyGoogle?: AppContext['verifyGoogle'];
  makeDatabase?: (dir: string) => Database | Promise<Database>;
} = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ssr-test-'));
  const razorpay = await startFakeRazorpay();
  const clock = { time: Date.UTC(2027, 0, 11, 4, 30) }; // Monday 10:00 in India
  const makeDatabase = options.makeDatabase ?? externalDatabase ?? ((base: string) => new LocalDatabase(path.join(base, 'db')));
  const db = await makeDatabase(dir);
  const now = () => clock.time;
  /** Every email the server tried to send. Set "refuse" to act like a broken mail server. */
  const inbox = { mails: [] as { to: string; subject: string; text: string; html: string; attachments?: { filename: string }[] }[], refuse: false };
  const mailConfig = { host: 'x', port: 465, user: 'x', password: 'x', from: 'SSR <care@example.com>', siteUrl: SITE };
  const ctx: AppContext = {
    db,
    now,
    mail: createMailer(db, now, options.email === false ? null : mailConfig, async (mail) => {
      if (inbox.refuse) throw new Error('mail server refused');
      inbox.mails.push(mail);
    }),
    verifyGoogle: options.verifyGoogle ?? null,
    config: {
      isProduction: false,
      dataDir: dir,
      firestore: null,
      googleClientId: '',
      siteUrl: SITE,
      mail: null,
      mailProblem: options.email === false ? 'Not connected yet.' : '',
      permanentDisk: true,
      bootstrapAdmin: ADMIN,
      payments:
        options.payments === false
          ? null
          : {
              keyId: 'rzp_test_abc',
              keySecret: KEY_SECRET,
              webhookSecret: WEBHOOK_SECRET,
              apiBase: razorpay.apiBase,
              mode: 'test',
            },
    },
  };
  await ensureBootstrapAdmin(ctx);
  const server = createApp(ctx).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  function client() {
    let cookie = '';
    const call = async (method: string, url: string, body?: unknown, headers: Record<string, string> = {}) => {
      const response = await fetch(base + url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'X-SSR-Client': 'web',
          ...(cookie ? { Cookie: cookie } : {}),
          ...headers,
        },
        body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
      });
      const next = response.headers.get('set-cookie');
      if (next) cookie = next.split(';')[0];
      const text = await response.text();
      let data: any = null;
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
      return { status: response.status, body: data, headers: response.headers };
    };
    return {
      get: (url: string, headers?: Record<string, string>) => call('GET', url, undefined, headers),
      post: (url: string, body: unknown = {}, headers?: Record<string, string>) => call('POST', url, body, headers),
      put: (url: string, body: unknown) => call('PUT', url, body),
      patch: (url: string, body: unknown) => call('PATCH', url, body),
      del: (url: string) => call('DELETE', url),
      cookie: () => cookie,
      useCookie: (value: string) => {
        cookie = value;
      },
    };
  }

  let count = 0;
  return {
    ctx,
    clock,
    razorpay,
    base,
    inbox,
    /** The private token from the newest email to this person. */
    linkFor(email: string, page: string): string {
      const mail = [...inbox.mails].reverse().find((item) => item.to === email && item.text.includes(`${SITE}${page}#`));
      return mail?.text.split(`${page}#`)[1].split(/\s/)[0] ?? '';
    },
    client,
    async admin() {
      const admin = client();
      const result = await admin.post('/api/auth/login', { ...ADMIN, door: 'admin' });
      if (result.status !== 200) throw new Error('admin login failed');
      return admin;
    },
    async student(email = `student${(count += 1)}@example.com`) {
      const student = client();
      const result = await student.post('/api/auth/register', {
        fullName: 'Asha Reddy',
        email,
        phone: '9876543210',
        password: 'correct-horse',
      });
      if (result.status !== 201) throw new Error(`register failed: ${JSON.stringify(result.body)}`);
      return Object.assign(student, { id: result.body.user.id as string, email });
    },
    async close() {
      await new Promise((resolve) => server.close(resolve));
      await razorpay.close();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

export type TestServer = Awaited<ReturnType<typeof startTestServer>>;

let externalDatabase: ((dir: string) => Database | Promise<Database>) | null = null;
if (process.env.TEST_DATABASE_MODULE) {
  // Lets the same tests run against another database driver.
  externalDatabase = (await import(process.env.TEST_DATABASE_MODULE)).makeDatabase;
}

export const PROGRAM = 'python-programming-foundations';

const question = (index: number, prefix: string) => ({
  text: `${prefix} question ${index + 1}`,
  options: ['A', 'B', 'C', 'D'],
  correctIndex: index % 4,
  marks: 1,
  explanation: `SECRET-EXPLANATION-${index}`,
});

export function assessment(change: Partial<Assessment> & Record<string, unknown> = {}) {
  return {
    questionCount: 0,
    durationMinutes: 30,
    passPercent: 50,
    maxAttempts: 2,
    negativeMarks: 0.5,
    showAnswers: true,
    questions: [0, 1, 2, 3].map((index) => question(index, 'Exam')),
    ...change,
  };
}

export function courseModule(title: string, change: Record<string, unknown> = {}) {
  return {
    title,
    summary: 'What this module covers.',
    chapters: [
      { title: `${title}: first`, summary: '', seconds: 60, freePreview: title === 'Basics', video: 'https://youtu.be/aaaaaaaaaaa' },
      { title: `${title}: second`, summary: '', seconds: 63, freePreview: false, video: 'https://youtu.be/bbbbbbbbbbb' },
    ],
    notes: { definitions: [{ term: 'Variable', meaning: 'SECRET-NOTE: a name for a value.' }], body: '', links: [] },
    activities: [{ title: 'Write a program', instructions: 'Print your name.', answerType: 'text' }],
    quiz: { passPercent: 50, questions: [0, 1].map((index) => question(index, 'Quiz')) },
    exam: assessment(),
    ...change,
  };
}

type Client = { post: (url: string, body?: unknown) => Promise<any>; put: (url: string, body: unknown) => Promise<any> };

/** Builds a course with two modules and a final exam, and puts it on sale. */
export async function buildCourse(admin: Client, slug = PROGRAM, setup: Record<string, unknown> = {}) {
  await admin.post(`/api/admin/courses/${slug}/modules`, courseModule('Basics'));
  await admin.post(`/api/admin/courses/${slug}/modules`, courseModule('Functions'));
  const saved = await admin.put(`/api/admin/courses/${slug}/setup`, {
    onlineOpen: true,
    onlinePricePaise: 499900,
    classroomOpen: true,
    classroomPricePaise: 899900,
    finalExam: assessment(),
    ...setup,
  });
  if (saved.status !== 200) throw new Error(JSON.stringify(saved.body));
  return saved.body as { setup: any; modules: any[]; gaps: any };
}
