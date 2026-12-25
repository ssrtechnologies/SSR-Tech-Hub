import type {
  Assessment,
  Batch,
  CourseModule,
  CourseSetup,
  PublicBatch,
  PublicCourseOffer,
  StudyMode,
} from '../../src/types/platform.ts';
import type { UserDoc } from '../auth.ts';
import type { AppContext } from '../context.ts';
import type { Doc } from '../db.ts';

export interface EnrolmentDoc extends Doc {
  userId: string;
  programSlug: string;
  mode: StudyMode;
  batchId: string;
  /** Empty until every step is finished and the certificate is issued. */
  certificateNo: string;
  createdAt: string;
  addedBy: string;
}

export const enrolmentId = (userId: string, programSlug: string) => `${userId}__${programSlug}`;

export const EMPTY_ASSESSMENT: Assessment = {
  questionCount: 0,
  durationMinutes: 15,
  passPercent: 50,
  maxAttempts: 3,
  negativeMarks: 0,
  showAnswers: true,
  questions: [],
};

export async function getSetup(ctx: AppContext, slug: string): Promise<CourseSetup> {
  return (
    (await ctx.db.get<CourseSetup>('courseSetups', slug)) ?? {
      id: slug,
      onlineOpen: false,
      onlinePricePaise: 0,
      classroomOpen: false,
      classroomPricePaise: 0,
      finalExam: { ...EMPTY_ASSESSMENT, durationMinutes: 60 },
      updatedAt: '',
    }
  );
}

export async function getModules(ctx: AppContext, slug: string): Promise<CourseModule[]> {
  return ctx.db.list<CourseModule>('courseModules', { where: { programSlug: slug }, orderBy: 'order' });
}

/** What still stops this course from being sold. Used by the admin checklist and by the server. */
export function findGaps(setup: CourseSetup, modules: CourseModule[], mode: StudyMode): string[] {
  const gaps: string[] = [];
  if (modules.length === 0) gaps.push('Add at least one module.');
  modules.forEach((module, index) => {
    const name = `Module ${index + 1}`;
    if (mode === 'online' && module.chapters.length === 0) gaps.push(`${name} has no video chapters.`);
    if (module.exam.questions.length === 0) gaps.push(`${name} has no exam questions.`);
  });
  if (setup.finalExam.questions.length === 0) gaps.push('The final exam has no questions.');
  return gaps;
}

export async function toPublicBatch(ctx: AppContext, batch: Batch): Promise<PublicBatch> {
  const faculty = batch.facultyId ? await ctx.db.get<UserDoc>('users', batch.facultyId) : null;
  return {
    id: batch.id,
    name: batch.name,
    timing: batch.timing,
    place: batch.place,
    startDate: batch.startDate,
    facultyName: faculty?.fullName ?? '',
  };
}

/** Classroom batches that still accept students. */
export async function joinableBatches(ctx: AppContext, slug: string): Promise<Batch[]> {
  const batches = await ctx.db.list<Batch>('batches', { where: { programSlug: slug }, orderBy: 'startDate' });
  const open: Batch[] = [];
  for (const batch of batches.filter((item) => item.status === 'joining')) {
    const taken = (await ctx.db.list<EnrolmentDoc>('enrolments', { where: { batchId: batch.id } })).length;
    if (batch.seats === 0 || taken < batch.seats) open.push(batch);
  }
  return open;
}

export async function getOffer(ctx: AppContext, slug: string, userId: string | null): Promise<PublicCourseOffer> {
  const [setup, modules, enrolment] = await Promise.all([
    getSetup(ctx, slug),
    getModules(ctx, slug),
    userId ? ctx.db.get<EnrolmentDoc>('enrolments', enrolmentId(userId, slug)) : null,
  ]);
  const batches = setup.classroomOpen ? await joinableBatches(ctx, slug) : [];
  return {
    slug,
    online: setup.onlineOpen ? { pricePaise: setup.onlinePricePaise } : null,
    classroom: setup.classroomOpen
      ? {
          pricePaise: setup.classroomPricePaise,
          batches: await Promise.all(batches.map((batch) => toPublicBatch(ctx, batch))),
        }
      : null,
    // Only titles and counts leave the server. Videos, notes and questions need an enrolment.
    modules: modules.map((module) => ({
      id: module.id,
      title: module.title,
      summary: module.summary,
      chapters: module.chapters.map(({ id, title, seconds, freePreview }) => ({ id, title, seconds, freePreview })),
      hasNotes: hasNotes(module),
      quizQuestions: module.quiz.questions.length,
      activities: module.activities.length,
      hasExam: module.exam.questions.length > 0,
    })),
    hasFinalExam: setup.finalExam.questions.length > 0,
    enrolledMode: enrolment?.mode ?? null,
  };
}

export function hasNotes(module: CourseModule): boolean {
  const { definitions, body, links } = module.notes;
  return definitions.length > 0 || body !== '' || links.length > 0;
}
