import crypto from 'node:crypto';
import type { PassEvent, PassPlan, PassView, RenterDetails } from '../../src/types/platform.ts';
import { checkPassword, hashPassword } from '../auth.ts';
import { HttpError, iso, newId, type AppContext } from '../context.ts';
import type { Doc, Tx } from '../db.ts';

export interface PassDoc extends Doc {
  cardNo: string;
  holderName: string;
  balanceMinutes: number;
  /** Balance right after the last payment. The 20% warning is measured against it. */
  capacityMinutes: number;
  expiresAt: number;
  paused: boolean;
  activeSessionId: string | null;
  dayKey: string;
  dayUsedMinutes: number;
  /** From the last plan paid for. 0 means no daily limit. */
  dailyLimitMinutes: number;
  details: RenterDetails;
  pinHash: string;
  createdAt: string;
}

export interface PassSessionDoc extends Doc {
  userId: string;
  startedAt: number;
  endsAt: number;
  endedAt: number | null;
  minutesUsed: number | null;
  startedByName: string;
  endedByName: string;
  /** Set when the session runs on a lab computer. Empty for sessions started at the desk. */
  computerId: string;
  computerName: string;
  /** Last time the lab computer reported. */
  seenAt: number;
  balanceAtStart: number;
}

export interface TopUp {
  minutes: number;
  validityMonths: number;
  dailyLimitMinutes: number;
  details: RenterDetails;
}

/** Who starts or ends a session. */
export interface Operator {
  fullName: string;
}

const DAY = 24 * 60 * 60 * 1000;

/** A forgotten session stops here, so it cannot empty a large balance. */
const LONGEST_SESSION = 12 * 60;
/** A lab computer that is silent this long was switched off or lost power. */
export const SILENCE = 3 * 60 * 1000;

export async function listPlans(ctx: AppContext): Promise<PassPlan[]> {
  const plans = await ctx.db.list<PassPlan>('passPlans');
  return plans.sort((a, b) => a.pricePaise - b.pricePaise);
}

/** The calendar day in India, so the daily limit resets at midnight for students. */
export function indiaDay(time: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(time);
}

export function addMonths(time: number, months: number): number {
  const date = new Date(time);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.getTime();
}

function usedToday(pass: PassDoc, now: number): number {
  return pass.dayKey === indiaDay(now) ? pass.dayUsedMinutes : 0;
}

/** Whole minutes a session starting now may last. */
function availableMinutes(pass: PassDoc, now: number): number {
  if (pass.paused || pass.expiresAt <= now) return 0;
  const today = pass.dailyLimitMinutes > 0 ? pass.dailyLimitMinutes - usedToday(pass, now) : LONGEST_SESSION;
  const untilExpiry = Math.floor((pass.expiresAt - now) / 60000);
  return Math.max(0, Math.min(pass.balanceMinutes, today, untilExpiry, LONGEST_SESSION));
}

function event(
  pass: PassDoc,
  now: number,
  details: Pick<PassEvent, 'type' | 'minutes' | 'note' | 'byName'>
): PassEvent {
  return { id: newId('pev'), userId: pass.id, balanceAfter: pass.balanceMinutes, at: iso(now), ...details };
}

/** Works out the result of closing a session. Used minutes round up, never past the allowed time. */
function closeSession(pass: PassDoc, session: PassSessionDoc, endedAt: number, byName: string) {
  const end = Math.min(endedAt, session.endsAt);
  const allowed = Math.round((session.endsAt - session.startedAt) / 60000);
  const minutes = Math.min(allowed, Math.max(1, Math.round((end - session.startedAt) / 60000)));
  const day = indiaDay(session.startedAt);
  const nextPass: PassDoc = {
    ...pass,
    balanceMinutes: Math.max(0, pass.balanceMinutes - minutes),
    activeSessionId: null,
    dayUsedMinutes: (pass.dayKey === day ? pass.dayUsedMinutes : 0) + minutes,
    dayKey: day,
  };
  const nextSession: PassSessionDoc = { ...session, endedAt: end, minutesUsed: minutes, endedByName: byName };
  return { nextPass, nextSession, minutes };
}

/** When an open session should already have stopped, or null while it is still running. */
function overdue(session: PassSessionDoc, now: number): { at: number; why: string } | null {
  // After a power cut only the time up to the last sign of life is charged.
  if (session.computerId && now - session.seenAt > SILENCE && session.seenAt < session.endsAt) {
    return { at: session.seenAt, why: 'Computer switched off' };
  }
  return session.endsAt <= now ? { at: session.endsAt, why: 'Session time finished' } : null;
}

