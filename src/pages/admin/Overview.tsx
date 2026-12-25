import { Link } from 'react-router-dom';
import { Card, LoadError, Notice, PageLoader } from '../../components/platform/ui';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { rupees } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { PasswordForm } from '../dashboard/Profile';
import { PageTitle } from './AdminLayout';

interface OverviewData {
  students: number;
  newEnquiries: number;
  receivedPaise: number;
  testPayments: number;
  refundsNeeded: number;
  onlineLearners: number;
  classroomLearners: number;
  certificates: number;
  activePasses: number;
  setup: {
    database: 'local' | 'firestore';
    dataMayBeErased: boolean;
    payments: 'test' | 'live' | 'off';
    webhook: boolean;
    google: boolean;
    email: boolean;
    emailProblem: string;
    siteUrl: string;
  };
}

export function Overview() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useLoad(() => api.get<OverviewData>('/admin/overview'), []);
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const { setup } = data;

  const numbers = [
    { label: 'New enquiries', value: data.newEnquiries, to: '/admin/enquiries' },
    { label: 'Students', value: data.students, to: '/admin/students' },
    { label: 'Payments received', value: rupees(data.receivedPaise), to: '/admin/payments' },
    { label: 'Online learners', value: data.onlineLearners, to: '/admin/courses' },
    { label: 'Classroom learners', value: data.classroomLearners, to: '/admin/batches' },
    { label: 'Certificates given', value: data.certificates, to: '/admin/certificates' },
    { label: 'Active passes', value: data.activePasses, to: '/admin/pass' },
  ];
  const checks = [
    {
      name: 'Database',
      good: !setup.dataMayBeErased,
      text: setup.database === 'firestore' ? 'Firebase (Firestore) is connected.' : 'Saving on this server, not in Firebase.',
    },
    {
      name: 'Email',
      good: setup.email,
      text: setup.email ? 'Connected. Send a test from the Emails page.' : setup.emailProblem || 'Not connected. Password links, receipts and cards are not emailed.',
    },
    {
      name: 'Website address',
      good: Boolean(setup.siteUrl),
      text: setup.siteUrl || 'Not set. Emails and certificates need it for their links.',
    },
    {
      name: 'Online payment',
      good: setup.payments !== 'off',
      text: { off: 'Not connected. Students see "Join through WhatsApp".', test: 'Test mode. No real money is taken.', live: 'Live. Real money is taken.' }[setup.payments],
    },
    {
      name: 'Payment webhook',
      good: setup.webhook,
      text: setup.webhook ? 'Connected.' : 'Not connected. Payments still work, but closed-browser payments need a manual check.',
    },
    { name: 'Google sign-in', good: setup.google, text: setup.google ? 'Connected.' : 'Not connected. Students use email and password.' },
  ];

  return (
    <>
      <PageTitle title="Overview" />
      <div className="space-y-4 mb-6 empty:hidden">
        {setup.dataMayBeErased && (
          <Notice tone="error">
            <strong>Students, payments and results may be lost.</strong> They are saved on this server's own disk, which
            is erased when the app restarts. Connect Firebase before real students use the site.
          </Notice>
        )}
        {data.refundsNeeded > 0 && (
          <Notice tone="warning">
            {data.refundsNeeded === 1 ? 'One student paid' : `${data.refundsNeeded} payments were made`} twice for the
            same course. <Link to="/admin/payments" className="font-semibold underline">Open payments</Link>
          </Notice>
        )}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {numbers.map((item) => (
          <Link
            key={item.label}
            to={item.to}
            className="rounded-[20px] bg-white border border-[#E2EBEF] p-5 hover:border-[#04798C] transition-colors"
          >
            <p className="text-sm text-[#526270]">{item.label}</p>
            <p className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-[#0F273B] tabular-nums">{item.value}</p>
          </Link>
        ))}
      </div>
      {data.testPayments > 0 && (
        <p className="mt-3 text-sm text-[#526270]">
          {data.testPayments} test {data.testPayments === 1 ? 'payment is' : 'payments are'} not counted as money received.
        </p>
      )}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <Card className="p-6">
          <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Setup</h2>
          <ul className="mt-3 divide-y divide-[#EDF2F5]">
            {checks.map((item) => (
              <li key={item.name} className="py-3 flex items-start gap-3 text-sm">
                <span
                  className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${item.good ? 'bg-[#2F9E5B]' : 'bg-[#D9A93A]'}`}
                  aria-hidden="true"
                />
                <span>
                  <span className="font-semibold text-[#0F273B]">{item.name}</span>
                  <span className="block text-[#526270]">{item.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-6">
          <h2 className="font-display text-lg font-extrabold text-[#0F273B] mb-4">Your password</h2>
          {user?.mustChangePassword && (
            <Notice tone="warning" className="mb-4">
              You are using the starting password. Please change it now.
            </Notice>
          )}
          <PasswordForm />
        </Card>
      </div>
    </>
  );
}
