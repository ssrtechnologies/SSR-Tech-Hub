import crypto from 'node:crypto';
import type {
  Assessment,
  AttemptPaper,
  AttemptResult,
  AttemptSummary,
  Question,
  StudyMode,
} from '../../src/types/platform.ts';
import type { UserDoc } from '../auth.ts';
import { HttpError, iso, newId, type AppContext } from '../context.ts';
import type { Doc, WhereClause } from '../db.ts';

export interface AttemptDoc extends Doc {
  programSlug: string;
  /** A module id, or "final". */
  examKey: string;
  userId: string;
  userName: string;
  userEmail: string;
  mode: StudyMode;
  startedAt: number;
  expiresAt: number;
  submittedAt: number | null;
  autoSubmitted: boolean;
  rev: number;
  answers: Record<string, number>;
  marked: string[];
  /** Copy of the paper at the start, so later edits never change a running or finished attempt. */
  title: string;
  passPercent: number;
  negativeMarks: number;
  showAnswers: boolean;
  questions: Question[];
  score: number | null;
  correct: number;
  wrong: number;
}

/** Attempts used, extra attempts given, and the running attempt, for one student and one exam. */
export interface ExamSlotDoc extends Doc {
  userId: string;
  programSlug: string;
  examKey: string;
  used: number;
  extra: number;
  activeAttemptId: string | null;
}

/** Network delay allowed after the timer ends, for the final automatic submit. */
const GRACE = 5000;

export const FINAL_EXAM = 'final';
export const slotId = (userId: string, programSlug: string, examKey: string) => `${userId}__${programSlug}__${examKey}`;

export function questionsPerPaper(exam: Assessment): number {
  const all = exam.questions.length;
  return exam.questionCount > 0 ? Math.min(exam.questionCount, all) : all;
}

/** Picks random questions when the admin set a limit, and always changes their order. */
function drawQuestions(exam: Assessment): Question[] {
  const pool = [...exam.questions];
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const other = crypto.randomInt(index + 1);
    [pool[index], pool[other]] = [pool[other], pool[index]];
  }
  return pool.slice(0, questionsPerPaper(exam));
}

function totalMarks(attempt: AttemptDoc): number {
  return attempt.questions.reduce((sum, question) => sum + question.marks, 0);
}

function grade(attempt: AttemptDoc) {
  let raw = 0;
  let correct = 0;
  let wrong = 0;
  for (const question of attempt.questions) {
    const chosen = attempt.answers[question.id];
    if (chosen === undefined) continue;
    if (chosen === question.correctIndex) {
      correct += 1;
      raw += question.marks;
    } else {
      wrong += 1;
      raw -= attempt.negativeMarks;
    }
  }
  return { score: Math.max(0, Math.round(raw * 100) / 100), correct, wrong };
}

function finish(attempt: AttemptDoc, at: number, automatic: boolean): AttemptDoc {
  return {
    ...attempt,
    ...grade(attempt),
    submittedAt: Math.min(at, attempt.expiresAt),
    autoSubmitted: automatic,
  };
}

export function percentOf(attempt: AttemptDoc): number {
  const total = totalMarks(attempt);
  return total > 0 ? Math.round(((attempt.score ?? 0) / total) * 1000) / 10 : 0;
}

export function hasPassed(attempt: AttemptDoc): boolean {
  return attempt.submittedAt !== null && percentOf(attempt) >= attempt.passPercent;
}

/** Closes an attempt whose time is over, even when the student's browser is gone. */
export async function settleAttempt(ctx: AppContext, attempt: AttemptDoc): Promise<AttemptDoc> {
  if (attempt.submittedAt !== null || ctx.now() <= attempt.expiresAt + GRACE) return attempt;
  return submitAttempt(ctx, attempt.id, attempt.userId, null, true);
}

