import { Check, X } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { Button } from '../components/common/Button';
import { RequireAuth } from '../components/platform/RequireAuth';
import { Badge, Card, LoadError, Notice, PageLoader } from '../components/platform/ui';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { api } from '../lib/api';
import { dateTime, plural } from '../lib/format';
import { useLoad } from '../lib/hooks';
import type { AttemptResult, NextStep } from '../types/platform';

function Result() {
  const { features } = useAuth();
  const { id = '' } = useParams();
  const { data, error, loading, reload } = useLoad(
    () => api.get<{ result: AttemptResult; next: NextStep }>(`/attempts/${id}/result`),
    [id]
  );
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const { result, next } = data;

  return (
    <div className="max-w-[860px] mx-auto px-5 sm:px-8 py-8 sm:py-12">
      <Breadcrumb items={[{ label: 'My Exams', to: '/dashboard/exams' }, { label: 'Result' }]} />
      <h1 className="mt-5 font-display text-2xl sm:text-3xl font-extrabold text-[#0F273B]">{result.examTitle}</h1>
      <p className="mt-1.5 text-sm text-[#526270]">{result.submittedAt && dateTime(result.submittedAt)}</p>

      {result.autoSubmitted && (
        <Notice className="mt-5">Time ended, so the exam was submitted with your saved answers.</Notice>
      )}

      <div className="mt-6 bg-navy-circuit rounded-[24px] p-6 sm:p-8 text-white">
        <Badge tone={result.passed ? 'green' : 'amber'}>{result.passed ? 'Passed' : 'Not passed yet'}</Badge>
        <p className="mt-4 font-display text-5xl font-extrabold tabular-nums">{result.percent}%</p>
        <p className="mt-2 text-sm text-slate-200">
          {result.score} of {result.totalMarks} marks. You need {result.passPercent}% to pass.
        </p>
        <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
          {[
            ['Correct', result.correct],
            ['Wrong', result.wrong],
            ['Skipped', result.skipped],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-white/10 py-3">
              <dd className="font-display text-2xl font-extrabold tabular-nums">{value}</dd>
              <dt className="text-xs text-slate-200">{label}</dt>
            </div>
          ))}
        </dl>
      </div>

      {result.certificateNo ? (
        <div className="mt-6 rounded-[24px] bg-[#EAF8EE] border border-[#BDE8CA] p-6">
          <h2 className="font-display text-xl font-extrabold text-[#0F273B]">You completed the course!</h2>
          <p className="mt-1.5 text-[15px] text-[#334756]">Your certificate is ready.{features.emailEnabled && ' We have emailed you a copy too.'}</p>
          <Button to={`/certificates/${result.certificateNo}`} className="mt-4">
            Open my certificate
          </Button>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {result.passed ? (
            <>
              {next.href && <Button to={next.href}>{next.label}</Button>}
              <p className="basis-full text-sm text-[#526270]">
                +50 points. Next: {next.title}
              </p>
            </>
          ) : (
            result.attemptsLeft > 0 && <Button to={`/learn/${result.programSlug}/exam/${result.examKey}`}>Try again</Button>
          )}
          <Button to={`/learn/${result.programSlug}`} variant="outline">
            Back to the course
          </Button>
        </div>
      )}
      {!result.review && result.attemptsLeft > 0 && (
        <p className="mt-4 text-sm text-[#526270]">
          You have {plural(result.attemptsLeft, 'attempt')} left, so correct answers are not shown yet.
        </p>
      )}

      {result.review && (
        <section className="mt-10">
          <h2 className="font-display text-xl font-extrabold text-[#0F273B]">Your answers</h2>
          <ol className="mt-4 space-y-4">
            {result.review.map((item, index) => (
              <li key={item.id}>
                <Card className="p-5 sm:p-6">
                  <p className="font-semibold text-[#0F273B] leading-relaxed whitespace-pre-wrap">
                    {index + 1}. {item.text}
                  </p>
                  <ul className="mt-3 space-y-2">
                    {item.options.map((option, optionIndex) => {
                      const right = optionIndex === item.correctIndex;
                      const mine = optionIndex === item.chosen;
                      return (
                        <li
                          key={optionIndex}
                          className={`flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-sm ${
                            right ? 'bg-[#EAF8EE]' : mine ? 'bg-[#FEF4F4]' : ''
                          }`}
                        >
                          <span className="w-4 shrink-0 mt-0.5">
                            {right && <Check className="w-4 h-4 text-[#13753F]" aria-label="Correct answer" />}
                            {mine && !right && <X className="w-4 h-4 text-[#B42318]" aria-label="Wrong answer" />}
                          </span>
                          <span className="min-w-0 whitespace-pre-wrap">
                            {option}
                            {mine && <span className="font-semibold text-[#526270]"> (your answer)</span>}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  {item.chosen === null && <p className="mt-2 text-sm font-semibold text-[#526270]">You skipped this.</p>}
                  {item.explanation && (
                    <p className="mt-3 text-sm text-[#526270] leading-relaxed whitespace-pre-wrap">{item.explanation}</p>
                  )}
                </Card>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

export function ExamResult() {
  usePageMeta({ title: 'Exam Result | SSR Tech Hub', description: 'Your exam result.' });
  return (
    <RequireAuth>
      <Result />
    </RequireAuth>
  );
}
