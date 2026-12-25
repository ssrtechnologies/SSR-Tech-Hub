import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Badge, Card, EmptyState, LoadError, Notice, PageLoader } from '../../components/platform/ui';
import { PageTitle } from '../../components/platform/Workspace';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { clockTime, plural, shortDate } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import type { Batch, ClassSession } from '../../types/platform';

export type BatchRow = Batch & { programTitle: string; students: number };
export const batchBadge = {
  joining: { label: 'Open for joining', tone: 'teal' },
  running: { label: 'Running', tone: 'green' },
  finished: { label: 'Finished', tone: 'grey' },
} as const;

interface HomeData {
  batches: BatchRow[];
  classes: (ClassSession & { batchName: string })[];
  programs: { slug: string; title: string }[];
  waitingWork: number;
}

export function FacultyHome() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useLoad(() => api.get<HomeData>('/faculty/home'), []);
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const active = data.batches.filter((batch) => batch.status !== 'finished');
  const past = data.batches.filter((batch) => batch.status === 'finished');

  return (
    <>
      <PageTitle title={`Hello, ${user?.fullName}`} />
      {user?.mustChangePassword && (
        <Notice tone="warning" className="mb-5">
          You are using a starting password. <Link to="/faculty/profile" className="font-semibold underline">Change it now</Link>
        </Notice>
      )}
      {data.waitingWork > 0 && (
        <Notice className="mb-5">
          {plural(data.waitingWork, 'activity', 'activities')} waiting for your review.{' '}
          <Link to="/faculty/work" className="font-semibold text-[#04798C] underline">Open student work</Link>
        </Notice>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-lg font-extrabold text-[#0F273B]">My batches</h2>
          {active.length === 0 && <EmptyState title="No batch yet">The admin will add you to a batch. It will appear here.</EmptyState>}
          {[...active, ...past].map((batch) => (
            <Card key={batch.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold text-[#0F273B]">{batch.name}</h3>
                  <p className="mt-0.5 text-sm text-[#526270]">{batch.programTitle}</p>
                </div>
                <Badge tone={batchBadge[batch.status].tone}>{batchBadge[batch.status].label}</Badge>
              </div>
              <p className="mt-3 text-sm text-[#334756]">
                {[plural(batch.students, 'student'), batch.timing, batch.place].filter(Boolean).join(' · ')}
              </p>
              <Button to={`/faculty/batches/${batch.id}`} variant="outline" size="sm" className="mt-4">
                Open batch <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </Card>
          ))}
        </section>
        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6">
            <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Next classes</h2>
            <ul className="mt-2 divide-y divide-[#EDF2F5]">
              {data.classes.map((item) => (
                <li key={item.id} className="py-3 text-sm">
                  <p className="font-semibold text-[#0F273B]">{item.topic}</p>
                  <p className="text-[#526270]">
                    {shortDate(item.startsAt)}, {clockTime(item.startsAt)} to {clockTime(item.endsAt)}
                  </p>
                  <p className="text-[#526270]">{[item.batchName, item.place].filter(Boolean).join(' · ')}</p>
                </li>
              ))}
              {data.classes.length === 0 && <li className="py-3 text-sm text-[#526270]">No class is planned. Open a batch to add one.</li>}
            </ul>
          </Card>
          {data.programs.length > 0 && (
            <Card className="p-6">
              <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Courses I teach</h2>
              <ul className="mt-3 space-y-2 text-[15px]">
                {data.programs.map((program) => (
                  <li key={program.slug}>
                    <Link to={`/programs/${program.slug}`} className="font-semibold text-[#04798C] hover:underline">{program.title}</Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