export async function studentAttempts(ctx: AppContext, userId: string, programSlug?: string): Promise<AttemptDoc[]> {
  const where: WhereClause = programSlug ? { userId, programSlug } : { userId };
  const attempts = await ctx.db.list<AttemptDoc>('attempts', { where, orderBy: 'startedAt', desc: true });
  return Promise.all(attempts.map((attempt) => settleAttempt(ctx, attempt)));
}

export function toAttemptSummary(attempt: AttemptDoc): AttemptSummary {
  const base = {
    id: attempt.id,
    programSlug: attempt.programSlug,
    examKey: attempt.examKey,
    examTitle: attempt.title,
    startedAt: iso(attempt.startedAt),
    totalMarks: totalMarks(attempt),
  };
  if (attempt.submittedAt === null) return { ...base, status: 'in_progress' };
  return {
    ...base,
    status: 'submitted',
    submittedAt: iso(attempt.submittedAt),
    autoSubmitted: attempt.autoSubmitted,
    score: attempt.score ?? 0,
    percent: percentOf(attempt),
    passed: hasPassed(attempt),
  };
}

/** The caller has already checked that this student may sit this exam now. */
export async function startAttempt(
  ctx: AppContext,
  user: UserDoc,
  exam: { programSlug: string; examKey: string; title: string; mode: StudyMode; paper: Assessment }
): Promise<string> {
  const id = slotId(user.id, exam.programSlug, exam.examKey);
  return ctx.db.tx(async (tx) => {
    const slot = await tx.get<ExamSlotDoc>('examSlots', id);
    // Two quick clicks, or two tabs, continue the same attempt.
    if (slot?.activeAttemptId) return slot.activeAttemptId;
    const used = slot?.used ?? 0;
    const extra = slot?.extra ?? 0;
    if (used >= exam.paper.maxAttempts + extra) {
      throw new HttpError(409, 'You have used all your attempts for this exam.');
    }
    const now = ctx.now();
    const attempt: AttemptDoc = {
      id: newId('att'),
      programSlug: exam.programSlug,
      examKey: exam.examKey,
      userId: user.id,
      userName: user.fullName,
      userEmail: user.email,
      mode: exam.mode,
      startedAt: now,
      expiresAt: now + exam.paper.durationMinutes * 60000,
      submittedAt: null,
      autoSubmitted: false,
      rev: 0,
      answers: {},
      marked: [],
      title: exam.title,
      passPercent: exam.paper.passPercent,
      negativeMarks: exam.paper.negativeMarks,
      showAnswers: exam.paper.showAnswers,
      questions: drawQuestions(exam.paper),
      score: null,
      correct: 0,
      wrong: 0,
    };
    tx.set('attempts', attempt);
    tx.set<ExamSlotDoc>('examSlots', {
      id,
      userId: user.id,
      programSlug: exam.programSlug,
      examKey: exam.examKey,
      used: used + 1,
      extra,
      activeAttemptId: attempt.id,
    });
    return attempt.id;
  });
}

/** Lets a student try once more after all attempts are used. */
export async function giveExtraAttempt(
  ctx: AppContext,
  userId: string,
  programSlug: string,
  examKey: string
): Promise<void> {
  const id = slotId(userId, programSlug, examKey);
  await ctx.db.tx(async (tx) => {
    const slot = await tx.get<ExamSlotDoc>('examSlots', id);
    if (!slot) throw new HttpError(409, 'This student has not taken the exam yet.');
    tx.set('examSlots', { ...slot, extra: slot.extra + 1 });
  });
}

export async function getOwnAttempt(ctx: AppContext, id: string, userId: string): Promise<AttemptDoc> {
  const attempt = await ctx.db.get<AttemptDoc>('attempts', id);
  if (!attempt || attempt.userId !== userId) throw new HttpError(404, 'Exam attempt not found.');
  return settleAttempt(ctx, attempt);
}

