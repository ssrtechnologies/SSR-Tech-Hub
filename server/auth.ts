import crypto from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { PublicUser, UserRole } from '../src/types/platform.ts';
import { HttpError, iso, newId, safeEqual, sha256, type AppContext, type GoogleProfile } from './context.ts';
import type { Doc } from './db.ts';

export interface UserDoc extends Doc {
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  passwordHash: string | null;
  googleSub: string | null;
  emailVerified: boolean;
  disabled: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  lastLoginAt: string;
}

interface EmailDoc extends Doc {
  userId: string;
}

interface SessionDoc extends Doc {
  userId: string;
  expiresAt: number;
}

export type LinkKind = 'reset' | 'invite' | 'verify';

interface LinkDoc extends Doc {
  userId: string;
  kind: LinkKind;
  /** Sent to the person's own inbox, so opening it proves the address is theirs. */
  emailed: boolean;
  expiresAt: number;
}

const COOKIE = 'ssr_session';
const DAY = 24 * 60 * 60 * 1000;
const STUDENT_SESSION = 14 * DAY;
const TEAM_SESSION = 12 * 60 * 60 * 1000;
const LINK_LIFE: Record<LinkKind, number> = { reset: 60 * 60 * 1000, invite: 7 * DAY, verify: 7 * DAY };

const SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function scrypt(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password.normalize('NFKC'), salt, 32, SCRYPT, (error, key) =>
      error ? reject(error) : resolve(key)
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt);
  return `scrypt.${salt.toString('base64url')}.${key.toString('base64url')}`;
}

const DUMMY_SALT = crypto.randomBytes(16);

export async function checkPassword(password: string, stored: string | null): Promise<boolean> {
  const [scheme, salt, expected] = (stored || '').split('.');
  if (scheme !== 'scrypt' || !salt || !expected) {
    // Spend the same time for unknown accounts, so replies don't reveal who is registered.
    await scrypt(password, DUMMY_SALT);
    return false;
  }
  const key = await scrypt(password, Buffer.from(salt, 'base64url'));
  return safeEqual(key.toString('base64url'), expected);
}

export function toPublicUser(user: UserDoc): PublicUser {
  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerified,
    fullName: user.fullName,
    phone: user.phone,
    role: user.role,
    hasPassword: Boolean(user.passwordHash),
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt,
  };
}

export async function findUserByEmail(ctx: Pick<AppContext, 'db'>, email: string): Promise<UserDoc | null> {
  const link = await ctx.db.get<EmailDoc>('userEmails', sha256(email.toLowerCase()));
  return link ? ctx.db.get<UserDoc>('users', link.userId) : null;
}

export async function createUser(
  ctx: Pick<AppContext, 'db' | 'now'>,
  input: Pick<UserDoc, 'email' | 'fullName' | 'phone'> & Partial<UserDoc>
): Promise<UserDoc> {
  const email = input.email.toLowerCase();
  const time = iso(ctx.now());
  const user: UserDoc = {
    role: 'student',
    passwordHash: null,
    googleSub: null,
    emailVerified: false,
    disabled: false,
    mustChangePassword: false,
    createdAt: time,
    lastLoginAt: time,
    ...input,
    id: newId('usr'),
    email,
  };
  await ctx.db.tx(async (tx) => {
    const emailId = sha256(email);
    if (await tx.get<EmailDoc>('userEmails', emailId)) {
      throw new HttpError(409, 'This email already has an account. Please log in instead.', {
        email: 'This email already has an account.',
      });
    }
    tx.set('userEmails', { id: emailId, userId: user.id });
    tx.set('users', user);
  });
  return user;
}

export async function updateUser(
  ctx: Pick<AppContext, 'db'>,
  userId: string,
  change: Partial<Omit<UserDoc, 'id' | 'email'>>
): Promise<UserDoc> {
  return ctx.db.tx(async (tx) => {
    const user = await tx.get<UserDoc>('users', userId);
    if (!user) throw new HttpError(404, 'Account not found.');
    const next = { ...user, ...change };
    tx.set('users', next);
    return next;
  });
}

/** A Google sign-in proves who owns the email address. */
export async function signInWithGoogle(ctx: AppContext, profile: GoogleProfile): Promise<UserDoc> {
  const existing = await findUserByEmail(ctx, profile.email);
  if (!existing) {
    return createUser(ctx, {
      email: profile.email,
      fullName: profile.name,
      phone: '',
      googleSub: profile.sub,
      emailVerified: true,
    });
  }
  if (existing.googleSub && existing.googleSub !== profile.sub) {
    throw new HttpError(409, 'This email is linked to a different Google account. Please contact us.');
  }
  if (existing.googleSub) return existing;

  // Anyone could have registered this address with a password. The Google owner has now proved
  // it is theirs, so an unproven password and its open sessions are removed.
  if (!existing.emailVerified) await endAllSessions(ctx, existing.id);
  return updateUser(ctx, existing.id, {
    googleSub: profile.sub,
    emailVerified: true,
    passwordHash: existing.emailVerified ? existing.passwordHash : null,
  });
}

