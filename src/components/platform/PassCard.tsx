import { hoursAndMinutes, plural, shortDate, timeInWords } from '../../lib/format';
import type { PassPlan, PassView } from '../../types/platform';
import { Badge } from './ui';

const status = {
  active: { label: 'Active', tone: 'green' },
  paused: { label: 'Paused', tone: 'amber' },
  expired: { label: 'Expired', tone: 'red' },
  empty: { label: 'Balance finished', tone: 'red' },
} as const;

export function PassCard({ pass }: { pass: PassView }) {
  const percent = pass.capacityMinutes > 0 ? Math.min(100, (pass.balanceMinutes / pass.capacityMinutes) * 100) : 0;
  const { label, tone } = status[pass.status];
  return (
    <div className="bg-navy-circuit rounded-[24px] p-6 sm:p-7 text-white shadow-[0_24px_48px_-20px_rgba(15,39,59,0.55)]">
      <div className="flex items-center justify-between gap-3">
        <p className="font-display text-lg font-extrabold">
          SSR <span className="text-[#6BD38B]">Pass</span>
        </p>
        <Badge tone={tone}>{label}</Badge>
      </div>
      <p className="mt-7 text-sm text-slate-300">Balance</p>
      <p className="font-display text-4xl font-extrabold tabular-nums">{hoursAndMinutes(pass.balanceMinutes)}</p>
      <div
        className="mt-4 h-2 rounded-full bg-white/20 overflow-hidden"
        role="progressbar"
        aria-label="Balance left"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
      >
        <div
          className={`h-full rounded-full ${percent <= 20 ? 'bg-[#FFC95C]' : 'bg-[#6BD38B]'}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt className="text-slate-300">Card number</dt>
          <dd className="mt-0.5 font-mono font-medium">{pass.cardNo}</dd>
        </div>
        <div className="text-right">
          <dt className="text-slate-300">Valid until</dt>
          <dd className="mt-0.5 font-semibold">{shortDate(pass.expiresAt)}</dd>
        </div>
      </dl>
      <p className="mt-4 text-sm font-semibold">{pass.holderName}</p>
    </div>
  );
}

export function planSummary(plan: PassPlan): string {
  const limit = plan.dailyLimitMinutes > 0 ? `, up to ${timeInWords(plan.dailyLimitMinutes)} a day` : '';
  return `${timeInWords(plan.hours * 60)} of computer time, valid for ${plural(plan.validityMonths, 'month')}${limit}`;
}
