import { useState } from 'react';
import { NavLink, Navigate, useParams } from 'react-router-dom';
import { RequireAuth } from '../../components/platform/RequireAuth';
import { Notice } from '../../components/platform/ui';
import { useAuth } from '../../context/AuthContext';
import { usePageMeta } from '../../hooks/usePageMeta';
import { api } from '../../lib/api';
import { useAction, useActiveTabInView } from '../../lib/hooks';
import { MyExams } from './MyExams';
import { MyLearning } from './MyLearning';
import { MyPass } from './MyPass';
import { MyPurchases } from './MyPurchases';
import { Profile } from './Profile';

const tabs = [
  { id: 'learning', label: 'My Learning', Page: MyLearning },
  { id: 'exams', label: 'My Exams', Page: MyExams },
  { id: 'purchases', label: 'My Purchases', Page: MyPurchases },
  { id: 'pass', label: 'SSR Pass', Page: MyPass },
  { id: 'profile', label: 'Profile', Page: Profile },
] as const;

function DashboardPage() {
  const { tab = 'learning' } = useParams();
  const { user, features } = useAuth();
  const row = useActiveTabInView(tab);
  const active = tabs.find((item) => item.id === tab);
  if (!active) return <Navigate to="/dashboard" replace />;
  const { Page } = active;

  return (
    <div className="bg-[#F4F8FA] min-h-[70vh]">
      <section className="bg-navy-circuit text-white -mt-[76px] sm:-mt-[82px] pt-28 sm:pt-32 pb-16">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Hello, <span className="text-[#00ABC4]">{user?.fullName}</span>
          </h1>
        </div>
      </section>
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 -mt-8 pb-16">
        <nav
          ref={row}
          aria-label="Dashboard"
          className="relative flex gap-1.5 overflow-x-auto no-scrollbar rounded-full bg-white border border-[#E2EBEF] shadow-[0_12px_32px_-18px_rgba(15,39,59,0.3)] p-1.5"
        >
          {tabs.map((item) => (
            <NavLink
              key={item.id}
              to={item.id === 'learning' ? '/dashboard' : `/dashboard/${item.id}`}
              end
              className={({ isActive }) =>
                `shrink-0 rounded-full px-4 sm:px-5 py-2.5 text-sm font-semibold transition-colors ${
                  isActive ? 'bg-[#04798C] text-white' : 'text-[#0F273B] hover:bg-[#F4F8FA]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-8">
          {user && !user.emailVerified && features.emailEnabled && <ConfirmEmailNotice email={user.email} />}
          <Page />
        </div>
      </div>
    </div>
  );
}

function ConfirmEmailNotice({ email }: { email: string }) {
  const [sent, setSent] = useState(false);
  const action = useAction();
  return (
    <Notice tone="warning" className="mb-6">
      {sent ? (
        <>We sent a new link to <strong>{email}</strong>. Check the spam folder too.</>
      ) : (
        <>
          Please confirm <strong>{email}</strong>, so that password links and certificates can reach you.{' '}
          <button
            type="button"
            disabled={action.busy}
            onClick={async () => setSent(await action.run(() => api.post('/auth/resend-confirmation')))}
            className="font-semibold text-[#04798C] underline underline-offset-2 cursor-pointer"
          >
            Send the link again
          </button>
          {action.error && <span className="block mt-1 text-[#B42318]">{action.error}</span>}
        </>
      )}
    </Notice>
  );
}

export function Dashboard() {
  usePageMeta({ title: 'My Dashboard | SSR Tech Hub', description: 'Your courses, exams, purchases and SSR Pass.' });
  return (
    <RequireAuth roles={['student']}>
      <DashboardPage />
    </RequireAuth>
  );
}
