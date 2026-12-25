import { Router, raw } from 'express';
import { categories } from '../../src/data/categories.ts';
import { programs as basePrograms } from '../../src/data/programs.ts';
import type {
  Batch,
  CategoryOverride,
  CertificateSettings,
  CourseModule,
  CourseSetup,
  FacultyProfile,
  PassEvent,
  PassPlan,
  ProgramOverride,
  Question,
  StoredEnquiry,
} from '../../src/types/platform.ts';
import {
  attachUser,
  createLinkToken,
  createUser,
  currentUser,
  endAllSessions,
  passwordLinkPath,
  requireRole,
  sendResetEmail,
  toPublicUser,
  updateUser,
  type UserDoc,
} from '../auth.ts';
import { HttpError, iso, newId, parse, route, type AppContext } from '../context.ts';
import type { Doc } from '../db.ts';
import {
  accountSchema,
  batchSchema,
  categorySchema,
  certificateSchema,
  computerSchema,
  correctionSchema,
  enquiryStatusSchema,
  enrolSchema,
  examKeySchema,
  facultySchema,
  moduleOrderSchema,
  moduleSchema,
  offlinePaymentSchema,
  passPlanSchema,
  pauseSchema,
  personSchema,
  programSchema,
  setupSchema,
  slugSchema,
  uploadSchema,
} from '../schemas.ts';
import { getAllCategories, getCatalog } from '../services/catalog.ts';
import {
  drawCertificate,
  getCertificateSettings,
  issueIfComplete,
  toCertificateView,
  type CertificateDoc,
} from '../services/certificates.ts';
import { enrolmentId, findGaps, getModules, getSetup, type EnrolmentDoc } from '../services/courses.ts';
import { giveExtraAttempt, studentAttempts, toAttemptSummary } from '../services/exams.ts';
import { IMAGE_LIMIT, saveImage } from '../services/images.ts';
import { resetComputer, toComputerView, type ComputerDoc } from '../services/lab.ts';
import { getPath } from '../services/learning.ts';
import type { EmailLogDoc } from '../services/mail.ts';
import {
  correctPass,
  endPassSession,
  listPlans,
  setPassPaused,
  startPassSession,
  viewPass,
  type PassDoc,
  type PassSessionDoc,
} from '../services/pass.ts';
import {
  recheckOrder,
  recordOfflinePayment,
  requireBatch,
  toOrderSummary,
  type OrderDoc,
} from '../services/payments.ts';
import { listBatches } from '../services/teaching.ts';
import { appendChunk, CHUNK_LIMIT, describeVideo, finishUpload, parseVideo, startUpload } from '../videos.ts';
import { emptyProfile } from './faculty.ts';

const newest = { orderBy: 'createdAt', desc: true };

