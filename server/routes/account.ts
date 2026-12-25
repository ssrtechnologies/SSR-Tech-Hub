import { Router } from 'express';
import {
  attachUser,
  checkPassword,
  confirmEmail,
  createUser,
  currentUser,
  endAllSessions,
  endSession,
  findUserByEmail,
  hasAdmin,
  hashPassword,
  sendResetEmail,
  sendVerifyEmail,
  setPasswordWithLink,
  signInWithGoogle,
  startSession,
  toPublicUser,
  updateUser,
} from '../auth.ts';
import { createLimiter, HttpError, parse, route, type AppContext } from '../context.ts';
import { requireDoor } from '../services/lab.ts';
import {
  changePasswordSchema,
  forgotSchema,
  googleSchema,
  loginSchema,
  profileSchema,
  registerSchema,
  resetSchema,
  tokenSchema,
} from '../schemas.ts';

const QUARTER_HOUR = 15 * 60 * 1000;
const TOO_MANY = 'Too many attempts. Please wait 15 minutes and try again.';

export function accountRoutes(ctx: AppContext): Router {
  const router = Router();
  const perAccount = createLimiter(8, QUARTER_HOUR, ctx.now);
  const perAddress = createLimiter(60, QUARTER_HOUR, ctx.now);
  const registrations = createLimiter(20, 60 * 60 * 1000, ctx.now);
  // Stops anyone from filling a person's inbox with our emails.
  const emailsPerPerson = createLimiter(3, QUARTER_HOUR, ctx.now);

  router.get('/me', attachUser(ctx), (_req, res) => {
    res.json({ user: res.locals.user ? toPublicUser(res.locals.user) : null });
  });

  router.post(
    '/register',
    route(async (req, res) => {
      const input = parse(registerSchema, req.body);
      if (!registrations.take(req.ip || '')) throw new HttpError(429, TOO_MANY);
      const user = await createUser(ctx, {
        email: input.email,
        fullName: input.fullName,
        phone: input.phone,
        passwordHash: await hashPassword(input.password),
      });
      await startSession(ctx, req, res, user);
      await sendVerifyEmail(ctx, user);
      res.status(201).json({ user: toPublicUser(user) });
    })
  );

  router.post(
    '/login',
    route(async (req, res) => {
      const input = parse(loginSchema, req.body);
      const accountKey = `${req.ip}|${input.email}`;
      if (!perAddress.take(req.ip || '') || !perAccount.take(accountKey)) throw new HttpError(429, TOO_MANY);
      const user = await findUserByEmail(ctx, input.email);
      if (!(await checkPassword(input.password, user?.passwordHash ?? null)) || !user) {
        // Helps while setting up on your own computer. The real website never says this.
        if (input.door === 'admin' && !ctx.config.isProduction && !(await hasAdmin(ctx))) {
          throw new HttpError(401, 'There is no admin account yet. Stop the site, run "npm run admin" in the terminal, then start it again.');
        }
        throw new HttpError(401, 'The email or password is not correct.');
      }
      perAccount.reset(accountKey);
      requireDoor(user, input.door);
      await startSession(ctx, req, res, user);
      res.json({ user: toPublicUser(user) });
    })
  );

  router.post(
    '/google',
    route(async (req, res) => {
      if (!ctx.verifyGoogle) throw new HttpError(503, 'Google sign-in is not set up yet.');
      if (!perAddress.take(req.ip || '')) throw new HttpError(429, TOO_MANY);
      const { credential } = parse(googleSchema, req.body);
      const user = await signInWithGoogle(ctx, await ctx.verifyGoogle(credential));
      await startSession(ctx, req, res, user);
      res.json({ user: toPublicUser(user) });
    })
  );

  router.post(
    '/logout',
    route(async (req, res) => {
      await endSession(ctx, req, res);
      res.json({ ok: true });
    })
  );

  router.post(
    '/forgot-password',
    route(async (req, res) => {
      const { email } = parse(forgotSchema, req.body);
      if (!ctx.mail.enabled) {
        throw new HttpError(503, 'Email is not set up yet. Please message the SSR Technologies team for a new password link.');
      }
      if (!perAddress.take(req.ip || '') || !emailsPerPerson.take(email)) throw new HttpError(429, TOO_MANY);
      const user = await findUserByEmail(ctx, email);
      if (user && !user.disabled && !(await sendResetEmail(ctx, user))) {
        throw new HttpError(502, 'We could not send the email right now. Please try again in a few minutes.');
      }
      // The same answer for every address, so it never tells who has an account.
      res.json({ ok: true });
    })
  );

  router.post(
    '/confirm-email',
    route(async (req, res) => {
      if (!perAddress.take(req.ip || '')) throw new HttpError(429, TOO_MANY);
      await confirmEmail(ctx, parse(tokenSchema, req.body).token);
      res.json({ ok: true });
    })
  );

  router.post(
    '/resend-confirmation',
    attachUser(ctx),
    route(async (_req, res) => {
      const user = currentUser(res);
      if (!emailsPerPerson.take(user.email)) throw new HttpError(429, TOO_MANY);
      if (!(await sendVerifyEmail(ctx, user))) {
        throw new HttpError(502, 'We could not send the email right now. Please try again later.');
      }
      res.json({ ok: true });
    })
  );

  router.post(
    '/reset-password',
    route(async (req, res) => {
      if (!perAddress.take(req.ip || '')) throw new HttpError(429, TOO_MANY);
      const { token, password } = parse(resetSchema, req.body);
      await setPasswordWithLink(ctx, token, password);
      res.json({ ok: true });
    })
  );

  router.put(
    '/profile',
    attachUser(ctx),
    route(async (req, res) => {
      const user = currentUser(res);
      const updated = await updateUser(ctx, user.id, parse(profileSchema, req.body));
      res.json({ user: toPublicUser(updated) });
    })
  );

  router.put(
    '/password',
    attachUser(ctx),
    route(async (req, res) => {
      const user = currentUser(res);
      const input = parse(changePasswordSchema, req.body);
      if (!perAccount.take(`change|${user.id}`)) throw new HttpError(429, TOO_MANY);
      if (user.passwordHash && !(await checkPassword(input.currentPassword, user.passwordHash))) {
        throw new HttpError(400, 'Your current password is not correct.', {
          currentPassword: 'Your current password is not correct.',
        });
      }
      const updated = await updateUser(ctx, user.id, {
        passwordHash: await hashPassword(input.newPassword),
        mustChangePassword: false,
      });
      // Every other device is signed out; this one gets a fresh session.
      await endAllSessions(ctx, user.id);
      await startSession(ctx, req, res, updated);
      res.json({ user: toPublicUser(updated) });
    })
  );

  return router;
}
