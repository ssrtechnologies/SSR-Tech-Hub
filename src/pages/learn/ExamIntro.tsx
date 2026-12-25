import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Breadcrumb } from '../../components/common/Breadcrumb';
import { Button } from '../../components/common/Button';
import { RequireAuth } from '../../components/platform/RequireAuth';
import { BusyButton, Card, CheckField, EmptyState, LoadError, Notice, PageLoader, TextField } from '../../components/platform/ui';
import { usePageMeta } from '../../hooks/usePageMeta';
import { api } from '../../lib/api';
import { plural } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { LearningPath } from '../../types/platform';

export function ExamIntro() {
  usePageMeta({ title: 'Exam Instructions | SSR Tech Hub', description: 'Read the instructions before you start.' });
  return (
    <RequireAuth>
      <Intro />
    </RequireAuth>
  );
}

function Intro() {
  const { slug = '', examKey = '' } = useParams();
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [code, setCode] = useState('');
  const action = useAction();
  const { data, error, loading, reload } = useLoad(() => api.get<{ path: LearningPath }>(`/learn/${slug}`), [slug]);

  if (loading) return <PageLoader label="Opening the exam" />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const { path } = data;
  const exam = examKey === 'final' ? path.finalExam : (path.modules.find((module) => module.id === examKey)?.exam ?? null);
  if (!exam || exam.state !== 'open') {
    return (
      <div className="max-w-[720px] mx-auto px-5 py-16">
        <EmptyState
          title={exam?.state === 'passed' ? 'You already passed this exam' : 'This exam is not open yet'}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button to={`/learn/${slug}`}>Back to the course</Button>
              {exam?.state === 'waiting' && <Button variant="outline" onClick={() => void reload()}>Check again</Button>}
            </div>
          }
        >
          {exam?.reason}
        </EmptyState>
      </div>
    );
  }

  const start = (event: FormEvent) => {
    event.preventDefault();
    void action.run(async () => {
      const { attemptId } = await api.post<{ attemptId: string }>(`/learn/${slug}/exams/${examKey}/start`, { code });
      navigate(`/exams/attempt/${attemptId}`, { replace: true });
    });
  };

  const facts = [
    ['Time', plural(exam.durationMinutes, 'minute')],
    ['Questions', String(exam.questionCount)],
    ['Marks to pass', `${exam.passPercent}%`],
    ['Wrong answer', exam.negativeMarks > 0 ? `−${exam.negativeMarks}` : 'No marks cut'],
    ['Attempts left', String(exam.attemptsLeft)],
  ];

  return (
    <div className="max-w-[820px] mx-auto px-5 sm:px-8 py-8 sm:py-12">
      <Breadcrumb items={[{ label: path.title, to: `/learn/${slug}` }, { label: 'Exam' }]} />
      <h1 className="mt-5 font-display text-2xl sm:text-3xl font-extrabold text-[#0F273B]">{exam.title}</h1>
      <dl className="mt-7 grid grid-cols-2 sm:grid-cols-5 gap-3">
        {facts.map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-[#F4F8FA] px-4 py-3.5">
            <dt className="text-xs text-[#526270]">{label}</dt>
            <dd className="mt-0.5 font-display text-base font-bold text-[#0F273B]">{value}</dd>
          </div>
        ))}
      </dl>
      <Card className="mt-7 p-6">
        <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Before you start</h2>
        <ul className="mt-3 space-y-2.5 text-[15px] text-[#243647] leading-relaxed list-disc pl-5">
          <li>The timer starts when you press Start and does not stop if you close or refresh the page.</li>
          <li>Your answers are saved as you go. If your internet drops, open the exam again and continue.</li>
          <li>When time ends, the exam is submitted by itself with your saved answers.</li>
          <li>Mark a question for review if you want to come back to it. Marked answers still count.</li>
        </ul>
        <form onSubmit={start} className="mt-6 space-y-5">
          {exam.needsCode && (
            <TextField
              label="Exam code"
              hint="Your instructor shows this 6-digit code in the room"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              className="max-w-[260px]"
              value={code}
              onChange={setCode}
              error={action.fieldErrors.code}
            />
          )}
          <CheckField label="I have read this and I am ready" checked={ready} onChange={setReady} />
          {action.error && !action.fieldErrors.code && <Notice tone="error">{action.error}</Notice>}
          <BusyButton busy={action.busy} type="submit" size="lg" className="w-full sm:w-auto" disabled={!ready || (exam.needsCode && code.trim().length !== 6)}>
            Start exam
          </BusyButton>
        </form>
      </Card>
    </div>
  );
}
