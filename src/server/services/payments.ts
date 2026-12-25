import crypto from 'node:crypto';
import type { Batch, OrderKind, OrderSummary, PassPlan, RenterDetails, StudyMode } from '../../src/types/platform.ts';
import type { UserDoc } from '../auth.ts';
import type { PaymentConfig } from '../config.ts';
import { HttpError, iso, newId, safeEqual, type AppContext } from '../context.ts';
import type { Doc } from '../db.ts';
import { getCatalog } from './catalog.ts';
import { enrolmentId, getSetup, joinableBatches, type EnrolmentDoc } from './courses.ts';
import { applyTopUp, type PassDoc, type TopUp } from './pass.ts';

export interface OrderDoc extends Doc, OrderSummary {
  userId: string;
  batchId?: string;
  razorpayOrderId: string;
  mode: 'test' | 'live' | 'offline';
  /** Copied from the plan when the order was made, so later price changes never affect it. */
  topUp?: TopUp;
  recordedBy: string;
  note: string;
}

/** What the buyer asked for. Prices are never part of it. */
export interface Purchase {
  kind: OrderKind;
  itemId: string;
  studyMode?: StudyMode;
  batchId?: string;
  details?: RenterDetails;
}

export interface RazorpayPayment {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: 'created' | 'authorized' | 'captured' | 'refunded' | 'failed';
}

