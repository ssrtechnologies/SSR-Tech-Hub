import fs from 'node:fs';
import { Router, type Response } from 'express';
import type {
  CategoryOverride,
  ClassSession,
  FacultyProfile,
  LearningPath,
  LessonPlayback,
  PassEvent,
  ProgramOverride,
  SiteFeatures,
  VideoSource,
} from '../../src/types/platform.ts';
import { attachUser, currentUser, type UserDoc } from '../auth.ts';
import { createLimiter, HttpError, iso, parse, route, type AppContext } from '../context.ts';
import {
  activityAnswerSchema,
  answerSheetSchema,
  orderSchema,
  pinSchema,
  quizAnswerSchema,
  startExamSchema,
  verifySchema,
  watchSchema,
} from '../schemas.ts';
import {
  canPrint,
  drawCertificate,
  issueIfComplete,
  toCertificateView,
  type CertificateDoc,
} from '../services/certificates.ts';
import { getModules, getOffer, type EnrolmentDoc } from '../services/courses.ts';
import {
  FINAL_EXAM,
  getOwnAttempt,
  saveAnswers,
  studentAttempts,
  submitAttempt,
  toAttemptSummary,
  toPaper,
  toResult,
} from '../services/exams.ts';
import { findImage } from '../services/images.ts';
import {
  answerQuiz,
  findChapter,
  getMotivation,
  getNotes,
  getPath,
  getProgress,
  getQuiz,
  markActiveDay,
  firstMissed,
  recordWatching,
  requireOpenChapter,
  startExam,
  submitActivity,
} from '../services/learning.ts';
import { listPlans, setPin, viewPass } from '../services/pass.ts';
import { createOrder, recheckOrder, toOrderSummary, verifyCheckout, type OrderDoc } from '../services/payments.ts';
import { videoPath } from '../videos.ts';

