import { Router, raw } from 'express';
import type { Batch, ClassSession, FacultyProfile } from '../../src/types/platform.ts';
import { attachUser, currentUser, requireRole, type UserDoc } from '../auth.ts';
import { HttpError, iso, parse, route, type AppContext } from '../context.ts';
import { activityReviewSchema, classSchema, examKeySchema, facultySelfSchema, openExamSchema } from '../schemas.ts';
import { getCatalog } from '../services/catalog.ts';
import { IMAGE_LIMIT, saveImage } from '../services/images.ts';
import { openingId, reviewActivity } from '../services/learning.ts';
import {
  allowExtraAttempt,
  getBatchDetails,
  listBatches,
  listWork,
  openExam,
  requireOwnBatch,
  saveClass,
} from '../services/teaching.ts';

export const emptyProfile = (id: string): FacultyProfile => ({
  id,
  specialization: '',
  qualification: '',
  bio: '',
  photo: '',
  programSlugs: [],
  showOnWebsite: false,
});

export function facultyRoutes(ctx: AppContext): Router {
  const router = Router();
  router.use(attachUser(ctx), requireRole('faculty', 'admin'));

  const profileOf = async (id: string) =>
    (await ctx.db.get<FacultyProfile>('facultyProfiles', id)) ?? emptyProfile(id);

  /** Courses whose student work this person may review: those assigned to them and those of their batches. */
  async function myPrograms(user: UserDoc): Promise<Set<string>> {
    const [profile, batches] = await Promise.all([
      profileOf(user.id),
      ctx.db.list<Batch>('batches', { where: { facultyId: user.id } }),
    ]);
    return new Set([...profile.programSlugs, ...batches.map((batch) => batch.programSlug)]);
  }

  const details = async (user: UserDoc, id: string) => getBatchDetails(ctx, await requireOwnBatch(ctx, user, id));

  router.get(
    '/home',
    route(async (_req, res) => {
      const user = currentUser(res);
      const [batches, catalog, programs] = await Promise.all([
        listBatches(ctx, user.id),
        getCatalog(ctx),
        myPrograms(user),
      ]);
      const now = iso(ctx.now());
      const sessions = await Promise.all(
        batches.map(async (batch) => {
          const items = await ctx.db.list<ClassSession>('classSessions', { where: { batchId: batch.id } });
          return items.filter((item) => item.endsAt > now).map((item) => ({ ...item, batchName: batch.name }));
        })
      );
      res.json({
        batches,
        classes: sessions.flat().sort((a, b) => a.startsAt.localeCompare(b.startsAt)).slice(0, 8),
        programs: catalog.filter((item) => programs.has(item.slug)).map(({ slug, title }) => ({ slug, title })),
        waitingWork: (await listWork(ctx, programs)).length,
      });
    })
  );

  router.get('/batches/:id', route(async (req, res) => res.json(await details(currentUser(res), String(req.params.id)))));

  router.post(
    '/batches/:id/open-exam',
    route(async (req, res) => {
      const user = currentUser(res);
      const batch = await requireOwnBatch(ctx, user, String(req.params.id));
      const { examKey, minutes } = parse(openExamSchema, req.body);
      await openExam(ctx, batch, examKey, minutes, user);
      res.json(await getBatchDetails(ctx, batch));
    })
  );

  router.post(
    '/batches/:id/close-exam',
    route(async (req, res) => {
      const batch = await requireOwnBatch(ctx, currentUser(res), String(req.params.id));
      const { examKey } = parse(examKeySchema, req.body);
      // Students who already started keep their full time. Nobody new can start.
      await ctx.db.remove('examOpenings', openingId(batch.id, examKey));
      res.json(await getBatchDetails(ctx, batch));
    })
  );

  router.post(
    '/batches/:id/students/:studentId/extra-attempt',
    route(async (req, res) => {
      const batch = await requireOwnBatch(ctx, currentUser(res), String(req.params.id));
      const { examKey } = parse(examKeySchema, req.body);
      await allowExtraAttempt(ctx, batch, String(req.params.studentId), examKey);
      res.json(await getBatchDetails(ctx, batch));
    })
  );

  router.post(
    '/batches/:id/classes',
    route(async (req, res) => {
      const batch = await requireOwnBatch(ctx, currentUser(res), String(req.params.id));
      await saveClass(ctx, batch, null, parse(classSchema, req.body));
      res.json(await getBatchDetails(ctx, batch));
    })
  );

  router.delete(
    '/batches/:id/classes/:classId',
    route(async (req, res) => {
      const batch = await requireOwnBatch(ctx, currentUser(res), String(req.params.id));
      const session = await ctx.db.get<ClassSession>('classSessions', String(req.params.classId));
      if (session?.batchId === batch.id) await ctx.db.remove('classSessions', session.id);
      res.json(await getBatchDetails(ctx, batch));
    })
  );

  // ---------- Student work ----------
  const workFor = async (user: UserDoc) => listWork(ctx, user.role === 'admin' ? null : await myPrograms(user));

  router.get('/work', route(async (_req, res) => res.json({ work: await workFor(currentUser(res)) })));

  router.post(
    '/work/:userId/:slug/:activityId',
    route(async (req, res) => {
      const user = currentUser(res);
      const { userId, slug, activityId } = req.params as { userId: string; slug: string; activityId: string };
      if (user.role !== 'admin' && !(await myPrograms(user)).has(slug)) throw new HttpError(404, 'This work was not found.');
      await reviewActivity(ctx, userId, slug, activityId, parse(activityReviewSchema, req.body), user);
      res.json({ work: await workFor(user) });
    })
  );

  // ---------- Own profile ----------
  router.get('/profile', route(async (_req, res) => res.json({ profile: await profileOf(currentUser(res).id) })));

  router.put(
    '/profile',
    route(async (req, res) => {
      const { id } = currentUser(res);
      // Courses and website visibility stay as the admin set them.
      const profile: FacultyProfile = { ...(await profileOf(id)), ...parse(facultySelfSchema, req.body) };
      await ctx.db.set('facultyProfiles', profile);
      res.json({ profile });
    })
  );

  router.post(
    '/images',
    raw({ type: 'application/octet-stream', limit: IMAGE_LIMIT + 1024 }),
    route(async (req, res) => {
      if (!Buffer.isBuffer(req.body)) throw new HttpError(400, 'Please choose a picture.');
      res.status(201).json({ image: await saveImage(ctx, req.body, false) });
    })
  );

  return router;
}
