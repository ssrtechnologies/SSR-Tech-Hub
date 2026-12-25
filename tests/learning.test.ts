import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { countStreak } from '../server/services/learning.ts';
import { assessment, buildCourse, courseModule, PROGRAM, startTestServer, type TestServer } from './harness.ts';

const MINUTE = 60 * 1000;
type Admin = Awaited<ReturnType<TestServer['admin']>>;
type Student = Awaited<ReturnType<TestServer['student']>>;

let app: TestServer;
let admin: Admin;
let content: any;

const join = async (student: Student, mode = 'online', batchId = '') =>
  admin.post(`/api/admin/students/${student.id}/enrolments`, { programSlug: PROGRAM, mode, batchId });
const pathOf = async (student: Student) => (await student.get(`/api/learn/${PROGRAM}`)).body.path;
const watch = (student: Student, id: string, from: number, to: number) =>
  student.post(`/api/learn/${PROGRAM}/chapters/${id}/watch`, { from, to });

/** Plays a video from start to end at normal speed, reporting every 10 seconds. */
async function watchAll(student: Student, chapter: { id: string; seconds: number }) {
  let last: any;
  for (let from = 0; from < chapter.seconds; from += 10) {
    app.clock.time += 10_000;
    last = (await watch(student, chapter.id, from, Math.min(chapter.seconds, from + 10))).body;
  }
  return last;
}

const allQuestions = () => [
  ...content.modules.flatMap((module: any) => [...module.quiz.questions, ...module.exam.questions]),
  ...content.setup.finalExam.questions,
];
const key = (id: string): number => allQuestions().find((item: any) => item.id === id).correctIndex;

async function sitExam(student: Student, examKey: string, right = true, code = '') {
  const started = await student.post(`/api/learn/${PROGRAM}/exams/${examKey}/start`, { code });
  if (started.status !== 201) return started;
  const id = started.body.attemptId;
  const { paper } = (await student.get(`/api/attempts/${id}`)).body;
  const answers = Object.fromEntries(paper.questions.map((item: any) => [item.id, right ? key(item.id) : (key(item.id) + 1) % 4]));
  await student.post(`/api/attempts/${id}/submit`, { rev: 1, answers, marked: [] });
  return student.get(`/api/attempts/${id}/result`);
}

async function passQuiz(student: Student, moduleId: string) {
  const quiz = (await student.get(`/api/learn/${PROGRAM}/modules/${moduleId}/quiz`)).body;
  const answers = Object.fromEntries(quiz.questions.map((item: any) => [item.id, key(item.id)]));
  return student.post(`/api/learn/${PROGRAM}/modules/${moduleId}/quiz`, { answers });
}

async function finishModule(student: Student, module: any) {
  for (const chapter of module.chapters) await watchAll(student, chapter);
  await passQuiz(student, module.id);
  await student.post(`/api/learn/${PROGRAM}/activities/${module.activities[0].id}`, { answer: 'print("Asha")' });
  return sitExam(student, module.id);
}

before(async () => {
  app = await startTestServer();
  admin = await app.admin();
  content = await buildCourse(admin);
});
after(() => app.close());

