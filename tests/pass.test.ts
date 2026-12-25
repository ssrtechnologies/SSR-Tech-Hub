import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { addMonths } from '../server/services/pass.ts';
import { PROGRAM, sign, startTestServer, type TestServer } from './harness.ts';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const details = { occupation: 'Freelance designer', purpose: 'Client website work in the evenings' };
const plan = { name: '200 hours', hours: 200, pricePaise: 400000, validityMonths: 2, dailyLimitMinutes: 0, onSale: true };

let app: TestServer;
let admin: Awaited<ReturnType<TestServer['admin']>>;
let plans: Record<string, string> = {};
type Student = Awaited<ReturnType<TestServer['student']>>;

const sell = (student: Student, name = '200 hours') =>
  admin.post(`/api/admin/students/${student.id}/payments`, { kind: 'pass', itemId: plans[name], amountPaise: 400000, note: 'Cash at the centre', details });
const view = async (student: Student) => (await student.get('/api/me/pass')).body.pass;
const begin = (student: Student) => admin.post(`/api/admin/desk/students/${student.id}/start`);
const finish = (student: Student) => admin.post(`/api/admin/desk/students/${student.id}/end`);
const again = (student: Student) => student.post('/api/auth/login', { email: student.email, password: 'correct-horse' });

before(async () => {
  app = await startTestServer();
  admin = await app.admin();
  await admin.post('/api/admin/pass-plans', plan);
  await admin.post('/api/admin/pass-plans', { ...plan, name: '10 hours', hours: 10, pricePaise: 50000, dailyLimitMinutes: 60 });
  await admin.post('/api/admin/pass-plans', { ...plan, name: 'Hidden', onSale: false });
  plans = Object.fromEntries((await admin.get('/api/admin/pass-plans')).body.plans.map((item: any) => [item.name, item.id]));
});
beforeEach(async () => {
  admin = await app.admin();
});
after(() => app.close());

