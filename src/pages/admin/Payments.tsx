import { useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Badge, EmptyState, LoadError, Notice, PageLoader, tableClass, TableCard } from '../../components/platform/ui';
import { api } from '../../lib/api';
import { downloadCsv } from '../../lib/csv';
import { dateTime, rupees } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { OrderSummary } from '../../types/platform';
import { PageTitle } from './AdminLayout';

interface AdminOrder extends OrderSummary {
  mode: 'test' | 'live' | 'offline';
  note: string;
  recordedBy: string;
  studentName: string;
  studentEmail: string;
}

function statusOf(order: AdminOrder) {
  if (order.refunded) return { label: 'Refunded', tone: 'grey' } as const;
  if (order.needsRefund) return { label: 'Paid twice', tone: 'red' } as const;
  if (order.status === 'paid') return { label: 'Paid', tone: 'green' } as const;
  return { label: 'Not completed', tone: 'amber' } as const;
}

export function Payments() {
  const { data, error, loading, reload } = useLoad(() => api.get<{ orders: AdminOrder[] }>('/admin/orders'), []);
  const [message, setMessage] = useState('');
  const action = useAction();
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;

  const check = (order: AdminOrder) => {
    setMessage('');
    void action.run(async () => {
      const { status } = await api.post<{ status: string }>(`/admin/orders/${order.id}/check`);
      setMessage(status === 'paid' ? 'Payment found. The student now has access.' : 'Razorpay has no completed payment for this order.');
      await reload();
    });
  };
  const markRefunded = (order: AdminOrder) => {
    setMessage('');
    void action.run(async () => {
      await api.post(`/admin/orders/${order.id}/refunded`);
      await reload();
    });
  };
  const { cell, head, headCell, row, table } = tableClass;

  return (
    <>
      <PageTitle
        title="Payments"
        action={
          <Button
            variant="outline"
            size="sm"
            disabled={data.orders.length === 0}
            onClick={() =>
              downloadCsv(
                'ssr-payments.csv',
                ['Date', 'Student', 'Email', 'Item', 'Amount (₹)', 'Status', 'Type', 'Payment ID', 'Recorded by', 'Note'],
                data.orders.map((order) => [
                  dateTime(order.paidAt || order.createdAt), order.studentName, order.studentEmail, order.itemTitle,
                  order.amountPaise / 100, statusOf(order).label, order.mode, order.paymentId || '', order.recordedBy, order.note,
                ])
              )
            }
          >
            <Download className="w-4 h-4" aria-hidden="true" /> Download
          </Button>
        }
      />
      <div className="space-y-3 mb-4 empty:hidden">
        {action.error && <Notice tone="error">{action.error}</Notice>}
        {message && <Notice>{message}</Notice>}
      </div>
      {data.orders.length === 0 ? (
        <EmptyState title="No payments yet">
          Online payments appear here. To record cash or UPI, open the student in the People page.
        </EmptyState>
      ) : (
        <TableCard label="Payments">
          <table className={table}>
            <thead className={head}>
              <tr>
                {['Date', 'Student', 'Item', 'Amount', 'Status', ''].map((label, index) => (
                  <th key={index} className={headCell}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.orders.map((order) => {
                const { label, tone } = statusOf(order);
                return (
                  <tr key={order.id} className={row}>
                    <td className={`${cell} whitespace-nowrap`}>{dateTime(order.paidAt || order.createdAt)}</td>
                    <td className={cell}>
                      <span className="font-semibold text-[#0F273B]">{order.studentName}</span>
                      <span className="block text-xs text-[#526270]">{order.studentEmail}</span>
                    </td>
                    <td className={cell}>
                      {order.itemTitle}
                      {order.mode === 'offline' && (
                        <span className="block text-xs text-[#526270]">Added by {order.recordedBy}: {order.note}</span>
                      )}
                    </td>
                    <td className={`${cell} tabular-nums whitespace-nowrap font-semibold`}>
                      {rupees(order.amountPaise)}
                      {order.mode === 'test' && <span className="block text-xs font-normal text-[#526270]">Test</span>}
                    </td>
                    <td className={cell}><Badge tone={tone}>{label}</Badge></td>
                    <td className={`${cell} whitespace-nowrap`}>
                      {order.status === 'created' && (
                        <button type="button" disabled={action.busy} onClick={() => check(order)} className="font-semibold text-[#04798C] hover:underline cursor-pointer">
                          Check again
                        </button>
                      )}
                      {order.needsRefund && (
                        <button type="button" disabled={action.busy} onClick={() => markRefunded(order)} className="font-semibold text-[#04798C] hover:underline cursor-pointer">
                          Mark as refunded
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableCard>
      )}
      <p className="mt-4 text-sm text-[#526270]">
        Send refunds from your Razorpay Dashboard first, then mark them here. Marking does not move any money.
      </p>
    </>
  );
}