describe('online learning', () => {
  it('opens each step only after the one before it', async () => {
    const student = await app.student();
    await join(student);
    const [one, two] = content.modules;
    let path = await pathOf(student);
    assert.deepEqual(path.modules.map((item: any) => item.state), ['open', 'locked']);
    assert.deepEqual(path.modules[0].chapters.map((item: any) => item.open), [true, false]);
    assert.equal(path.next.href, `/learn/${PROGRAM}/chapter/${one.chapters[0].id}`);
    const play = (id: string) => student.get(`/api/courses/${PROGRAM}/chapters/${id}/play`);
    assert.equal((await play(one.chapters[1].id)).status, 403);
    assert.equal((await play(two.chapters[0].id)).status, 403);
    assert.equal((await student.get(`/api/learn/${PROGRAM}/modules/${one.id}/notes`)).status, 403);
    assert.equal((await student.get(`/api/learn/${PROGRAM}/modules/${one.id}/quiz`)).status, 403);
    assert.equal((await student.post(`/api/learn/${PROGRAM}/activities/${one.activities[0].id}`, { answer: 'early' })).status, 403);
    assert.equal((await student.post(`/api/learn/${PROGRAM}/exams/${one.id}/start`, {})).status, 403);

    await watchAll(student, one.chapters[0]);
    assert.equal((await play(one.chapters[1].id)).status, 200);
    await watchAll(student, one.chapters[1]);
    assert.equal((await student.get(`/api/learn/${PROGRAM}/modules/${one.id}/notes`)).body.notes.definitions.length, 1);
    assert.match((await student.post(`/api/learn/${PROGRAM}/exams/${one.id}/start`, {})).body.error, /quiz/);
    await passQuiz(student, one.id);
    assert.match((await student.post(`/api/learn/${PROGRAM}/exams/${one.id}/start`, {})).body.error, /activity/);
    await student.post(`/api/learn/${PROGRAM}/activities/${one.activities[0].id}`, { answer: 'print(1)' });
    assert.match((await student.post(`/api/learn/${PROGRAM}/exams/final/start`, {})).body.error, /all modules/);
    const result = (await sitExam(student, one.id)).body.result;
    assert.equal(result.passed, true);
    path = await pathOf(student);
    assert.deepEqual(path.modules.map((item: any) => item.state), ['done', 'open']);
  });

  it('counts only video that was really watched', async () => {
    const student = await app.student();
    await join(student);
    const chapter = content.modules[0].chapters[0]; // 60 seconds
    app.clock.time += 60_000;
    // One big claim right after opening the video
    let reply = (await watch(student, chapter.id, 0, 60)).body;
    assert.ok(reply.percent <= 50, `claimed everything at once: ${reply.percent}%`);
    for (let i = 0; i < 20; i += 1) reply = (await watch(student, chapter.id, 0, 60)).body;
    assert.equal(reply.done, false, 'repeating the claim without waiting must not help');

    // Skipping to the end leaves a gap
    const skipper = await app.student();
    await join(skipper);
    app.clock.time += 10_000;
    await watch(skipper, chapter.id, 0, 10);
    app.clock.time += 10_000;
    reply = (await watch(skipper, chapter.id, 50, 60)).body;
    assert.equal(reply.resumeAt, 10, 'points at the part that was skipped');
    const play = (await skipper.get(`/api/courses/${PROGRAM}/chapters/${chapter.id}/play`)).body;
    assert.equal(play.startAt, 10, 'the lesson opens again at the first missed part');
    assert.equal(reply.done, false);
    assert.equal(reply.percent, 33);

    // Watching the same part again adds nothing
    app.clock.time += 10_000;
    reply = (await watch(skipper, chapter.id, 0, 10)).body;
    assert.equal(reply.percent, 33);
  });

  it('accepts double speed and reports that arrive late together', async () => {
    const student = await app.student();
    await join(student);
    const chapter = content.modules[0].chapters[0];
    let reply: any;
    for (let from = 0; from < 60; from += 20) {
      app.clock.time += 10_000;
      reply = (await watch(student, chapter.id, from, from + 20)).body;
    }
    assert.equal(reply.done, true);

    const offline = await app.student();
    await join(offline);
    await watch(offline, chapter.id, 0, 5);
    app.clock.time += 60_000;
    for (let from = 5; from < 60; from += 11) reply = (await watch(offline, chapter.id, from, from + 11)).body;
    assert.equal(reply.done, true);
  });

  it('cannot finish two videos in the time of one', async () => {
    const student = await app.student();
    await join(student);
    const [first] = content.modules[0].chapters;
    await watchAll(student, first);
    const second = content.modules[0].chapters[1];
    const start = (await watch(student, second.id, 0, 63)).body;
    assert.equal(start.done, false);
  });

  it('never sends answers, notes or videos before they are earned', async () => {
    const student = await app.student();
    await join(student);
    const one = content.modules[0];
    const pages = [`/api/courses/${PROGRAM}`, `/api/learn/${PROGRAM}`, '/api/me/learning'];
    for (const url of pages) {
      const text = JSON.stringify((await student.get(url)).body);
      for (const word of ['correctIndex', 'SECRET', 'bbbbbbbbbbb', 'aaaaaaaaaaa']) assert.ok(!text.includes(word), `${url} shows ${word}`);
    }
    for (const chapter of one.chapters) await watchAll(student, chapter);
    const quiz = JSON.stringify((await student.get(`/api/learn/${PROGRAM}/modules/${one.id}/quiz`)).body);
    assert.ok(!quiz.includes('correctIndex') && !quiz.includes('SECRET'));
  });

  it('lets a quiz be tried again and keeps the best score', async () => {
    const student = await app.student();
    await join(student);
    const one = content.modules[0];
    for (const chapter of one.chapters) await watchAll(student, chapter);
    const wrong = await student.post(`/api/learn/${PROGRAM}/modules/${one.id}/quiz`, { answers: {} });
    assert.equal(wrong.body.result.passed, false);
    assert.equal((await passQuiz(student, one.id)).body.result.percent, 100);
    await student.post(`/api/learn/${PROGRAM}/modules/${one.id}/quiz`, { answers: {} });
    const { quiz } = (await pathOf(student)).modules[0];
    assert.deepEqual([quiz.passed, quiz.best], [true, 100]);
  });

  it('issues one certificate only after everything is finished, and emails it', async () => {
    const student = await app.student('finisher@example.com');
    await join(student);
    await finishModule(student, content.modules[0]);
    await finishModule(student, content.modules[1]);
    let path = await pathOf(student);
    assert.equal(path.completed, false);
    assert.equal(path.percent < 100, true);
    assert.equal(path.next.href, `/learn/${PROGRAM}/exam/final`);

    // Work that the instructor sent back must be redone first
    const activity = content.modules[0].activities[0].id;
    await admin.post(`/api/faculty/work/${student.id}/${PROGRAM}/${activity}`, { status: 'redo', feedback: 'Add your surname.' });
    assert.match((await student.post(`/api/learn/${PROGRAM}/exams/final/start`, {})).body.error, /Redo/);
    await student.post(`/api/learn/${PROGRAM}/activities/${activity}`, { answer: 'print("Asha Reddy")' });

    const { result } = (await sitExam(student, 'final')).body;
    assert.match(result.certificateNo, /^SSR-2027-[2-9A-HJ-NP-Z]{8}$/);
    path = await pathOf(student);
    assert.deepEqual([path.completed, path.percent, path.certificateNo], [true, 100, result.certificateNo]);
    await Promise.all([pathOf(student), pathOf(student)]);
    assert.equal((await app.ctx.db.list<any>('certificates', { where: { userId: student.id } })).length, 1);

    const mail = app.inbox.mails.find((item) => item.to === 'finisher@example.com' && item.subject.startsWith('Your certificate'));
    assert.equal(mail?.attachments?.[0].filename, `${result.certificateNo}.pdf`);

    // Anyone may verify it. Only the owner may download it.
    const guest = app.client();
    const seen = (await guest.get(`/api/certificates/${result.certificateNo.toLowerCase()}`)).body;
    assert.equal(seen.certificate.studentName, 'Asha Reddy');
    assert.ok(!JSON.stringify(seen).includes('finisher@') && !JSON.stringify(seen).includes(student.id));
    assert.equal((await guest.get(`/api/certificates/${result.certificateNo}/pdf`)).status, 401);
    assert.equal((await (await app.student()).get(`/api/certificates/${result.certificateNo}/pdf`)).status, 404);
    const pdf = await student.get(`/api/certificates/${result.certificateNo}/pdf`);
    assert.equal(pdf.status, 200);
    assert.ok(String(pdf.body).startsWith('%PDF'));

    await admin.post(`/api/admin/certificates/${result.certificateNo}/revoke`);
    assert.equal((await guest.get(`/api/certificates/${result.certificateNo}`)).body.certificate.revoked, true);
    assert.equal((await student.get(`/api/certificates/${result.certificateNo}/pdf`)).status, 410);
    assert.equal((await guest.get('/api/certificates/SSR-2027-AAAAAAAA')).status, 404);
  });

  it('keeps a passed module done when the admin adds a chapter later', async () => {
    const student = await app.student();
    await join(student);
    await finishModule(student, content.modules[0]);
    const extra = structuredClone(content.modules[0]);
    extra.chapters.push({ title: 'New chapter', summary: '', seconds: 30, freePreview: false, video: 'https://youtu.be/ccccccccccc' });
    assert.equal((await admin.put(`/api/admin/courses/${PROGRAM}/modules/${extra.id}`, extra)).status, 200);
    assert.equal((await pathOf(student)).modules[0].state, 'done');
    await admin.put(`/api/admin/courses/${PROGRAM}/modules/${extra.id}`, content.modules[0]);
  });

  it('counts streaks by the day in India', () => {
    const now = Date.parse('2027-01-11T04:30:00Z');
    assert.equal(countStreak(['2027-01-09', '2027-01-10', '2027-01-11'], now), 3);
    assert.equal(countStreak(['2027-01-09', '2027-01-10'], now), 2, 'today is not over yet');
    assert.equal(countStreak(['2027-01-08', '2027-01-09'], now), 0);
  });
});

