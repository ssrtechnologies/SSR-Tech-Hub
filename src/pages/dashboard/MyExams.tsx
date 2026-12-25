import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Badge, Card, EmptyState, LoadError, PageLoader } from '../../components/platform/ui';
import { api } from '../../lib/api';
import { dateTime, plural } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import type { AttemptSummary, LearningPath } from '../../types/platform';

export const examBadge = {
  locked: { label: 'Locked', tone: 'grey' },
  waiting: { label: 'Waiting for instructor', tone: 'amber' },
  open: { label: 'Open now', tone: 'teal' },
  passed: { label: 'Passed', tone: 'green' },
  used_up: { label: 'No attempts left', tone: 'red' },
} as const;

export function MyExams() {
  const { data, error, loading, reload } = useLoad(
    () =>
      Promise.all([
        api.get<{ paths: LearningPath[] }>('/me/learning'),
        api.get<{ attempts: AttemptSummary[] }>('/me/attempts'),
      ]).then(([a, b]) => ({ paths: a.paths, attempts: b.attempts })),
    []
  );
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const { paths, attempts } = data;
  if (paths.length === 0) {
    return (
      <EmptyState title="No exams yet" action={<Button to="/programs">Explore courses</Button>}>
        The exams of your courses will be listed here.
      </EmptyState>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-6 min-w-0">
        {paths.map((path) => {
          const exams = [...path.modules.map((module) => module.exam), path.finalExam].filter((exam) => exam !== null);
          return (
            <Card key={path.slug} className="p-5 sm:p-6">
              <h2 className="font-display text-lg font-extrabold text-[#0F273B]">{path.title}</h2>
              <ol className="mt-3 divide-y divide-[#EDF2F5]">
                {exams.map((exam) => {
                  const { label, tone } = examBadge[exam.state];
                  return (
                    <li key={exam.key} className="py-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 flex-1 basis-60">
                        <p className="font-semibold text-[15px] text-[#0F273B]">{exam.title}</p>
                        <p className="mt-0.5 text-sm text-[#526270]">
                          {exam.reason || `${plural(exam.questionCount, 'question')} · ${plural(exam.durationMinutes, 'minute')}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {exam.bestPercent !== null && <span className="text-sm font-bold tabular-nums">{exam.bestPercent}%</span>}
                        {exam.state === 'open' ? (
                          <Button
                            size="sm"
                            to={exam.activeAttemptId ? `/exams/attempt/${exam.activeAttemptId}` : `/learn/${path.slug}/exam/${exam.key}`}
                          >
                            {exam.activeAttemptId ? 'Continue' : 'Open exam'}
                          </Button>
                        ) : (
                          <Badge tone={tone}>{label}</Badge>
                        )}
                      </div>
                    </li>
                  );
                })}
                {exams.length === 0 && <li className="py-3 text-sm text-[#526270]">Exams are being prepared.</li>}
              </ol>
            </Card>
          );
        })}
      </div>
      <Card className="lg:col-span-4 p-5 sm:p-6">
        <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Past results</h2>
        <ul className="mt-3 divide-y divide-[#EDF2F5]">
          {attempts
            .filter((attempt) => attempt.status === 'submitted')
            .map((attempt) => (
              <li key={attempt.id} className="py-3 text-sm">
                <Link to={`/exams/result/${attempt.id}`} className="group flex items-start justify-between gap-3">
                  <span>
                    <span className="font-semibold text-[#0F273B] group-hover:text-[#04798C]">{attempt.examTitle}</span>
                    <span className="block text-[#526270]">{dateTime(attempt.startedAt)}</span>
                  </span>
                  <Badge tone={attempt.passed ? 'green' : 'red'}>{attempt.percent}%</Badge>
                </Link>
              </li>
            ))}
          {attempts.every((attempt) => attempt.status !== 'submitted') && (
            <li className="py-3 text-sm text-[#526270]">Your results will appear here.</li>
          )}
        </ul>
      </Card>
    </div>
  );
}