export function studentRoutes(ctx: AppContext): Router {
  const router = Router();
  router.use(attachUser(ctx));
  const orderLimiter = createLimiter(ctx, 'student.orderLimiter', 20, 15 * 60 * 1000);
  const codeLimiter = createLimiter(ctx, 'student.codeLimiter', 10, 15 * 60 * 1000);
  const pinLimiter = createLimiter(ctx, 'student.pinLimiter', 10, 60 * 60 * 1000);

  const visitor = (res: Response) => (res.locals.user as UserDoc | undefined) ?? null;

  router.get(
    '/config',
    route(async (_req, res) => {
      const plans = await listPlans(ctx);
      const features: SiteFeatures = {
        paymentsEnabled: ctx.config.payments !== null,
        paymentMode: ctx.config.payments?.mode ?? null,
        googleClientId: ctx.config.googleClientId,
        emailEnabled: ctx.mail.enabled,
        passOnSale: plans.some((plan) => plan.onSale),
      };
      res.json(features);
    })
  );

  router.get(
    '/catalog',
    route(async (_req, res) => {
      const [programs, categories] = await Promise.all([
        ctx.db.list<ProgramOverride>('programOverrides'),
        ctx.db.list<CategoryOverride>('categoryOverrides'),
      ]);
      // Drafts of new courses and categories stay private until they are published.
      const visible = (item: { published: boolean; isNew: boolean }) => item.published || !item.isNew;
      res.json({ programs: programs.filter(visible), categories: categories.filter(visible) });
    })
  );

  router.get(
    '/images/:id',
    route(async (req, res) => {
      const image = await findImage(ctx, `/api/images/${req.params.id}`);
      if (!image || (image.secret && visitor(res)?.role !== 'admin')) throw new HttpError(404, 'Picture not found.');
      res.setHeader('Cache-Control', image.secret ? 'private, no-store' : 'public, max-age=31536000, immutable');
      res.type(image.type).send(Buffer.from(image.data, 'base64'));
    })
  );

  // Faculty profiles that the admin chose to show on the website.
  router.get(
    '/trainers',
    route(async (_req, res) => {
      const profiles = await ctx.db.list<FacultyProfile>('facultyProfiles', { where: { showOnWebsite: true } });
      const people = await Promise.all(
        profiles.map(async (profile) => {
          const user = await ctx.db.get<UserDoc>('users', profile.id);
          const { id, specialization, qualification, bio, photo } = profile;
          return user && !user.disabled && user.role === 'faculty'
            ? [{ id, name: user.fullName, specialization, qualification, bio, photo }]
            : [];
        })
      );
      res.json({ trainers: people.flat() });
    })
  );

  // ---------- Joining a course ----------
  router.get(
    '/courses/:slug',
    route(async (req, res) => {
      res.json({ offer: await getOffer(ctx, String(req.params.slug), visitor(res)?.id ?? null) });
    })
  );

  function toPlayback(source: VideoSource, streamUrl: string): LessonPlayback {
    if (source.type === 'youtube') return { kind: 'youtube', videoId: source.videoId };
    if (source.type === 'vimeo') return { kind: 'vimeo', videoId: source.videoId, hash: source.hash };
    return { kind: 'file', url: streamUrl };
  }

  /** Free previews are open to everyone. Every other video needs an open step in an online course. */
  async function playable(user: UserDoc | null, slug: string, chapterId: string) {
    const { chapter } = findChapter(await getModules(ctx, slug), chapterId);
    if (chapter.freePreview || user?.role === 'admin' || user?.role === 'faculty') return chapter;
    if (!user) throw new HttpError(401, 'Please log in to continue.');
    return requireOpenChapter(ctx, user, slug, chapterId);
  }

  router.get(
    '/courses/:slug/chapters/:id/play',
    route(async (req, res) => {
      const { slug, id } = req.params as { slug: string; id: string };
      const user = visitor(res);
      const chapter = await playable(user, slug, id);
      const seen = user ? (await getProgress(ctx, user.id, slug)).watched[id] : undefined;
      res.setHeader('Cache-Control', 'private, no-store');
      res.json({
        title: chapter.title,
        summary: chapter.summary,
        seconds: chapter.seconds,
        startAt: firstMissed(seen, chapter.seconds),
        percent: seen?.percent ?? 0,
        done: seen?.done ?? false,
        playback: toPlayback(chapter.source, `/api/courses/${slug}/chapters/${id}/stream`),
      });
    })
  );

  router.get(
    '/courses/:slug/chapters/:id/stream',
    route(async (req, res) => {
      const { slug, id } = req.params as { slug: string; id: string };
      const { source } = await playable(visitor(res), slug, id);
      const file = source.type === 'file' ? videoPath(ctx, source.fileId) : null;
      if (!file || !fs.existsSync(file)) throw new HttpError(404, 'This video file is missing. Please tell us.');
      res.sendFile(file, {
        cacheControl: false,
        dotfiles: 'allow',
        headers: { 'Cache-Control': 'private, no-store', 'Content-Disposition': 'inline' },
      });
    })
  );

  // ---------- Learning ----------
  async function myPaths(user: UserDoc): Promise<LearningPath[]> {
    const enrolments = await ctx.db.list<EnrolmentDoc>('enrolments', { where: { userId: user.id }, orderBy: 'createdAt' });
    return Promise.all(enrolments.map((item) => issueIfComplete(ctx, user, item.programSlug)));
  }

  router.get(
    '/me/learning',
    route(async (_req, res) => {
      const user = currentUser(res);
      const paths = await myPaths(user);
      const batchIds = new Set(paths.flatMap((path) => (path.batch ? [path.batch.id] : [])));
      const now = iso(ctx.now());
      const sessions = await Promise.all(
        [...batchIds].map((batchId) => ctx.db.list<ClassSession>('classSessions', { where: { batchId }, orderBy: 'startsAt' }))
      );
      res.json({
        paths,
        motivation: await getMotivation(ctx, user.id, paths),
        classes: sessions
          .flat()
          .filter((item) => item.endsAt > now)
          .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
          .slice(0, 5),
      });
    })
  );

  router.get(
    '/learn/:slug',
    route(async (req, res) => {
      const user = currentUser(res);
      res.json({ path: await issueIfComplete(ctx, user, String(req.params.slug)) });
    })
  );

  router.post(
    '/learn/:slug/chapters/:id/watch',
    route(async (req, res) => {
      const { slug, id } = req.params as { slug: string; id: string };
      res.json(await recordWatching(ctx, currentUser(res), slug, id, parse(watchSchema, req.body)));
    })
  );

  router.get(
    '/learn/:slug/modules/:id/notes',
    route(async (req, res) => {
      const { slug, id } = req.params as { slug: string; id: string };
      res.json(await getNotes(ctx, currentUser(res), slug, id));
    })
  );

  router.get(
    '/learn/:slug/modules/:id/quiz',
    route(async (req, res) => {
      const { slug, id } = req.params as { slug: string; id: string };
      res.json(await getQuiz(ctx, currentUser(res), slug, id));
    })
  );

  router.post(
    '/learn/:slug/modules/:id/quiz',
    route(async (req, res) => {
      const { slug, id } = req.params as { slug: string; id: string };
      const { answers } = parse(quizAnswerSchema, req.body);
      res.json({ result: await answerQuiz(ctx, currentUser(res), slug, id, answers) });
    })
  );

  router.post(
    '/learn/:slug/activities/:id',
    route(async (req, res) => {
      const { slug, id } = req.params as { slug: string; id: string };
      const user = currentUser(res);
      await submitActivity(ctx, user, slug, id, parse(activityAnswerSchema, req.body).answer);
      res.json({ path: await getPath(ctx, user, slug) });
    })
  );

  // ---------- Exams ----------
  router.post(
    '/learn/:slug/exams/:key/start',
    route(async (req, res) => {
      const user = currentUser(res);
      const { slug, key } = req.params as { slug: string; key: string };
      const { code } = parse(startExamSchema, req.body);
      if (code && !(await codeLimiter.take(user.id))) throw new HttpError(429, 'Too many wrong codes. Ask your instructor for help.');
      const attemptId = await startExam(ctx, user, slug, key, code);
      await codeLimiter.reset(user.id);
      res.status(201).json({ attemptId });
    })
  );

  router.get(
    '/me/attempts',
    route(async (_req, res) => {
      const attempts = await studentAttempts(ctx, currentUser(res).id);
      res.json({ attempts: attempts.map(toAttemptSummary) });
    })
  );

  router.get(
    '/attempts/:id',
    route(async (req, res) => {
      const attempt = await getOwnAttempt(ctx, String(req.params.id), currentUser(res).id);
      res.setHeader('Cache-Control', 'no-store');
      if (attempt.submittedAt !== null) res.json({ status: 'submitted' });
      else res.json({ status: 'in_progress', paper: toPaper(ctx, attempt) });
    })
  );

  router.put(
    '/attempts/:id/answers',
    route(async (req, res) => {
      const user = currentUser(res);
      const id = String(req.params.id);
      const saved = await saveAnswers(ctx, id, user.id, parse(answerSheetSchema, req.body));
      if (saved) res.json({ saved: true, serverNow: ctx.now() });
      else res.json({ saved: false, paper: toPaper(ctx, await getOwnAttempt(ctx, id, user.id)) });
    })
  );

  router.post(
    '/attempts/:id/submit',
    route(async (req, res) => {
      await submitAttempt(ctx, String(req.params.id), currentUser(res).id, parse(answerSheetSchema, req.body), false);
      res.json({ ok: true });
    })
  );

  router.get(
    '/attempts/:id/result',
    route(async (req, res) => {
      const user = currentUser(res);
      const attempt = await getOwnAttempt(ctx, String(req.params.id), user.id);
      if (attempt.submittedAt === null) throw new HttpError(409, 'This exam is still running.');
      if (toAttemptSummary(attempt).passed) await markActiveDay(ctx, user.id);
      // Opening the result of the last exam is what issues the certificate.
      const path = await issueIfComplete(ctx, user, attempt.programSlug);
      const exam =
        attempt.examKey === FINAL_EXAM
          ? path.finalExam
          : path.modules.find((module) => module.id === attempt.examKey)?.exam;
      const attemptsLeft = exam && exam.state !== 'passed' ? exam.attemptsLeft : 0;
      const certificateNo = attempt.examKey === FINAL_EXAM ? path.certificateNo : null;
      res.json({ result: toResult(attempt, attemptsLeft, certificateNo), next: path.next });
    })
  );

  // ---------- Certificates ----------
  async function certificate(id: string): Promise<CertificateDoc> {
    const doc = await ctx.db.get<CertificateDoc>('certificates', id.toUpperCase());
    if (!doc) throw new HttpError(404, 'No certificate has this number. Please check it and try again.');
    return doc;
  }

  // Anyone can verify a certificate, for example an employer. It shows only what is printed on it.
  router.get(
    '/certificates/:id',
    route(async (req, res) => {
      const doc = await certificate(String(req.params.id));
      res.json({ certificate: toCertificateView(doc), mine: visitor(res)?.id === doc.userId });
    })
  );

  router.get(
    '/certificates/:id/pdf',
    route(async (req, res) => {
      const user = currentUser(res);
      const doc = await certificate(String(req.params.id));
      if (doc.userId !== user.id && user.role !== 'admin') throw new HttpError(404, 'Certificate not found.');
      if (doc.revoked) throw new HttpError(410, 'This certificate was withdrawn. Please contact the SSR Technologies team.');
      if (!canPrint(doc.studentName) || !canPrint(doc.courseTitle)) {
        throw new HttpError(409, 'Names on certificates must be in English letters. Ask the SSR Technologies team to correct it.');
      }
      res.setHeader('Content-Disposition', `inline; filename="${doc.id}.pdf"`);
      res.setHeader('Cache-Control', 'private, no-store');
      res.type('application/pdf').send(await drawCertificate(ctx, doc));
    })
  );

  // ---------- Payments ----------
  router.post(
    '/payments/orders',
    route(async (req, res) => {
      const user = currentUser(res);
      const wanted = parse(orderSchema, req.body);
      if (!(await orderLimiter.take(user.id))) throw new HttpError(429, 'Too many payment attempts. Please wait a few minutes.');
      const order = await createOrder(ctx, user, wanted);
      res.status(201).json({
        checkout: {
          orderId: order.id,
          razorpayOrderId: order.razorpayOrderId,
          keyId: ctx.config.payments!.keyId,
          amountPaise: order.amountPaise,
          currency: 'INR',
          itemTitle: order.itemTitle,
          mode: ctx.config.payments!.mode,
        },
      });
    })
  );

  router.post(
    '/payments/verify',
    route(async (req, res) => {
      const status = await verifyCheckout(ctx, currentUser(res), parse(verifySchema, req.body));
      res.json({ status });
    })
  );

  router.post(
    '/payments/orders/:id/check',
    route(async (req, res) => {
      const user = currentUser(res);
      const order = await ctx.db.get<OrderDoc>('orders', String(req.params.id));
      if (!order || order.userId !== user.id) throw new HttpError(404, 'Order not found.');
      res.json({ status: await recheckOrder(ctx, order) });
    })
  );

  router.get(
    '/me/orders',
    route(async (_req, res) => {
      const user = currentUser(res);
      const orders = await ctx.db.list<OrderDoc>('orders', { where: { userId: user.id }, orderBy: 'createdAt', desc: true });
      res.json({ orders: orders.map(toOrderSummary) });
    })
  );

  // ---------- SSR Pass ----------
  const plansOnSale = async () => (await listPlans(ctx)).filter((plan) => plan.onSale);

  router.get('/pass-plans', route(async (_req, res) => res.json({ plans: await plansOnSale() })));

  router.get(
    '/me/pass',
    route(async (_req, res) => {
      const user = currentUser(res);
      const [pass, plans, events] = await Promise.all([
        viewPass(ctx, user.id),
        plansOnSale(),
        ctx.db.list<PassEvent>('passEvents', { where: { userId: user.id }, orderBy: 'at', desc: true, limit: 100 }),
      ]);
      res.json({ pass, plans, events });
    })
  );

  router.put(
    '/me/pass/pin',
    route(async (req, res) => {
      const user = currentUser(res);
      const { pin } = parse(pinSchema, req.body);
      if (!(await pinLimiter.take(user.id))) throw new HttpError(429, 'Too many PIN changes. Please try again in an hour.');
      await setPin(ctx, user.id, pin);
      res.json({ pass: await viewPass(ctx, user.id) });
    })
  );

  return router;
}
