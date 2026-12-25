import crypto from 'node:crypto';
import type { Batch, ClassSession, CourseModule, ExamOpening, StudyMode } from '../../src/types/platform.ts';
import type { UserDoc } from '../auth.ts';
import { HttpError, iso, newId, type AppContext } from '../context.ts';
import { getCatalog } from './catalog.ts';
import { getModules, getSetup, type EnrolmentDoc } from './courses.ts';
import { FINAL_EXAM, giveExtraAttempt } from './exams.ts';
import { getPath, openingId, toOpening, type OpeningDoc, type ProgressDoc } from './learning.ts';

/** Faculty see only their own batches. Admins see all of them. */
export async function requireOwnBatch(ctx: AppContext, user: UserDoc, batchId: string): Promise<Batch> {
  const batch = await ctx.db.get<Batch>('batches', batchId);
  if (!batch || (user.role !== 'admin' && batch.facultyId !== user.id)) throw new HttpError(404, 'Batch not found.');
  return batch;
}

export async function listBatches(ctx: AppContext, facultyId?: string) {
  const [batches, catalog, enrolments] = await Promise.all([
    ctx.db.list<Batch>('batches', facultyId ? { where: { facultyId }, orderBy: 'startDate', desc: true } : { orderBy: 'startDate', desc: true }),
    getCatalog(ctx),
    ctx.db.list<EnrolmentDoc>('enrolments'),
  ]);
  return batches.map((batch) => ({
    ...batch,
    programTitle: catalog.find((item) => item.slug === batch.programSlug)?.title ?? batch.programSlug,
    students: enrolments.filter((item) => item.batchId === batch.id).length,
  }));
}

function examList(modules: CourseModule[], hasFinal: boolean): { key: string; title: string }[] {
  return [
    ...modules.filter((module) => module.exam.questions.length > 0).map((module) => ({ key: module.id, title: module.title })),
    ...(hasFinal ? [{ key: FINAL_EXAM, title: 'Final exam' }] : []),
  ];
}

export async function getBatchDetails(ctx: AppContext, batch: Batch) {
  const [catalog, modules, setup, enrolments, sessions, openings] = await Promise.all([
    getCatalog(ctx),
    getModules(ctx, batch.programSlug),
    getSetup(ctx, batch.programSlug),
    ctx.db.list<EnrolmentDoc>('enrolments', { where: { batchId: batch.id } }),
    ctx.db.list<ClassSession>('classSessions', { where: { batchId: batch.id }, orderBy: 'startsAt' }),
    ctx.db.list<OpeningDoc>('examOpenings', { where: { batchId: batch.id } }),
  ]);
  const students = await Promise.all(
    enrolments.map(async (enrolment) => {
      const student = await ctx.db.get<UserDoc>('users', enrolment.userId);
      if (!student) return null;
      const path = await getPath(ctx, student, batch.programSlug);
      const exams = [...path.modules.map((module) => module.exam), path.finalExam].flatMap((exam) =>
        exam ? [{ key: exam.key, state: exam.state, best: exam.bestPercent, running: exam.activeAttemptId !== null }] : []
      );
      return { id: student.id, name: student.fullName, phone: student.phone, percent: path.percent, completed: path.completed, exams };
    })
  );
  return {
    batch,
    programTitle: catalog.find((item) => item.slug === batch.programSlug)?.title ?? batch.programSlug,
    exams: examList(modules, setup.finalExam.questions.length > 0),
    openings: openings.filter((item) => item.closesAt > ctx.now()).map(toOpening),
    sessions,
    students: students.filter((item) => item !== null).sort((a, b) => a.name.localeCompare(b.name)),
  };
}

/** Lets this batch start one exam for a short time, with a code that only the room can see. */
export async function openExam(
  ctx: AppContext,
  batch: Batch,
  examKey: string,
  minutes: number,
  user: UserDoc
): Promise<ExamOpening> {
  const [modules, setup] = await Promise.all([getModules(ctx, batch.programSlug), getSetup(ctx, batch.programSlug)]);
  if (!examList(modules, setup.finalExam.questions.length > 0).some((exam) => exam.key === examKey)) {
    throw new HttpError(404, 'This exam has no questions yet.');
  }
  const opening: OpeningDoc = {
    id: openingId(batch.id, examKey),
    batchId: batch.id,
    examKey,
    code: String(crypto.randomInt(100000, 1000000)),
    closesAt: ctx.now() + minutes * 60000,
    openedByName: user.fullName,
  };
  await ctx.db.set('examOpenings', opening);
  return toOpening(opening);
}

export async function allowExtraAttempt(ctx: AppContext, batch: Batch, studentId: string, examKey: string): Promise<void> {
  const enrolments = await ctx.db.list<EnrolmentDoc>('enrolments', { where: { batchId: batch.id } });
  if (!enrolments.some((item) => item.userId === studentId)) throw new HttpError(404, 'This student is not in the batch.');
  await giveExtraAttempt(ctx, studentId, batch.programSlug, examKey);
}

export async function saveClass(
  ctx: AppContext,
  batch: Batch,
  id: string | null,
  input: Omit<ClassSession, 'id' | 'batchId'>
): Promise<void> {
  if (id) {
    const existing = await ctx.db.get<ClassSession>('classSessions', id);
    if (existing?.batchId !== batch.id) throw new HttpError(404, 'Class not found.');
  }
  const session: ClassSession = {
    ...input,
    id: id ?? newId('cls'),
    batchId: batch.id,
    startsAt: iso(Date.parse(input.startsAt)),
    endsAt: iso(Date.parse(input.endsAt)),
  };
  await ctx.db.set('classSessions', session);
}

export interface WorkItem {
  userId: string;
  studentName: string;
  programSlug: string;
  programTitle: string;
  activityId: string;
  activityTitle: string;
  instructions: string;
  mode: StudyMode;
  answer: string;
  at: string;
}

/** Student work that waits for a review, oldest first. */
export async function listWork(ctx: AppContext, programSlugs: Set<string> | null): Promise<WorkItem[]> {
  const [progress, modules, catalog, users, enrolments] = await Promise.all([
    ctx.db.list<ProgressDoc>('progress'),
    ctx.db.list<CourseModule>('courseModules'),
    getCatalog(ctx),
    ctx.db.list<UserDoc>('users'),
    ctx.db.list<EnrolmentDoc>('enrolments'),
  ]);
  const activities = new Map(modules.flatMap((module) => module.activities.map((item) => [item.id, item])));
  const names = new Map(users.map((user) => [user.id, user.fullName]));
  const modes = new Map(enrolments.map((item) => [item.id, item.mode]));
  return progress
    .filter((item) => programSlugs === null || programSlugs.has(item.programSlug))
    .flatMap((item) =>
      Object.entries(item.activities).flatMap(([activityId, work]) => {
        const activity = activities.get(activityId);
        if (!activity || work.status !== 'submitted') return [];
        return [
          {
            userId: item.userId,
            studentName: names.get(item.userId) ?? 'Unknown',
            programSlug: item.programSlug,
            programTitle: catalog.find((program) => program.slug === item.programSlug)?.title ?? item.programSlug,
            activityId,
            activityTitle: activity.title,
            instructions: activity.instructions,
            mode: modes.get(item.id) ?? 'online',
            answer: work.answer,
            at: work.at,
          },
        ];
      })
    )
    .sort((a, b) => a.at.localeCompare(b.at));
}
