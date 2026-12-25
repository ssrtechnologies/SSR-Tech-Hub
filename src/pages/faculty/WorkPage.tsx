import { useState } from 'react';
import { BusyButton, Card, EmptyState, LoadError, Notice, PageLoader, TextArea } from '../../components/platform/ui';
import { PageTitle } from '../../components/platform/Workspace';
import { api } from '../../lib/api';
import { dateTime } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';

interface WorkItem {
  userId: string;
  studentName: string;
  programSlug: string;
  programTitle: string;
  activityId: string;
  activityTitle: string;
  instructions: string;
  answer: string;
  at: string;
}

/** Activities sent by students and not checked yet. Used by faculty and admins. */
export function WorkPage() {
  const { data, setData, error, loading, reload } = useLoad(() => api.get<{ work: WorkItem[] }>('/faculty/work'), []);
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  return (
    <>
      <PageTitle title="Student work" />
      {data.work.length === 0 ? (
        <EmptyState title="Nothing to check">New activities from students will appear here.</EmptyState>
      ) : (
        <ul className="space-y-5">
          {data.work.map((item) => (
            <li key={`${item.userId}-${item.activityId}`}>
              <Review item={item} onDone={(work) => setData({ work })} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Review({ item, onDone }: { item: WorkItem; onDone: (work: WorkItem[]) => void }) {
  const [feedback, setFeedback] = useState('');
  const action = useAction();
  const send = (status: 'approved' | 'redo') =>
    action.run(async () => {
      const url = `/faculty/work/${item.userId}/${item.programSlug}/${item.activityId}`;
      onDone((await api.post<{ work: WorkItem[] }>(url, { status, feedback })).work);
    });
  const isLink = /^https?:\/\/\S+$/.test(item.answer);
  return (
    <Card className="p-5 sm:p-6">
      <p className="text-sm text-[#526270]">{item.programTitle} · {dateTime(item.at)}</p>
      <h2 className="mt-1 font-display text-lg font-extrabold text-[#0F273B]">{item.studentName}: {item.activityTitle}</h2>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer font-semibold text-[#04798C] min-h-[32px]">What was asked</summary>
        <p className="mt-1 text-[#526270] whitespace-pre-wrap">{item.instructions}</p>
      </details>
      <div className="mt-3 rounded-2xl bg-[#F4F8FA] p-4 text-[15px] text-[#202020]">
        {isLink ? (
          <a href={item.answer} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-[#04798C] underline break-all">{item.answer}</a>
        ) : (
          <p className="whitespace-pre-wrap break-words">{item.answer}</p>
        )}
      </div>
      <TextArea className="mt-4" label="Feedback" hint="Say one good thing and one thing to improve" rows={2} value={feedback} onChange={setFeedback} error={action.fieldErrors.feedback} />
      {action.error && !action.fieldErrors.feedback && <Notice tone="error" className="mt-3">{action.error}</Notice>}
      <div className="mt-4 flex flex-wrap gap-3">
        <BusyButton busy={action.busy} size="sm" onClick={() => void send('approved')}>Approve</BusyButton>
        <BusyButton busy={action.busy} size="sm" variant="outline" onClick={() => void send('redo')}>Ask to redo</BusyButton>
      </div>
    </Card>
  );
}
