import type {
  ActivityStatus,
  Assessment,
  Batch,
  Chapter,
  CourseModule,
  CourseSetup,
  ExamOpening,
  LearningPath,
  Motivation,
  NextStep,
  PathExam,
  PathModule,
  QuizResult,
} from '../../src/types/platform.ts';
import type { UserDoc } from '../auth.ts';
import { HttpError, iso, type AppContext } from '../context.ts';
import type { Doc } from '../db.ts';
import { getCatalog } from './catalog.ts';
import { enrolmentId, getModules, getSetup, hasNotes, toPublicBatch, type EnrolmentDoc } from './courses.ts';
import {
  FINAL_EXAM,
  percentOf,
  hasPassed,
  questionsPerPaper,
  startAttempt,
  studentAttempts,
  type AttemptDoc,
  type ExamSlotDoc,
} from './exams.ts';
import { indiaDay } from './pass.ts';

interface Watched {
  /** One bit for each 5 seconds of video, as hex text. */
  bits: string;
  percent: number;
  done: boolean;
}

export interface ProgressDoc extends Doc {
  userId: string;
  programSlug: string;
  watched: Record<string, Watched>;
  /** Last time a piece of video was reported, and seconds of video that may still be reported. */
  watchedAt: number;
  credit: number;
  quizzes: Record<string, { best: number; passed: boolean }>;
  activities: Record<string, { answer: string; status: ActivityStatus; feedback: string; at: string; reviewedBy: string }>;
}

/** Days on which a person learned something. */
interface DaysDoc extends Doc {
  days: string[];
}

export interface OpeningDoc extends Doc {
  batchId: string;
  examKey: string;
  code: string;
  closesAt: number;
  openedByName: string;
}

const STEP = 5;
/** Enough to allow for a short credits screen at the end. */
const WATCHED_ENOUGH = 0.9;
const FIRST_CREDIT = 30;
/** Reports wait on the phone while the internet is off, so up to 10 minutes can arrive together. */
const MOST_CREDIT = 600;
const STEADY_GAP = 20;

const emptyProgress = (userId: string, programSlug: string): ProgressDoc => ({
  id: enrolmentId(userId, programSlug),
  userId,
  programSlug,
  watched: {},
  watchedAt: 0,
  credit: FIRST_CREDIT,
  quizzes: {},
  activities: {},
});

export async function getProgress(ctx: AppContext, userId: string, slug: string): Promise<ProgressDoc> {
  return (await ctx.db.get<ProgressDoc>('progress', enrolmentId(userId, slug))) ?? emptyProgress(userId, slug);
}

export async function requireEnrolment(ctx: AppContext, userId: string, slug: string): Promise<EnrolmentDoc> {
  const enrolment = await ctx.db.get<EnrolmentDoc>('enrolments', enrolmentId(userId, slug));
  if (!enrolment) throw new HttpError(403, 'Join this course to open its lessons.');
  return enrolment;
}

export const openingId = (batchId: string, examKey: string) => `${batchId}__${examKey}`;

// ---------- The path: what is done, what is open, what comes next ----------

interface PathInput {
  enrolment: EnrolmentDoc;
  title: string;
  image?: string;
  setup: CourseSetup;
  modules: CourseModule[];
  progress: ProgressDoc;
  attempts: AttemptDoc[];
  slots: ExamSlotDoc[];
  openings: OpeningDoc[];
  batch: Batch | null;
  now: number;
}

