import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { Breadcrumb } from '../../components/common/Breadcrumb';
import { Button } from '../../components/common/Button';
import { RequireAuth } from '../../components/platform/RequireAuth';
import { BusyButton, Card, LoadError, Notice, PageLoader } from '../../components/platform/ui';
import { usePageMeta } from '../../hooks/usePageMeta';
import { api } from '../../lib/api';
import { useAction, useLoad } from '../../lib/hooks';
import type { LearningPath, NextStep, QuizResult } from '../../types/platform';

interface QuizData {
  title: string;
  passPercent: number;
  questions: { id: string; text: string; options: string[] }[];
}

export function QuizPage() {
  usePageMeta({ title: 'Quiz | SSR Tech Hub', description: 'A short quiz.' });
  return (
    <RequireAuth>
      <Quiz />
    </RequireAuth>
  );
}

function Quiz() {
  const { slug = '', moduleId = '' } = useParams();
  const url = `/learn/${slug}/modules/${moduleId}/quiz`;
  const { data, error, loading, reload } = useLoad(() => api.get<QuizData>(url), [url]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [next, setNext] = useState<NextStep | null>(null);
  const action = useAction();
  if (loading) return <PageLoader label="Opening the quiz" />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const left = data.questions.filter((question) => answers[question.id] === undefined).length;

  const check = () =>
    action.run(async () => {
      setResult((await api.post<{ result: QuizResult }>(url, { answers })).result);
      setNext((await api.get<{ path: LearningPath }>(`/learn/${slug}`)).path.next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

  return (
    <div className="max-w-[780px] mx-auto px-4 sm:px-8 py-8 sm:py-12">
      <Breadcrumb items={[{ label: 'My course', to: `/learn/${slug}` }, { label: 'Quiz' }]} />
      <h1 className="mt-5 font-display text-2xl sm:text-3xl font-extrabold text-[#0F273B]">Quiz: {data.title}</h1>
      {!result && <p className="mt-2 text-[15px] text-[#526270]">No timer. Try as many times as you like. You need {data.passPercent}%.</p>}

      {result && (
        <div className="mt-6 bg-navy-circuit rounded-[24px] p-6 sm:p-8 text-white" role="status">
          <p className="font-display text-4xl font-extrabold tabular-nums">{result.percent}%</p>
          <p className="mt-2 text-[15px] text-slate-200">
            {result.passed ? 'Well done, +20 points. This quiz is finished.' : `You need ${result.passPercent}%. Read the explanations and try again.`}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {result.passed && next ? (
              <Button to={next.href || `/learn/${slug}`} variant="green">{next.label || 'Back to the course'}</Button>
            ) : (
              <Button
                variant="green"
                onClick={() => {
                  setResult(null);
                  setAnswers({});
                }}
              >
                Try again
              </Button>
            )}
            <Button to={`/learn/${slug}`} variant="outlineDark">Back to the course</Button>
          </div>
        </div>
      )}

      <ol className="mt-6 space-y-5">
        {data.questions.map((question, index) => {
          const review = result?.review.find((item) => item.id === question.id);
          return (
            <li key={question.id}>
              <Card className="p-5 sm:p-6">
                <fieldset disabled={result !== null}>
                  <legend className="text-[16.5px] font-semibold text-[#0F273B] leading-relaxed whitespace-pre-wrap">
                    {index + 1}. {question.text}
                  </legend>
                  <div className="mt-4 space-y-2.5">
                    {question.options.map((option, optionIndex) => {
                      const chosen = answers[question.id] === optionIndex;
                      const right = review?.correctIndex === optionIndex;
                      const look = review
                        ? right
                          ? 'border-[#2F9E5B] bg-[#EAF8EE]'
                          : chosen
                            ? 'border-[#D27B7B] bg-[#FEF4F4]'
                            : 'border-[#E2EBEF]'
                        : chosen
                          ? 'border-[#04798C] bg-[#E3F3F6]'
                          : 'border-[#D3E0E8] hover:border-[#04798C]/60 cursor-pointer';
                      return (
                        <label key={optionIndex} className={`flex items-start gap-3 rounded-2xl border px-4 py-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#04798C] ${look}`}>
                          <input
                            type="radio"
                            name={question.id}
                            checked={chosen}
                            onChange={() => setAnswers((prev) => ({ ...prev, [question.id]: optionIndex }))}
                            className="mt-1 w-4.5 h-4.5 accent-[#04798C] shrink-0"
                          />
                          <span className="min-w-0 flex-1 text-[15.5px] leading-relaxed whitespace-pre-wrap">{option}</span>
                          {review && right && <Check className="w-5 h-5 shrink-0 text-[#13753F]" aria-label="Correct answer" />}
                          {review && chosen && !right && <X className="w-5 h-5 shrink-0 text-[#B42318]" aria-label="Wrong answer" />}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                {review?.explanation && <p className="mt-4 text-sm text-[#334756] leading-relaxed whitespace-pre-wrap">{review.explanation}</p>}
              </Card>
            </li>
          );
        })}
      </ol>
      {!result && (
        <div className="mt-6">
          {action.error && <Notice tone="error" className="mb-4">{action.error}</Notice>}
          <BusyButton busy={action.busy} size="lg" className="w-full sm:w-auto" disabled={left > 0} onClick={() => void check()}>
            {left > 0 ? `${left} left to answer` : 'Check my answers'}
          </BusyButton>
        </div>
      )}
    </div>
  );
}
