import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Badge, BusyButton, Card, EmptyState, LoadError, Notice, PageLoader } from '../../components/platform/ui';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { dateTime, rupees } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { OrderSummary } from '../../types/platform';

export function MyPurchases() {
  const { features } = useAuth();
  const { data, error, loading, reload } = useLoad(() => api.get<{ orders: OrderSummary[] }>('/me/orders'), []);
  const action = useAction();
  const [notPaid, setNotPaid] = useState('');

  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  if (data.orders.length === 0) {
    return (
      <EmptyState
        title="No purchases yet"
        action={<Button to="/programs">Explore courses</Button>}
      >
        Your payments and receipts will be listed here.
      </EmptyState>
    );
  }

  const check = (order: OrderSummary) => {
    setNotPaid('');
    void action.run(async () => {
      const { status } = await api.post<{ status: string }>(`/payments/orders/${order.id}/check`);
      if (status !== 'paid') setNotPaid(order.id);
      await reload();
    });
  };

  return (
    <div className="space-y-4">
      {action.error && <Notice tone="error">{action.error}</Notice>}
      {data.orders.map((order) => (
        <Card key={order.id} className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-[#0F273B]">{order.itemTitle}</h2>
              <p className="mt-1 text-sm text-[#526270]">
                {dateTime(order.paidAt || order.createdAt)}
                {order.method === 'offline' && ' · Paid at SSR Technologies'}
              </p>
              {order.paymentId && <p className="mt-1 text-xs font-mono text-[#526270] break-all">{order.paymentId}</p>}
            </div>
            <div className="flex items-center gap-4">
              <p className="font-display text-lg font-extrabold text-[#0F273B]">{rupees(order.amountPaise)}</p>
              {order.refunded ? (
                <Badge>Refunded</Badge>
              ) : (
                <Badge tone={order.status === 'paid' ? 'green' : 'amber'}>
                  {order.status === 'paid' ? 'Paid' : 'Not completed'}
                </Badge>
              )}
            </div>
          </div>
          {order.needsRefund && (
            <Notice tone="warning" className="mt-4">
              You paid twice for this course. The SSR Technologies team can see this and will contact you about it.
            </Notice>
          )}
          {order.status === 'paid' && !order.needsRefund && !order.refunded && (
            <Link
              to={order.kind === 'pass' ? '/dashboard/pass' : `/learn/${order.itemId}`}
              className="mt-3 inline-block text-sm font-semibold text-[#04798C] hover:underline"
            >
              {order.kind === 'pass' ? 'Open my pass' : 'Open course'}
            </Link>
          )}
          {order.status === 'created' && features.paymentsEnabled && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <BusyButton busy={action.busy} size="sm" variant="outline" onClick={() => check(order)}>
                I already paid, check again
              </BusyButton>
              {notPaid === order.id && (
                <p role="status" className="text-sm text-[#526270]">
                  No completed payment was found for this order.
                </p>
              )}
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}
