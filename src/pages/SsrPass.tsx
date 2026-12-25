import { useNavigate } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { Button } from '../components/common/Button';
import { PassPlans } from '../components/platform/PassPlans';
import { Card, EmptyState, LoadError, PageLoader } from '../components/platform/ui';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { api } from '../lib/api';
import { useLoad } from '../lib/hooks';
import type { PassPlan } from '../types/platform';

const steps = [
  { title: 'Buy your hours', text: 'Choose a plan and tell us what you will work on. Your card is made at once.' },
  { title: 'Come when it suits you', text: 'Sit at a free computer in our office. Type your card number and PIN.' },
  { title: 'Pay only for time used', text: 'Work 3 hours from a 200-hour plan and 197 hours stay on your card.' },
];

export function SsrPass() {
  usePageMeta({
    title: 'SSR Pass: Rent a Computer by the Hour | SSR Tech Hub',
    description: 'No computer of your own? Rent one by the hour at the SSR Technologies office.',
  });
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data, error, loading, reload } = useLoad(() => api.get<{ plans: PassPlan[] }>('/pass-plans'), []);

  return (
    <div className="max-w-[1080px] mx-auto px-5 sm:px-8 py-8 sm:py-12">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'SSR Pass' }]} />
      {loading && <PageLoader />}
      {error && <LoadError error={error} onRetry={reload} />}
      {data && data.plans.length === 0 && (
        <div className="mt-8">
          <EmptyState title="The SSR Pass is not on sale right now" action={<Button to="/contact">Contact us</Button>} />
        </div>
      )}
      {data && data.plans.length > 0 && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-6">
            <h1 className="font-display text-3xl sm:text-[40px] font-extrabold tracking-tight leading-[1.12] text-[#0F273B]">
              No computer? <span className="text-[#04798C]">Rent one by the hour</span>
            </h1>
            <p className="mt-4 text-[17px] text-[#243647] leading-relaxed">
              Do your own work on a computer at the SSR Technologies office, at the hours that fit your day.
            </p>
            <ol className="mt-8 space-y-6">
              {steps.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="w-10 h-10 shrink-0 rounded-full bg-[#6BD38B] text-[#0F273B] font-display text-lg font-extrabold flex items-center justify-center" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span>
                    <span className="block font-display text-lg font-bold text-[#0F273B]">{step.title}</span>
                    <span className="block mt-0.5 text-[15px] text-[#526270] leading-relaxed">{step.text}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-8 rounded-2xl bg-[#F4F8FA] px-5 py-4 text-sm text-[#334756] leading-relaxed">
              Recharge before the last date and your unused hours stay. After the last date, unused hours are lost. Save
              your files to your own drive before you log out.
            </p>
          </div>
          <Card className="lg:col-span-6 p-5 sm:p-7">
            <PassPlans plans={data.plans} label="Pay and get my card" onPaid={() => navigate('/dashboard/pass')} />
            {user?.role === 'student' && (
              <Button to="/dashboard/pass" variant="ghost" size="sm" className="mt-3 w-full">
                Open my pass
              </Button>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