function buildExam(input: PathInput, key: string, title: string, paper: Assessment, blocked: string): PathExam | null {
  if (paper.questions.length === 0) return null;
  const mine = input.attempts.filter((attempt) => attempt.examKey === key);
  const slot = input.slots.find((item) => item.examKey === key);
  const finished = mine.filter((attempt) => attempt.submittedAt !== null);
  const attemptsUsed = slot?.used ?? 0;
  const attemptsLeft = Math.max(0, paper.maxAttempts + (slot?.extra ?? 0) - attemptsUsed);
  const classroom = input.enrolment.mode === 'classroom';
  const opening = input.openings.find((item) => item.examKey === key && item.closesAt > input.now);

  let state: PathExam['state'] = 'open';
  let reason = '';
  if (finished.some(hasPassed)) state = 'passed';
  else if (slot?.activeAttemptId) state = 'open';
  else if (blocked) {
    state = 'locked';
    reason = blocked;
  } else if (attemptsLeft === 0) {
    state = 'used_up';
    reason = 'All attempts are used. Ask your instructor or the SSR Technologies team for one more.';
  } else if (classroom && !opening) {
    state = 'waiting';
    reason = input.enrolment.batchId
      ? 'Your instructor will open this exam in class.'
      : 'The SSR Technologies team will add you to a batch first.';
  }
  return {
    key,
    title,
    state,
    reason,
    needsCode: classroom && !slot?.activeAttemptId,
    durationMinutes: paper.durationMinutes,
    questionCount: questionsPerPaper(paper),
    passPercent: paper.passPercent,
    negativeMarks: paper.negativeMarks,
    attemptsUsed,
    attemptsLeft,
    activeAttemptId: slot?.activeAttemptId ?? null,
    bestPercent: finished.length > 0 ? Math.max(...finished.map(percentOf)) : null,
  };
}

function firstGap(module: PathModule): string {
  const chapter = module.chapters.find((item) => !item.done);
  if (chapter) return `Watch "${chapter.title}" first.`;
  if (module.quiz && !module.quiz.passed) return 'Pass the quiz first.';
  const activity = module.activities.find((item) => item.status === 'todo' || item.status === 'redo');
  return activity ? `Finish the activity "${activity.title}" first.` : '';
}

export function buildPath(input: PathInput): Omit<LearningPath, 'batch'> {
  const { enrolment, progress } = input;
  const online = enrolment.mode === 'online';
  let earlierDone = true;
  let previousTitle = '';

  const modules = input.modules.map((module): PathModule => {
    const unlocked = earlierDone;
    const view: PathModule = {
      id: module.id,
      title: module.title,
      summary: module.summary,
      state: unlocked ? 'open' : 'locked',
      // Classroom students learn from their instructor, so no videos are listed for them.
      chapters: online
        ? module.chapters.map((chapter, index, all) => {
            const seen = progress.watched[chapter.id];
            const before = all.slice(0, index).every((item) => progress.watched[item.id]?.done);
            return {
              id: chapter.id,
              title: chapter.title,
              summary: chapter.summary,
              seconds: chapter.seconds,
              percent: seen?.percent ?? 0,
              done: seen?.done ?? false,
              open: unlocked && before,
            };
          })
        : [],
      hasNotes: hasNotes(module),
      notesReady: false,
      quiz: null,
      activities: [],
      exam: null,
    };
    const chaptersDone = view.chapters.every((chapter) => chapter.done);
    const practiceOpen = unlocked && chaptersDone;
    view.notesReady = view.hasNotes && practiceOpen;
    if (module.quiz.questions.length > 0) {
      const best = progress.quizzes[module.id];
      view.quiz = {
        questions: module.quiz.questions.length,
        open: practiceOpen,
        passed: best?.passed ?? false,
        best: best?.best ?? null,
        passPercent: module.quiz.passPercent,
      };
    }
    view.activities = module.activities.map((activity) => {
      const saved = progress.activities[activity.id];
      return {
        ...activity,
        open: practiceOpen,
        status: saved?.status ?? 'todo',
        answer: saved?.answer ?? '',
        feedback: saved?.feedback ?? '',
      };
    });

    // In the classroom, quizzes and activities are extra practice and never block the exam.
    const blocked = !unlocked ? `Finish "${previousTitle}" first.` : online ? firstGap(view) : '';
    view.exam = buildExam(input, module.id, `${module.title}: module exam`, module.exam, blocked);
    // A passed exam keeps the module done, even if the admin adds new chapters later.
    const done = view.exam ? view.exam.state === 'passed' : unlocked && (!online || firstGap(view) === '');
    if (done) view.state = 'done';
    earlierDone = done;
    if (!done && unlocked) previousTitle = module.title;
    return view;
  });

  const allModulesDone = modules.length > 0 && modules.every((module) => module.state === 'done');
  // The certificate stands for finished work, so work sent back by an instructor must be redone.
  const redo = modules.flatMap((module) => module.activities).find((activity) => activity.status === 'redo');
  const finalBlocked = !allModulesDone
    ? 'Finish all modules first.'
    : online && redo
      ? `Redo the activity "${redo.title}" first.`
      : '';
  const finalExam = buildExam(input, FINAL_EXAM, `${input.title}: final exam`, input.setup.finalExam, finalBlocked);
  const completed = allModulesDone && finalExam?.state === 'passed';

  const path = {
    slug: enrolment.programSlug,
    title: input.title,
    image: input.image,
    mode: enrolment.mode,
    percent: completed ? 100 : percentDone(modules, online),
    modules,
    finalExam,
    completed,
    certificateNo: enrolment.certificateNo || null,
  };
  return { ...path, next: nextStep(path) };
}