describe('SSR Pass', () => {
  it('adds calendar months correctly', () => {
    const add = (date: string, months: number) => new Date(addMonths(Date.parse(date), months)).toISOString().slice(0, 10);
    assert.equal(add('2027-01-11T05:00:00Z', 2), '2027-03-11');
    assert.equal(add('2026-12-31T05:00:00Z', 2), '2027-02-28');
    assert.equal(add('2027-11-30T05:00:00Z', 3), '2028-02-29');
  });

  it('is bought online with a reason, and the card arrives by email', async () => {
    const student = await app.student('renter@example.com');
    const buy = (body: Record<string, unknown>) => student.post('/api/payments/orders', { kind: 'pass', itemId: plans['200 hours'], ...body });
    assert.equal((await buy({})).status, 400, 'the purpose is needed');
    assert.equal((await buy({ details: { occupation: 'Me', purpose: 'work' } })).status, 400, 'one word is not a purpose');
    assert.equal((await buy({ details, itemId: plans.Hidden })).status, 404);
    const { checkout } = (await buy({ details })).body;
    // A later change of the plan must not alter what was paid for.
    await admin.put(`/api/admin/pass-plans/${plans['200 hours']}`, { ...plan, hours: 1 });
    const payment = app.razorpay.pay(checkout.razorpayOrderId);
    await student.post('/api/payments/verify', { orderId: checkout.orderId, paymentId: payment.id, signature: sign(checkout.razorpayOrderId, payment.id) });
    await admin.put(`/api/admin/pass-plans/${plans['200 hours']}`, plan);
    const pass = await view(student);
    assert.match(pass.cardNo, /^SSR-\d{4}-\d{4}$/);
    assert.deepEqual([pass.balanceMinutes, pass.expiresAt.slice(0, 10), pass.hasPin], [12000, '2027-03-11', false]);
    assert.deepEqual(pass.details, details);
    const mail = app.inbox.mails.find((item) => item.to === 'renter@example.com' && item.subject.includes(pass.cardNo));
    assert.match(mail!.text, /Balance: 200 hours/);
    assert.match(mail!.text, /Set my PIN/);
  });

  it('takes 3 hours from 200 and leaves 197', async () => {
    const student = await app.student();
    await sell(student);
    await begin(student);
    app.clock.time += 3 * HOUR;
    await finish(student);
    const pass = await view(student);
    assert.equal(pass.balanceMinutes, 197 * 60);
    assert.equal(pass.warnings.length, 0);
  });

  it('can limit the time per day, and resets it at midnight in India', async () => {
    app.clock.time = Date.parse('2027-01-20T04:30:00Z');
    admin = await app.admin();
    const student = await app.student();
    await sell(student, '10 hours');
    await begin(student);
    assert.equal((await begin(student)).status, 409, 'only one session at a time');
    app.clock.time += 25 * MINUTE + 10_000;
    await finish(student);
    let pass = await view(student);
    assert.deepEqual([pass.balanceMinutes, pass.availableNowMinutes], [575, 35], 'part minutes go to the nearest minute');
    await begin(student);
    app.clock.time += 3 * HOUR;
    pass = await view(student);
    assert.deepEqual([pass.activeSession, pass.balanceMinutes, pass.usedTodayMinutes], [null, 540, 60]);
    assert.match((await begin(student)).body.error, /Today's time/);
    app.clock.time = Date.parse('2027-01-20T18:31:00Z'); // 00:01 the next day in India
    admin = await app.admin();
    assert.equal((await begin(student)).status, 200);
    app.clock.time += 5 * MINUTE;
    await finish(student);
  });

  it('stops a forgotten session after 12 hours', async () => {
    const student = await app.student();
    await sell(student);
    await begin(student);
    app.clock.time += 3 * DAY;
    assert.equal((await view(student)).balanceMinutes, (200 - 12) * 60);
  });

  it('warns at 20 percent and blocks when the balance is finished', async () => {
    const student = await app.student();
    await sell(student, '10 hours');
    await admin.post(`/api/admin/passes/${student.id}/correct`, { minutes: -480, note: 'Moved to 2 hours' });
    assert.match((await view(student)).warnings.join(), /balance is low/);
    await admin.post(`/api/admin/passes/${student.id}/correct`, { minutes: -100, note: 'Moved to 20 minutes' });
    await begin(student);
    app.clock.time += HOUR;
    const pass = await view(student);
    assert.deepEqual([pass.balanceMinutes, pass.status], [0, 'empty']);
    assert.equal((await begin(student)).status, 409);
    assert.equal((await admin.post(`/api/admin/passes/${student.id}/correct`, { minutes: -5, note: 'Below zero' })).status, 400);
  });

  it('warns five days before expiry, blocks after it, and drops lapsed hours on recharge', async () => {
    const student = await app.student();
    await sell(student);
    const expiry = Date.parse((await view(student)).expiresAt);
    app.clock.time = expiry - 6 * DAY;
    await again(student);
    assert.deepEqual((await view(student)).warnings, []);
    app.clock.time = expiry - 5 * DAY;
    assert.match((await view(student)).warnings.join(), /expires in 5 days/);
    app.clock.time = expiry + 1000;
    assert.equal((await view(student)).status, 'expired');
    admin = await app.admin();
    assert.match((await begin(student)).body.error, /expired/);
    await sell(student);
    assert.deepEqual([(await view(student)).balanceMinutes, (await view(student)).status], [12000, 'active']);
  });

  it('adds hours and time when recharged early, and keeps the card and PIN', async () => {
    const student = await app.student();
    await sell(student);
    await student.put('/api/me/pass/pin', { pin: '482913' });
    const first = await view(student);
    await sell(student);
    const second = await view(student);
    assert.deepEqual([second.balanceMinutes, second.cardNo, second.hasPin], [24000, first.cardNo, true]);
    assert.equal(Date.parse(second.expiresAt), addMonths(Date.parse(first.expiresAt), 2));
  });

  it('pauses, corrects, and records who changed what', async () => {
    const student = await app.student();
    await sell(student);
    assert.equal((await admin.post(`/api/admin/passes/${student.id}/pause`, { paused: true, note: '' })).status, 400, 'a reason is needed');
    await admin.post(`/api/admin/passes/${student.id}/pause`, { paused: true, note: 'Lost card' });
    assert.match((await begin(student)).body.error, /paused/);
    await admin.post(`/api/admin/passes/${student.id}/pause`, { paused: false, note: 'Card found' });
    await admin.post(`/api/admin/passes/${student.id}/correct`, { minutes: 30, note: 'Power cut' });
    const { events } = (await student.get('/api/me/pass')).body;
    assert.deepEqual(events.map((item: any) => item.type).sort(), ['correction', 'pause', 'purchase', 'resume']);
    assert.ok(events.every((item: any) => item.byName === 'SSR Admin'));
  });

  it('lets desk staff run sessions but not change balances or prices', async () => {
    const person = await app.student('desk@example.com');
    await admin.patch(`/api/admin/students/${person.id}`, { role: 'staff' });
    await person.post('/api/auth/login', { door: 'admin', email: 'desk@example.com', password: 'correct-horse' });
    const student = await app.student('holder@example.com');
    await sell(student);
    const card = (await view(student)).cardNo;
    for (const query of [card, 'holder@']) {
      const found = (await person.get(`/api/admin/desk/search?q=${encodeURIComponent(query)}`)).body.students;
      assert.ok(found.some((item: any) => item.id === student.id), query);
    }
    assert.equal((await person.post(`/api/admin/desk/students/${student.id}/start`)).status, 200);
    app.clock.time += MINUTE;
    assert.equal((await person.post(`/api/admin/desk/students/${student.id}/end`)).status, 200);
    assert.equal((await person.post(`/api/admin/passes/${student.id}/correct`, { minutes: 60, note: 'Free hour' })).status, 403);
    assert.equal((await person.post('/api/admin/pass-plans', plan)).status, 403);
    assert.equal((await student.post(`/api/admin/desk/students/${student.id}/start`)).status, 403);
  });
});

describe('lab computers', () => {
  let computer: ReturnType<TestServer['client']>;
  let key = '';
  const lab = (path: string, body: unknown = {}, own = key) => computer.post(`/api/lab/${path}`, body, { 'X-Lab-Key': own });
  const pair = async (name: string) => {
    const { setupCode } = (await admin.post('/api/admin/computers', { name })).body;
    return (await computer.post('/api/lab/pair', { code: setupCode.toLowerCase() })).body.token as string;
  };
  const renter = async (hours = '200 hours') => {
    const student = await app.student();
    await sell(student, hours);
    await student.put('/api/me/pass/pin', { pin: '482913' });
    return { student, cardNo: (await view(student)).cardNo as string };
  };

  before(async () => {
    admin = await app.admin();
    computer = app.client();
    key = await pair('PC 01');
  });

  it('connects a computer once with a setup code', async () => {
    const { setupCode } = (await admin.post('/api/admin/computers', { name: 'PC 09' })).body;
    assert.equal((await computer.post('/api/lab/pair', { code: 'WRONGCODE1' })).status, 400);
    assert.equal((await computer.post('/api/lab/pair', { code: setupCode })).status, 200);
    assert.equal((await computer.post('/api/lab/pair', { code: setupCode })).status, 400, 'a code works once');
    assert.equal((await lab('beat', {}, 'made-up-key')).status, 401);
    assert.equal((await computer.post('/api/lab/login', { door: 'pass', cardNo: 'SSR-1234-1234', pin: '482913' })).status, 401);
  });

  it('starts counting with card and PIN, and stops on log out', async () => {
    const { student, cardNo } = await renter();
    assert.equal((await lab('login', { door: 'pass', cardNo, pin: '000001' })).status, 401);
    const { session, serverNow } = (await lab('login', { door: 'pass', cardNo: cardNo.replace(/\D/g, ''), pin: '482913' })).body;
    assert.deepEqual([session.kind, session.endsAt - serverNow], ['pass', 12 * HOUR]);
    assert.equal((await view(student)).activeSession.computer, 'PC 01');
    for (let i = 0; i < 90; i += 1) {
      app.clock.time += MINUTE;
      assert.ok((await lab('beat')).body.session);
    }
    await lab('logout');
    assert.equal((await view(student)).balanceMinutes, 200 * 60 - 90);
    assert.equal((await lab('beat')).body.session, null);

    const [row] = (await admin.get('/api/admin/computer-log')).body.log;
    assert.deepEqual([row.cardNo, row.computer, row.minutes], [cardNo, 'PC 01', 90], 'kept in the usage log');
    assert.equal(Date.parse(row.endedAt) - Date.parse(row.startedAt), 90 * MINUTE);
    assert.equal((await student.get('/api/admin/computer-log')).status, 403);
  });

  it('charges only until the power cut', async () => {
    const { student, cardNo } = await renter();
    await lab('login', { door: 'pass', cardNo, pin: '482913' });
    for (let i = 0; i < 10; i += 1) {
      app.clock.time += MINUTE;
      await lab('beat');
    }
    app.clock.time += 5 * HOUR; // no electricity
    const pass = await view(student);
    assert.deepEqual([pass.activeSession, pass.balanceMinutes], [null, 200 * 60 - 10]);
    assert.match((await student.get('/api/me/pass')).body.events[0].note, /switched off/);
    assert.equal((await lab('beat')).body.session, null, 'the computer asks for the PIN again');
  });

  it('locks when the hours are finished', async () => {
    const { student, cardNo } = await renter('10 hours');
    await admin.post(`/api/admin/passes/${student.id}/correct`, { minutes: -570, note: 'Leave 30 minutes' });
    const { session, serverNow } = (await lab('login', { door: 'pass', cardNo, pin: '482913' })).body;
    assert.equal(session.endsAt - serverNow, 30 * MINUTE);
    for (let i = 0; i < 29; i += 1) {
      app.clock.time += MINUTE;
      assert.ok((await lab('beat')).body.session, `minute ${i}`);
    }
    app.clock.time += MINUTE;
    assert.equal((await lab('beat')).body.session, null);
    assert.equal((await view(student)).balanceMinutes, 0);
    assert.match((await lab('login', { door: 'pass', cardNo, pin: '482913' })).body.error, /finished/);
  });

  it('does not let one card run two computers', async () => {
    const { cardNo } = await renter();
    const second = await pair('PC 02');
    await lab('login', { door: 'pass', cardNo, pin: '482913' });
    assert.equal((await lab('login', { door: 'pass', cardNo, pin: '482913' }, second)).status, 409);
    await lab('logout');
    assert.equal((await lab('login', { door: 'pass', cardNo, pin: '482913' }, second)).status, 200);
    await lab('logout', {}, second);
  });

  it('slows down PIN guessing, even from another computer', async () => {
    const { cardNo } = await renter();
    const second = await pair('PC 03');
    const codes = [];
    for (let i = 0; i < 6; i += 1) codes.push((await lab('login', { door: 'pass', cardNo, pin: `10000${i}` }, i % 2 ? second : key)).status);
    assert.deepEqual(codes, [401, 401, 401, 401, 401, 429]);
    assert.equal((await lab('login', { door: 'pass', cardNo, pin: '482913' })).status, 429);
    app.clock.time += 11 * MINUTE;
    assert.equal((await lab('login', { door: 'pass', cardNo, pin: '482913' })).status, 200);
    await lab('logout');
  });

  it('has separate doors for students, faculty and admins, without counting hours', async () => {
    const student = await app.student();
    const body = { door: 'student', email: student.email, password: 'correct-horse' };
    assert.match((await lab('login', body)).body.error, /course students/);
    await admin.post(`/api/admin/students/${student.id}/enrolments`, { programSlug: PROGRAM, mode: 'classroom', batchId: '' });
    const { session } = (await lab('login', body)).body;
    assert.deepEqual([session.kind, session.endsAt], ['student', null]);
    assert.match((await lab('login', { ...body, door: 'admin' })).body.error, /not a admin|not an admin/i);
    const list = (await admin.get('/api/admin/computers')).body.computers;
    assert.equal(list.find((item: any) => item.name === 'PC 01').session.name, 'Asha Reddy');
    await lab('logout');
    assert.equal((await lab('login', { door: 'admin', email: 'admin@example.com', password: 'admin-password-1' })).body.session.kind, 'admin');
    await lab('logout');
  });

  it('refuses easy PINs', async () => {
    const { student } = await renter();
    for (const pin of ['111111', '123456', '987654', '12345', 'abcdef']) {
      assert.equal((await student.put('/api/me/pass/pin', { pin })).status, 400, pin);
    }
    assert.equal((await (await app.student()).put('/api/me/pass/pin', { pin: '482913' })).status, 404);
  });
});
