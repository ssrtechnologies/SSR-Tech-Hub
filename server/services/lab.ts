import crypto from 'node:crypto';
import type { LabComputer, LabSession, LoginDoor } from '../../src/types/platform.ts';
import { checkPassword, findUserByEmail, type UserDoc } from '../auth.ts';
import { HttpError, iso, sha256, type AppContext } from '../context.ts';
import type { Doc } from '../db.ts';
import type { EnrolmentDoc } from './courses.ts';
import { beatPassSession, endPassSession, findPassByCard, SILENCE, startPassSession, type PassSessionDoc } from './pass.ts';

export interface ComputerDoc extends Doc {
  name: string;
  /** Set until the computer is connected. Works once, for one day. */
  setupCodeHash: string;
  setupExpiresAt: number;
  tokenHash: string;
  seenAt: number;
  session: { kind: LabSession['kind']; userId: string; name: string; startedAt: number } | null;
  createdAt: string;
}

const SETUP_LIFE = 24 * 60 * 60 * 1000;
const LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function toComputerView(ctx: AppContext, doc: ComputerDoc): LabComputer {
  const online = doc.tokenHash !== '' && ctx.now() - doc.seenAt < SILENCE;
  return {
    id: doc.id,
    name: doc.name,
    paired: doc.tokenHash !== '',
    online,
    lastSeenAt: doc.seenAt > 0 ? iso(doc.seenAt) : null,
    session:
      online && doc.session
        ? { kind: doc.session.kind, name: doc.session.name, startedAt: iso(doc.session.startedAt) }
        : null,
  };
}

/** Gives a new setup code. The old connection of this computer stops working. */
export async function resetComputer(ctx: AppContext, computer: ComputerDoc): Promise<string> {
  const code = Array.from({ length: 10 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join('');
  await ctx.db.set('labComputers', {
    ...computer,
    tokenHash: '',
    setupCodeHash: sha256(code),
    setupExpiresAt: ctx.now() + SETUP_LIFE,
  });
  return code;
}

export async function pairComputer(ctx: AppContext, code: string): Promise<{ token: string; name: string }> {
  const setupCodeHash = sha256(code.replace(/[\s-]/g, '').toUpperCase());
  const [found] = await ctx.db.list<ComputerDoc>('labComputers', { where: { setupCodeHash } });
  if (!found || found.setupExpiresAt <= ctx.now()) {
    throw new HttpError(400, 'This setup code is wrong or has expired. Create a new one in Admin > Hour plans and PCs.');
  }
  const token = crypto.randomBytes(32).toString('base64url');
  await ctx.db.set('labComputers', { ...found, setupCodeHash: '', setupExpiresAt: 0, tokenHash: sha256(token), seenAt: ctx.now() });
  return { token, name: found.name };
}

export async function findComputer(ctx: AppContext, token: string): Promise<ComputerDoc> {
  const [computer] = token ? await ctx.db.list<ComputerDoc>('labComputers', { where: { tokenHash: sha256(token) } }) : [];
  if (!computer) throw new HttpError(401, 'This computer is not connected to SSR Tech Hub yet.');
  return computer;
}

export type LabLogin =
  | { door: 'pass'; cardNo: string; pin: string }
  | { door: LoginDoor; email: string; password: string };

export async function labLogin(ctx: AppContext, computer: ComputerDoc, login: LabLogin): Promise<LabSession> {
  if (login.door === 'pass') {
    const pass = await findPassByCard(ctx, login.cardNo, login.pin);
    if (!pass) throw new HttpError(401, 'The card number or PIN is not correct.');
    await labLogout(ctx, computer);
    const session = await startPassSession(ctx, pass.id, { fullName: pass.holderName }, computer);
    return open(ctx, computer, { kind: 'pass', userId: pass.id, name: pass.holderName }, session);
  }

  const user = await findUserByEmail(ctx, login.email);
  if (!(await checkPassword(login.password, user?.passwordHash ?? null)) || !user) {
    throw new HttpError(401, 'The email or password is not correct.');
  }
  if (user.disabled) throw new HttpError(403, 'This account is paused.');
  requireDoor(user, login.door);
  if (login.door === 'student') {
    const enrolments = await ctx.db.list<EnrolmentDoc>('enrolments', { where: { userId: user.id } });
    if (enrolments.length === 0) {
      throw new HttpError(403, 'Student login is for course students. To rent this computer, use your SSR Pass.');
    }
  }
  await labLogout(ctx, computer);
  return open(ctx, computer, { kind: login.door, userId: user.id, name: user.fullName }, null);
}

async function open(
  ctx: AppContext,
  computer: ComputerDoc,
  person: { kind: LabSession['kind']; userId: string; name: string },
  counted: PassSessionDoc | null
): Promise<LabSession> {
  const startedAt = ctx.now();
  await ctx.db.set('labComputers', { ...computer, seenAt: startedAt, session: { ...person, startedAt } });
  return { kind: person.kind, name: person.name, startedAt, ...timesOf(counted) };
}

const timesOf = (counted: PassSessionDoc | null) => ({
  endsAt: counted?.endsAt ?? null,
  cardMinutes: counted?.balanceAtStart ?? null,
});

/** Called every 30 seconds by the lab computer. Null means: lock the screen. */
export async function labBeat(ctx: AppContext, computer: ComputerDoc): Promise<LabSession | null> {
  const { session } = computer;
  let counted: PassSessionDoc | null = null;
  let running = session !== null;
  if (session?.kind === 'pass') {
    counted = await beatPassSession(ctx, session.userId, computer.id);
    running = counted !== null;
  } else if (session) {
    const user = await ctx.db.get<UserDoc>('users', session.userId);
    running = user !== null && !user.disabled;
  }
  await ctx.db.set('labComputers', { ...computer, seenAt: ctx.now(), session: running ? session : null });
  return session && running ? { kind: session.kind, name: session.name, startedAt: session.startedAt, ...timesOf(counted) } : null;
}

export async function labLogout(ctx: AppContext, computer: ComputerDoc): Promise<void> {
  const { session } = computer;
  if (!session) return;
  if (session.kind === 'pass') {
    // Only this computer's own session is closed. The person may already be working on another one.
    const live = await beatPassSession(ctx, session.userId, computer.id);
    if (live) await endPassSession(ctx, session.userId, { fullName: session.name });
  }
  await ctx.db.set('labComputers', { ...computer, seenAt: ctx.now(), session: null });
}

const doorOf = (user: UserDoc): LoginDoor =>
  user.role === 'staff' ? 'admin' : user.role;

const doorName: Record<LoginDoor, string> = { student: 'Student', faculty: 'Faculty', admin: 'Admin' };

/** Checked only after the password, so it never tells a stranger which accounts exist. */
export function requireDoor(user: UserDoc, door: LoginDoor): void {
  const right = doorOf(user);
  if (right !== door) throw new HttpError(403, `This is not ${door === 'admin' ? 'an' : 'a'} ${doorName[door].toLowerCase()} account. Choose "${doorName[right]}" above and log in again.`);
}