function percentDone(modules: PathModule[], online: boolean): number {
  let total = 1; // the final exam
  let done = 0;
  for (const module of modules) {
    const steps = online
      ? [
          ...module.chapters.map((chapter) => chapter.percent / 100),
          ...(module.quiz ? [module.quiz.passed ? 1 : 0] : []),
          ...module.activities.map((item) => (item.status === 'todo' || item.status === 'redo' ? 0 : 1)),
          ...(module.exam ? [module.exam.state === 'passed' ? 1 : 0] : []),
        ]
      : [module.state === 'done' ? 1 : 0];
    total += steps.length;
    done += module.state === 'done' ? steps.length : steps.reduce((sum, step) => sum + step, 0);
  }
  // 100% is kept for a finished course.
  return Math.min(99, Math.floor((done / total) * 100));
}

function examStep(slug: string, exam: PathExam): NextStep {
  const href = `/learn/${slug}/exam/${exam.key}`;
  if (exam.activeAttemptId) {
    return { title: exam.title, detail: 'Your exam is running.', label: 'Continue exam', href: `/exams/attempt/${exam.activeAttemptId}` };
  }
  if (exam.state === 'open') {
    const detail = `${exam.questionCount} questions, ${exam.durationMinutes} minutes`;
    return { title: exam.title, detail, label: 'Open exam', href };
  }
  return { title: exam.title, detail: exam.reason, label: '', href: '' };
}

function nextStep(path: Omit<LearningPath, 'batch' | 'next'>): NextStep {
  const base = `/learn/${path.slug}`;
  if (path.completed) {
    return {
      title: 'Course complete',
      detail: 'Well done. Your certificate is ready.',
      label: 'Open certificate',
      href: path.certificateNo ? `/certificates/${path.certificateNo}` : base,
    };
  }
  const module = path.modules.find((item) => item.state === 'open');
  if (!module) {
    if (path.finalExam) return examStep(path.slug, path.finalExam);
    return { title: 'Lessons are being added', detail: 'We will show your next step here.', label: '', href: '' };
  }
  const chapter = module.chapters.find((item) => !item.done);
  if (chapter) {
    const minutes = Math.max(1, Math.round((chapter.seconds * (100 - chapter.percent)) / 6000));
    return {
      title: chapter.title,
      detail: `${module.title} · about ${minutes} min`,
      label: chapter.percent > 0 ? 'Continue video' : 'Watch video',
      href: `${base}/chapter/${chapter.id}`,
    };
  }
  if (path.mode === 'online') {
    if (module.quiz && !module.quiz.passed) {
      const count = module.quiz.questions;
      return { title: `Quiz: ${module.title}`, detail: `${count} quick questions`, label: 'Take the quiz', href: `${base}/quiz/${module.id}` };
    }
    const activity = module.activities.find((item) => item.status === 'todo' || item.status === 'redo');
    if (activity) return { title: activity.title, detail: `Activity in ${module.title}`, label: 'Open activity', href: `${base}#${activity.id}` };
  }
  return module.exam
    ? examStep(path.slug, module.exam)
    : { title: module.title, detail: 'Your instructor will guide you.', label: '', href: '' };
}

