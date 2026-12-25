import { useState, type FormEvent } from 'react';
import { Button } from '../../components/common/Button';
import { PassCard } from '../../components/platform/PassCard';
import { PassPlans } from '../../components/platform/PassPlans';
import { BusyButton, Card, EmptyState, LoadError, Notice, PageLoader, TextField } from '../../components/platform/ui';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { clockTime, dateTime, hoursAndMinutes } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { PassEvent, PassPlan, PassView } from '../../types/platform';

export const eventLabel: Record<PassEvent['type'], string> = {
  purchase: 'Pass bought',
  recharge: 'Recharged',
  session: 'Computer used',
  correction: 'Balance corrected',
  pause: 'Pass paused',
  resume: 'Pass opened again',
};

export function PassHistory({ events, showNames = false }: { events: PassEvent[]; showNames?: boolean }) {
  if (events.length === 0) return <p className="text-sm text-[#526270]">Nothing yet.</p>;
  return (
    <ul className="divide-y divide-[#EDF2F5]">
      {events.map((event) => (
        <li key={event.id} className="py-3 flex items-start justify-between gap-4 text-sm">
          <div className="min-w-0">
            <p className="font-semibold text-[#0F273B]">{eventLabel[event.type]}</p>
            <p className="text-xs text-[#526270] mt-0.5">
              {dateTime(event.at)}
              {showNames && ` · ${event.byName}`}
            </p>
            {showNames && event.note && <p className="text-xs text-[#526270] mt-0.5 break-words">{event.note}</p>}
          </div>
          <div className="text-right shrink-0 tabular-nums">
            {event.minutes !== 0 && (
              <p className={`font-semibold ${event.minutes > 0 ? 'text-[#13753F]' : 'text-[#0F273B]'}`}>
                {event.minutes > 0 && '+'}
                {hoursAndMinutes(event.minutes)}
              </p>
            )}
            <p className="text-xs text-[#526270]">{hoursAndMinutes(event.balanceAfter)} left</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function PinForm({ hasPin, onSaved }: { hasPin: boolean; onSaved: (pass: PassView) => void }) {
  const [open, setOpen] = useState(!hasPin);
  const [pin, setPin] = useState('');
  const [saved, setSaved] = useState(false);
  const action = useAction();
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const ok = await action.run(async () => onSaved((await api.put<{ pass: PassView }>('/me/pass/pin', { pin })).pass));
    if (ok) {
      setPin('');
      setSaved(true);
      setOpen(false);
    }
  };
  return (
    <Card className="p-6">
      <h2 className="font-display text-lg font-extrabold text-[#0F273B]">{hasPin ? 'Computer PIN' : 'Set your computer PIN'}</h2>
      <p className="mt-1 text-sm text-[#526270]">At our office, type your card number and this PIN to open a computer.</p>
      {saved && <Notice tone="success" className="mt-4">Your PIN is saved.</Notice>}
      {open ? (
        <form onSubmit={submit} className="mt-4 space-y-4">
          <TextField
            label="New PIN"
            hint="6 digits. Avoid your birthday or phone number."
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            value={pin}
            onChange={(value) => setPin(value.replace(/\D/g, ''))}
            error={action.fieldErrors.pin}
          />
          {action.error && !action.fieldErrors.pin && <Notice tone="error">{action.error}</Notice>}
          <BusyButton busy={action.busy} type="submit" size="sm" disabled={pin.length !== 6}>Save PIN</BusyButton>
        </form>
      ) : (
        <Button variant="outline" size="sm" className="mt-4" onClick={() => setOpen(true)}>Change PIN</Button>
      )}
    </Card>
  );
}

export function MyPass() {
  const { features } = useAuth();
  const { data, setData, error, loading, reload } = useLoad(
    () => api.get<{ pass: PassView | null; plans: PassPlan[]; events: PassEvent[] }>('/me/pass'),
    []
  );
  const [paid, setPaid] = useState(false);
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const { pass, plans, events } = data;

  if (!pass && plans.length === 0) {
    return (
      <EmptyState title="You do not have an SSR Pass">
        The SSR Pass lets you rent a computer at our office by the hour. Ask the SSR Technologies team for details.
      </EmptyState>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {pass && (
        <div className="lg:col-span-5 space-y-5">
          <PassCard pass={pass} />
          {pass.activeSession && (
            <Notice>
              Your session{pass.activeSession.computer && ` on ${pass.activeSession.computer}`} is running. It ends at{' '}
              <strong>{clockTime(pass.activeSession.endsAt)}</strong>.
            </Notice>
          )}
          {pass.warnings.map((warning) => (
            <Notice key={warning} tone="warning">
              {warning}
            </Notice>
          ))}
          {pass.dailyLimitMinutes > 0 && pass.status === 'active' && !pass.activeSession && (
            <p className="text-sm text-[#526270]">You can use a computer for {hoursAndMinutes(pass.availableNowMinutes)} today.</p>
          )}
          <PinForm hasPin={pass.hasPin} onSaved={(next) => setData({ ...data, pass: next })} />
        </div>
      )}
      <div className={pass ? 'lg:col-span-7 space-y-6' : 'lg:col-span-7 lg:col-start-3 space-y-6'}>
        {paid && (
          <Notice tone="success">
            <strong>Payment received.</strong> Your hours are added{features.emailEnabled && ' and the card is on its way to your email'}.
          </Notice>
        )}
        {plans.length > 0 && (
          <Card className="p-6">
            <h2 className="font-display text-lg font-extrabold text-[#0F273B] mb-4">{pass ? 'Add more hours' : 'Rent a computer by the hour'}</h2>
            <PassPlans
              plans={plans}
              details={pass?.details}
              label={pass ? 'Recharge now' : 'Buy the pass'}
              onPaid={() => {
                setPaid(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
                void reload();
              }}
            />
          </Card>
        )}
        {pass && (
          <Card className="p-6">
            <h2 className="font-display text-lg font-extrabold text-[#0F273B] mb-2">History</h2>
            <PassHistory events={events} />
          </Card>
        )}
      </div>
    </div>
  );
}
