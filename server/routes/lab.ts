import { Router, type Request } from 'express';
import { createLimiter, HttpError, parse, route, type AppContext } from '../context.ts';
import { labLoginSchema, pairSchema } from '../schemas.ts';
import { findComputer, labBeat, labLogin, labLogout, pairComputer } from '../services/lab.ts';

/** Used only by the lock screen on the lab computers. Every call except pairing needs the computer's own key. */
export function labRoutes(ctx: AppContext): Router {
  const router = Router();
  const pairing = createLimiter(ctx, 'lab.pairing', 10, 15 * 60 * 1000);
  const logins = createLimiter(ctx, 'lab.logins', 5, 10 * 60 * 1000);
  const computer = (req: Request) => findComputer(ctx, String(req.headers['x-lab-key'] || ''));

  router.post(
    '/pair',
    route(async (req, res) => {
      if (!(await pairing.take(req.ip || ''))) throw new HttpError(429, 'Too many wrong codes. Please wait 15 minutes.');
      res.json(await pairComputer(ctx, parse(pairSchema, req.body).code));
    })
  );

  router.post(
    '/beat',
    route(async (req, res) => {
      const pc = await computer(req);
      res.json({ name: pc.name, session: await labBeat(ctx, pc), serverNow: ctx.now() });
    })
  );

  router.post(
    '/login',
    route(async (req, res) => {
      const pc = await computer(req);
      const input = parse(labLoginSchema, req.body);
      const who = input.door === 'pass' ? input.cardNo : input.email;
      // Counted per card, not per computer, so moving to another PC gives no extra guesses.
      if (!(await logins.take(who))) throw new HttpError(429, 'Too many wrong tries. Please wait 10 minutes or ask at the desk.');
      const session = await labLogin(ctx, pc, input);
      await logins.reset(who);
      res.json({ session, serverNow: ctx.now() });
    })
  );

  router.post(
    '/logout',
    route(async (req, res) => {
      await labLogout(ctx, await computer(req));
      res.json({ ok: true });
    })
  );

  return router;
}