export async function getPath(ctx: AppContext, user: Pick<UserDoc, 'id'>, slug: string): Promise<LearningPath> {
  const enrolment = await requireEnrolment(ctx, user.id, slug);
  const [catalog, setup, modules, progress, attempts, slots, openings, batch] = await Promise.all([
    getCatalog(ctx),
    getSetup(ctx, slug),
    getModules(ctx, slug),
    getProgress(ctx, user.id, slug),
    studentAttempts(ctx, user.id, slug),
    ctx.db.list<ExamSlotDoc>('examSlots', { where: { userId: user.id, programSlug: slug } }),
    enrolment.batchId ? ctx.db.list<OpeningDoc>('examOpenings', { where: { batchId: enrolment.batchId } }) : [],
    enrolment.batchId ? ctx.db.get<Batch>('batches', enrolment.batchId) : null,
  ]);
  const program = catalog.find((item) => item.slug === slug);
  const path = buildPath({
    enrolment,
    title: program?.title ?? slug,
    image: program?.image,
    setup,
    modules,
    progress,
    attempts,
    slots,
    openings,
    batch,
    now: ctx.now(),
  });
  return { ...path, batch: batch ? await toPublicBatch(ctx, batch) : null };
}

// ---------- Watching videos ----------

function readBits(hex: string, count: number): Uint8Array {
  const bits = new Uint8Array(count);
  for (let index = 0; index < count; index += 1) {
    const digit = Number.parseInt(hex[Math.floor(index / 4)] ?? '0', 16);
    bits[index] = (digit >> (index % 4)) & 1;
  }
  return bits;
}

function writeBits(bits: Uint8Array): string {
  let hex = '';
  for (let start = 0; start < bits.length; start += 4) {
    let digit = 0;
    for (let offset = 0; offset < 4; offset += 1) digit |= (bits[start + offset] ?? 0) << offset;
    hex += digit.toString(16);
  }
  return hex;
}

export function findChapter(modules: CourseModule[], chapterId: string): { module: CourseModule; chapter: Chapter } {
  for (const module of modules) {
    const chapter = module.chapters.find((item) => item.id === chapterId);
    if (chapter) return { module, chapter };
  }
  throw new HttpError(404, 'This lesson was not found.');
}

export async function requireOpenChapter(ctx: AppContext, user: UserDoc, slug: string, chapterId: string): Promise<Chapter> {
  const path = await getPath(ctx, user, slug);
  const { chapter } = findChapter(await getModules(ctx, slug), chapterId);
  const view = path.modules.flatMap((module) => module.chapters).find((item) => item.id === chapterId);
  if (path.mode !== 'online') throw new HttpError(403, 'Videos are part of the online course.');
  if (!view?.open && !view?.done) throw new HttpError(403, 'Finish the earlier lessons to open this one.');
  return chapter;
}

/**
 * Records a piece of video that was really played. Skipping ahead leaves gaps. Reports together can
 * never cover more video than the time that passed allows, so a video cannot be finished unwatched.
 */
/** Second where the first part that was not watched begins. A finished lesson starts from the beginning. */
export function firstMissed(watched: Watched | undefined, seconds: number): number {
  if (!watched || watched.done) return 0;
  const index = readBits(watched.bits, Math.max(1, Math.ceil(seconds / STEP))).indexOf(0);
  return Math.max(0, index) * STEP;
}