function readCookie(req: Request): string | null {
  for (const part of (req.headers.cookie || '').split(';')) {
    const [name, ...value] = part.trim().split('=');
    if (name === COOKIE) return value.join('=') || null;
  }
  return null;
}

function writeCookie(req: Request, res: Response, value: string, maxAgeMs: number): void {
  const parts = [`${COOKIE}=${value}`, 'Path=/', 'HttpOnly', `Max-Age=${Math.floor(maxAgeMs / 1000)}`];
  // The AI Studio preview shows the site inside another page, where a normal cookie is dropped.
  const embedded = req.headers['x-ssr-embedded'] === '1' && req.secure;
  if (embedded) parts.push('SameSite=None', 'Secure', 'Partitioned');
  else {
    parts.push('SameSite=Lax');
    if (req.secure) parts.push('Secure');
  }
  res.append('Set-Cookie', parts.join('; '));
}

export async function startSession(
  ctx: AppContext,
  req: Request,
  res: Response,
  user: UserDoc
): Promise<void> {
  if (user.disabled) {
    throw new HttpError(403, 'This account is paused. Please contact the SSR Technologies team.');
  }
  const token = crypto.randomBytes(32).toString('base64url');
  const length = user.role === 'student' ? STUDENT_SESSION : TEAM_SESSION;
  await ctx.db.set('sessions', {
    id: sha256(token),
    userId: user.id,
    expiresAt: ctx.now() + length,
  } as SessionDoc);
  await updateUser(ctx, user.id, { lastLoginAt: iso(ctx.now()) });
  writeCookie(req, res, token, length);
}

export async function endSession(ctx: AppContext, req: Request, res: Response): Promise<void> {
  const token = readCookie(req);
  if (token) await ctx.db.remove('sessions', sha256(token));
  writeCookie(req, res, '', 0);
}

export async function endAllSessions(ctx: Pick<AppContext, 'db'>, userId: string): Promise<void> {
  const sessions = await ctx.db.list<SessionDoc>('sessions', { where: { userId } });
  await Promise.all(sessions.map((session) => ctx.db.remove('sessions', session.id)));
}

/** Works out who is asking. Every later check relies on this and never on the browser. */
export function attachUser(ctx: AppContext): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const token = readCookie(req);
    if (!token) return next();
    (async () => {
      const session = await ctx.db.get<SessionDoc>('sessions', sha256(token));
      if (!session) return;
      if (session.expiresAt <= ctx.now()) {
        await ctx.db.remove('sessions', session.id);
        return;
      }
      const user = await ctx.db.get<UserDoc>('users', session.userId);
      if (user && !user.disabled) res.locals.user = user;
    })().then(() => next(), next);
  };
}

export function currentUser(res: Response): UserDoc {
  const user = res.locals.user as UserDoc | undefined;
  if (!user) throw new HttpError(401, 'Please log in to continue.');
  return user;
}

export function requireRole(...roles: UserRole[]): RequestHandler {
  return (_req: Request, res: Response, next: NextFunction) => {
    const user = res.locals.user as UserDoc | undefined;
    if (!user) return next(new HttpError(401, 'Please log in to continue.'));
    if (!roles.includes(user.role)) return next(new HttpError(403, 'You do not have access to this.'));
    next();
  };
}

/** Makes a private one-time link. Only a hash of it is stored. */
export async function createLinkToken(
  ctx: AppContext,
  userId: string,
  kind: LinkKind,
  emailed: boolean
): Promise<string> {
  const token = crypto.randomBytes(32).toString('base64url');
  await ctx.db.set<LinkDoc>('linkTokens', {
    id: sha256(token),
    userId,
    kind,
    emailed,
    expiresAt: ctx.now() + LINK_LIFE[kind],
  });
  return token;
}

const LINK_USED = 'This link has expired or was already used. Please ask for a new one.';

/** Sets a new password from a one-time link. */
export async function setPasswordWithLink(ctx: AppContext, token: string, password: string): Promise<void> {
  const passwordHash = await hashPassword(password);
  const userId = await ctx.db.tx(async (tx) => {
    const link = await tx.get<LinkDoc>('linkTokens', sha256(token));
    if (!link || link.kind === 'verify' || link.expiresAt <= ctx.now()) throw new HttpError(400, LINK_USED);
    const user = await tx.get<UserDoc>('users', link.userId);
    if (!user) throw new HttpError(404, 'Account not found.');
    // Asking twice sends two links. Using one switches off the others.
    const others = await tx.find<LinkDoc>('linkTokens', { userId: user.id });
    for (const other of others) if (other.kind !== 'verify') tx.remove('linkTokens', other.id);
    tx.set('users', {
      ...user,
      passwordHash,
      mustChangePassword: false,
      emailVerified: user.emailVerified || link.emailed,
    });
    return user.id;
  });
  await endAllSessions(ctx, userId);
}