/** Closes a session that is over, even if nobody pressed End. */
export async function settlePass(ctx: AppContext, userId: string): Promise<PassDoc | null> {
  const pass = await ctx.db.get<PassDoc>('passes', userId);
  if (!pass?.activeSessionId) return pass;
  const session = await ctx.db.get<PassSessionDoc>('passSessions', pass.activeSessionId);
  if (!session || !overdue(session, ctx.now())) return pass;

  return ctx.db.tx(async (tx) => {
    const fresh = await tx.get<PassDoc>('passes', userId);
    if (!fresh?.activeSessionId) return fresh;
    const open = await tx.get<PassSessionDoc>('passSessions', fresh.activeSessionId);
    const over = open && overdue(open, ctx.now());
    if (!open || !over) return fresh;
    const closed = closeSession(fresh, open, over.at, 'Automatic');
    tx.set('passes', closed.nextPass);
    tx.set('passSessions', closed.nextSession);
    tx.set(
      'passEvents',
      event(closed.nextPass, over.at, {
        type: 'session',
        minutes: -closed.minutes,
        note: [over.why, open.computerName].filter(Boolean).join(' · '),
        byName: 'Automatic',
      })
    );
    return closed.nextPass;
  });
}

export async function viewPass(ctx: AppContext, userId: string): Promise<PassView | null> {
  const pass = await settlePass(ctx, userId);
  if (!pass) return null;
  const now = ctx.now();
  const session = pass.activeSessionId
    ? await ctx.db.get<PassSessionDoc>('passSessions', pass.activeSessionId)
    : null;

  const status = pass.paused
    ? 'paused'
    : pass.expiresAt <= now
      ? 'expired'
      : pass.balanceMinutes <= 0
        ? 'empty'
        : 'active';

  const warnings: string[] = [];
  const daysLeft = Math.ceil((pass.expiresAt - now) / DAY);
  if (status === 'expired') warnings.push('Your pass has expired. Recharge your pass to continue.');
  if (status === 'empty') warnings.push('Your balance is finished. Recharge your pass to continue.');
  if (status === 'paused') warnings.push('Your pass is paused. Please speak to the SSR Technologies team.');
  if (status === 'active') {
    if (pass.balanceMinutes <= pass.capacityMinutes * 0.2) {
      warnings.push('Your balance is low. Recharge soon to keep using the systems.');
    }
    if (daysLeft <= 5) {
      warnings.push(`Your pass expires in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}.`);
    }
  }

  return {
    userId: pass.id,
    cardNo: pass.cardNo,
    holderName: pass.holderName,
    balanceMinutes: pass.balanceMinutes,
    capacityMinutes: pass.capacityMinutes,
    dailyLimitMinutes: pass.dailyLimitMinutes,
    expiresAt: iso(pass.expiresAt),
    paused: pass.paused,
    status,
    hasPin: pass.pinHash !== '',
    details: pass.details,
    usedTodayMinutes: usedToday(pass, now),
    availableNowMinutes: session ? 0 : availableMinutes(pass, now),
    warnings,
    activeSession: session
      ? {
          id: session.id,
          startedAt: iso(session.startedAt),
          endsAt: iso(session.endsAt),
          computer: session.computerName,
        }
      : null,
  };
}

/** Adds paid hours. New time is added to the balance and the validity continues from the old expiry. */
export function applyTopUp(
  tx: Tx,
  current: PassDoc | null,
  owner: { id: string; fullName: string },
  topUp: TopUp,
  now: number,
  byName: string,
  note: string
): void {
  const pass: PassDoc = current ?? {
    id: owner.id,
    cardNo: `SSR-${crypto.randomInt(1000, 10000)}-${crypto.randomInt(1000, 10000)}`,
    holderName: owner.fullName,
    balanceMinutes: 0,
    capacityMinutes: 0,
    expiresAt: now,
    paused: false,
    activeSessionId: null,
    dayKey: '',
    dayUsedMinutes: 0,
    dailyLimitMinutes: 0,
    details: topUp.details,
    pinHash: '',
    createdAt: iso(now),
  };
  // Hours left on an expired pass have lapsed, so only the new hours count.
  const carried = pass.expiresAt > now ? pass.balanceMinutes : 0;
  const balanceMinutes = carried + topUp.minutes;
  const next: PassDoc = {
    ...pass,
    balanceMinutes,
    capacityMinutes: balanceMinutes,
    expiresAt: addMonths(Math.max(now, pass.expiresAt), topUp.validityMonths),
    dailyLimitMinutes: topUp.dailyLimitMinutes,
    details: topUp.details,
  };
  tx.set('passes', next);
  tx.set(
    'passEvents',
    event(next, now, { type: current ? 'recharge' : 'purchase', minutes: topUp.minutes, note, byName })
  );
}