export async function recordWatching(
  ctx: AppContext,
  user: UserDoc,
  slug: string,
  chapterId: string,
  piece: { from: number; to: number }
): Promise<{ percent: number; done: boolean; justFinished: boolean; resumeAt: number }> {
  const chapter = await requireOpenChapter(ctx, user, slug, chapterId);
  const id = enrolmentId(user.id, slug);
  const result = await ctx.db.tx(async (tx) => {
    const progress = (await tx.get<ProgressDoc>('progress', id)) ?? emptyProgress(user.id, slug);
    const now = ctx.now();
    const gap = progress.watchedAt > 0 ? (now - progress.watchedAt) / 1000 : 0;
    // Players run at up to double speed.
    const credit = Math.min(MOST_CREDIT, progress.credit + gap * 2);
    const from = Math.max(0, piece.from);
    const to = Math.max(from, Math.min(chapter.seconds, piece.to, from + credit));
    const count = Math.max(1, Math.ceil(chapter.seconds / STEP));
    const before = progress.watched[chapterId];
    const bits = readBits(before?.bits ?? '', count);
    for (let index = Math.floor(from / STEP); index < count && index * STEP < to; index += 1) {
      const start = index * STEP;
      const length = Math.min(STEP, chapter.seconds - start);
      const covered = Math.min(to, start + length) - Math.max(from, start);
      if (covered >= length / 2) bits[index] = 1;
    }
    const seen = bits.reduce((sum, bit) => sum + bit, 0) / count;
    const done = (before?.done ?? false) || seen >= WATCHED_ENOUGH;
    const next: Watched = {
      bits: writeBits(bits),
      percent: done ? 100 : Math.floor(seen * 100),
      done,
    };
    tx.set('progress', {
      ...progress,
      watchedAt: now,
      // While reports arrive steadily, unused time is not saved up for skipping the next video.
      credit: gap >= 1 && gap <= STEADY_GAP ? Math.min(FIRST_CREDIT, credit - (to - from)) : credit - (to - from),
      watched: { ...progress.watched, [chapterId]: next },
    });
    return { percent: next.percent, done, justFinished: done && !before?.done, resumeAt: firstMissed(next, chapter.seconds) };
  });
  if (result.justFinished) await markActiveDay(ctx, user.id);
  return result;
}

// ---------- Quizzes and activities ----------

async function openModule(ctx: AppContext, user: UserDoc, slug: string, moduleId: string) {
  const [path, modules] = await Promise.all([getPath(ctx, user, slug), getModules(ctx, slug)]);
  const module = modules.find((item) => item.id === moduleId);
  const view = path.modules.find((item) => item.id === moduleId);
  if (!module || !view) throw new HttpError(404, 'This module was not found.');
  return { module, view, path };
}

export async function getNotes(ctx: AppContext, user: UserDoc, slug: string, moduleId: string) {
  const { module, view } = await openModule(ctx, user, slug, moduleId);
  if (!view.notesReady) throw new HttpError(403, 'Notes open after you finish the videos of this module.');
  return { title: module.title, notes: module.notes };
}

export async function getQuiz(ctx: AppContext, user: UserDoc, slug: string, moduleId: string) {
  const { module, view } = await openModule(ctx, user, slug, moduleId);
  if (!view.quiz?.open) throw new HttpError(403, 'The quiz opens after you finish the videos of this module.');
  return {
    title: module.title,
    passPercent: module.quiz.passPercent,
    questions: module.quiz.questions.map(({ id, text, options }) => ({ id, text, options })),
  };
}