/** Builds the question paper field by field, so correct answers can never slip through. */
export function toPaper(ctx: AppContext, attempt: AttemptDoc): AttemptPaper {
  return {
    id: attempt.id,
    examTitle: attempt.title,
    expiresAt: attempt.expiresAt,
    serverNow: ctx.now(),
    rev: attempt.rev,
    answers: attempt.answers,
    marked: attempt.marked,
    negativeMarks: attempt.negativeMarks,
    questions: attempt.questions.map(({ id, text, options, marks }) => ({ id, text, options, marks })),
  };
}

export interface AnswerSheet {
  rev: number;
  answers: Record<string, number>;
  marked: string[];
}

function cleanSheet(attempt: AttemptDoc, sheet: AnswerSheet): Pick<AttemptDoc, 'answers' | 'marked'> {
  const answers: Record<string, number> = {};
  const marked: string[] = [];
  for (const question of attempt.questions) {
    const chosen = sheet.answers[question.id];
    if (chosen !== undefined && chosen < question.options.length) answers[question.id] = chosen;
    if (sheet.marked.includes(question.id)) marked.push(question.id);
  }
  return { answers, marked };
}

/** Returns false when a newer copy is already saved, for example from a second window. */
export async function saveAnswers(ctx: AppContext, id: string, userId: string, sheet: AnswerSheet): Promise<boolean> {
  return ctx.db.tx(async (tx) => {
    const attempt = await tx.get<AttemptDoc>('attempts', id);
    if (!attempt || attempt.userId !== userId) throw new HttpError(404, 'Exam attempt not found.');
    if (attempt.submittedAt !== null || ctx.now() > attempt.expiresAt + GRACE) {
      throw new HttpError(410, 'The exam time is over.');
    }
    if (sheet.rev <= attempt.rev) return false;
    tx.set('attempts', { ...attempt, ...cleanSheet(attempt, sheet), rev: sheet.rev });
    return true;
  });
}

export async function submitAttempt(
  ctx: AppContext,
  id: string,
  userId: string,
  sheet: AnswerSheet | null,
  automatic: boolean
): Promise<AttemptDoc> {
  return ctx.db.tx(async (tx) => {
    const attempt = await tx.get<AttemptDoc>('attempts', id);
    if (!attempt || attempt.userId !== userId) throw new HttpError(404, 'Exam attempt not found.');
    const slot = await tx.get<ExamSlotDoc>('examSlots', slotId(userId, attempt.programSlug, attempt.examKey));
    if (attempt.submittedAt !== null) return attempt;

    const now = ctx.now();
    const onTime = now <= attempt.expiresAt + GRACE;
    // Late answers are ignored. The last copy saved in time is what gets marked.
    const useSheet = sheet !== null && onTime && sheet.rev > attempt.rev;
    const latest = useSheet ? { ...attempt, ...cleanSheet(attempt, sheet), rev: sheet.rev } : attempt;
    const done = finish(latest, now, automatic || now >= attempt.expiresAt);
    tx.set('attempts', done);
    if (slot) tx.set('examSlots', { ...slot, activeAttemptId: null });
    return done;
  });
}

export function toResult(attempt: AttemptDoc, attemptsLeft: number, certificateNo: string | null): AttemptResult {
  // Showing answers while a retake is possible would give the next attempt away.
  const showReview = attempt.showAnswers && (hasPassed(attempt) || attemptsLeft === 0);
  return {
    ...toAttemptSummary(attempt),
    passPercent: attempt.passPercent,
    correct: attempt.correct,
    wrong: attempt.wrong,
    skipped: attempt.questions.length - attempt.correct - attempt.wrong,
    attemptsLeft,
    certificateNo,
    review: showReview
      ? attempt.questions.map((question) => ({
          id: question.id,
          text: question.text,
          options: question.options,
          chosen: attempt.answers[question.id] ?? null,
          correctIndex: question.correctIndex,
          explanation: question.explanation,
        }))
      : null,
  };
}
