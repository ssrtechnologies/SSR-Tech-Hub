import { useEffect, useState, type FormEvent } from 'react';
import { Download, Monitor, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { planSummary } from '../../components/platform/PassCard';
import { Badge, BusyButton, Card, CheckField, Dialog, EmptyState, LoadError, Notice, PageLoader, TextField } from '../../components/platform/ui';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { downloadCsv } from '../../lib/csv';
import { clockTime, dateTime, rupees, toPaise } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { LabComputer, PassPlan } from '../../types/platform';
import { PageTitle } from './AdminLayout';

export function LabSetup() {
  return (
    <>
      <PageTitle title="Hour plans and PCs" />
      <Plans />
      <Computers />
    </>
  );
}

function Plans() {
  const { reloadFeatures } = useAuth();
  const { data, setData, error, loading, reload } = useLoad(() => api.get<{ plans: PassPlan[] }>('/admin/pass-plans'), []);
  const [editing, setEditing] = useState<PassPlan | 'new' | null>(null);
  const action = useAction();
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const done = (plans: PassPlan[]) => {
    setData({ plans });
    setEditing(null);
    void reloadFeatures();
  };

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Hour plans for the SSR Pass</h2>
        <Button size="sm" onClick={() => setEditing('new')}>
          <Plus className="w-4 h-4" aria-hidden="true" /> Add plan
        </Button>
      </div>
      {action.error && <Notice tone="error" className="mb-4">{action.error}</Notice>}
      {data.plans.length === 0 ? (
        <EmptyState title="No plans yet">Add a plan, for example 200 hours valid for 6 months. The SSR Pass menu appears when one is on sale.</EmptyState>
      ) : (
        <div className="space-y-3">
          {data.plans.map((plan) => (
            <Card key={plan.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1 basis-60">
                <h3 className="font-display text-base font-bold text-[#0F273B]">{plan.name} · {plan.pricePaise ? rupees(plan.pricePaise) : 'Price not set'}</h3>
                <p className="mt-0.5 text-sm text-[#526270]">{planSummary(plan)}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <Badge tone={plan.onSale ? 'green' : 'grey'}>{plan.onSale ? 'On sale' : 'Hidden'}</Badge>
                <Button variant="outline" size="sm" onClick={() => setEditing(plan)}>Edit</Button>
                <button
                  type="button"
                  aria-label={`Delete plan ${plan.name}`}
                  onClick={() => {
                    if (!window.confirm(`Delete the plan "${plan.name}"? Passes already sold keep their hours.`)) return;
                    void action.run(async () => done((await api.del<{ plans: PassPlan[] }>(`/admin/pass-plans/${plan.id}`)).plans));
                  }}
                  className="w-10 h-10 rounded-full text-[#B42318] hover:bg-[#FEF4F4] flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4.5 h-4.5" aria-hidden="true" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
      {editing && <PlanForm plan={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={done} />}
    </section>
  );
}

function PlanForm({ plan, onClose, onSaved }: { plan: PassPlan | null; onClose: () => void; onSaved: (plans: PassPlan[]) => void }) {
  const [name, setName] = useState(plan?.name ?? '');
  const [hours, setHours] = useState(String(plan?.hours ?? ''));
  const [price, setPrice] = useState(plan?.pricePaise ? String(plan.pricePaise / 100) : '');
  const [months, setMonths] = useState(String(plan?.validityMonths ?? ''));
  const [daily, setDaily] = useState(plan?.dailyLimitMinutes ? String(plan.dailyLimitMinutes / 60) : '');
  const [onSale, setOnSale] = useState(plan?.onSale ?? true);
  const action = useAction();
  const errors = action.fieldErrors;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const pricePaise = toPaise(price || '0');
    if (pricePaise === null) return action.setError('Enter the price in rupees, for example 6000.');
    await action.run(async () => {
      const body = {
        name,
        hours: Number(hours),
        pricePaise,
        validityMonths: Number(months),
        dailyLimitMinutes: Math.round(Number(daily || 0) * 60),
        onSale,
      };
      const { plans } = plan
        ? await api.put<{ plans: PassPlan[] }>(`/admin/pass-plans/${plan.id}`, body)
        : await api.post<{ plans: PassPlan[] }>('/admin/pass-plans', body);
      onSaved(plans);
    });
  };
  return (
    <Dialog title={plan ? 'Edit plan' : 'Add plan'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <TextField label="Plan name" placeholder="200 hours" value={name} onChange={setName} error={errors.name} />
        <div className="grid grid-cols-2 gap-5">
          <TextField label="Hours" inputMode="decimal" value={hours} onChange={setHours} error={errors.hours} />
          <TextField label="Price (₹)" inputMode="decimal" value={price} onChange={setPrice} error={errors.pricePaise} />
          <TextField label="Valid for (months)" inputMode="numeric" value={months} onChange={setMonths} error={errors.validityMonths} />
          <TextField label="Most hours in a day" inputMode="decimal" hint="Empty means no limit" value={daily} onChange={setDaily} error={errors.dailyLimitMinutes} />
        </div>
        <CheckField label="Sell on the website" checked={onSale} onChange={setOnSale} />
        {plan && <p className="text-sm text-[#526270]">Changes apply to new payments. Passes already sold keep their hours and last date.</p>}
        {action.error && <Notice tone="error">{action.error}</Notice>}
        <BusyButton busy={action.busy} type="submit">Save plan</BusyButton>
      </form>
    </Dialog>
  );
}

interface LogRow {
  name: string;
  phone: string;
  email: string;
  cardNo: string;
  purpose: string;
  computer: string;
  startedAt: string;
  endedAt: string;
  minutes: number | null;
}

async function downloadLog() {
  const { log } = await api.get<{ log: LogRow[] }>('/admin/computer-log');
  downloadCsv(
    'ssr-computer-log.csv',
    ['Name', 'Phone', 'Email', 'Card', 'Purpose', 'Computer', 'Login', 'Logout', 'Minutes'],
    log.map((row) => [
      row.name, row.phone, row.email, row.cardNo, row.purpose, row.computer,
      dateTime(row.startedAt), row.endedAt ? dateTime(row.endedAt) : 'Still working', row.minutes ?? '',
    ])
  );
}

interface ComputersReply {
  computers: LabComputer[];
  setupCode?: string;
}

function Computers() {
  const { data, setData, error, loading, reload } = useLoad(() => api.get<ComputersReply>('/admin/computers'), []);
  const [name, setName] = useState('');
  const [code, setCode] = useState<{ name: string; value: string } | null>(null);
  const action = useAction();
  useEffect(() => {
    const timer = window.setInterval(() => void reload(), 20_000);
    return () => window.clearInterval(timer);
  }, [reload]);
  if (loading) return null;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;

  const run = (label: string, work: () => Promise<ComputersReply>) =>
    action.run(async () => {
      const reply = await work();
      setData(reply);
      setCode(reply.setupCode ? { name: label, value: reply.setupCode } : null);
    });

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Office computers</h2>
        <Button variant="outline" size="sm" disabled={action.busy} onClick={() => void action.run(downloadLog)}>
          <Download className="w-4 h-4" aria-hidden="true" /> Download usage log
        </Button>
      </div>
      <Card className="p-5 sm:p-6">
        <p className="text-sm text-[#526270]">
          Add each computer here, then open <strong className="break-all">{window.location.origin}/lab</strong> on it and type the setup code.
        </p>
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            if (await run(name, () => api.post<ComputersReply>('/admin/computers', { name }))) setName('');
          }}
          className="mt-4 flex flex-wrap items-end gap-3"
          noValidate
        >
          <TextField className="flex-1 basis-52 max-w-xs" label="Computer name" placeholder="PC 01" value={name} onChange={setName} error={action.fieldErrors.name} />
          <BusyButton busy={action.busy} type="submit">Add computer</BusyButton>
        </form>
        {action.error && !action.fieldErrors.name && <Notice tone="error" className="mt-4">{action.error}</Notice>}
        {code && (
          <Notice tone="success" className="mt-4">
            Setup code for {code.name}: <strong className="font-mono text-lg tracking-[0.12em]">{code.value}</strong>
            <span className="block">It works once, for 24 hours. It is shown only now.</span>
          </Notice>
        )}
        <ul className="mt-4 divide-y divide-[#EDF2F5]">
          {data.computers.map((item) => (
            <li key={item.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-3 min-w-0">
                <Monitor className={`w-6 h-6 shrink-0 ${item.online ? 'text-[#04798C]' : 'text-[#9AAAB6]'}`} aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#0F273B]">{item.name}</p>
                  <p className="text-[#526270]">
                    {item.session
                      ? `${item.session.name}, since ${clockTime(item.session.startedAt)}`
                      : !item.paired
                        ? 'Waiting for the setup code'
                        : item.online
                          ? 'Free'
                          : 'Switched off'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4 font-semibold">
                {item.paired && <Badge tone={item.session ? 'amber' : item.online ? 'green' : 'grey'}>{item.session ? 'In use' : item.online ? 'Online' : 'Off'}</Badge>}
                <button type="button" disabled={action.busy} onClick={() => void run(item.name, () => api.post<ComputersReply>(`/admin/computers/${item.id}/reset`))} className="text-[#04798C] hover:underline cursor-pointer min-h-[36px]">New code</button>
                <button
                  type="button"
                  disabled={action.busy}
                  onClick={() => window.confirm(`Remove ${item.name}?`) && void run('', () => api.del<ComputersReply>(`/admin/computers/${item.id}`))}
                  className="text-[#B42318] hover:underline cursor-pointer min-h-[36px]"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
          {data.computers.length === 0 && <li className="py-3 text-sm text-[#526270]">No computers added yet.</li>}
        </ul>
      </Card>
    </section>
  );
}