export async function answerQuiz(
  ctx: AppContext,
  user: UserDoc,
  slug: string,
  moduleId: string,
  answers: Record<string, number>
): Promise<QuizResult> {
  const { module, view } = await openModule(ctx, user, slug, moduleId);
  if (!view.quiz?.open) throw new HttpError(403, 'The quiz opens after you finish the videos of this module.');
  const { questions, passPercent } = module.quiz;
  const review = questions.map((question) => ({
    id: question.id,
    correct: answers[question.id] === question.correctIndex,
    correctIndex: question.correctIndex,
    explanation: question.explanation,
  }));
  const percent = Math.round((review.filter((item) => item.correct).length / questions.length) * 100);
  const passed = percent >= passPercent;
  const id = enrolmentId(user.id, slug);
  await ctx.db.tx(async (tx) => {
    const progress = (await tx.get<ProgressDoc>('progress', id)) ?? emptyProgress(user.id, slug);
    const before = progress.quizzes[moduleId];
    const best = { best: Math.max(before?.best ?? 0, percent), passed: (before?.passed ?? false) || passed };
    tx.set('progress', { ...progress, quizzes: { ...progress.quizzes, [moduleId]: best } });
  });
  if (passed) await markActiveDay(ctx, user.id);
  return { percent, passed, passPercent, review };
}

export async function submitActivity(
  ctx: AppContext,
  user: UserDoc,
  slug: string,
  activityId: string,
  answer: string
): Promise<void> {
  const path = await getPath(ctx, user, slug);
  const activity = path.modules.flatMap((module) => module.activities).find((item) => item.id === activityId);
  if (!activity) throw new HttpError(404, 'This activity was not found.');
  if (!activity.open) throw new HttpError(403, 'This activity opens after you finish the videos of this module.');
  if (activity.status === 'approved') throw new HttpError(409, 'This activity is already approved.');
  if (activity.answerType === 'link' && !/^https:\/\/\S+\.\S+$/.test(answer)) {
    throw new HttpError(400, 'Paste a full link that starts with https://', { answer: 'Paste a full link that starts with https://' });
  }
  await setActivity(ctx, user.id, slug, activityId, { answer, status: 'submitted', feedback: '', reviewedBy: '' });
  await markActiveDay(ctx, user.id);
}

export async function reviewActivity(
  ctx: AppContext,
  userId: string,
  slug: string,
  activityId: string,
  review: { status: 'approved' | 'redo'; feedback: string },
  reviewer: UserDoc
): Promise<void> {
  const saved = (await getProgress(ctx, userId, slug)).activities[activityId];
  if (!saved) throw new HttpError(404, 'This work was not found.');
  await setActivity(ctx, userId, slug, activityId, { answer: saved.answer, ...review, reviewedBy: reviewer.fullName });
}

async function setActivity(
  ctx: AppContext,
  userId: string,
  slug: string,
  activityId: string,
  value: { answer: string; status: ActivityStatus; feedback: string; reviewedBy: string }
): Promise<void> {
  const id = enrolmentId(userId, slug);
  await ctx.db.tx(async (tx) => {
    const progress = (await tx.get<ProgressDoc>('progress', id)) ?? emptyProgress(userId, slug);
    const entry = { ...value, at: iso(ctx.now()) };
    tx.set('progress', { ...progress, activities: { ...progress.activities, [activityId]: entry } });
  });
}

// ---------- Starting an exam ----------

export async function startExam(
  ctx: AppContext,
  user: UserDoc,
  slug: string,
  examKey: string,
  code: string
): Promise<string> {
  const path = await getPath(ctx, user, slug);
  const exam = examKey === FINAL_EXAM ? path.finalExam : path.modules.find((item) => item.id === examKey)?.exam;
  if (!exam) throw new HttpError(404, 'This exam was not found.');
  if (exam.activeAttemptId) return exam.activeAttemptId;
  if (exam.state !== 'open') throw new HttpError(403, exam.reason || 'You have already passed this exam.');

  if (path.mode === 'classroom') {
    const enrolment = await requireEnrolment(ctx, user.id, slug);
    const opening = await ctx.db.get<OpeningDoc>('examOpenings', openingId(enrolment.batchId, examKey));
    if (!opening || opening.code !== code.trim()) {
      throw new HttpError(403, 'The exam code is not correct. Look at the code your instructor shows.', {
        code: 'This code is not correct.',
      });
    }
  }
  const paper =
    examKey === FINAL_EXAM
      ? (await getSetup(ctx, slug)).finalExam
      : (await getModules(ctx, slug)).find((item) => item.id === examKey)!.exam;
  return startAttempt(ctx, user, { programSlug: slug, examKey, title: exam.title, mode: path.mode, paper });
}

