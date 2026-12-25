import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, PartyPopper } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { Breadcrumb } from '../../components/common/Breadcrumb';
import { Button } from '../../components/common/Button';
import { ProgressBar } from '../../components/platform/learning';
import { RequireAuth } from '../../components/platform/RequireAuth';
import { TrackedPlayer } from '../../components/platform/TrackedPlayer';
import { LoadError, Notice, PageLoader } from '../../components/platform/ui';
import { usePageMeta } from '../../hooks/usePageMeta';
import { api, ApiError } from '../../lib/api';
import { countdown } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import type { LearningPath, LessonPlayback, NextStep } from '../../types/platform';

interface ChapterData {
  title: string;
  summary: string;
  seconds: number;
  startAt: number;
  percent: number;
  done: boolean;
  playback: LessonPlayback;
}

export function ChapterPage() {
  usePageMeta({ title: 'Lesson | SSR Tech Hub', description: 'Watch your lesson.' });
  const { slug = '', chapterId = '' } = useParams();
  return (
    <RequireAuth>
      <Chapter key={chapterId} slug={slug} id={chapterId} />
    </RequireAuth>
  );
}

function Chapter({ slug, id }: { slug: string; id: string }) {
  const { data, error, loading, reload } = useLoad(() => api.get<ChapterData>(`/courses/${slug}/chapters/${id}/play`), [slug, id]);
  const [progress, setProgress] = useState<{ percent: number; done: boolean } | null>(null);
  const [next, setNext] = useState<NextStep | null>(null);
  /** Second of the first part that was skipped, when the student is already past it. */
  const [missed, setMissed] = useState<number | null>(null);
  const [jump, setJump] = useState<{ to: number } | null>(null);
  const [saving, setSaving] = useState<'ok' | 'offline'>('ok');
  const waiting = useRef<{ from: number; to: number }[]>([]);
  const sending = useRef(false);

  const send = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    try {
      while (waiting.current.length > 0) {
        const piece = waiting.current[0];
        const reply = await api.post<{ percent: number; done: boolean; justFinished: boolean; resumeAt: number }>(
          `/learn/${slug}/chapters/${id}/watch`,
          piece
        );
        waiting.current.shift();
        setProgress(reply);
        setMissed(!reply.done && piece.to - reply.resumeAt > 12 ? reply.resumeAt : null);
        setSaving('ok');
        if (reply.justFinished) setNext((await api.get<{ path: LearningPath }>(`/learn/${slug}`)).path.next);
      }
    } catch (reason) {
      // Without internet the watched pieces wait here. Any other refusal will not improve by repeating.
      if (reason instanceof ApiError && reason.status !== 0 && reason.status < 500) waiting.current.shift();
      else setSaving('offline');
    } finally {
      sending.current = false;
    }
  }, [slug, id]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (waiting.current.length > 0) void send();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [send]);

  const onPiece = useCallback(
    (piece: { from: number; to: number }) => {
      waiting.current.push(piece);
      void send();
    },
    [send]
  );

  if (loading) return <PageLoader label="Opening your lesson" />;
  if (error || !data) {
    return (
      <div className="max-w-lg mx-auto px-5 py-16 text-center">
        <LoadError error={error!} onRetry={reload} />
        <Button to={`/learn/${slug}`} variant="ghost">Back to the course</Button>
      </div>
    );
  }
  const now = progress ?? data;

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-8 py-6 sm:py-10">
      <Breadcrumb items={[{ label: 'My course', to: `/learn/${slug}` }, { label: data.title }]} />
      <h1 className="mt-4 mb-4 font-display text-2xl sm:text-3xl font-extrabold text-[#0F273B]">{data.title}</h1>
      <TrackedPlayer playback={data.playback} startAt={data.startAt} title={data.title} onPiece={onPiece} jump={jump} />

      <div className="mt-5" aria-live="polite">
        {next ? (
          <div className="rounded-[24px] bg-[#EAF8EE] border border-[#BDE8CA] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <PartyPopper className="w-7 h-7 shrink-0 text-[#13753F]" aria-hidden="true" />
              <div>
                <p className="font-display text-lg font-extrabold text-[#0F273B]">Lesson done, +10 points</p>
                <p className="text-sm text-[#334756]">Next: {next.title}</p>
              </div>
            </div>
            <Button to={next.href || `/learn/${slug}`}>
              {next.label || 'Back to the course'} <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        ) : (
          <>
            <div className="flex items-baseline justify-between gap-3 mb-2 text-sm text-[#526270]">
              <span>{now.done ? 'You finished this lesson' : 'Watch to the end to open the next step'}</span>
              <span className="font-bold text-[#0F273B] tabular-nums">{now.percent}%</span>
            </div>
            <ProgressBar percent={now.percent} label="Watched" />
            {missed !== null && (
              <Notice tone="warning" className="mt-4">
                A part from {countdown(missed * 1000)} was skipped, so it is not counted.{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMissed(null);
                    setJump({ to: missed });
                  }}
                  className="font-semibold text-[#04798C] underline underline-offset-2 cursor-pointer min-h-[28px]"
                >
                  Watch the missed part
                </button>
              </Notice>
            )}
          </>
        )}
      </div>
      {saving === 'offline' && (
        <Notice tone="warning" className="mt-4">
          No internet right now. Keep this page open and your progress will be saved when it is back.
        </Notice>
      )}
      {data.summary && <p className="mt-6 text-[15.5px] text-[#243647] leading-[1.7] whitespace-pre-line">{data.summary}</p>}
      <Button to={`/learn/${slug}`} variant="outline" className="mt-7">Back to the course</Button>
    </div>
  );
}