export async function confirmEmail(ctx: AppContext, token: string): Promise<void> {
  await ctx.db.tx(async (tx) => {
    const link = await tx.get<LinkDoc>('linkTokens', sha256(token));
    if (!link || link.kind !== 'verify' || link.expiresAt <= ctx.now()) throw new HttpError(400, LINK_USED);
    const user = await tx.get<UserDoc>('users', link.userId);
    if (!user) throw new HttpError(404, 'Account not found.');
    tx.remove('linkTokens', link.id);
    tx.set('users', { ...user, emailVerified: true });
  });
}

// The token sits after "#", so it is never written to server or proxy logs.
export const passwordLinkPath = (token: string) => `/reset-password#${token}`;

export async function sendVerifyEmail(ctx: AppContext, user: UserDoc): Promise<boolean> {
  if (!ctx.mail.enabled || user.emailVerified) return false;
  const token = await createLinkToken(ctx, user.id, 'verify', true);
  return ctx.mail.send({
    to: user.email,
    kind: 'Confirm email',
    subject: 'Confirm your email for SSR Tech Hub',
    heading: `Welcome, ${user.fullName}`,
    lines: [
      'Your SSR Tech Hub account is ready.',
      'Please confirm this email address, so that password links, receipts and certificates can reach you.',
    ],
    button: { label: 'Confirm my email', path: `/confirm-email#${token}` },
    note: 'The link works for 7 days. If you did not create this account, you can ignore this email.',
  });
}

export async function sendResetEmail(ctx: AppContext, user: UserDoc): Promise<boolean> {
  const token = await createLinkToken(ctx, user.id, 'reset', true);
  return ctx.mail.send({
    to: user.email,
    kind: 'Password reset',
    subject: 'Set a new password for SSR Tech Hub',
    heading: 'Set a new password',
    lines: [`Hello ${user.fullName},`, 'Use this button to choose a new password for your SSR Tech Hub account.'],
    button: { label: 'Set a new password', path: passwordLinkPath(token) },
    note: 'The link works once, for one hour. If you did not ask for this, ignore this email and your password stays the same.',
  });
}

export const SHORTEST_ADMIN_PASSWORD = 10;

export async function hasAdmin(ctx: Pick<AppContext, 'db'>): Promise<boolean> {
  return (await ctx.db.list<UserDoc>('users', { where: { role: 'admin' }, limit: 1 })).length > 0;
}

/** Creates an admin, or gives the account with this email a new password and admin access. */
export async function setAdminPassword(
  ctx: Pick<AppContext, 'db' | 'now'>,
  email: string,
  password: string,
  mustChangePassword = false
): Promise<'created' | 'updated'> {
  const admin = {
    role: 'admin' as const,
    passwordHash: await hashPassword(password),
    emailVerified: true,
    disabled: false,
    mustChangePassword,
  };
  const existing = await findUserByEmail(ctx, email);
  if (!existing) {
    await createUser(ctx, { email, fullName: 'SSR Admin', phone: '', ...admin });
    return 'created';
  }
  // Someone may have registered this address first, so their password and sessions are dropped.
  await endAllSessions(ctx, existing.id);
  await updateUser(ctx, existing.id, { ...admin, googleSub: null });
  return 'updated';
}

/** Creates the first admin from ADMIN_EMAIL and ADMIN_PASSWORD. Later changes to them are ignored. */
export async function ensureBootstrapAdmin(ctx: AppContext): Promise<void> {
  const wanted = ctx.config.bootstrapAdmin;
  const existing = wanted ? await findUserByEmail(ctx, wanted.email) : null;
  if (wanted && existing?.role === 'admin') {
    if (!(await checkPassword(wanted.password, existing.passwordHash))) {
      console.warn(
        `[admin] ${wanted.email} already has a different password. ADMIN_PASSWORD is used only the first time. ` +
          'To set a new one, stop the site and run: npm run admin'
      );
    }
    return;
  }
  if (wanted && wanted.password.length >= SHORTEST_ADMIN_PASSWORD) {
    await setAdminPassword(ctx, wanted.email, wanted.password, true);
    console.log(`[admin] Admin account ready for ${wanted.email}.`);
    return;
  }
  if (await hasAdmin(ctx)) return;
  const reason = wanted
    ? `ADMIN_PASSWORD has ${wanted.password.length} characters and needs ${SHORTEST_ADMIN_PASSWORD} or more. `
    : '';
  console.warn(`[admin] There is no admin account yet. ${reason}Stop the site and run: npm run admin`);
}
