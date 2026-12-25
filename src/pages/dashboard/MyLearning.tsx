import { CalendarDays } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { CourseProgressCard, NextStepCard, SmallWins } from '../../components/platform/learning';
import { Card, EmptyState, LoadError, PageLoader } from '../../components/platform/ui';
import { api } from '../../lib/api';
import { clockTime, shortDate } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import type { ClassSession, LearningPath, Motivation } from '../../types/platform';

export function MyLearning() {
  const { data, error, loading, reload } = useLoad(
    () => api.get<{ paths: LearningPath[]; motivation: Motivation; classes: ClassSession[] }>('/me/learning'),
    []
  );
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const { paths, motivation, classes } = data;

  if (paths.length === 0) {
    return (
      <EmptyState title="Your first course starts here" action={<Button to="/programs">Explore courses</Button>}>
        Join a course online, or learn in our classroom. It will open here right after your payment.
      </EmptyState>
    );
  }
  const current = paths.find((path) => !path.completed && path.next.href) ?? paths.find((path) => !path.completed) ?? paths[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-6 min-w-0">
        <NextStepCard next={current.next} courseTitle={current.title} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {paths.map((path) => (
            <CourseProgressCard key={path.slug} path={path} />
          ))}
        </div>
      </div>
      <div className="lg:col-span-4 space-y-6">
        <SmallWins motivation={motivation} />
        {classes.length > 0 && (
          <Card className="p-6">
            <h2 className="font-display text-lg font-extrabold text-[#0F273B] flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-[#04798C]" aria-hidden="true" /> Next classes
            </h2>
            <ul className="mt-3 divide-y divide-[#EDF2F5]">
              {classes.map((item) => (
                <li key={item.id} className="py-3 text-sm">
                  <p className="font-semibold text-[#0F273B]">{item.topic}</p>
                  <p className="text-[#526270]">
                    {shortDate(item.startsAt)}, {clockTime(item.startsAt)} to {clockTime(item.endsAt)}
                    {item.place && ` · ${item.place}`}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}
