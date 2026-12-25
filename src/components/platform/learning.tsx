import { ArrowRight, Flame, Medal, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { plural } from '../../lib/format';
import type { LearningPath, Motivation, NextStep } from '../../types/platform';
import { Button } from '../common/Button';
import { Card } from './ui';

export function ProgressBar({ percent, label, dark = false }: { percent: number; label: string; dark?: boolean }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      className={`h-2.5 rounded-full overflow-hidden ${dark ? 'bg-white/20' : 'bg-[#E3ECF1]'}`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-700 ${dark ? 'bg-[#6BD38B]' : 'bg-[#04798C]'}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

/** The one thing to do now. Big goals feel smaller when only the next step is shown. */
export function NextStepCard({ next, courseTitle }: { next: NextStep; courseTitle?: string }) {
  return (
    <section className="bg-navy-circuit rounded-[24px] p-6 sm:p-8 text-white" aria-label="Next step">
      <p className="text-sm font-semibold text-[#6BD38B]">{next.href ? 'Your next step' : 'What happens next'}</p>
      <h2 className="mt-2 font-display text-xl sm:text-2xl font-extrabold text-white">{next.title}</h2>
      <p className="mt-1.5 text-[15px] text-slate-200">{next.detail}</p>
      {courseTitle && <p className="mt-1 text-sm text-slate-300">{courseTitle}</p>}
      {next.href && (
        <Button to={next.href} variant="green" size="lg" className="mt-5 w-full sm:w-auto">
          {next.label} <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Button>
      )}
    </section>
  );
}

export function CourseProgressCard({ path }: { path: LearningPath }) {
  const done = path.modules.filter((module) => module.state === 'done').length;
  return (
    <Card className="overflow-hidden flex flex-col">
      {path.image && <img src={path.image} alt="" className="w-full aspect-[16/7] object-cover" loading="lazy" />}
      <div className="p-5 sm:p-6 flex-1 flex flex-col">
        <p className="text-xs font-semibold text-[#04798C]">{path.mode === 'online' ? 'Online' : `Classroom${path.batch ? ` · ${path.batch.name}` : ''}`}</p>
        <h3 className="mt-1 font-display text-lg font-extrabold text-[#0F273B] leading-snug">
          <Link to={`/learn/${path.slug}`} className="hover:text-[#04798C]">
            {path.title}
          </Link>
        </h3>
        <div className="mt-auto pt-5">
          <div className="flex items-baseline justify-between gap-3 mb-2 text-sm text-[#526270]">
            <span>
              {done} of {plural(path.modules.length, 'module')} done
            </span>
            <span className="font-display text-lg font-extrabold text-[#0F273B] tabular-nums">{path.percent}%</span>
          </div>
          <ProgressBar percent={path.percent} label={`Progress in ${path.title}`} />
          <Button to={path.completed && path.certificateNo ? `/certificates/${path.certificateNo}` : `/learn/${path.slug}`} variant="outline" size="sm" className="mt-5 w-full">
            {path.completed ? 'Open certificate' : 'Open course'}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function SmallWins({ motivation }: { motivation: Motivation }) {
  const { points, streakDays, week, badges } = motivation;
  const today = week.find((day) => day.today);
  return (
    <Card className="p-6">
      <div className="flex items-center gap-6">
        <p className="flex items-center gap-2.5">
          <Flame className={`w-7 h-7 ${streakDays > 0 ? 'text-[#E8871E]' : 'text-[#B7C5CF]'}`} aria-hidden="true" />
          <span>
            <span className="block font-display text-2xl font-extrabold text-[#0F273B] leading-none tabular-nums">{streakDays}</span>
            <span className="text-xs text-[#526270]">day streak</span>
          </span>
        </p>
        <p className="flex items-center gap-2.5">
          <Star className="w-7 h-7 text-[#04798C]" aria-hidden="true" />
          <span>
            <span className="block font-display text-2xl font-extrabold text-[#0F273B] leading-none tabular-nums">{points}</span>
            <span className="text-xs text-[#526270]">points</span>
          </span>
        </p>
      </div>
      <ol className="mt-5 grid grid-cols-7 gap-1.5 text-center">
        {week.map((day) => (
          <li key={day.day} aria-label={`${day.day}${day.active ? ', learned' : ''}`}>
            <span
              className={`mx-auto flex w-8 h-8 items-center justify-center rounded-full text-xs font-bold ${
                day.active ? 'bg-[#6BD38B] text-[#0F273B]' : 'bg-[#EEF3F6] text-[#526270]'
              } ${day.today ? 'ring-2 ring-offset-2 ring-[#04798C]' : ''}`}
            >
              {day.day.slice(0, 1)}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-[#526270]">
        {today?.active ? 'Done for today. Anything more is a bonus.' : 'One small lesson today keeps you moving.'}
      </p>
      <ul className="mt-5 pt-5 border-t border-[#EDF2F5] grid grid-cols-2 gap-3">
        {badges.map((badge) => (
          <li key={badge.id} className="flex items-start gap-2.5">
            <Medal className={`w-5 h-5 shrink-0 mt-0.5 ${badge.earned ? 'text-[#E8871E]' : 'text-[#B7C5CF]'}`} aria-hidden="true" />
            <span className="text-xs text-[#526270] leading-snug">
              <span className={`block text-[13px] font-bold ${badge.earned ? 'text-[#0F273B]' : 'text-[#526270]'}`}>
                {badge.title}
                {badge.earned && <span className="sr-only"> (earned)</span>}
              </span>
              {badge.detail}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