export function toOpening(opening: OpeningDoc): ExamOpening {
  return {
    examKey: opening.examKey,
    code: opening.code,
    closesAt: iso(opening.closesAt),
    openedByName: opening.openedByName,
  };
}

// ---------- Small wins ----------

export async function markActiveDay(ctx: AppContext, userId: string): Promise<void> {
  const today = indiaDay(ctx.now());
  await ctx.db.tx(async (tx) => {
    const saved = await tx.get<DaysDoc>('learningDays', userId);
    if (saved?.days.includes(today)) return;
    tx.set<DaysDoc>('learningDays', { id: userId, days: [...(saved?.days ?? []), today].slice(-400) });
  });
}

const DAY = 24 * 60 * 60 * 1000;

export function countStreak(days: string[], now: number): number {
  const active = new Set(days);
  // A streak stays alive until the end of the next day.
  let time = active.has(indiaDay(now)) ? now : now - DAY;
  let streak = 0;
  while (active.has(indiaDay(time))) {
    streak += 1;
    time -= DAY;
  }
  return streak;
}

export async function getMotivation(ctx: AppContext, userId: string, paths: LearningPath[]): Promise<Motivation> {
  const days = (await ctx.db.get<DaysDoc>('learningDays', userId))?.days ?? [];
  const now = ctx.now();
  const modules = paths.flatMap((path) => path.modules);
  const chapters = modules.flatMap((module) => module.chapters).filter((chapter) => chapter.done).length;
  const quizzes = modules.filter((module) => module.quiz?.passed);
  const activities = modules.flatMap((module) => module.activities).filter((item) => item.status === 'submitted' || item.status === 'approved').length;
  const exams = modules.filter((module) => module.exam?.state === 'passed').length;
  const completed = paths.filter((path) => path.completed).length;
  const streakDays = countStreak(days, now);

  const today = indiaDay(now);
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => {
    const date = indiaDay(now + (index - weekday) * DAY);
    return { day, active: days.includes(date), today: index === weekday };
  });

  return {
    points: chapters * 10 + quizzes.length * 20 + activities * 20 + exams * 50 + completed * 200,
    streakDays,
    week,
    badges: [
      { id: 'start', title: 'First step', detail: 'Finish your first lesson or exam', earned: chapters + exams > 0 },
      { id: 'quiz', title: 'Sharp mind', detail: 'Score 100% in a quiz', earned: quizzes.some((module) => module.quiz?.best === 100) },
      { id: 'module', title: 'Module done', detail: 'Pass a module exam', earned: exams > 0 },
      { id: 'streak', title: 'Seven-day streak', detail: 'Learn 7 days in a row', earned: longestStreak(days) >= 7 },
      { id: 'half', title: 'Halfway', detail: 'Reach 50% of a course', earned: paths.some((path) => path.percent >= 50) },
      { id: 'course', title: 'Course complete', detail: 'Earn a certificate', earned: completed > 0 },
    ],
  };
}

function longestStreak(days: string[]): number {
  let best = 0;
  let run = 0;
  let previous = 0;
  for (const day of [...days].sort()) {
    const time = Date.parse(`${day}T00:00:00Z`);
    run = time - previous === DAY ? run + 1 : 1;
    best = Math.max(best, run);
    previous = time;
  }
  return best;
}