describe('module exams', () => {
  const ready = async () => {
    const student = await app.student();
    await join(student);
    const one = content.modules[0];
    for (const chapter of one.chapters) await watchAll(student, chapter);
    await passQuiz(student, one.id);
    await student.post(`/api/learn/${PROGRAM}/activities/${one.activities[0].id}`, { answer: 'print(1)' });
    const id = (await student.post(`/api/learn/${PROGRAM}/exams/${one.id}/start`, {})).body.attemptId as string;
    const paper = (await student.get(`/api/attempts/${id}`)).body.paper;
    return { student, id, paper, module: one };
  };
  const answersFor = (paper: any, count: number) =>
    Object.fromEntries(paper.questions.slice(0, count).map((item: any) => [item.id, key(item.id)]));

  it('hides answers, keeps the timer after a refresh, and marks with negative marking', async () => {
    const { student, id, paper } = await ready();
    const text = JSON.stringify((await student.get(`/api/attempts/${id}`)).body);
    assert.ok(!text.includes('correctIndex') && !text.includes('SECRET'));
    app.clock.time += 10 * MINUTE;
    const again = (await student.get(`/api/attempts/${id}`)).body.paper;
    assert.equal(again.expiresAt - again.serverNow, 20 * MINUTE);
    assert.deepEqual(again.questions, paper.questions, 'the same questions in the same order');
    const answers = { ...answersFor(paper, 2), [paper.questions[2].id]: (key(paper.questions[2].id) + 1) % 4 };
    await student.post(`/api/attempts/${id}/submit`, { rev: 1, answers, marked: [] });
    const { result } = (await student.get(`/api/attempts/${id}/result`)).body;
    assert.deepEqual([result.score, result.correct, result.wrong, result.skipped, result.percent], [1.5, 2, 1, 1, 37.5]);
    assert.equal(result.review, null, 'answers stay hidden while an attempt is left');
    await student.post(`/api/attempts/${id}/submit`, { rev: 9, answers: answersFor(paper, 4), marked: [] });
    assert.equal((await student.get(`/api/attempts/${id}/result`)).body.result.score, 1.5, 'cannot be sent again');
  });

  it('submits by itself with the answers saved in time', async () => {
    const { student, id, paper } = await ready();
    await student.put(`/api/attempts/${id}/answers`, { rev: 1, answers: answersFor(paper, 3), marked: [] });
    app.clock.time += 31 * MINUTE;
    assert.equal((await student.put(`/api/attempts/${id}/answers`, { rev: 2, answers: answersFor(paper, 4), marked: [] })).status, 410);
    const { result } = (await student.get(`/api/attempts/${id}/result`)).body;
    assert.deepEqual([result.score, result.autoSubmitted, result.passed], [3, true, true]);
  });

  it('accepts a final submit that is a moment late, and protects newer answers', async () => {
    const { student, id, paper } = await ready();
    await student.put(`/api/attempts/${id}/answers`, { rev: 5, answers: answersFor(paper, 2), marked: [] });
    const stale = await student.put(`/api/attempts/${id}/answers`, { rev: 2, answers: {}, marked: [] });
    assert.equal(stale.body.saved, false);
    app.clock.time += 30 * MINUTE + 2000;
    await student.post(`/api/attempts/${id}/submit`, { rev: 6, answers: answersFor(paper, 4), marked: [] });
    assert.equal((await student.get(`/api/attempts/${id}/result`)).body.result.score, 4);
  });

  it('starts one attempt for two clicks, stops at the limit, and allows one more when the admin agrees', async () => {
    const { student, id, module } = await ready();
    const second = (await student.post(`/api/learn/${PROGRAM}/exams/${module.id}/start`, {})).body.attemptId;
    assert.equal(second, id);
    await student.post(`/api/attempts/${id}/submit`, { rev: 1, answers: {}, marked: [] });
    await sitExam(student, module.id, false);
    const refused = await student.post(`/api/learn/${PROGRAM}/exams/${module.id}/start`, {});
    assert.equal(refused.status, 403);
    assert.match(refused.body.error, /All attempts are used/);
    await admin.post(`/api/admin/students/${student.id}/courses/${PROGRAM}/extra-attempt`, { examKey: module.id });
    assert.equal((await sitExam(student, module.id)).body.result.passed, true);
  });

  it('keeps other students out of an attempt', async () => {
    const { id } = await ready();
    const other = await app.student();
    assert.equal((await other.get(`/api/attempts/${id}`)).status, 404);
    assert.equal((await other.post(`/api/attempts/${id}/submit`, { rev: 1, answers: {}, marked: [] })).status, 404);
    assert.equal((await other.get(`/api/attempts/${id}/result`)).status, 404);
  });

  it('gives each student the number of questions the admin set', async () => {
    const slug = 'core-java-and-problem-solving';
    const programs = (await admin.get('/api/admin/programs')).body.programs;
    const target = programs.find((item: any) => item.slug !== PROGRAM && item.categorySlug === 'programming-foundations')?.slug ?? slug;
    const many = {
      ...assessment({ questionCount: 5 }),
      questions: Array.from({ length: 30 }, (_, index) => ({ text: `Q${index}`, options: ['A', 'B'], correctIndex: 0, marks: 1, explanation: '' })),
    };
    await admin.post(`/api/admin/courses/${target}/modules`, courseModule('Bank', { chapters: [], quiz: { passPercent: 50, questions: [] }, activities: [], exam: many }));
    const papers = await Promise.all(
      [1, 2].map(async () => {
        const student = await app.student();
        await admin.post(`/api/admin/students/${student.id}/enrolments`, { programSlug: target, mode: 'online', batchId: '' });
        const { path } = (await student.get(`/api/learn/${target}`)).body;
        assert.equal(path.modules[0].exam.questionCount, 5);
        const { attemptId } = (await student.post(`/api/learn/${target}/exams/${path.modules[0].id}/start`, {})).body;
        return (await student.get(`/api/attempts/${attemptId}`)).body.paper.questions.map((item: any) => item.text) as string[];
      })
    );
    assert.deepEqual(papers.map((item) => new Set(item).size), [5, 5]);
    assert.notDeepEqual(papers[0], papers[1], 'neighbours get different papers');
  });
});

