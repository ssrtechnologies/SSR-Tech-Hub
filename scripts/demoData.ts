import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Assessment, Batch, Chapter, ClassSession, CourseModule, CourseSetup, FacultyProfile, PassPlan, Question } from '../src/types/platform.ts';
import { createUser, findUserByEmail, hashPassword } from '../server/auth.ts';
import { iso, newId, type AppContext } from '../server/context.ts';
import { enrolmentId, type EnrolmentDoc } from '../server/services/courses.ts';

export const DEMO_LOGINS = {
  admin: { email: 'admin@demo.test', password: 'demo-admin-1' },
  faculty: { email: 'faculty@demo.test', password: 'demo-faculty-1' },
  staff: { email: 'staff@demo.test', password: 'demo-staff-1' },
  student: { email: 'student@demo.test', password: 'demo-student-1' },
  classroom: { email: 'classroom@demo.test', password: 'demo-classroom-1' },
};

const here = path.dirname(fileURLToPath(import.meta.url));
export const DEMO_PROGRAM = 'python-programming-foundations';
const DAY = 24 * 60 * 60 * 1000;

type Row = [text: string, options: string[], correctIndex: number, explanation: string];
const basics: Row[] = [
  ['Which symbol starts a comment in Python?', ['//', '#', '<!--', '--'], 1, 'Python ignores everything after # on that line.'],
  ['What does len("SSR") return?', ['2', '3', '4', 'An error'], 1, 'The text has three letters.'],
  ['What is the value of 7 // 2 ?', ['3', '3.5', '4', '1'], 0, 'The // operator divides and drops the fraction.'],
  ['Which name is allowed for a variable?', ['2nd_name', 'my-name', 'my_name', 'my name'], 2, 'Names use letters, digits and _ and cannot start with a digit.'],
];
const functions: Row[] = [
  ['Which keyword defines a function?', ['func', 'function', 'define', 'def'], 3, 'A function starts with def.'],
  ['Which of these is a list?', ['(1, 2, 3)', '{1, 2, 3}', '[1, 2, 3]', '"1, 2, 3"'], 2, 'Square brackets make a list.'],
  ['What does return do?', ['Prints a value', 'Gives a value back to the caller', 'Repeats the function', 'Deletes a variable'], 1, 'The caller receives the value after return.'],
  ['How many times does "for i in range(3)" repeat?', ['2', '3', '4', 'Forever'], 1, 'range(3) gives 0, 1 and 2.'],
];
const toQuestions = (rows: Row[]): Question[] =>
  rows.map(([text, options, correctIndex, explanation]) => ({ id: newId('q'), text, options, correctIndex, marks: 1, explanation }));
const exam = (rows: Row[], change: Partial<Assessment> = {}): Assessment => ({
  questionCount: 0,
  durationMinutes: 10,
  passPercent: 50,
  maxAttempts: 3,
  negativeMarks: 0,
  showAnswers: true,
  questions: toQuestions(rows),
  ...change,
});