async function callRazorpay<T>(
  config: PaymentConfig,
  path: string,
  body?: Record<string, unknown>
): Promise<T> {
  const auth = Buffer.from(`${config.keyId}:${config.keySecret}`).toString('base64');
  let response: Response;
  try {
    response = await fetch(`${config.apiBase}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    console.error('[payments] Razorpay not reachable:', error instanceof Error ? error.message : error);
    throw new HttpError(502, 'The payment service is not responding. Please try again in a minute.');
  }
  if (!response.ok) {
    console.error(`[payments] Razorpay ${path} answered ${response.status}: ${await response.text()}`);
    throw new HttpError(502, 'The payment service refused the request. Please try again or contact us.');
  }
  return (await response.json()) as T;
}

export function requirePayments(ctx: AppContext): PaymentConfig {
  if (!ctx.config.payments) {
    throw new HttpError(503, 'Online payment is not open yet. Please contact the SSR Technologies team.');
  }
  return ctx.config.payments;
}

type Priced = Pick<OrderDoc, 'itemTitle' | 'amountPaise' | 'studyMode' | 'batchId' | 'topUp'>;

function topUpFrom(plan: PassPlan, details: RenterDetails): TopUp {
  return {
    minutes: Math.round(plan.hours * 60),
    validityMonths: plan.validityMonths,
    dailyLimitMinutes: plan.dailyLimitMinutes,
    details,
  };
}

/** Checks that the item can be bought now and reads its price from the database. */
async function priceItem(ctx: AppContext, user: UserDoc, wanted: Purchase): Promise<Priced> {
  if (wanted.kind === 'pass') {
    const plan = await ctx.db.get<PassPlan>('passPlans', wanted.itemId);
    if (!plan?.onSale) throw new HttpError(404, 'This plan is not on sale right now.');
    if (!wanted.details) throw new HttpError(400, 'Tell us who you are and why you need the computer.');
    if (!user.phone) throw new HttpError(409, 'Add your mobile number in your profile first. We need it to rent a computer.');
    return {
      itemTitle: `SSR Pass: ${plan.name}`,
      amountPaise: plan.pricePaise,
      topUp: topUpFrom(plan, wanted.details),
    };
  }

  const program = (await getCatalog(ctx)).find((item) => item.slug === wanted.itemId && item.published);
  const setup = await getSetup(ctx, wanted.itemId);
  const studyMode = wanted.studyMode ?? 'online';
  const open = studyMode === 'online' ? setup.onlineOpen : setup.classroomOpen;
  if (!program || !open) throw new HttpError(404, 'This course is not open for joining right now.');
  if (await ctx.db.get<EnrolmentDoc>('enrolments', enrolmentId(user.id, program.slug))) {
    throw new HttpError(409, 'You have already joined this course.');
  }
  if (wanted.batchId) {
    const batches: Batch[] = studyMode === 'classroom' ? await joinableBatches(ctx, program.slug) : [];
    if (!batches.some((batch) => batch.id === wanted.batchId)) {
      throw new HttpError(409, 'This batch is full or closed. Please choose another one.');
    }
  }
  return {
    itemTitle: `${program.title} (${studyMode === 'online' ? 'Online' : 'Classroom'})`,
    amountPaise: studyMode === 'online' ? setup.onlinePricePaise : setup.classroomPricePaise,
    studyMode,
    batchId: wanted.batchId ?? '',
  };
}

export async function createOrder(ctx: AppContext, user: UserDoc, wanted: Purchase): Promise<OrderDoc> {
  const payments = requirePayments(ctx);
  const { kind, itemId } = wanted;
  const priced = await priceItem(ctx, user, wanted);
  const { amountPaise } = priced;
  if (!Number.isInteger(amountPaise) || amountPaise < 100) {
    throw new HttpError(409, 'The price is not set yet. Please contact the SSR Technologies team.');
  }

  const id = newId('ord');
  const created = await callRazorpay<{ id: string; amount: number }>(payments, '/orders', {
    amount: amountPaise,
    currency: 'INR',
    receipt: id,
    capture: 'automatic',
    notes: { kind, itemId },
  });
  if (created.amount !== amountPaise) throw new HttpError(502, 'The payment amount did not match.');

  const order: OrderDoc = {
    id,
    userId: user.id,
    kind,
    itemId,
    ...priced,
    status: 'created',
    method: 'razorpay',
    mode: payments.mode,
    razorpayOrderId: created.id,
    createdAt: iso(ctx.now()),
    recordedBy: '',
    note: '',
  };
  await ctx.db.set('orders', order);
  return order;
}

/**
 * Marks an order paid and hands over what was bought, in one step.
 * Safe to call many times: the browser, the webhook and a manual check may all report one payment.
 */
export async function fulfilOrder(ctx: AppContext, orderId: string, paymentId: string): Promise<void> {
  const paid = await ctx.db.tx(async (tx) => {
    const order = await tx.get<OrderDoc>('orders', orderId);
    if (!order) throw new HttpError(404, 'Order not found.');
    if (order.status === 'paid') return null;
    const now = ctx.now();
    const done: OrderDoc = { ...order, status: 'paid', paymentId, paidAt: iso(now) };

    if (order.kind === 'course') {
      const id = enrolmentId(order.userId, order.itemId);
      const existing = await tx.get<EnrolmentDoc>('enrolments', id);
      // Two tabs can pay for one course. The second payment is flagged so it can be refunded.
      if (existing) {
        const extra = { ...done, needsRefund: true };
        tx.set('orders', extra);
        return extra;
      }
      tx.set<EnrolmentDoc>('enrolments', {
        id,
        userId: order.userId,
        programSlug: order.itemId,
        mode: order.studyMode ?? 'online',
        batchId: order.batchId ?? '',
        certificateNo: '',
        createdAt: iso(now),
        addedBy: order.recordedBy || 'Online payment',
      });
    } else {
      const user = await tx.get<UserDoc>('users', order.userId);
      const pass = await tx.get<PassDoc>('passes', order.userId);
      if (!user || !order.topUp) throw new HttpError(500, 'The pass order is incomplete.');
      const byName = order.recordedBy || 'Online payment';
      applyTopUp(tx, pass, user, order.topUp, now, byName, order.note || `${order.itemTitle}, payment ${paymentId}`);
    }
    tx.set('orders', done);
    return done;
  });
  // A failed email never undoes a payment. The purchase is already saved above.
  if (paid && !paid.needsRefund) await sendPurchaseEmail(ctx, paid);
}

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN')}`;

async function sendPurchaseEmail(ctx: AppContext, order: OrderDoc): Promise<void> {
  if (!ctx.mail.enabled) return;
  const user = await ctx.db.get<UserDoc>('users', order.userId);
  if (!user) return;
  const receipt = `We received ${rupees(order.amountPaise)}. Your receipt number is ${order.id}.`;
  if (order.kind === 'course') {
    await ctx.mail.send({
      to: user.email,
      kind: 'Course joined',
      subject: `You have joined ${order.itemTitle}`,
      heading: `Welcome to the course, ${user.fullName}`,
      lines: [
        receipt,
        order.studyMode === 'classroom'
          ? 'Your classes and exams are in your dashboard. Please bring your login to the centre on exam days.'
          : 'Your first video is ready. Start small: one lesson today is a good beginning.',
      ],
      button: { label: 'Open my course', path: `/learn/${order.itemId}` },
    });
    return;
  }
  const pass = await ctx.db.get<PassDoc>('passes', order.userId);
  if (!pass) return;
  const hours = Math.floor(pass.balanceMinutes / 60);
  const until = new Date(pass.expiresAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'long' });
  await ctx.mail.send({
    to: user.email,
    kind: 'SSR Pass card',
    subject: `Your SSR Pass ${pass.cardNo}`,
    heading: `Your SSR Pass is ready, ${user.fullName}`,
    lines: [
      `Card number: ${pass.cardNo}`,
      `Balance: ${hours} hours`,
      `Valid until: ${until}`,
      receipt,
      pass.pinHash
        ? 'At the centre, enter your card number and PIN on any free computer.'
        : 'Before your first visit, open your pass and set a 6-digit PIN. You need the card number and PIN to start a computer.',
    ],
    button: { label: pass.pinHash ? 'Open my pass' : 'Set my PIN', path: '/dashboard/pass' },
    note: 'Never share your PIN. The SSR Technologies team will not ask for it.',
  });
}

/** Accepts a payment only when it belongs to this order, for the full amount, and is captured. */
async function settlePayment(
  ctx: AppContext,
  payments: PaymentConfig,
  order: OrderDoc,
  payment: RazorpayPayment
): Promise<boolean> {
  if (
    payment.order_id !== order.razorpayOrderId ||
    payment.amount !== order.amountPaise ||
    payment.currency !== 'INR'
  ) {
    console.error(`[payments] Payment ${payment.id} does not match order ${order.id}.`);
    return false;
  }
  let status = payment.status;
  if (status === 'authorized') {
    const captured = await callRazorpay<RazorpayPayment>(
      payments,
      `/payments/${encodeURIComponent(payment.id)}/capture`,
      { amount: order.amountPaise, currency: 'INR' }
    );
    status = captured.status;
  }
  if (status !== 'captured') return false;
  await fulfilOrder(ctx, order.id, payment.id);
  return true;
}

export async function verifyCheckout(
  ctx: AppContext,
  user: UserDoc,
  input: { orderId: string; paymentId: string; signature: string }
): Promise<'paid' | 'pending'> {
  const payments = requirePayments(ctx);
  const order = await ctx.db.get<OrderDoc>('orders', input.orderId);
  if (!order || order.userId !== user.id) throw new HttpError(404, 'Order not found.');
  if (order.status === 'paid') return 'paid';

  const expected = crypto
    .createHmac('sha256', payments.keySecret)
    .update(`${order.razorpayOrderId}|${input.paymentId}`)
    .digest('hex');
  if (!safeEqual(expected, input.signature)) {
    throw new HttpError(400, 'This payment could not be confirmed. Please contact us before paying again.');
  }
  try {
    const payment = await callRazorpay<RazorpayPayment>(
      payments,
      `/payments/${encodeURIComponent(input.paymentId)}`
    );
    return (await settlePayment(ctx, payments, order, payment)) ? 'paid' : 'pending';
  } catch (error) {
    // The signature is genuine, so the student is told to wait and not to pay twice.
    if (error instanceof HttpError && error.status === 502) return 'pending';
    throw error;
  }
}

/** Asks Razorpay directly. Used when the browser closed before the payment was confirmed. */
export async function recheckOrder(ctx: AppContext, order: OrderDoc): Promise<'paid' | 'pending'> {
  if (order.status === 'paid') return 'paid';
  const payments = requirePayments(ctx);
  const { items } = await callRazorpay<{ items: RazorpayPayment[] }>(
    payments,
    `/orders/${encodeURIComponent(order.razorpayOrderId)}/payments`
  );
  for (const payment of items) {
    if (payment.status !== 'captured' && payment.status !== 'authorized') continue;
    if (await settlePayment(ctx, payments, order, payment)) return 'paid';
  }
  return 'pending';
}

export async function handleWebhook(ctx: AppContext, rawBody: Buffer, signature: string): Promise<void> {
  const payments = ctx.config.payments;
  if (!payments?.webhookSecret) throw new HttpError(503, 'Webhook is not set up.');
  const expected = crypto.createHmac('sha256', payments.webhookSecret).update(rawBody).digest('hex');
  if (!safeEqual(expected, signature)) throw new HttpError(400, 'Invalid signature.');

  const body = JSON.parse(rawBody.toString('utf8')) as {
    event?: string;
    payload?: { payment?: { entity?: RazorpayPayment } };
  };
  if (body.event !== 'payment.captured' && body.event !== 'order.paid') return;
  const payment = body.payload?.payment?.entity;
  if (!payment?.order_id) return;
  const [order] = await ctx.db.list<OrderDoc>('orders', { where: { razorpayOrderId: payment.order_id } });
  if (!order) return;
  await settlePayment(ctx, payments, order, payment);
}

/** Records cash, UPI or bank payments taken at the centre. The full record keeps who entered it. */
export async function recordOfflinePayment(
  ctx: AppContext,
  staff: UserDoc,
  student: UserDoc,
  input: Purchase & { amountPaise: number; note: string }
): Promise<void> {
  let priced: Priced;
  if (input.kind === 'pass') {
    const plan = await ctx.db.get<PassPlan>('passPlans', input.itemId);
    if (!plan) throw new HttpError(404, 'Plan not found.');
    if (!input.details) throw new HttpError(400, 'Enter who they are and why they need the computer.');
    priced = { itemTitle: `SSR Pass: ${plan.name}`, amountPaise: 0, topUp: topUpFrom(plan, input.details) };
  } else {
    const program = (await getCatalog(ctx)).find((item) => item.slug === input.itemId);
    if (!program) throw new HttpError(404, 'Course not found.');
    if (await ctx.db.get<EnrolmentDoc>('enrolments', enrolmentId(student.id, program.slug))) {
      throw new HttpError(409, 'This student has already joined this course.');
    }
    const studyMode = input.studyMode ?? 'classroom';
    if (input.batchId) await requireBatch(ctx, input.batchId, program.slug);
    priced = {
      itemTitle: `${program.title} (${studyMode === 'online' ? 'Online' : 'Classroom'})`,
      amountPaise: 0,
      studyMode,
      batchId: input.batchId ?? '',
    };
  }
  const order: OrderDoc = {
    id: newId('ord'),
    userId: student.id,
    kind: input.kind,
    itemId: input.itemId,
    ...priced,
    amountPaise: input.amountPaise,
    status: 'created',
    method: 'offline',
    mode: 'offline',
    razorpayOrderId: '',
    createdAt: iso(ctx.now()),
    recordedBy: staff.fullName,
    note: input.note,
  };
  await ctx.db.set('orders', order);
  await fulfilOrder(ctx, order.id, 'offline');
}

export async function requireBatch(ctx: AppContext, batchId: string, programSlug: string): Promise<Batch> {
  const batch = await ctx.db.get<Batch>('batches', batchId);
  if (!batch || batch.programSlug !== programSlug) throw new HttpError(400, 'Choose a batch of this course.');
  return batch;
}

export function toOrderSummary(order: OrderDoc): OrderSummary {
  const { id, kind, itemId, itemTitle, studyMode, amountPaise, status, method, paymentId, createdAt, paidAt } = order;
  return {
    id,
    kind,
    itemId,
    itemTitle,
    studyMode,
    amountPaise,
    status,
    method,
    paymentId: method === 'razorpay' ? paymentId : undefined,
    createdAt,
    paidAt,
    needsRefund: order.needsRefund,
    refunded: order.refunded,
  };
}
