import { useCallback, useEffect, useRef, useState } from 'react';
import { Bookmark, Check, Clock, Loader2, WifiOff } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { BusyButton, Dialog, LoadError, Notice, PageLoader } from '../components/platform/ui';
import { usePageMeta } from '../hooks/usePageMeta';
import { api, ApiError } from '../lib/api';
import { countdown, plural } from '../lib/format';
import { useLoad } from '../lib/hooks';
import type { AttemptPaper } from '../types/platform';

type AttemptResponse = { status: 'submitted' } | { status: 'in_progress'; paper: AttemptPaper };
type SaveState = 'saved' | 'saving' | 'offline';

export function ExamRoom() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  usePageMeta({ title: 'Exam | SSR Tech Hub', description: 'Timed online exam.' });
  const { data, error, loading, reload } = useLoad(() => api.get<AttemptResponse>(`/attempts/${id}`), [id]);
  const submitted = data?.status === 'submitted';

  useEffect(() => {
    if (submitted) navigate(`/exams/result/${id}`, { replace: true });
  }, [submitted, id, navigate]);

  if (loading || submitted) return <PageLoader label="Opening your exam" />;
  if (error) {
    return (
      <div className="max-w-lg mx-auto px-5 py-16 text-center">
        <LoadError error={error} onRetry={reload} />
        <Button to="/dashboard/exams" variant="ghost">
          Go to My Exams
        </Button>
      </div>
    );
  }
  return data?.status === 'in_progress' ? <Paper key={id} first={data.paper} /> : null;
}

