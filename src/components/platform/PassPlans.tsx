import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { hoursAndMinutes, plural, rupees, timeInWords } from '../../lib/format';
import type { PassPlan, RenterDetails } from '../../types/platform';
import { BuyButton } from './BuyButton';
import { TextArea, TextField } from './ui';

interface PassPlansProps {
  plans: PassPlan[];
  details?: RenterDetails;
  label: string;
  onPaid: () => void;
}

/** Choose an hour plan, say who you are and what you will do, then pay. */
export function PassPlans({ plans, details, label, onPaid }: PassPlansProps) {
  const { user, features } = useAuth();
  const [planId, setPlanId] = useState(plans[0]?.id ?? '');
  const [occupation, setOccupation] = useState(details?.occupation ?? '');
  const [purpose, setPurpose] = useState(details?.purpose ?? '');
  const [missing, setMissing] = useState(false);
  const plan = plans.find((item) => item.id === planId) ?? plans[0];
  if (!plan) return null;

  const getPurchase = () => {
    const ready = occupation.trim() !== '' && purpose.trim().length >= 10;
    setMissing(!ready);
    return ready ? { kind: 'pass' as const, itemId: plan.id, details: { occupation, purpose } } : null;
  };

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="text-sm font-semibold text-[#0F273B] mb-2">Choose your hours</legend>
        <div className="space-y-2.5">
          {plans.map((item) => (
            <label
              key={item.id}
              className={`flex items-center gap-3.5 rounded-2xl border px-4 py-3.5 cursor-pointer transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#04798C] ${
                item.id === plan.id ? 'border-[#04798C] bg-[#EFF8FA]' : 'border-[#D3E0E8] hover:border-[#04798C]/60'
              }`}
            >
              <input type="radio" name="pass-plan" checked={item.id === plan.id} onChange={() => setPlanId(item.id)} className="w-5 h-5 accent-[#04798C] shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-[#0F273B]">{item.name}</span>
                <span className="block text-sm text-[#526270]">
                  {hoursAndMinutes(item.hours * 60)} · {plural(item.validityMonths, 'month')}
                  {item.dailyLimitMinutes > 0 && ` · up to ${timeInWords(item.dailyLimitMinutes)} a day`}
                </span>
              </span>
              <span className="font-display text-lg font-extrabold text-[#0F273B] tabular-nums">{rupees(item.pricePaise)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {user && features.paymentsEnabled && (
        <>
          <TextField
            label="Who are you?"
            placeholder="Freelancer, student, job seeker…"
            value={occupation}
            onChange={setOccupation}
            error={missing && occupation.trim() === '' ? 'Please tell us who you are.' : undefined}
          />
          <TextArea
            label="What will you use the computer for?"
            rows={2}
            value={purpose}
            onChange={setPurpose}
            error={missing && purpose.trim().length < 10 ? 'Please write a few words about your work.' : undefined}
          />
          <p className="text-sm text-[#526270]">
            {user.phone ? (
              <>
                {features.emailEnabled && <>Your card will be sent to <strong className="[overflow-wrap:anywhere]">{user.email}</strong>. </>}
                We may call you on {user.phone}.
              </>
            ) : (
              <><Link to="/dashboard/profile" className="font-semibold text-[#04798C] underline">Add your mobile number</Link> first. We need it to rent a computer.</>
            )}
          </p>
        </>
      )}
      <BuyButton getPurchase={getPurchase} itemTitle={`SSR Pass: ${plan.name}`} label={user ? label : 'Register to continue'} onPaid={onPaid} />
    </div>
  );
}
