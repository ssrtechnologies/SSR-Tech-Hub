import { Check, Scale } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCompare } from '../../context/CompareContext';
import type { Program } from '../../types';
import { Button } from '../common/Button';
import { ProgramVisual } from '../common/ProgramVisual';

interface ProgramCardProps {
  program: Program;
  className?: string;
}

export function ProgramCard({ program, className = '' }: ProgramCardProps) {
  const { compareSlugs, toggleCompare, openQuickView } = useCompare();
  const isCompared = compareSlugs.includes(program.slug);
  const badgeText = program.featured ? 'Featured' : 'Guided Track';
  const durationLabel = program.duration || 'Ask for details';

  return (
    <article
      className={`group flex flex-col h-full rounded-[24px] bg-white overflow-hidden transition-all duration-200 hover:-translate-y-1.5 shadow-[0_12px_32px_-16px_rgba(15,39,59,0.18)] hover:shadow-[0_24px_48px_-18px_rgba(15,39,59,0.28)] border ${
        isCompared ? 'border-[#04798C] ring-2 ring-[#00ABC4]/30' : 'border-[#E2EBEF]'
      } ${className}`}
    >
      <Link to={`/programs/${program.slug}`} className="block overflow-hidden relative shrink-0">
        <div className="transition-transform duration-300 group-hover:scale-[1.04]">
          <ProgramVisual
            theme={program.accentTheme}
            label={program.categoryName}
            image={program.image}
            alt={program.title}
            hideLabel
          />
        </div>
      </Link>

      <div className="flex flex-col flex-1 p-5 sm:p-6">
        {/* Category + Single Brand Green Badge (navy text on green) */}
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold text-[#04798C] truncate">
            {program.categoryName}
          </p>
          <span className="inline-flex items-center shrink-0 rounded-full bg-[#6BD38B] text-[#0F273B] px-2.5 py-1 text-[11px] font-bold leading-none whitespace-nowrap">
            {badgeText}
          </span>
        </div>

        {/* Title (2 lines max) */}
        <Link to={`/programs/${program.slug}`} className="mt-2.5 block">
          <h3 className="font-display text-[17.5px] font-extrabold leading-snug text-[#0F273B] group-hover:text-[#04798C] transition-colors line-clamp-2 min-h-[2.6em]">
            {program.title}
          </h3>
        </Link>

        {/* Level, Format, Duration */}
        <dl className="mt-4 pt-3.5 border-t border-[#EDF2F5] space-y-1.5 text-xs text-[#202020]">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#526270]">Level</dt>
            <dd className="font-semibold text-[#0F273B] text-right truncate">
              {program.level || 'Ask for details'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#526270]">Format</dt>
            <dd className="font-semibold text-[#0F273B] text-right truncate">
              {program.learningMode || 'Ask for details'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#526270]">Duration</dt>
            <dd className="font-semibold text-[#04798C] text-right truncate">
              {durationLabel}
            </dd>
          </div>
        </dl>

        {/* Two Pill Buttons + Small Compare Icon Button */}
        <div className="mt-auto pt-5 flex items-center gap-2">
          <Button
            to={`/programs/${program.slug}`}
            variant="primary"
            size="sm"
            className="flex-1 text-xs sm:text-[13px] px-3"
          >
            View Program
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-xs sm:text-[13px] px-3.5"
            onClick={() => openQuickView(program)}
          >
            Syllabus
          </Button>
          <button
            type="button"
            onClick={() => toggleCompare(program.slug)}
            aria-pressed={isCompared}
            aria-label={isCompared ? `Remove ${program.title} from comparison` : `Compare ${program.title}`}
            title={isCompared ? 'Added to compare' : 'Compare program'}
            className={`inline-flex items-center justify-center w-10 h-10 rounded-full border shrink-0 transition-colors cursor-pointer ${
              isCompared
                ? 'bg-[#0F273B] border-[#0F273B] text-[#6BD38B]'
                : 'bg-white border-[#D3E0E8] text-[#0F273B] hover:border-[#04798C] hover:text-[#04798C]'
            }`}
          >
            {isCompared ? (
              <Check className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Scale className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
