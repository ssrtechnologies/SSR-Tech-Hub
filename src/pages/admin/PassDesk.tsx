import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { PassCard } from '../../components/platform/PassCard';
import {
  BusyButton,
  Card,
  EmptyState,
  LoadError,
  Notice,
  PageLoader,
  TextField,
  inputClass,
} from '../../components/platform/ui';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { clockTime, hoursAndMinutes } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { PassEvent, PassView, PublicUser } from '../../types/platform';
import { PassHistory } from '../dashboard/MyPass';
import { PageTitle } from './AdminLayout';

type Found = PublicUser & { cardNo: string | null };

export function PassDesk() {
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<Found[] | null>(null);
  const action = useAction();
  const running = useLoad(() => api.get<{ passes: PassView[] }>('/admin/desk/running'), []);
  const { reload } = running;

  // Sessions end by themselves, so the list is refreshed every 30 seconds.
  useEffect(() => {
    if (selected) return;
    void reload();
    const timer = window.setInterval(() => void reload(), 30_000);
    return () => window.clearInterval(timer);
  }, [selected, reload]);

  if (selected) return <PassHolder id={selected} onBack={() => setSelected(null)} />;

  const search = (event: FormEvent) => {
    event.preventDefault();
    void action.run(async () => {
      setFound((await api.get<{ students: Found[] }>(`/admin/desk/search?q=${encodeURIComponent(query)}`)).students);
    });
  };

  return (
    <>
      <PageTitle title="SSR Pass desk" />
      <Card className="p-6">
        <form onSubmit={search} className="flex flex-wrap gap-3">
          <input
            type="search"
            aria-label="Find a student"
            placeholder="Card number, name, phone or email"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`${inputClass} flex-1 basis-60`}
          />
          <BusyButton busy={action.busy} type="submit">
            <Search className="w-4 h-4" aria-hidden="true" /> Find
          </BusyButton>
        </form>
        {action.error && <Notice tone="error" className="mt-4">{action.error}</Notice>}
        {found && (
          <ul className="mt-4 divide-y divide-[#EDF2F5]">
            {found.length === 0 && <li className="py-3 text-sm text-[#526270]">No student found.</li>}
            {found.map((item) => (
              <li key={item.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0 text-sm">
                  <p className="font-semibold text-[#0F273B]">{item.fullName}</p>
                  <p className="text-[#526270] break-words">{item.phone || item.email} · {item.cardNo ?? 'No pass'}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setSelected(item.id)}>Open</Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <h2 className="mt-9 mb-3 font-display text-lg font-extrabold text-[#0F273B]">Using computers now</h2>
      {running.error && <LoadError error={running.error} onRetry={running.reload} />}
      {running.data && running.data.passes.length === 0 && <EmptyState title="No session is running" />}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {running.data?.passes.map((pass) => (
          <button key={pass.userId} type="button" onClick={() => setSelected(pass.userId)} className="rounded-[20px] bg-white border border-[#E2EBEF] p-5 text-left hover:border-[#04798C] transition-colors cursor-pointer">
            <p className="font-semibold text-[#0F273B]">{pass.holderName}</p>
            <p className="mt-1 text-sm text-[#526270]">
              {[pass.activeSession!.computer, `${clockTime(pass.activeSession!.startedAt)} to ${clockTime(pass.activeSession!.endsAt)}`].filter(Boolean).join(' · ')}
            </p>
          </button>
        ))}
      </div>
    </>
  );
}

const blockedText: Record<PassView['status'], string> = {
  active: "Today's time is already used.",
  paused: 'This pass is paused. An admin can open it again.',
  expired: 'This pass has expired. Recharge it first.',
  empty: 'The balance is finished. Recharge it first.',
};

interface HolderData {
  student: PublicUser;
  pass: PassView | null;
  events: PassEvent[];
}

function PassHolder({ id, onBack }: { id: string; onBack: () => void }) {
  const { user } = useAuth();
  const { data, setData, error, loading, reload } = useLoad(() => api.get<HolderData>(`/admin/desk/students/${id}`), [id]);
  const action = useAction();
  const [note, setNote] = useState('');
  const [minutes, setMinutes] = useState('');
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const { student, pass, events } = data;
  const send = (work: () => Promise<HolderData>) => action.run(async () => setData(await work()));

  return (
    <>
      <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#04798C] hover:underline cursor-pointer">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Pass desk
      </button>
      <PageTitle title={student.fullName} />
      <p className="-mt-4 mb-6 text-sm text-[#526270]">{student.phone} · {student.email}</p>
      {action.error && <Notice tone="error" className="mb-5">{action.error}</Notice>}
      {!pass ? (
        <EmptyState
          title="This student has no SSR Pass"
          action={user?.role === 'admin' ? <Button to={`/admin/students/${id}`}>Record a pass payment</Button> : undefined}
        >
          They can buy it from their dashboard, or an admin can record a cash or UPI payment.
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="space-y-5">
            <PassCard pass={pass} />
            {(pass.details.occupation || pass.details.purpose) && (
              <Card className="p-5 text-sm">
                <p><span className="text-[#526270]">Who:</span> <span className="font-semibold">{pass.details.occupation}</span></p>
                <p className="mt-1"><span className="text-[#526270]">Purpose:</span> {pass.details.purpose}</p>
              </Card>
            )}
            <Card className="p-6">
              {pass.activeSession ? (
                <>
                  <p className="text-sm text-[#526270]">Session running{pass.activeSession.computer && ` on ${pass.activeSession.computer}`}</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-[#0F273B]">
                    {clockTime(pass.activeSession.startedAt)} to {clockTime(pass.activeSession.endsAt)}
                  </p>
                  <p className="mt-1 text-sm text-[#526270]">It ends by itself at the end time.</p>
                  <BusyButton busy={action.busy} size="lg" className="mt-5 w-full" onClick={() => void send(() => api.post(`/admin/desk/students/${id}/end`))}>
                    End session
                  </BusyButton>
                </>
              ) : (
                <>
                  <p className="text-sm text-[#526270]">Can use a computer now for</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-[#0F273B]">{hoursAndMinutes(pass.availableNowMinutes)}</p>
                  <BusyButton busy={action.busy} disabled={pass.availableNowMinutes === 0} size="lg" className="mt-5 w-full" onClick={() => void send(() => api.post(`/admin/desk/students/${id}/start`))}>
                    Start session
                  </BusyButton>
                  {pass.availableNowMinutes === 0 && (
                    <p className="mt-3 text-sm font-semibold text-[#8A5A00]">
                      {blockedText[pass.status]}
                    </p>
                  )}
                </>
              )}
            </Card>
            {user?.role === 'admin' && !pass.activeSession && (
              <Card className="p-6">
                <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Change this pass</h2>
                <div className="mt-4 space-y-4">
                  <TextField label="Reason" hint="Saved in the history with your name" value={note} onChange={setNote} error={action.fieldErrors.note} />
                  <TextField label="Minutes to add or remove" hint="For example 30 or -30" inputMode="text" value={minutes} onChange={setMinutes} error={action.fieldErrors.minutes} />
                  <div className="flex flex-wrap gap-3">
                    <BusyButton
                      busy={action.busy}
                      size="sm"
                      disabled={!/^[+-]?\d+$/.test(minutes.trim())}
                      onClick={async () => {
                        if (await send(() => api.post(`/admin/passes/${id}/correct`, { minutes: Number(minutes), note }))) {
                          setMinutes('');
                          setNote('');
                        }
                      }}
                    >
                      Correct balance
                    </BusyButton>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={action.busy}
                      onClick={async () => {
                        if (await send(() => api.post(`/admin/passes/${id}/pause`, { paused: !pass.paused, note }))) setNote('');
                      }}
                    >
                      {pass.paused ? 'Open pass again' : 'Pause pass'}
                    </Button>
                    <Button variant="outline" size="sm" to={`/admin/students/${id}`}>Recharge</Button>
                  </div>
                </div>
              </Card>
            )}
          </div>
          <Card className="p-6">
            <h2 className="font-display text-lg font-extrabold text-[#0F273B] mb-2">History</h2>
            <PassHistory events={events} showNames />
          </Card>
        </div>
      )}
    </>
  );
}
