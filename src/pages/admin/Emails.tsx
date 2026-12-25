import { useState } from 'react';
import { Badge, BusyButton, Card, EmptyState, LoadError, Notice, PageLoader, tableClass, TableCard } from '../../components/platform/ui';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { dateTime } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import { PageTitle } from './AdminLayout';

interface EmailLog {
  id: string;
  to: string;
  kind: string;
  subject: string;
  status: 'sent' | 'failed';
  error: string;
  at: string;
}

export function Emails() {
  const { user, features } = useAuth();
  const { data, error, loading, reload } = useLoad(() => api.get<{ emails: EmailLog[] }>('/admin/emails'), []);
  const [sentTo, setSentTo] = useState('');
  const action = useAction();
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const { cell, head, headCell, row, table } = tableClass;

  const test = async () => {
    setSentTo('');
    await action.run(async () => setSentTo((await api.post<{ to: string }>('/admin/emails/test')).to));
    await reload();
  };

  return (
    <>
      <PageTitle title="Emails" />
      <Card className="p-5 sm:p-6">
        <h2 className="font-display text-lg font-extrabold text-[#0F273B]">{features.emailEnabled ? 'Email is connected' : 'Email is not connected'}</h2>
        <p className="mt-1.5 text-sm text-[#526270]">
          {features.emailEnabled
            ? 'The website sends password links, email confirmations, receipts, SSR Pass cards and certificates.'
            : 'Add the sender email settings in your hosting secrets. The steps are in docs/setup-guide.md.'}
        </p>
        {features.emailEnabled && (
          <BusyButton busy={action.busy} size="sm" className="mt-4" onClick={() => void test()}>
            Send a test to {user?.email}
          </BusyButton>
        )}
        {sentTo && <Notice tone="success" className="mt-4">Sent to {sentTo}. Check the inbox and the spam folder.</Notice>}
        {action.error && <Notice tone="error" className="mt-4">{action.error}</Notice>}
      </Card>
      <h2 className="mt-9 mb-3 font-display text-lg font-extrabold text-[#0F273B]">Last 50 emails</h2>
      {data.emails.length === 0 ? (
        <EmptyState title="No emails sent yet" />
      ) : (
        <TableCard label="Last emails">
          <table className={table}>
            <thead className={head}>
              <tr>{['Date', 'To', 'Email', 'Status'].map((label) => <th key={label} className={headCell}>{label}</th>)}</tr>
            </thead>
            <tbody>
              {data.emails.map((item) => (
                <tr key={item.id} className={row}>
                  <td className={`${cell} whitespace-nowrap`}>{dateTime(item.at)}</td>
                  <td className={cell}>{item.to}</td>
                  <td className={cell}>{item.subject}</td>
                  <td className={cell}>
                    <Badge tone={item.status === 'sent' ? 'green' : 'red'}>{item.status === 'sent' ? 'Sent' : 'Failed'}</Badge>
                    {item.error && <span className="block mt-1 text-xs text-[#8F2424]">{item.error}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}
    </>
  );
}
