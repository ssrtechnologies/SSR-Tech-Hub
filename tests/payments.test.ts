import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import { loadConfig } from '../server/config.ts';
import { buildCourse, PROGRAM, sign, startTestServer, WEBHOOK_SECRET, type TestServer } from './harness.ts';

describe('joining courses and payments', () => {
  let app: TestServer;
  let admin: Awaited<ReturnType<TestServer['admin']>>;
  let content: any;

  before(async () => {
    app = await startTestServer();
    admin = await app.admin();
    content = await buildCourse(admin);
  });
  after(() => app.close());

  type Student = Awaited<ReturnType<TestServer['student']>>;
  const request = (student: Student, change: Record<string, unknown> = {}) =>
    student.post('/api/payments/orders', { kind: 'course', itemId: PROGRAM, studyMode: 'online', ...change });
  const order = async (student: Student, change: Record<string, unknown> = {}) => (await request(student, change)).body.checkout;
  const play = async (student: { get: Student['get'] }, chapter = 0, module = 1) =>
    student.get(`/api/courses/${PROGRAM}/chapters/${content.modules[module].chapters[chapter].id}/play`);
  const joined = async (student: Student) => (await student.get(`/api/learn/${PROGRAM}`)).status === 200;
  const verify = (student: Student, checkout: any, payment: any, secret?: string) =>
    student.post('/api/payments/verify', {
      orderId: checkout.orderId, paymentId: payment.id, signature: sign(checkout.razorpayOrderId, payment.id, secret),
    });
  const webhook = (body: unknown, secret = WEBHOOK_SECRET) => {
    const raw = JSON.stringify(body);
    const signature = crypto.createHmac('sha256', secret).update(raw).digest('hex');
    return app.client().post('/api/payments/webhook', raw, { 'X-Razorpay-Signature': signature, 'X-SSR-Client': '' });
  };

  it('plays only the free preview before payment', async () => {
    const guest = app.client();
    const student = await app.student();
    assert.equal((await play(guest, 0, 0)).status, 200);
    assert.equal((await play(guest)).status, 401);
    assert.equal((await play(student)).status, 403);
    const { offer } = (await guest.get(`/api/courses/${PROGRAM}`)).body;
    assert.equal(offer.online.pricePaise, 499900);
    assert.equal(offer.classroom.pricePaise, 899900);
    assert.equal(offer.modules.length, 2);
  });

  it('joins the online course by itself after a verified payment, and sends a receipt', async () => {
    const student = await app.student('payer@example.com');
    const checkout = await order(student);
    assert.equal(checkout.amountPaise, 499900);
    const payment = app.razorpay.pay(checkout.razorpayOrderId);
    assert.deepEqual((await verify(student, checkout, payment)).body, { status: 'paid' });
    assert.equal((await student.get(`/api/learn/${PROGRAM}`)).body.path.mode, 'online');
    assert.equal((await student.get(`/api/courses/${PROGRAM}`)).body.offer.enrolledMode, 'online');
    assert.equal((await request(student)).status, 409);
    assert.equal((await request(student, { studyMode: 'classroom' })).status, 409);
    const mail = app.inbox.mails.find((item) => item.to === 'payer@example.com' && item.subject.startsWith('You have joined'));
    assert.match(mail!.text, /₹4,999/);
    assert.match(mail!.html, new RegExp(`https://hub.example.com/learn/${PROGRAM}`));
  });

  it('joins the classroom course the same way, with a batch and its own price', async () => {
    const batchBody = { name: 'Evening', programSlug: PROGRAM, facultyId: '', timing: '6 PM', place: '', startDate: '2027-02-01', seats: 1, status: 'joining' };
    const batch = (await admin.post('/api/admin/batches', batchBody)).body.batches[0];
    const student = await app.student();
    const { offer } = (await student.get(`/api/courses/${PROGRAM}`)).body;
    assert.equal(offer.classroom.batches[0].name, 'Evening');
    const checkout = await order(student, { studyMode: 'classroom', batchId: batch.id });
    assert.equal(checkout.amountPaise, 899900);
    await verify(student, checkout, app.razorpay.pay(checkout.razorpayOrderId));
    const { path } = (await student.get(`/api/learn/${PROGRAM}`)).body;
    assert.deepEqual([path.mode, path.batch.name], ['classroom', 'Evening']);
    // The only seat is taken now
    const late = await app.student();
    assert.equal((await late.get(`/api/courses/${PROGRAM}`)).body.offer.classroom.batches.length, 0);
    assert.equal((await request(late, { studyMode: 'classroom', batchId: batch.id })).status, 409);
    assert.equal((await request(late, { studyMode: 'classroom' })).status, 201, 'they can still pay and be placed later');
  });

  it('ignores a price sent by the browser', async () => {
    const student = await app.student();
    assert.equal((await order(student, { amountPaise: 100, amount: 1 })).amountPaise, 499900);
  });

  it('refuses a forged signature', async () => {
    const student = await app.student();
    const checkout = await order(student);
    const payment = app.razorpay.pay(checkout.razorpayOrderId);
    assert.equal((await verify(student, checkout, payment, 'guess')).status, 400);
    assert.equal(await joined(student), false);
  });

  it('refuses a genuine payment for a different or cheaper order', async () => {
    await admin.post('/api/admin/pass-plans', { name: 'Tiny', hours: 1, pricePaise: 100, validityMonths: 1, dailyLimitMinutes: 0, onSale: true });
    const plan = (await admin.get('/api/admin/pass-plans')).body.plans.find((item: any) => item.name === 'Tiny');
    const student = await app.student();
    const cheap = await order(student, { kind: 'pass', itemId: plan.id, details: { occupation: 'Student', purpose: 'Practising Python at the centre' } });
    const wanted = await order(student);
    const payment = app.razorpay.pay(cheap.razorpayOrderId);
    const swapped = await student.post('/api/payments/verify', {
      orderId: wanted.orderId, paymentId: payment.id, signature: sign(cheap.razorpayOrderId, payment.id),
    });
    assert.equal(swapped.status, 400);
    const partial = app.razorpay.pay(wanted.razorpayOrderId, { amount: 100 });
    assert.deepEqual((await verify(student, wanted, partial)).body, { status: 'pending' });
    assert.equal(await joined(student), false);
  });

  it('does not open the course for a failed payment, and captures an authorised one', async () => {
    const student = await app.student();
    const checkout = await order(student);
    const failed = app.razorpay.pay(checkout.razorpayOrderId, { status: 'failed' });
    assert.equal((await verify(student, checkout, failed)).body.status, 'pending');
    assert.equal(await joined(student), false);
    const held = app.razorpay.pay(checkout.razorpayOrderId, { status: 'authorized' });
    assert.equal((await verify(student, checkout, held)).body.status, 'paid');
  });

  it('keeps other students out of an order', async () => {
    const owner = await app.student();
    const other = await app.student();
    const checkout = await order(owner);
    const payment = app.razorpay.pay(checkout.razorpayOrderId);
    assert.equal((await verify(other, checkout, payment)).status, 404);
    assert.equal((await other.post(`/api/payments/orders/${checkout.orderId}/check`)).status, 404);
    assert.equal((await other.get('/api/me/orders')).body.orders.length, 0);
  });

  it('finishes the purchase by webhook when the browser closed, once only', async () => {
    const student = await app.student('closed@example.com');
    const checkout = await order(student);
    const payment = app.razorpay.pay(checkout.razorpayOrderId);
    const event = { event: 'payment.captured', payload: { payment: { entity: payment } } };
    assert.equal((await webhook(event, 'wrong-secret')).status, 400);
    assert.equal(await joined(student), false);
    const results = await Promise.all([webhook(event), webhook(event), webhook({ ...event, event: 'order.paid' })]);
    assert.deepEqual(results.map((item) => item.status), [200, 200, 200]);
    assert.equal(await joined(student), true);
    const [saved] = (await student.get('/api/me/orders')).body.orders;
    assert.equal(saved.status, 'paid');
    assert.ok(!saved.needsRefund);
    assert.equal(app.inbox.mails.filter((item) => item.to === 'closed@example.com' && item.subject.startsWith('You have joined')).length, 1);
  });

  it('keeps the purchase when the email cannot be sent, and recovers when Razorpay was down', async () => {
    const student = await app.student();
    const checkout = await order(student);
    const payment = app.razorpay.pay(checkout.razorpayOrderId);
    app.razorpay.state.down = true;
    assert.equal((await verify(student, checkout, payment)).body.status, 'pending');
    app.razorpay.state.down = false;
    app.inbox.refuse = true;
    assert.equal((await student.post(`/api/payments/orders/${checkout.orderId}/check`)).body.status, 'paid');
    app.inbox.refuse = false;
    assert.equal(await joined(student), true);
    const log = (await admin.get('/api/admin/emails')).body.emails.find((item: any) => item.status === 'failed');
    assert.equal(log?.error, 'mail server refused');
  });

  it('flags a double payment for refund', async () => {
    const student = await app.student();
    const first = await order(student);
    const second = await order(student, { studyMode: 'classroom' });
    for (const checkout of [first, second]) await verify(student, checkout, app.razorpay.pay(checkout.razorpayOrderId));
    const orders = (await student.get('/api/me/orders')).body.orders;
    assert.equal(orders.filter((item: any) => item.needsRefund).length, 1);
    assert.equal((await student.get(`/api/learn/${PROGRAM}`)).body.path.mode, 'online', 'the first payment counts');
    assert.equal((await admin.get('/api/admin/overview')).body.refundsNeeded, 1);
    const flagged = orders.find((item: any) => item.needsRefund);
    await admin.post(`/api/admin/orders/${flagged.id}/refunded`);
    assert.equal((await admin.get('/api/admin/overview')).body.refundsNeeded, 0);
    assert.equal((await admin.post(`/api/admin/orders/${flagged.id}/refunded`)).status, 409);
  });

  it('records cash payments, counts only real income, and can remove a student', async () => {
    const student = await app.student();
    assert.equal((await admin.get('/api/admin/overview')).body.receivedPaise, 0, 'test payments are not income');
    const paid = await admin.post(`/api/admin/students/${student.id}/payments`, {
      kind: 'course', itemId: PROGRAM, studyMode: 'classroom', amountPaise: 450000, note: 'Cash at the centre',
    });
    assert.equal(paid.status, 200);
    assert.equal((await student.get(`/api/learn/${PROGRAM}`)).body.path.mode, 'classroom');
    assert.equal((await admin.get('/api/admin/overview')).body.receivedPaise, 450000);
    await admin.del(`/api/admin/students/${student.id}/enrolments/${PROGRAM}`);
    assert.equal(await joined(student), false);
  });

  it('puts a course on sale only when students can finish it', async () => {
    const slug = 'relational-databases-and-sql';
    const target = (await admin.get('/api/admin/programs')).body.programs.map((item: any) => item.slug).find((item: string) => item !== PROGRAM && item !== slug);
    const empty = { onlineOpen: true, onlinePricePaise: 100000, classroomOpen: false, classroomPricePaise: 0, finalExam: content.setup.finalExam };
    assert.match((await admin.put(`/api/admin/courses/${target}/setup`, empty)).body.error, /Add at least one module/);
    assert.equal((await admin.put(`/api/admin/courses/${PROGRAM}/setup`, { ...content.setup, onlinePricePaise: 0 })).status, 409);
    const broken = { ...content.modules[0], exam: { ...content.modules[0].exam, questions: [] } };
    assert.match((await admin.put(`/api/admin/courses/${PROGRAM}/modules/${broken.id}`, broken)).body.error, /on sale/);
    const student = await app.student();
    assert.equal((await request(student, { itemId: target })).status, 404);
  });

  it('accepts only real video links', async () => {
    const module = content.modules[0];
    const save = (video: string) => {
      const chapters = [{ ...module.chapters[0], video }, module.chapters[1]];
      return admin.put(`/api/admin/courses/${PROGRAM}/modules/${module.id}`, { ...module, chapters });
    };
    for (const link of ['javascript:alert(1)', 'https://evil.example/watch?v=aaaaaaaaaaa', 'https://youtu.be/short', 'vid_000000000000000000000000.mp4', '../../etc/passwd']) {
      assert.equal((await save(link)).status, 400, link);
    }
    for (const link of ['https://www.youtube.com/watch?v=aaaaaaaaaaa&t=5', 'https://youtube.com/shorts/aaaaaaaaaaa', 'https://vimeo.com/123456789/abcdef1234']) {
      assert.equal((await save(link)).status, 200, link);
    }
  });

  it('uploads a private video and streams it only to online students who reached it', async () => {
    const file = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypmp42'), crypto.randomBytes(5000)]);
    const upload = async (data: Buffer) => {
      const { uploadId } = (await admin.post('/api/admin/uploads', { size: data.length })).body;
      for (let offset = 0; offset < data.length; offset += 3000) {
        const response = await fetch(`${app.base}/api/admin/uploads/${uploadId}?offset=${offset}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/octet-stream', 'X-SSR-Client': 'web', Cookie: admin.cookie() },
          body: new Uint8Array(data.subarray(offset, offset + 3000)),
        });
        assert.equal(response.status, 200);
      }
      return admin.post(`/api/admin/uploads/${uploadId}/finish`, { size: data.length });
    };
    assert.equal((await upload(Buffer.from('<html>not a video</html>'))).status, 400);
    const { fileId } = (await upload(file)).body;
    const module = content.modules[0];
    const chapters = [{ ...module.chapters[0], video: fileId, freePreview: false }, module.chapters[1]];
    await admin.put(`/api/admin/courses/${PROGRAM}/modules/${module.id}`, { ...module, chapters });
    const url = `/api/courses/${PROGRAM}/chapters/${module.chapters[0].id}/stream`;
    const student = await app.student();
    assert.equal((await app.client().get(url)).status, 401);
    assert.equal((await student.get(url)).status, 403);
    await admin.post(`/api/admin/students/${student.id}/enrolments`, { programSlug: PROGRAM, mode: 'online', batchId: '' });
    const part = await fetch(app.base + url, { headers: { Cookie: student.cookie(), Range: 'bytes=0-99' } });
    assert.equal(part.status, 206);
    assert.deepEqual(Buffer.from(await part.arrayBuffer()), file.subarray(0, 100));
  });

  it('turns payments off safely', async () => {
    const closed = await startTestServer({ payments: false });
    try {
      await buildCourse(await closed.admin());
      const student = await closed.student();
      assert.equal((await request(student)).status, 503);
      assert.equal((await student.get('/api/config')).body.paymentsEnabled, false);
    } finally {
      await closed.close();
    }
    const live = { RAZORPAY_KEY_ID: 'rzp_live_x', RAZORPAY_KEY_SECRET: 's' };
    const storage = { FIREBASE_SERVICE_ACCOUNT_JSON: '{}' };
    assert.equal(loadConfig(live, '/tmp').payments, null, 'live keys need a clear yes');
    assert.equal(loadConfig({ ...live, ALLOW_LIVE_PAYMENTS: 'true' }, '/tmp').payments, null, 'live keys need safe storage');
    assert.equal(loadConfig({ ...live, ...storage, ALLOW_LIVE_PAYMENTS: 'true' }, '/tmp').payments!.mode, 'live');
    assert.equal(loadConfig({ RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 's' }, '/tmp').payments!.mode, 'test');
  });
});