function Paper({ first }: { first: AttemptPaper }) {
  const navigate = useNavigate();
  const { id, questions, expiresAt } = first;
  const [answers, setAnswers] = useState(first.answers);
  const [marked, setMarked] = useState(first.marked);
  const [index, setIndex] = useState(0);
  const [visited, setVisited] = useState<Set<string>>(() => new Set([questions[0].id, ...Object.keys(first.answers)]));
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [replaced, setReplaced] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // The server's clock decides. This is how far this device's clock is from it.
  const offset = useRef(first.serverNow - Date.now());
  const timeLeft = useCallback(() => expiresAt - (Date.now() + offset.current), [expiresAt]);
  const [left, setLeft] = useState(timeLeft);

  const sheet = useRef({ answers: first.answers, marked: first.marked });
  const rev = useRef(first.rev);
  const dirty = useRef(false);
  const saving = useRef(false);
  const finished = useRef(false);
  const retry = useRef<number | undefined>(undefined);

  const adopt = useCallback((paper: AttemptPaper) => {
    offset.current = paper.serverNow - Date.now();
    rev.current = paper.rev;
    sheet.current = { answers: paper.answers, marked: paper.marked };
    setAnswers(paper.answers);
    setMarked(paper.marked);
  }, []);

  const finish = useCallback(() => {
    finished.current = true;
    window.clearTimeout(retry.current);
    navigate(`/exams/result/${id}`, { replace: true });
  }, [id, navigate]);

  const save = useCallback(async () => {
    if (saving.current || finished.current || !dirty.current) return;
    saving.current = true;
    dirty.current = false;
    setSaveState('saving');
    try {
      const reply = await api.put<{ saved: true; serverNow: number } | { saved: false; paper: AttemptPaper }>(
        `/attempts/${id}/answers`,
        { ...sheet.current, rev: rev.current + 1 }
      );
      if (reply.saved) {
        rev.current += 1;
        offset.current = reply.serverNow - Date.now();
      } else {
        // The exam was continued in another window, so its newer answers are shown here.
        dirty.current = false;
        adopt(reply.paper);
        setReplaced(true);
      }
      setSaveState('saved');
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 410) {
        finish();
        return;
      }
      dirty.current = true;
      setSaveState('offline');
      retry.current = window.setTimeout(() => void save(), 3000);
      return;
    } finally {
      saving.current = false;
    }
    if (dirty.current) void save();
  }, [adopt, finish, id]);

  const change = (next: Partial<typeof sheet.current>) => {
    sheet.current = { ...sheet.current, ...next };
    if (next.answers) setAnswers(next.answers);
    if (next.marked) setMarked(next.marked);
    dirty.current = true;
    window.clearTimeout(retry.current);
    void save();
  };

  const submitLock = useRef(false);
  const submit = useCallback(async () => {
    if (submitLock.current || finished.current) return;
    submitLock.current = true;
    setSubmitting(true);
    try {
      // One step above any save that is still on its way, so the final answers always win.
      await api.post(`/attempts/${id}/submit`, { ...sheet.current, rev: rev.current + 2 });
      finish();
    } catch {
      // Keep trying. If time has ended, the server marks the saved answers anyway.
      submitLock.current = false;
      retry.current = window.setTimeout(() => void submit(), 3000);
    }
  }, [finish, id]);

  useEffect(() => {
    const tick = window.setInterval(() => {
      const next = timeLeft();
      setLeft(next);
      if (next <= 0) void submit();
    }, 250);
    // After sleep or a tab change, check the real time and state with the server.
    const onVisible = async () => {
      if (document.visibilityState !== 'visible' || finished.current) return;
      try {
        const reply = await api.get<AttemptResponse>(`/attempts/${id}`);
        if (reply.status === 'submitted') finish();
        else offset.current = reply.paper.serverNow - Date.now();
      } catch {
        // The next save or submit will try again.
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(retry.current);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [finish, id, submit, timeLeft]);

  const open = (next: number) => {
    setIndex(next);
    setVisited((prev) => new Set(prev).add(questions[next].id));
    window.scrollTo({ top: 0 });
  };

  const question = questions[index];
  const chosen = answers[question.id];
  const isMarked = marked.includes(question.id);
  const answeredCount = Object.keys(answers).length;
  const lowTime = left <= 5 * 60 * 1000;

  return (
    <div className="min-h-screen bg-[#F4F8FA]">
      <header className="sticky top-0 z-30 bg-[#0F273B] text-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <h1 className="font-display text-sm sm:text-base font-bold text-white truncate min-w-0">{first.examTitle}</h1>
          <div className="flex items-center gap-3 shrink-0">
            <p
              role="timer"
              aria-label="Time left"
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-base font-bold tabular-nums ${
                lowTime ? 'bg-[#FFC95C] text-[#0F273B]' : 'bg-white/12 text-white'
              }`}
            >
              <Clock className="w-4 h-4" aria-hidden="true" />
              {countdown(left)}
            </p>
            <Button variant="green" size="sm" onClick={() => setConfirming(true)}>
              Submit
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 items-start">
        <section className="lg:col-span-8 rounded-[24px] bg-white border border-[#E2EBEF] p-5 sm:p-8" aria-label="Question">
          {replaced && (
            <Notice tone="warning" className="mb-5">
              This exam is also open in another window. The newest answers are shown. Please use only one window.
            </Notice>
          )}
          <div className="flex items-center justify-between gap-3 text-sm text-[#526270]">
            <p className="font-semibold">
              Question {index + 1} of {questions.length}
            </p>
            <p>{plural(question.marks, 'mark')}</p>
          </div>
          <fieldset className="mt-4">
            <legend className="text-[17px] sm:text-lg font-semibold leading-relaxed text-[#0F273B] whitespace-pre-wrap">
              {question.text}
            </legend>
            <div className="mt-5 space-y-3">
              {question.options.map((option, optionIndex) => (
                <label
                  key={optionIndex}
                  className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 cursor-pointer transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#04798C] ${
                    chosen === optionIndex
                      ? 'border-[#04798C] bg-[#E3F3F6]'
                      : 'border-[#D3E0E8] hover:border-[#04798C]/60 hover:bg-[#F9FCFD]'
                  }`}
                >
                  <input
                    type="radio"
                    name={question.id}
                    checked={chosen === optionIndex}
                    onChange={() => change({ answers: { ...sheet.current.answers, [question.id]: optionIndex } })}
                    className="mt-1 w-4.5 h-4.5 accent-[#04798C] shrink-0"
                  />
                  <span className="text-[15.5px] text-[#202020] leading-relaxed whitespace-pre-wrap min-w-0">{option}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              aria-pressed={isMarked}
              onClick={() =>
                change({
                  marked: isMarked ? marked.filter((item) => item !== question.id) : [...marked, question.id],
                })
              }
            >
              <Bookmark className={`w-4 h-4 ${isMarked ? 'fill-current' : ''}`} aria-hidden="true" />
              {isMarked ? 'Marked for review' : 'Mark for review'}
            </Button>
            {chosen !== undefined && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  const next = { ...sheet.current.answers };
                  delete next[question.id];
                  change({ answers: next });
                }}
              >
                Clear answer
              </Button>
            )}
          </div>

          <div className="mt-6 pt-5 border-t border-[#EDF2F5] flex items-center justify-between gap-3">
            <Button variant="outline" disabled={index === 0} onClick={() => open(index - 1)}>
              Previous
            </Button>
            {index < questions.length - 1 ? (
              <Button onClick={() => open(index + 1)}>Next</Button>
            ) : (
              <Button onClick={() => setConfirming(true)}>Finish</Button>
            )}
          </div>
        </section>

        <aside className="lg:col-span-4 lg:sticky lg:top-24 rounded-[24px] bg-white border border-[#E2EBEF] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-[#0F273B]">Questions</h2>
            <p role="status" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526270]">
              {saveState === 'saved' && (
                <>
                  <Check className="w-3.5 h-3.5 text-[#13753F]" aria-hidden="true" /> Saved
                </>
              )}
              {saveState === 'saving' && (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> Saving
                </>
              )}
              {saveState === 'offline' && (
                <span className="inline-flex items-center gap-1.5 text-[#B42318]">
                  <WifiOff className="w-3.5 h-3.5" aria-hidden="true" /> No internet, trying again
                </span>
              )}
            </p>
          </div>
          <ol className="mt-4 grid grid-cols-6 sm:grid-cols-10 lg:grid-cols-6 gap-2">
            {questions.map((item, itemIndex) => {
              const answered = answers[item.id] !== undefined;
              const flag = marked.includes(item.id);
              const state = flag
                ? answered ? 'answered, marked for review' : 'marked for review'
                : answered ? 'answered' : visited.has(item.id) ? 'not answered' : 'not opened';
              const look = flag
                ? 'bg-[#FFE9B8] border-[#D9A93A] text-[#5C3D00]'
                : answered
                  ? 'bg-[#6BD38B] border-[#6BD38B] text-[#0F273B]'
                  : visited.has(item.id)
                    ? 'bg-white border-[#04798C] text-[#04798C]'
                    : 'bg-[#EEF3F6] border-[#EEF3F6] text-[#526270]';
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-label={`Question ${itemIndex + 1}, ${state}`}
                    aria-current={itemIndex === index ? 'true' : undefined}
                    onClick={() => open(itemIndex)}
                    className={`relative w-full aspect-square rounded-xl border-2 text-sm font-bold cursor-pointer ${look} ${
                      itemIndex === index ? 'ring-2 ring-offset-2 ring-[#0F273B]' : ''
                    }`}
                  >
                    {itemIndex + 1}
                    {flag && answered && (
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#13753F] border-2 border-white" />
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
          <ul className="mt-5 grid grid-cols-2 gap-2 text-xs text-[#526270]">
            {[
              ['bg-[#6BD38B] border-[#6BD38B]', 'Answered'],
              ['bg-white border-[#04798C]', 'Not answered'],
              ['bg-[#FFE9B8] border-[#D9A93A]', 'For review'],
              ['bg-[#EEF3F6] border-[#C6D6DF]', 'Not opened'],
            ].map(([look, label]) => (
              <li key={label} className="flex items-center gap-2">
                <span className={`w-4 h-4 rounded border-2 ${look}`} aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </aside>
      </main>

      {confirming && !submitting && (
        <Dialog title="Submit your exam?" onClose={() => setConfirming(false)}>
          <p className="text-[15px] text-[#243647] leading-relaxed">
            You answered <strong>{answeredCount}</strong> of <strong>{questions.length}</strong> questions
            {marked.length > 0 && <>, with {marked.length} marked for review</>}. You cannot change your answers after
            you submit.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <BusyButton busy={submitting} onClick={() => void submit()}>
              Submit exam
            </BusyButton>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              Keep working
            </Button>
          </div>
        </Dialog>
      )}

      {submitting && (
        <div className="fixed inset-0 z-50 bg-white/90 flex flex-col items-center justify-center gap-3 px-6 text-center" role="alert">
          <Loader2 className="w-8 h-8 animate-spin text-[#04798C]" aria-hidden="true" />
          <p className="font-display text-xl font-bold text-[#0F273B]">Submitting your exam…</p>
          <p className="text-sm text-[#526270] max-w-sm">
            Please keep this page open. If your internet is off, we will keep trying, and your saved answers are safe.
          </p>
        </div>
      )}
    </div>
  );
}