export async function startPassSession(
  ctx: AppContext,
  userId: string,
  operator: Operator,
  computer: { id: string; name: string } | null = null
): Promise<PassSessionDoc> {
  await settlePass(ctx, userId);
  return ctx.db.tx(async (tx) => {
    const pass = await tx.get<PassDoc>('passes', userId);
    if (!pass) throw new HttpError(404, 'This person does not have an SSR Pass.');
    const now = ctx.now();
    if (pass.activeSessionId) throw new HttpError(409, 'A session is already running on this pass.');
    if (pass.paused) throw new HttpError(409, 'This pass is paused.');
    if (pass.expiresAt <= now) throw new HttpError(409, 'This pass has expired. Recharge it first.');
    if (pass.balanceMinutes <= 0) throw new HttpError(409, 'The balance is finished. Recharge it first.');
    const minutes = availableMinutes(pass, now);
    if (minutes <= 0) {
      throw new HttpError(409, pass.dailyLimitMinutes > 0 ? "Today's time is already used." : 'This pass has expired.');
    }
    const session: PassSessionDoc = {
      id: newId('ses'),
      userId,
      startedAt: now,
      endsAt: now + minutes * 60000,
      endedAt: null,
      minutesUsed: null,
      startedByName: operator.fullName,
      endedByName: '',
      computerId: computer?.id ?? '',
      computerName: computer?.name ?? '',
      seenAt: now,
      balanceAtStart: pass.balanceMinutes,
    };
    tx.set('passSessions', session);
    tx.set('passes', { ...pass, activeSessionId: session.id });
    return session;
  });
}

export async function endPassSession(ctx: AppContext, userId: string, operator: Operator): Promise<void> {
  await ctx.db.tx(async (tx) => {
    const pass = await tx.get<PassDoc>('passes', userId);
    if (!pass?.activeSessionId) throw new HttpError(409, 'No session is running for this pass.');
    const session = await tx.get<PassSessionDoc>('passSessions', pass.activeSessionId);
    if (!session) throw new HttpError(409, 'The session record is missing.');
    const closed = closeSession(pass, session, ctx.now(), operator.fullName);
    tx.set('passes', closed.nextPass);
    tx.set('passSessions', closed.nextSession);
    const place = session.computerName || `Started by ${session.startedByName}`;
    tx.set(
      'passEvents',
      event(closed.nextPass, ctx.now(), {
        type: 'session',
        minutes: -closed.minutes,
        note: place,
        byName: operator.fullName,
      })
    );
  });
}

/** Keeps a lab session alive. Returns null when the session is over. */
export async function beatPassSession(ctx: AppContext, userId: string, computerId: string): Promise<PassSessionDoc | null> {
  const pass = await settlePass(ctx, userId);
  if (!pass?.activeSessionId) return null;
  const sessionId = pass.activeSessionId;
  return ctx.db.tx(async (tx) => {
    const session = await tx.get<PassSessionDoc>('passSessions', sessionId);
    if (!session || session.endedAt !== null || session.computerId !== computerId) return null;
    const next = { ...session, seenAt: ctx.now() };
    tx.set('passSessions', next);
    return next;
  });
}

export async function setPin(ctx: AppContext, userId: string, pin: string): Promise<void> {
  const pinHash = await hashPassword(pin);
  await ctx.db.tx(async (tx) => {
    const pass = await tx.get<PassDoc>('passes', userId);
    if (!pass) throw new HttpError(404, 'Buy an SSR Pass first.');
    tx.set('passes', { ...pass, pinHash });
  });
}

export async function findPassByCard(ctx: AppContext, cardNo: string, pin: string): Promise<PassDoc | null> {
  const [pass] = await ctx.db.list<PassDoc>('passes', { where: { cardNo } });
  return (await checkPassword(pin, pass?.pinHash || null)) ? pass : null;
}

export async function setPassPaused(
  ctx: AppContext,
  userId: string,
  paused: boolean,
  note: string,
  admin: Operator
): Promise<void> {
  await settlePass(ctx, userId);
  await ctx.db.tx(async (tx) => {
    const pass = await tx.get<PassDoc>('passes', userId);
    if (!pass) throw new HttpError(404, 'This person does not have an SSR Pass.');
    if (pass.activeSessionId) throw new HttpError(409, 'End the running session first.');
    if (pass.paused === paused) return;
    const next = { ...pass, paused };
    tx.set('passes', next);
    tx.set(
      'passEvents',
      event(next, ctx.now(), { type: paused ? 'pause' : 'resume', minutes: 0, note, byName: admin.fullName })
    );
  });
}

export async function correctPass(
  ctx: AppContext,
  userId: string,
  minutes: number,
  note: string,
  admin: Operator
): Promise<void> {
  await settlePass(ctx, userId);
  await ctx.db.tx(async (tx) => {
    const pass = await tx.get<PassDoc>('passes', userId);
    if (!pass) throw new HttpError(404, 'This person does not have an SSR Pass.');
    if (pass.activeSessionId) throw new HttpError(409, 'End the running session first.');
    const balanceMinutes = pass.balanceMinutes + minutes;
    if (balanceMinutes < 0) throw new HttpError(400, 'The balance cannot go below zero.');
    const next: PassDoc = {
      ...pass,
      balanceMinutes,
      capacityMinutes: Math.max(pass.capacityMinutes, balanceMinutes),
    };
    tx.set('passes', next);
    tx.set('passEvents', event(next, ctx.now(), { type: 'correction', minutes, note, byName: admin.fullName }));
  });
}