describe('classroom exams and faculty', () => {
  let faculty: any;
  let batch: any;

  before(async () => {
    const made = (await admin.post('/api/admin/people', { role: 'faculty', fullName: 'Ravi Kumar', email: 'ravi@example.com', phone: '9876500000' })).body;
    assert.equal(made.emailed, true);
    faculty = app.client();
    await faculty.post('/api/auth/reset-password', { token: app.linkFor('ravi@example.com', '/reset-password'), password: 'faculty-pass-1' });
    const login = await faculty.post('/api/auth/login', { door: 'faculty', email: 'ravi@example.com', password: 'faculty-pass-1' });
    assert.equal(login.body.user.role, 'faculty');
    assert.equal(login.body.user.emailVerified, true, 'opening the emailed link proves the address');
    faculty.id = made.id;
    const saved = await admin.post('/api/admin/batches', {
      name: 'Morning batch', programSlug: PROGRAM, facultyId: made.id, timing: 'Mon to Fri, 10 AM', place: 'Lab 1',
      startDate: '2027-01-15', seats: 2, status: 'joining',
    });
    batch = saved.body.batches[0];
  });

  it('lets classroom students sit exams without videos, one by one, with a code from the instructor', async () => {
    const student = await app.student();
    await join(student, 'classroom', batch.id);
    const [one, two] = content.modules;
    let path = await pathOf(student);
    assert.equal(path.modules[0].chapters.length, 0);
    assert.equal(path.modules[0].exam.state, 'waiting');
    assert.equal((await student.post(`/api/learn/${PROGRAM}/exams/${one.id}/start`, { code: '123456' })).status, 403);

    const open = await faculty.post(`/api/faculty/batches/${batch.id}/open-exam`, { examKey: one.id, minutes: 30 });
    const { code } = open.body.openings[0];
    assert.match(code, /^\d{6}$/);
    path = await pathOf(student);
    assert.deepEqual([path.modules[0].exam.state, path.modules[0].exam.needsCode], ['open', true]);
    assert.ok(!JSON.stringify(path).includes(code), 'the code is never sent to the student');
    const wrong = await student.post(`/api/learn/${PROGRAM}/exams/${one.id}/start`, { code: '000000' });
    assert.equal(wrong.status, 403);
    assert.equal((await sitExam(student, one.id, true, code)).body.result.passed, true);

    // Module 2 is next, but the final exam still waits
    const secondCode = (await faculty.post(`/api/faculty/batches/${batch.id}/open-exam`, { examKey: two.id, minutes: 30 })).body.openings.find((item: any) => item.examKey === two.id).code;
    const finalCode = (await faculty.post(`/api/faculty/batches/${batch.id}/open-exam`, { examKey: 'final', minutes: 30 })).body.openings.find((item: any) => item.examKey === 'final').code;
    assert.equal((await student.post(`/api/learn/${PROGRAM}/exams/final/start`, { code: finalCode })).status, 403);
    await sitExam(student, two.id, true, secondCode);
    const last = await sitExam(student, 'final', true, finalCode);
    assert.ok(last.body.result.certificateNo);
  });

  it('closes the exam after the set time or when the instructor stops it', async () => {
    const student = await app.student();
    await join(student, 'classroom', batch.id);
    const [one] = content.modules;
    const { code } = (await faculty.post(`/api/faculty/batches/${batch.id}/open-exam`, { examKey: one.id, minutes: 10 })).body.openings.find((item: any) => item.examKey === one.id);
    await faculty.post(`/api/faculty/batches/${batch.id}/close-exam`, { examKey: one.id });
    assert.equal((await student.post(`/api/learn/${PROGRAM}/exams/${one.id}/start`, { code })).status, 403);
    const again = (await faculty.post(`/api/faculty/batches/${batch.id}/open-exam`, { examKey: one.id, minutes: 10 })).body.openings.find((item: any) => item.examKey === one.id);
    app.clock.time += 11 * MINUTE;
    assert.equal((await student.post(`/api/learn/${PROGRAM}/exams/${one.id}/start`, { code: again.code })).status, 403);
    assert.equal((await student.get(`/api/courses/${PROGRAM}/chapters/${one.chapters[1].id}/play`)).status, 403, 'videos belong to the online course');
  });

  it('shows faculty only their own batches and courses', async () => {
    const other = app.client();
    await admin.post('/api/admin/people', { role: 'faculty', fullName: 'Other Person', email: 'other@example.com', phone: '9876500001' });
    await other.post('/api/auth/reset-password', { token: app.linkFor('other@example.com', '/reset-password'), password: 'faculty-pass-2' });
    await other.post('/api/auth/login', { door: 'faculty', email: 'other@example.com', password: 'faculty-pass-2' });
    assert.equal((await faculty.get('/api/faculty/home')).body.batches.length, 1);
    assert.equal((await other.get('/api/faculty/home')).body.batches.length, 0);
    assert.equal((await other.get(`/api/faculty/batches/${batch.id}`)).status, 404);
    assert.equal((await other.post(`/api/faculty/batches/${batch.id}/open-exam`, { examKey: 'final', minutes: 30 })).status, 404);
    for (const url of ['/api/admin/students', '/api/admin/orders', '/api/admin/certificates', '/api/admin/desk/search?q=asha']) {
      assert.equal((await faculty.get(url)).status, 403, url);
    }
    const student = await app.student();
    assert.equal((await student.get('/api/faculty/home')).status, 403);

    // Work is visible only to people who teach the course
    await join(student);
    for (const chapter of content.modules[0].chapters) await watchAll(student, chapter);
    await student.post(`/api/learn/${PROGRAM}/activities/${content.modules[0].activities[0].id}`, { answer: 'print(2)' });
    const mine = (await faculty.get('/api/faculty/work')).body.work.find((item: any) => item.userId === student.id);
    assert.equal(mine.answer, 'print(2)');
    assert.equal((await other.get('/api/faculty/work')).body.work.length, 0);
    const url = `/api/faculty/work/${student.id}/${PROGRAM}/${mine.activityId}`;
    assert.equal((await other.post(url, { status: 'approved', feedback: '' })).status, 404);
    assert.equal((await faculty.post(url, { status: 'redo', feedback: '' })).status, 400, 'sending back needs a reason');
    await faculty.post(url, { status: 'approved', feedback: 'Good work' });
    const saved = (await pathOf(student)).modules[0].activities[0];
    assert.deepEqual([saved.status, saved.feedback], ['approved', 'Good work']);
    assert.equal((await student.post(`/api/learn/${PROGRAM}/activities/${mine.activityId}`, { answer: 'changed' })).status, 409);
  });

  it('lets faculty edit their profile but not their courses or visibility', async () => {
    const profile = { specialization: 'Python', qualification: 'M.Tech', bio: 'Ten years of teaching.', photo: '', programSlugs: ['x'], showOnWebsite: true };
    const saved = (await faculty.put('/api/faculty/profile', profile)).body.profile;
    assert.deepEqual([saved.specialization, saved.programSlugs, saved.showOnWebsite], ['Python', [], false]);
    assert.equal((await app.client().get('/api/trainers')).body.trainers.length, 0);
    await admin.put(`/api/admin/faculty/${faculty.id}`, { ...profile, programSlugs: [PROGRAM] });
    const [trainer] = (await app.client().get('/api/trainers')).body.trainers;
    assert.equal(trainer.name, 'Ravi Kumar');
    assert.ok(!JSON.stringify(trainer).includes('ravi@example.com'));
  });

  it('shows the class timetable to the batch', async () => {
    const student = await app.student();
    await join(student, 'classroom', batch.id);
    const startsAt = new Date(app.clock.time + 60 * MINUTE).toISOString();
    const endsAt = new Date(app.clock.time + 120 * MINUTE).toISOString();
    assert.equal((await faculty.post(`/api/faculty/batches/${batch.id}/classes`, { startsAt: endsAt, endsAt: startsAt, topic: 'Loops', place: '' })).status, 400);
    await faculty.post(`/api/faculty/batches/${batch.id}/classes`, { startsAt, endsAt, topic: 'Loops', place: 'Lab 1' });
    assert.equal((await student.get('/api/me/learning')).body.classes[0].topic, 'Loops');
    assert.equal((await faculty.get('/api/faculty/home')).body.classes[0].batchName, 'Morning batch');
  });
});
