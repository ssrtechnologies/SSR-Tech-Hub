import { useEffect, useState, type FormEvent } from 'react';
import { BookOpenText, Check, ClipboardCheck, Lock, PenLine, PlayCircle, Trophy, type LucideIcon } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Breadcrumb } from '../../components/common/Breadcrumb';
import { Button } from '../../components/common/Button';
import { NextStepCard, ProgressBar } from '../../components/platform/learning';
import { RequireAuth } from '../../components/platform/RequireAuth';
import { Badge, BusyButton, Card, EmptyState, LoadError, Notice, PageLoader, TextArea, TextField } from '../../components/platform/ui';
import { usePageMeta } from '../../hooks/usePageMeta';
import { api } from '../../lib/api';
import { plural, videoLength } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { LearningPath, PathExam, PathModule } from '../../types/platform';
import { examBadge } from '../dashboard/MyExams';

export function CoursePath() {
  usePageMeta({ title: 'My Course | SSR Tech Hub', description: 'Your lessons, notes, quizzes and exams.' });
  return (
    <RequireAuth>
      <PathPage />
    </RequireAuth>
  );
}

function PathPage() {
  const { slug = '' } = useParams();
  const { hash } = useLocation();
  const { data, setData, error, loading, reload } = useLoad(() => api.get<{ path: LearningPath }>(`/learn/${slug}`), [slug]);

  useEffect(() => {
    // The next-step button can point at one activity on this page.
    if (data && hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'center' });
  }, [data, hash]);

  if (loading) return <PageLoader label="Opening your course" />;
  if (error?.status === 403) {
    return (
      <div className="max-w-[720px] mx-auto px-5 py-16">
        <EmptyState title="You have not joined this course yet" action={<Button to={`/programs/${slug}`}>See this course</Button>} />
      </div>
    );
  }
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const { path } = data;

  return (
    <div className="bg-[#F4F8FA] min-h-[70vh]">
      <div className="max-w-[1080px] mx-auto px-5 sm:px-8 py-8 sm:py-10">
        <Breadcrumb items={[{ label: 'My Learning', to: '/dashboard' }, { label: path.title }]} />
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <p className="text-sm font-semibold text-[#04798C]">
              {path.mode === 'online' ? 'Online course' : `Classroom course${path.batch ? ` · ${path.batch.name}` : ''}`}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-[32px] font-extrabold tracking-tight leading-tight text-[#0F273B]">{path.title}</h1>
            <div className="mt-5 max-w-md">
              <div className="flex items-baseline justify-between mb-2 text-sm text-[#526270]">
                <span>{path.completed ? 'Course complete' : 'Your progress'}</span>
                <span className="font-display text-xl font-extrabold text-[#0F273B] tabular-nums">{path.percent}%</span>
              </div>
              <ProgressBar percent={path.percent} label="Course progress" />
            </div>
          </div>
          <div className="lg:col-span-5">
            <NextStepCard next={path.next} />
          </div>
        </div>

        <ol className="mt-9 space-y-5">
          {path.modules.map((module, index) => (
            <ModuleCard key={module.id} slug={path.slug} number={index + 1} module={module} online={path.mode === 'online'} onChange={(next) => setData({ path: next })} />
          ))}
        </ol>
        {path.modules.length === 0 && <EmptyState title="Lessons are being added">Your instructor will tell you when they are ready.</EmptyState>}

        {path.finalExam && (
          <Card className="mt-5 p-5 sm:p-7 border-2 !border-[#0F273B]">
            <div className="flex items-start gap-4">
              <Trophy className="w-8 h-8 shrink-0 text-[#E8871E]" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl font-extrabold text-[#0F273B]">Final exam and certificate</h2>
                <p className="mt-1 text-sm text-[#526270]">Pass this exam to finish the course. Your certificate is made at once.</p>
                <ExamRow slug={path.slug} exam={path.finalExam} plain />
                {path.certificateNo && (
                  <Button to={`/certificates/${path.certificateNo}`} variant="green" className="mt-4">
                    Open certificate
                  </Button>
                )}
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

interface ModuleCardProps {
  slug: string;
  number: number;
  module: PathModule;
  online: boolean;
  onChange: (path: LearningPath) => void;
}

function ModuleCard({ slug, number, module, online, onChange }: ModuleCardProps) {
  const [open, setOpen] = useState(module.state === 'open');
  const done = module.state === 'done';
  const steps = module.chapters.length + (module.quiz ? 1 : 0) + module.activities.length;
  const panelId = `module-${module.id}`;
  return (
    <li>
      <Card className={module.state === 'locked' ? 'opacity-90' : ''}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((prev) => !prev)}
          className="w-full flex items-center gap-4 p-5 sm:p-6 text-left cursor-pointer"
        >
          <span
            className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center font-display text-lg font-extrabold ${
              done ? 'bg-[#6BD38B] text-[#0F273B]' : module.state === 'open' ? 'bg-[#04798C] text-white' : 'bg-[#E3ECF1] text-[#526270]'
            }`}
            aria-hidden="true"
          >
            {done ? <Check className="w-5 h-5" /> : module.state === 'locked' ? <Lock className="w-4.5 h-4.5" /> : number}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-[#526270]">
              Module {number}
              {done ? ' · Done' : module.state === 'locked' ? ' · Locked' : ''}
            </span>
            <span className="block font-display text-lg font-extrabold text-[#0F273B] leading-snug">{module.title}</span>
          </span>
          <span className="hidden sm:block text-sm text-[#526270]">
            {online && steps > 0 ? plural(steps, 'step') : ''}
            {module.exam && (online && steps > 0 ? ' and an exam' : 'Exam')}
          </span>
        </button>
        {open && (
          <div id={panelId} className="px-5 sm:px-6 pb-6 -mt-1">
            {module.summary && <p className="mb-4 text-[15px] text-[#243647] leading-relaxed">{module.summary}</p>}
            <ul className="space-y-2">
              {module.chapters.map((chapter) => (
                <Step
                  key={chapter.id}
                  Icon={PlayCircle}
                  title={chapter.title}
                  detail={`Video · ${videoLength(chapter.seconds)}${chapter.percent > 0 && !chapter.done ? ` · ${chapter.percent}% watched` : ''}`}
                  open={chapter.open || chapter.done}
                  done={chapter.done}
                  to={`/learn/${slug}/chapter/${chapter.id}`}
                />
              ))}
              {module.hasNotes && (
                <Step
                  Icon={BookOpenText}
                  title="Notes"
                  detail={module.notesReady ? 'Definitions and explanations' : online ? 'Opens after the videos' : 'Opens when you reach this module'}
                  open={module.notesReady}
                  to={`/learn/${slug}/notes/${module.id}`}
                />
              )}
              {module.quiz && (
                <Step
                  Icon={ClipboardCheck}
                  title="Quiz"
                  detail={`${plural(module.quiz.questions, 'question')}${module.quiz.best !== null ? ` · Best ${module.quiz.best}%` : ''}${online ? '' : ' · Practice'}`}
                  open={module.quiz.open}
                  done={module.quiz.passed}
                  to={`/learn/${slug}/quiz/${module.id}`}
                />
              )}
              {module.activities.map((activity) => (
                <ActivityStep key={activity.id} slug={slug} activity={activity} onChange={onChange} />
              ))}
            </ul>
            {module.exam && <ExamRow slug={slug} exam={module.exam} />}
          </div>
        )}
      </Card>
    </li>
  );
}

function Step({ Icon, title, detail, open, done = false, to }: { Icon: LucideIcon; title: string; detail: string; open: boolean; done?: boolean; to: string }) {
  const inside = (
    <>
      <Icon className={`w-5 h-5 shrink-0 ${open ? 'text-[#04798C]' : 'text-[#7C909E]'}`} aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-[#0F273B]">{title}</span>
        <span className="block text-sm text-[#526270]">{detail}</span>
      </span>
      {done ? (
        <Check className="w-5 h-5 shrink-0 text-[#13753F]" aria-label="Done" />
      ) : (
        !open && <Lock className="w-4 h-4 shrink-0 text-[#7C909E]" aria-label="Locked" />
      )}
    </>
  );
  const look = 'flex items-center gap-3.5 rounded-2xl border px-4 py-3 min-h-[60px]';
  return (
    <li>
      {open ? (
        <Link to={to} className={`${look} border-[#D3E0E8] hover:border-[#04798C] hover:bg-[#F9FCFD] transition-colors`}>
          {inside}
        </Link>
      ) : (
        <div className={`${look} border-transparent bg-[#F4F8FA]`}>{inside}</div>
      )}
    </li>
  );
}

const activityBadge = {
  todo: null,
  submitted: { label: 'Sent', tone: 'teal' },
  approved: { label: 'Approved', tone: 'green' },
  redo: { label: 'Please redo', tone: 'amber' },
} as const;

function ActivityStep({ slug, activity, onChange }: { slug: string; activity: PathModule['activities'][number]; onChange: (path: LearningPath) => void }) {
  const [answer, setAnswer] = useState(activity.answer);
  const [editing, setEditing] = useState(false);
  const action = useAction();
  const badge = activityBadge[activity.status];
  const writing = activity.open && (activity.status === 'todo' || activity.status === 'redo' || editing);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const ok = await action.run(async () => {
      const { path } = await api.post<{ path: LearningPath }>(`/learn/${slug}/activities/${activity.id}`, { answer });
      onChange(path);
    });
    if (ok) setEditing(false);
  };

  return (
    <li id={activity.id} className={`rounded-2xl border px-4 py-3 ${activity.open ? 'border-[#D3E0E8]' : 'border-transparent bg-[#F4F8FA]'}`}>
      <div className="flex items-center gap-3.5 min-h-[36px]">
        <PenLine className={`w-5 h-5 shrink-0 ${activity.open ? 'text-[#04798C]' : 'text-[#7C909E]'}`} aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-[#0F273B]">{activity.title}</span>
          <span className="block text-sm text-[#526270]">Activity</span>
        </span>
        {badge && <Badge tone={badge.tone}>{badge.label}</Badge>}
        {!activity.open && <Lock className="w-4 h-4 shrink-0 text-[#7C909E]" aria-label="Locked" />}
      </div>
      {activity.open && (
        <div className="mt-3 sm:pl-[34px]">
          <p className="text-[15px] text-[#243647] leading-relaxed whitespace-pre-wrap">{activity.instructions}</p>
          {activity.feedback && (
            <Notice tone={activity.status === 'redo' ? 'warning' : 'success'} className="mt-3">
              <strong>Your instructor says:</strong> {activity.feedback}
            </Notice>
          )}
          {writing ? (
            <form onSubmit={submit} className="mt-4 space-y-3">
              {activity.answerType === 'link' ? (
                <TextField label="Link to your work" type="url" placeholder="https://" value={answer} onChange={setAnswer} error={action.fieldErrors.answer} />
              ) : (
                <TextArea label="Your answer" rows={5} value={answer} onChange={setAnswer} error={action.fieldErrors.answer} />
              )}
              {action.error && !action.fieldErrors.answer && <Notice tone="error">{action.error}</Notice>}
              <BusyButton busy={action.busy} type="submit" size="sm">Send my work</BusyButton>
            </form>
          ) : (
            <div className="mt-3 rounded-xl bg-[#F4F8FA] p-3.5 text-sm">
              <p className="whitespace-pre-wrap break-words">{activity.answer}</p>
              {activity.status === 'submitted' && (
                <button type="button" onClick={() => setEditing(true)} className="mt-2 font-semibold text-[#04798C] hover:underline cursor-pointer min-h-[32px]">
                  Change my answer
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function ExamRow({ slug, exam, plain = false }: { slug: string; exam: PathExam; plain?: boolean }) {
  const { label, tone } = examBadge[exam.state];
  return (
    <div className={`mt-4 flex flex-wrap items-center justify-between gap-4 ${plain ? '' : 'rounded-2xl bg-[#EAF6F8] p-4 sm:p-5'}`}>
      <div className="min-w-0 flex-1 basis-56">
        {!plain && <p className="font-display text-base font-extrabold text-[#0F273B]">Module exam</p>}
        <p className="text-sm text-[#334756]">
          {exam.reason ||
            `${plural(exam.questionCount, 'question')} · ${plural(exam.durationMinutes, 'minute')} · ${exam.passPercent}% to pass`}
        </p>
        {exam.bestPercent !== null && <p className="mt-0.5 text-sm font-semibold text-[#0F273B]">Best score {exam.bestPercent}%</p>}
      </div>
      {exam.state === 'open' ? (
        <Button to={exam.activeAttemptId ? `/exams/attempt/${exam.activeAttemptId}` : `/learn/${slug}/exam/${exam.key}`}>
          {exam.activeAttemptId ? 'Continue exam' : 'Open exam'}
        </Button>
      ) : (
        <Badge tone={tone}>{label}</Badge>
      )}
    </div>
  );
}
