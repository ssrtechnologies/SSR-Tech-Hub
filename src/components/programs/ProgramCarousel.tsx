import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Program } from '../../types';
import { ProgramCard } from './ProgramCard';

interface ProgramCarouselProps {
  programs: Program[];
  tone?: 'light' | 'dark';
  label: string;
}

export function ProgramCarousel({ programs, tone = 'light', label }: ProgramCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByCard = (dir: 'left' | 'right') => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(300, Math.min(el.clientWidth * 0.8, 380));
    el.scrollBy({ left: dir === 'right' ? distance : -distance, behavior: 'smooth' });
  };

  const arrowBtnClass =
    tone === 'dark'
      ? 'bg-white/10 text-white border border-white/25 hover:bg-[#00ABC4] hover:text-[#0F273B] hover:border-[#00ABC4]'
      : 'bg-white text-[#0F273B] border border-[#D3E0E8] hover:border-[#04798C] hover:text-[#04798C] shadow-sm';

  return (
    <div className="relative">
      <div className="flex items-center justify-end gap-2 mb-5">
        <button
          type="button"
          onClick={() => scrollByCard('left')}
          aria-label={`Scroll ${label} left`}
          className={`inline-flex items-center justify-center w-11 h-11 rounded-full transition-colors cursor-pointer ${arrowBtnClass}`}
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => scrollByCard('right')}
          aria-label={`Scroll ${label} right`}
          className={`inline-flex items-center justify-center w-11 h-11 rounded-full transition-colors cursor-pointer ${arrowBtnClass}`}
        >
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div
        ref={trackRef}
        aria-label={label}
        className="flex gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-4 pt-1 -mx-5 px-5 sm:mx-0 sm:px-0 no-scrollbar"
      >
        {programs.map((program) => (
          <div
            key={program.id}
            className="w-[84vw] max-w-[340px] sm:w-[320px] lg:w-[340px] shrink-0 snap-start flex"
          >
            <ProgramCard program={program} className="w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