export function adminRoutes(ctx: AppContext): Router {
  const router = Router();
  router.use(attachUser(ctx));
  const { db } = ctx;

  async function student(id: string): Promise<UserDoc> {
    const user = await db.get<UserDoc>('users', id);
    if (!user) throw new HttpError(404, 'Student not found.');
    return user;
  }

  // ---------- Pass desk: staff and admins ----------
  router.use('/desk', requireRole('staff', 'admin'));

  router.get(
    '/desk/search',
    route(async (req, res) => {
      const query = String(req.query.q || '').trim().toLowerCase();
      if (query.length < 3) throw new HttpError(400, 'Type at least 3 letters or numbers.');
      const digits = query.replace(/\D/g, '');
      const [users, passes] = await Promise.all([
        db.list<UserDoc>('users', { where: { role: 'student' } }),
        db.list<PassDoc>('passes'),
      ]);
      const cards = new Map(passes.map((pass) => [pass.id, pass.cardNo]));
      const found = users.filter((user) => {
        const card = (cards.get(user.id) || '').toLowerCase();
        return (
          user.fullName.toLowerCase().includes(query) ||
          user.email.includes(query) ||
          card.includes(query) ||
          (digits.length >= 4 && user.phone.replace(/\D/g, '').includes(digits))
        );
      });
      res.json({
        students: found
          .slice(0, 20)
          .map((user) => ({ ...toPublicUser(user), cardNo: cards.get(user.id) ?? null })),
      });
    })
  );

  router.get(
    '/desk/running',
    route(async (_req, res) => {
      const passes = (await db.list<PassDoc>('passes')).filter((pass) => pass.activeSessionId);
      const views = await Promise.all(passes.map((pass) => viewPass(ctx, pass.id)));
      res.json({ passes: views.filter((view) => view?.activeSession) });
    })
  );

  const passDetails = async (id: string) => {
    const user = await student(id);
    return {
      student: toPublicUser(user),
      pass: await viewPass(ctx, id),
      events: await db.list<PassEvent>('passEvents', { where: { userId: id }, orderBy: 'at', desc: true, limit: 50 }),
    };
  };

  router.get('/desk/students/:id', route(async (req, res) => res.json(await passDetails(String(req.params.id)))));

  router.post(
    '/desk/students/:id/start',
    route(async (req, res) => {
      const id = String(req.params.id);
      await startPassSession(ctx, id, currentUser(res));
      res.json(await passDetails(id));
    })
  );

  router.post(
    '/desk/students/:id/end',
    route(async (req, res) => {
      const id = String(req.params.id);
      await endPassSession(ctx, id, currentUser(res));
      res.json(await passDetails(id));
    })
  );

  // ---------- Everything below is for admins only ----------
  router.use(requireRole('admin'));

  router.post(
    '/passes/:id/pause',
    route(async (req, res) => {
      const id = String(req.params.id);
      const { paused, note } = parse(pauseSchema, req.body);
      await setPassPaused(ctx, id, paused, note, currentUser(res));
      res.json(await passDetails(id));
    })
  );

  router.post(
    '/passes/:id/correct',
    route(async (req, res) => {
      const id = String(req.params.id);
      const { minutes, note } = parse(correctionSchema, req.body);
      await correctPass(ctx, id, minutes, note, currentUser(res));
      res.json(await passDetails(id));
    })
  );

  // ---------- Pass plans and lab computers ----------
  router.get('/pass-plans', route(async (_req, res) => res.json({ plans: await listPlans(ctx) })));

  async function savePlan(id: string | null, body: unknown): Promise<PassPlan[]> {
    const existing = id ? await db.get<PassPlan>('passPlans', id) : null;
    if (id && !existing) throw new HttpError(404, 'Plan not found.');
    const plan: PassPlan = {
      ...parse(passPlanSchema, body),
      id: existing?.id ?? newId('pln'),
      createdAt: existing?.createdAt ?? iso(ctx.now()),
    };
    await db.set('passPlans', plan);
    return listPlans(ctx);
  }
  router.post('/pass-plans', route(async (req, res) => res.status(201).json({ plans: await savePlan(null, req.body) })));
  router.put('/pass-plans/:id', route(async (req, res) => res.json({ plans: await savePlan(String(req.params.id), req.body) })));
  router.delete(
    '/pass-plans/:id',
    route(async (req, res) => {
      // Passes already sold keep their own copy of the hours and dates.
      await db.remove('passPlans', String(req.params.id));
      res.json({ plans: await listPlans(ctx) });
    })
  );

  const computers = async () =>
    (await db.list<ComputerDoc>('labComputers')).map((item) => toComputerView(ctx, item)).sort((a, b) => a.name.localeCompare(b.name));

  router.get('/computers', route(async (_req, res) => res.json({ computers: await computers() })));
  router.post(
    '/computers',
    route(async (req, res) => {
      const { name } = parse(computerSchema, req.body);
      const setupCode = await resetComputer(ctx, {
        id: newId('pc'),
        name,
        setupCodeHash: '',
        setupExpiresAt: 0,
        tokenHash: '',
        seenAt: 0,
        session: null,
        createdAt: iso(ctx.now()),
      });
      res.status(201).json({ setupCode, computers: await computers() });
    })
  );
  router.post(
    '/computers/:id/reset',
    route(async (req, res) => {
      const computer = await db.get<ComputerDoc>('labComputers', String(req.params.id));
      if (!computer) throw new HttpError(404, 'Computer not found.');
      res.json({ setupCode: await resetComputer(ctx, computer), computers: await computers() });
    })
  );
  router.delete(
    '/computers/:id',
    route(async (req, res) => {
      await db.remove('labComputers', String(req.params.id));
      res.json({ computers: await computers() });
    })
  );

  /** Who used which computer and when. Offices that rent computers may have to show this register. */
  router.get(
    '/computer-log',
    route(async (_req, res) => {
      const [sessions, users, passes] = await Promise.all([
        db.list<PassSessionDoc>('passSessions', { orderBy: 'startedAt', desc: true, limit: 5000 }),
        db.list<UserDoc>('users'),
        db.list<PassDoc>('passes'),
      ]);
      const people = new Map(users.map((user) => [user.id, user]));
      const cards = new Map(passes.map((pass) => [pass.id, pass]));
      res.json({
        log: sessions.map((session) => ({
          name: people.get(session.userId)?.fullName ?? 'Unknown',
          phone: people.get(session.userId)?.phone ?? '',
          email: people.get(session.userId)?.email ?? '',
          cardNo: cards.get(session.userId)?.cardNo ?? '',
          purpose: cards.get(session.userId)?.details.purpose ?? '',
          computer: session.computerName || 'Started at the desk',
          startedAt: iso(session.startedAt),
          endedAt: session.endedAt === null ? '' : iso(session.endedAt),
          minutes: session.minutesUsed,
        })),
      });
    })
  );

  router.get(
    '/overview',
    route(async (_req, res) => {
      const [students, enquiries, orders, enrolments, certificates, passes] = await Promise.all([
        db.list<UserDoc>('users', { where: { role: 'student' } }),
        db.list<StoredEnquiry>('enquiries', { where: { status: 'new' } }),
        db.list<OrderDoc>('orders', { where: { status: 'paid' } }),
        db.list<EnrolmentDoc>('enrolments'),
        db.list<CertificateDoc>('certificates'),
        db.list<PassDoc>('passes'),
      ]);
      // Test payments are not income, so they are kept out of the total.
      const real = orders.filter((order) => order.mode !== 'test' && !order.needsRefund && !order.refunded);
      res.json({
        students: students.length,
        newEnquiries: enquiries.length,
        receivedPaise: real.reduce((sum, order) => sum + order.amountPaise, 0),
        testPayments: orders.filter((order) => order.mode === 'test').length,
        refundsNeeded: orders.filter((order) => order.needsRefund).length,
        onlineLearners: enrolments.filter((item) => item.mode === 'online').length,
        classroomLearners: enrolments.filter((item) => item.mode === 'classroom').length,
        certificates: certificates.filter((item) => !item.revoked).length,
        activePasses: passes.filter((pass) => !pass.paused && pass.expiresAt > ctx.now() && pass.balanceMinutes > 0).length,
        setup: {
          database: db.kind,
          dataMayBeErased: db.kind === 'local' && ctx.config.isProduction && !ctx.config.permanentDisk,
          payments: ctx.config.payments?.mode ?? 'off',
          webhook: Boolean(ctx.config.payments?.webhookSecret),
          google: Boolean(ctx.config.googleClientId),
          email: ctx.mail.enabled,
          emailProblem: ctx.config.mailProblem,
          siteUrl: ctx.config.siteUrl,
        },
      });
    })
  );

  // ---------- Enquiries ----------
  router.get(
    '/enquiries',
    route(async (_req, res) => {
      const enquiries = await db.list<StoredEnquiry>('enquiries', { orderBy: 'submittedAt', desc: true, limit: 1000 });
      res.json({ enquiries: enquiries.map(({ ipHash: _hidden, ...item }) => item) });
    })
  );

  router.patch(
    '/enquiries/:id',
    route(async (req, res) => {
      const { status } = parse(enquiryStatusSchema, req.body);
      const enquiry = await db.get<StoredEnquiry>('enquiries', String(req.params.id));
      if (!enquiry) throw new HttpError(404, 'Enquiry not found.');
      await db.set('enquiries', { ...enquiry, status } as StoredEnquiry);
      res.json({ ok: true });
    })
  );

  // ---------- Categories ----------
  const allCategories = () => getAllCategories(ctx);

  router.get('/categories', route(async (_req, res) => res.json({ categories: await allCategories() })));

  router.put(
    '/categories/:slug',
    route(async (req, res) => {
      const slug = parse(slugSchema, req.params.slug);
      const input = parse(categorySchema, req.body);
      const isNew = !categories.some((item) => item.slug === slug);
      if (req.query.create === '1' && (!isNew || (await db.get('categoryOverrides', slug)))) {
        throw new HttpError(409, 'A category with this name already exists.');
      }
      const others = (await allCategories()).filter((item) => item.slug !== slug && item.published);
      if (!input.published && others.length === 0) throw new HttpError(409, 'Keep at least one category on the website.');
      const inUse = (await getCatalog(ctx)).some((item) => item.categorySlug === slug && item.published);
      if (!input.published && inUse) throw new HttpError(409, 'Move or hide the courses of this category first.');
      const override: CategoryOverride = { id: slug, slug, isNew, ...input, updatedAt: iso(ctx.now()) };
      await db.set('categoryOverrides', override);
      res.json({ categories: await allCategories() });
    })
  );

  router.post(
    '/images',
    raw({ type: 'application/octet-stream', limit: IMAGE_LIMIT + 1024 }),
    route(async (req, res) => {
      if (!Buffer.isBuffer(req.body)) throw new HttpError(400, 'Please choose a picture.');
      res.status(201).json({ image: await saveImage(ctx, req.body, req.query.secret === '1') });
    })
  );

  // ---------- Courses ----------
  router.get('/programs', route(async (_req, res) => res.json({ programs: await getCatalog(ctx) })));

  router.put(
    '/programs/:slug',
    route(async (req, res) => {
      const slug = parse(slugSchema, req.params.slug);
      const input = parse(programSchema, req.body);
      if (!(await allCategories()).some((item) => item.slug === input.categorySlug)) throw new HttpError(400, 'Choose a category.');
      const isNew = !basePrograms.some((item) => item.slug === slug);
      if (req.query.create === '1' && (!isNew || (await db.get('programOverrides', slug)))) {
        throw new HttpError(409, 'A course with this web address already exists. Please change the title.');
      }
      const override: ProgramOverride = { id: slug, slug, isNew, ...input, updatedAt: iso(ctx.now()) };
      await db.set('programOverrides', override);
      res.json({ programs: await getCatalog(ctx) });
    })
  );

  // ---------- Course content ----------
  const requireProgram = async (slug: string) => {
    const program = (await getCatalog(ctx)).find((item) => item.slug === slug);
    if (!program) throw new HttpError(404, 'Course not found.');
    return program;
  };
  const content = async (slug: string) => {
    const [setup, modules] = await Promise.all([getSetup(ctx, slug), getModules(ctx, slug)]);
    return {
      setup,
      modules: modules.map((module) => ({
        ...module,
        chapters: module.chapters.map(({ source, ...chapter }) => ({ ...chapter, video: describeVideo(source) })),
      })),
      gaps: { online: findGaps(setup, modules, 'online'), classroom: findGaps(setup, modules, 'classroom') },
    };
  };
  /** Students keep a copy of their paper, and one Firestore record holds at most 1 MB. */
  const checkSize = (doc: Doc) => {
    if (Buffer.byteLength(JSON.stringify(doc)) > 800_000) throw new HttpError(400, 'This is too long. Please split it into two modules.');
  };
  type Draft = Omit<Question, 'id'> & { id?: string };
  const withIds = (questions: Draft[]): Question[] => questions.map((item) => ({ ...item, id: item.id ?? newId('q') }));

  router.get(
    '/courses/:slug/content',
    route(async (req, res) => {
      const slug = String(req.params.slug);
      await requireProgram(slug);
      res.json(await content(slug));
    })
  );

  router.put(
    '/courses/:slug/setup',
    route(async (req, res) => {
      const slug = String(req.params.slug);
      await requireProgram(slug);
      const input = parse(setupSchema, req.body);
      const setup: CourseSetup = {
        ...input,
        id: slug,
        finalExam: { ...input.finalExam, questions: withIds(input.finalExam.questions) },
        updatedAt: iso(ctx.now()),
      };
      const modules = await getModules(ctx, slug);
      for (const mode of ['online', 'classroom'] as const) {
        const [open, price] = mode === 'online' ? [setup.onlineOpen, setup.onlinePricePaise] : [setup.classroomOpen, setup.classroomPricePaise];
        if (!open) continue;
        // A course on sale must be possible to finish.
        const [gap] = findGaps(setup, modules, mode);
        if (gap) throw new HttpError(409, `The ${mode} course cannot open yet. ${gap}`);
        if (price < 100) throw new HttpError(409, `Set a price for the ${mode} course first.`);
      }
      checkSize(setup);
      await db.set('courseSetups', setup);
      res.json(await content(slug));
    })
  );

  async function saveModule(slug: string, id: string | null, body: unknown) {
    await requireProgram(slug);
    const input = parse(moduleSchema, body);
    const modules = await getModules(ctx, slug);
    const existing = modules.find((item) => item.id === id);
    if (id && !existing) throw new HttpError(404, 'Module not found.');
    const module: CourseModule = {
      ...input,
      id: existing?.id ?? newId('mod'),
      programSlug: slug,
      order: existing?.order ?? Math.max(0, ...modules.map((item) => item.order)) + 1,
      chapters: input.chapters.map(({ video, ...chapter }) => ({
        ...chapter,
        id: chapter.id ?? newId('chp'),
        source: parseVideo(ctx, video),
      })),
      activities: input.activities.map((activity) => ({ ...activity, id: activity.id ?? newId('act') })),
      quiz: { ...input.quiz, questions: withIds(input.quiz.questions) },
      exam: { ...input.exam, questions: withIds(input.exam.questions) },
      updatedAt: iso(ctx.now()),
    };
    checkSize(module);
    await requireStillComplete(slug, [...modules.filter((item) => item.id !== module.id), module]);
    await db.set('courseModules', module);
    return content(slug);
  }

  /** Stops an edit that would leave paying students with a module they cannot finish. */
  async function requireStillComplete(slug: string, modules: CourseModule[]) {
    const setup = await getSetup(ctx, slug);
    const [gap] = [
      ...(setup.onlineOpen ? findGaps(setup, modules, 'online') : []),
      ...(setup.classroomOpen ? findGaps(setup, modules, 'classroom') : []),
    ];
    if (gap) throw new HttpError(409, `This course is on sale. ${gap} Close joining first if you want to leave it unfinished.`);
  }

  router.post(
    '/courses/:slug/modules',
    route(async (req, res) => res.status(201).json(await saveModule(String(req.params.slug), null, req.body)))
  );
  router.put(
    '/courses/:slug/modules/:id',
    route(async (req, res) => {
      const { slug, id } = req.params as { slug: string; id: string };
      res.json(await saveModule(slug, id, req.body));
    })
  );
  router.put(
    '/courses/:slug/module-order',
    route(async (req, res) => {
      const slug = String(req.params.slug);
      const { ids } = parse(moduleOrderSchema, req.body);
      const modules = await getModules(ctx, slug);
      if (ids.length !== modules.length || modules.some((item) => !ids.includes(item.id))) {
        throw new HttpError(409, 'The modules changed in another window. Please reload the page.');
      }
      await db.tx(async (tx) => {
        for (const module of modules) tx.set('courseModules', { ...module, order: ids.indexOf(module.id) + 1 });
      });
      res.json(await content(slug));
    })
  );
  router.delete(
    '/courses/:slug/modules/:id',
    route(async (req, res) => {
      const { slug, id } = req.params as { slug: string; id: string };
      const modules = await getModules(ctx, slug);
      if (!modules.some((item) => item.id === id)) throw new HttpError(404, 'Module not found.');
      await requireStillComplete(slug, modules.filter((item) => item.id !== id));
      await db.remove('courseModules', id);
      res.json(await content(slug));
    })
  );

  router.post(
    '/uploads',
    route(async (req, res) => {
      parse(uploadSchema, req.body);
      if (db.kind === 'firestore' && !ctx.config.permanentDisk) {
        throw new HttpError(409, 'This server cannot keep video files. Use an unlisted YouTube or a Vimeo link.');
      }
      res.status(201).json({ uploadId: startUpload(ctx), chunkSize: CHUNK_LIMIT });
    })
  );
  router.put(
    '/uploads/:id',
    raw({ type: 'application/octet-stream', limit: CHUNK_LIMIT }),
    route(async (req, res) => {
      if (!Buffer.isBuffer(req.body)) throw new HttpError(400, 'No video data received.');
      res.json({ received: appendChunk(ctx, String(req.params.id), Number(req.query.offset), req.body) });
    })
  );
  router.post(
    '/uploads/:id/finish',
    route(async (req, res) => {
      const { size } = parse(uploadSchema, req.body);
      res.json({ fileId: finishUpload(ctx, String(req.params.id), size) });
    })
  );

  // ---------- Batches ----------
  router.get('/batches', route(async (_req, res) => res.json({ batches: await listBatches(ctx) })));

  async function saveBatch(id: string | null, body: unknown) {
    const input = parse(batchSchema, body);
    const existing = id ? await db.get<Batch>('batches', id) : null;
    if (id && !existing) throw new HttpError(404, 'Batch not found.');
    await requireProgram(input.programSlug);
    if (existing && existing.programSlug !== input.programSlug) {
      const students = await db.list<EnrolmentDoc>('enrolments', { where: { batchId: existing.id } });
      if (students.length > 0) throw new HttpError(409, 'This batch already has students, so its course cannot change.');
    }
    if (input.facultyId && (await db.get<UserDoc>('users', input.facultyId))?.role !== 'faculty') {
      throw new HttpError(400, 'Choose a faculty member for this batch.');
    }
    const batch: Batch = { ...input, id: existing?.id ?? newId('bat'), createdAt: existing?.createdAt ?? iso(ctx.now()) };
    await db.set('batches', batch);
    return listBatches(ctx);
  }
  router.post('/batches', route(async (req, res) => res.status(201).json({ batches: await saveBatch(null, req.body) })));
  router.put('/batches/:id', route(async (req, res) => res.json({ batches: await saveBatch(String(req.params.id), req.body) })));

  // ---------- Certificates ----------
  router.get(
    '/certificates',
    route(async (_req, res) => {
      const list = await db.list<CertificateDoc>('certificates', { orderBy: 'issuedAt', desc: true, limit: 1000 });
      res.json({ settings: await getCertificateSettings(ctx), certificates: list.map(toCertificateView) });
    })
  );
  router.put(
    '/certificates/settings',
    route(async (req, res) => {
      const settings: CertificateSettings = { id: 'certificate', ...parse(certificateSchema, req.body) };
      await db.set('settings', settings);
      res.json({ settings });
    })
  );
  router.get(
    '/certificates/sample.pdf',
    route(async (_req, res) => {
      const pdf = await drawCertificate(ctx, {
        id: 'SSR-SAMPLE-ONLY',
        userId: '',
        programSlug: '',
        studentName: 'Student Name',
        courseTitle: 'Course Title',
        mode: 'online',
        percent: 86,
        issuedAt: iso(ctx.now()),
        revoked: false,
      });
      res.setHeader('Cache-Control', 'private, no-store');
      res.type('application/pdf').send(pdf);
    })
  );
  router.post(
    '/certificates/:id/:action(revoke|restore)',
    route(async (req, res) => {
      const { id, action } = req.params as { id: string; action: string };
      const doc = await db.get<CertificateDoc>('certificates', id);
      if (!doc) throw new HttpError(404, 'Certificate not found.');
      await db.set('certificates', { ...doc, revoked: action === 'revoke' });
      res.json({ ok: true });
    })
  );

  // ---------- Emails ----------
  router.get(
    '/emails',
    route(async (_req, res) => {
      res.json({ emails: await db.list<EmailLogDoc>('emails', { orderBy: 'at', desc: true, limit: 50 }) });
    })
  );
  router.post(
    '/emails/test',
    route(async (_req, res) => {
      const user = currentUser(res);
      if (!ctx.mail.enabled) throw new HttpError(409, ctx.config.mailProblem || 'Email is not connected yet.');
      const sent = await ctx.mail.send({
        to: user.email,
        kind: 'Test',
        subject: 'Test email from SSR Tech Hub',
        heading: 'Email is working',
        lines: ['Password links, receipts, SSR Pass cards and certificates can now reach your students.'],
      });
      if (!sent) throw new HttpError(502, 'The email was refused. The reason is in the list below.');
      res.json({ to: user.email });
    })
  );

  // ---------- Payments ----------
  router.get(
    '/orders',
    route(async (_req, res) => {
      const [orders, users] = await Promise.all([
        db.list<OrderDoc>('orders', { ...newest, limit: 1000 }),
        db.list<UserDoc>('users'),
      ]);
      const byId = new Map(users.map((user) => [user.id, user]));
      res.json({
        orders: orders.map((order) => ({
          ...toOrderSummary(order),
          mode: order.mode,
          note: order.note,
          recordedBy: order.recordedBy,
          studentName: byId.get(order.userId)?.fullName ?? 'Unknown',
          studentEmail: byId.get(order.userId)?.email ?? '',
        })),
      });
    })
  );
  router.post(
    '/orders/:id/check',
    route(async (req, res) => {
      const order = await db.get<OrderDoc>('orders', String(req.params.id));
      if (!order) throw new HttpError(404, 'Order not found.');
      res.json({ status: await recheckOrder(ctx, order) });
    })
  );
  router.post(
    '/orders/:id/refunded',
    route(async (req, res) => {
      const order = await db.get<OrderDoc>('orders', String(req.params.id));
      if (order?.status !== 'paid' || order.refunded) throw new HttpError(409, 'This order cannot be marked as refunded.');
      const note = `${order.note} Refund marked by ${currentUser(res).fullName}.`.trim();
      await db.set('orders', { ...order, needsRefund: false, refunded: true, note } as OrderDoc);
      res.json({ ok: true });
    })
  );

  // ---------- Students and team ----------
  router.get(
    '/students',
    route(async (_req, res) => {
      const users = await db.list<UserDoc>('users', { ...newest, limit: 2000 });
      res.json({ students: users.map((user) => ({ ...toPublicUser(user), disabled: user.disabled, lastLoginAt: user.lastLoginAt })) });
    })
  );

  const studentDetails = async (id: string) => {
    const user = await student(id);
    const [enrolments, orders, attempts, pass, profile] = await Promise.all([
      db.list<EnrolmentDoc>('enrolments', { where: { userId: id }, orderBy: 'createdAt' }),
      db.list<OrderDoc>('orders', { where: { userId: id }, ...newest }),
      studentAttempts(ctx, id),
      viewPass(ctx, id),
      user.role === 'faculty' ? db.get<FacultyProfile>('facultyProfiles', id) : null,
    ]);
    return {
      student: { ...toPublicUser(user), disabled: user.disabled, lastLoginAt: user.lastLoginAt },
      courses: await Promise.all(
        enrolments.map(async (item) => ({ batchId: item.batchId, path: await getPath(ctx, user, item.programSlug) }))
      ),
      orders: orders.map(toOrderSummary),
      attempts: attempts.map(toAttemptSummary),
      pass,
      profile: user.role === 'faculty' ? (profile ?? emptyProfile(id)) : null,
    };
  };

  /** Adds a person and gives them a link to choose their own password. */
  router.post(
    '/people',
    route(async (req, res) => {
      const input = parse(personSchema, req.body);
      const user = await createUser(ctx, input);
      const token = await createLinkToken(ctx, user.id, 'invite', ctx.mail.enabled);
      const path = passwordLinkPath(token);
      const emailed = await ctx.mail.send({
        to: user.email,
        kind: 'Invitation',
        subject: 'Your SSR Tech Hub account',
        heading: `Welcome to SSR Tech Hub, ${user.fullName}`,
        lines: [`${currentUser(res).fullName} from SSR Technologies created an account for you.`, `Your login email is ${user.email}.`],
        button: { label: 'Choose my password', path },
        note: 'The link works once, for 7 days.',
      });
      res.status(201).json({ id: user.id, emailed, path: emailed ? '' : path });
    })
  );

  router.get('/students/:id', route(async (req, res) => res.json(await studentDetails(String(req.params.id)))));

  router.patch(
    '/students/:id',
    route(async (req, res) => {
      const id = String(req.params.id);
      const input = parse(accountSchema, req.body);
      if (id === currentUser(res).id) throw new HttpError(400, 'You cannot change your own access.');
      await student(id);
      await updateUser(ctx, id, input);
      // New access rules apply at once, because old sessions are closed.
      await endAllSessions(ctx, id);
      res.json(await studentDetails(id));
    })
  );

  // Adds a course, or changes the study mode and batch of a course already joined.
  router.post(
    '/students/:id/enrolments',
    route(async (req, res) => {
      const user = await student(String(req.params.id));
      const { programSlug, mode, batchId } = parse(enrolSchema, req.body);
      await requireProgram(programSlug);
      if (batchId) await requireBatch(ctx, batchId, programSlug);
      const id = enrolmentId(user.id, programSlug);
      await db.tx(async (tx) => {
        const existing = await tx.get<EnrolmentDoc>('enrolments', id);
        tx.set<EnrolmentDoc>('enrolments', {
          id,
          userId: user.id,
          programSlug,
          mode,
          batchId: mode === 'classroom' ? batchId : '',
          certificateNo: existing?.certificateNo ?? '',
          createdAt: existing?.createdAt ?? iso(ctx.now()),
          addedBy: existing?.addedBy ?? currentUser(res).fullName,
        });
      });
      res.json(await studentDetails(user.id));
    })
  );
  router.delete(
    '/students/:id/enrolments/:slug',
    route(async (req, res) => {
      const { id, slug } = req.params as { id: string; slug: string };
      const enrolment = await db.get<EnrolmentDoc>('enrolments', enrolmentId(id, slug));
      if (enrolment?.certificateNo) throw new HttpError(409, 'This student already has the certificate, so the course stays.');
      await db.remove('enrolments', enrolmentId(id, slug));
      res.json(await studentDetails(id));
    })
  );
  router.post(
    '/students/:id/courses/:slug/extra-attempt',
    route(async (req, res) => {
      const { id, slug } = req.params as { id: string; slug: string };
      await giveExtraAttempt(ctx, id, slug, parse(examKeySchema, req.body).examKey);
      res.json(await studentDetails(id));
    })
  );
  // Used when a name was corrected, or when the last step was finished while nobody was logged in.
  router.post(
    '/students/:id/courses/:slug/certificate',
    route(async (req, res) => {
      const { id, slug } = req.params as { id: string; slug: string };
      const user = await student(id);
      const path = await issueIfComplete(ctx, user, slug);
      if (!path.certificateNo) throw new HttpError(409, 'This student has not finished the course yet.');
      const doc = await db.get<CertificateDoc>('certificates', path.certificateNo);
      if (doc) await db.set('certificates', { ...doc, studentName: user.fullName });
      res.json(await studentDetails(id));
    })
  );

  router.put(
    '/faculty/:id',
    route(async (req, res) => {
      const user = await student(String(req.params.id));
      if (user.role !== 'faculty') throw new HttpError(409, 'This person is not a faculty member.');
      const profile: FacultyProfile = { id: user.id, ...parse(facultySchema, req.body) };
      await db.set('facultyProfiles', profile);
      res.json(await studentDetails(user.id));
    })
  );

  router.post(
    '/students/:id/payments',
    route(async (req, res) => {
      const user = await student(String(req.params.id));
      await recordOfflinePayment(ctx, currentUser(res), user, parse(offlinePaymentSchema, req.body));
      res.json(await studentDetails(user.id));
    })
  );

  router.post(
    '/students/:id/reset-link',
    route(async (req, res) => {
      const user = await student(String(req.params.id));
      if (user.role === 'admin' && user.id !== currentUser(res).id) {
        throw new HttpError(403, "You cannot reset another admin's password.");
      }
      const token = await createLinkToken(ctx, user.id, 'reset', false);
      res.json({ path: passwordLinkPath(token) });
    })
  );
  router.post(
    '/students/:id/email-reset',
    route(async (req, res) => {
      const user = await student(String(req.params.id));
      if (!ctx.mail.enabled) throw new HttpError(409, 'Email is not connected yet.');
      if (!(await sendResetEmail(ctx, user))) throw new HttpError(502, 'The email could not be sent.');
      res.json({ ok: true });
    })
  );

  return router;
}