/** Sample people and content for trying the site. Never used on the real website. */
export async function addDemoData(ctx: AppContext): Promise<void> {
  if (await findUserByEmail(ctx, DEMO_LOGINS.admin.email)) return;
  const add = async (key: keyof typeof DEMO_LOGINS, fullName: string, role: 'admin' | 'faculty' | 'staff' | 'student') => {
    const { email, password } = DEMO_LOGINS[key];
    return createUser(ctx, { email, fullName, role, phone: '9000000000', emailVerified: true, passwordHash: await hashPassword(password) });
  };
  await add('admin', 'Demo Admin', 'admin');
  const faculty = await add('faculty', 'Demo Faculty', 'faculty');
  await add('staff', 'Demo Team', 'staff');
  await add('student', 'Demo Student', 'student');
  const classroom = await add('classroom', 'Demo Classroom Student', 'student');

  const fileId = `${newId('vid')}.mp4`;
  const videos = path.join(ctx.config.dataDir, 'videos');
  fs.mkdirSync(videos, { recursive: true });
  fs.copyFileSync(path.join(here, 'sample-lesson.mp4'), path.join(videos, fileId));

  const now = ctx.now();
  const time = iso(now);
  const chapter = (title: string, freePreview = false): Chapter => ({
    id: newId('chp'),
    title,
    summary: 'This is a 20-second sample video. Replace it with your own lesson.',
    seconds: 20,
    freePreview,
    source: { type: 'file', fileId },
  });
  const modules: Omit<CourseModule, 'id' | 'programSlug' | 'updatedAt'>[] = [
    {
      order: 1,
      title: 'Sample: Python basics',
      summary: 'Write and run your first program, and store values in variables.',
      chapters: [chapter('Welcome', true), chapter('Your first program')],
      notes: {
        definitions: [
          { term: 'Variable', meaning: 'A name that refers to a value stored in memory.' },
          { term: 'Comment', meaning: 'Text in a program that Python ignores. It explains the code to people.' },
        ],
        body: 'A Python program runs from top to bottom, one line at a time.\n\nUse print() to show a value on the screen. Use input() to read a line typed by the user.',
        links: [{ label: 'Official Python tutorial', url: 'https://docs.python.org/3/tutorial/' }],
      },
      activities: [
        {
          id: newId('act'),
          title: 'Greet the user',
          instructions: 'Write a program that asks for a name and prints a greeting.\nPaste your code here.',
          answerType: 'text',
        },
      ],
      quiz: { passPercent: 50, questions: toQuestions(basics.slice(0, 2)) },
      exam: exam(basics),
    },
    {
      order: 2,
      title: 'Sample: Functions and lists',
      summary: 'Reuse code with functions and keep many values in a list.',
      chapters: [chapter('Writing a function')],
      notes: {
        definitions: [{ term: 'Function', meaning: 'A named block of code that runs when it is called and can return a value.' }],
        body: '',
        links: [],
      },
      activities: [],
      quiz: { passPercent: 50, questions: toQuestions(functions.slice(0, 2)) },
      exam: exam(functions),
    },
  ];
  for (const module of modules) {
    await ctx.db.set<CourseModule>('courseModules', { ...module, id: newId('mod'), programSlug: DEMO_PROGRAM, updatedAt: time });
  }
  await ctx.db.set<CourseSetup>('courseSetups', {
    id: DEMO_PROGRAM,
    onlineOpen: true,
    onlinePricePaise: 499900,
    classroomOpen: true,
    classroomPricePaise: 899900,
    // 8 questions in the list and 6 in the paper, so each student gets a different set.
    finalExam: exam([...basics, ...functions], { questionCount: 6, durationMinutes: 20, passPercent: 60, negativeMarks: 0.25 }),
    updatedAt: time,
  });

  const batch: Batch = {
    id: newId('bat'),
    name: 'Sample morning batch',
    programSlug: DEMO_PROGRAM,
    facultyId: faculty.id,
    timing: 'Mon to Fri, 10 to 11 am',
    place: 'Lab 1',
    startDate: iso(now + 7 * DAY).slice(0, 10),
    seats: 20,
    status: 'joining',
    createdAt: time,
  };
  await ctx.db.set('batches', batch);
  await ctx.db.set<ClassSession>('classSessions', {
    id: newId('cls'),
    batchId: batch.id,
    startsAt: iso(now + 7 * DAY),
    endsAt: iso(now + 7 * DAY + 60 * 60 * 1000),
    topic: 'Welcome and setup',
    place: 'Lab 1',
  });
  await ctx.db.set<EnrolmentDoc>('enrolments', {
    id: enrolmentId(classroom.id, DEMO_PROGRAM),
    userId: classroom.id,
    programSlug: DEMO_PROGRAM,
    mode: 'classroom',
    batchId: batch.id,
    certificateNo: '',
    createdAt: time,
    addedBy: 'Demo',
  });
  await ctx.db.set<FacultyProfile>('facultyProfiles', {
    id: faculty.id,
    specialization: 'Python programming',
    qualification: '',
    bio: '',
    photo: '',
    programSlugs: [DEMO_PROGRAM],
    showOnWebsite: false,
  });

  const plan = (name: string, hours: number, rupees: number, validityMonths: number, dailyLimitMinutes: number): PassPlan => ({
    id: newId('pln'),
    name,
    hours,
    pricePaise: rupees * 100,
    validityMonths,
    dailyLimitMinutes,
    onSale: true,
    createdAt: time,
  });
  await ctx.db.set('passPlans', plan('Sample: 60 hours', 60, 1000, 2, 60));
  await ctx.db.set('passPlans', plan('Sample: 200 hours', 200, 3000, 6, 0));
}
