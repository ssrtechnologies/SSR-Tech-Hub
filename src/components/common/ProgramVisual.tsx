import { useState } from 'react';
import { Code2, Database, Cloud, Terminal, Layers, Palette } from 'lucide-react';
import type { Program } from '../../types';

interface ProgramVisualProps {
  theme: Program['accentTheme'];
  label: string;
  image?: string;
  alt?: string;
  compact?: boolean;
  hideLabel?: boolean;
  fill?: boolean;
}

const themeStyles: Record<
  Program['accentTheme'],
  { bg: string; stroke: string; accent: string; Icon: typeof Code2 }
> = {
  teal: {
    bg: 'from-[#0B3C49] via-[#07586A] to-[#04798C]',
    stroke: '#6BD38B',
    accent: '#9FE3BD',
    Icon: Code2,
  },
  emerald: {
    bg: 'from-[#0F3338] via-[#13514A] to-[#1A7463]',
    stroke: '#6BD38B',
    accent: '#B0EACD',
    Icon: Database,
  },
  navy: {
    bg: 'from-[#0F273B] via-[#173954] to-[#1F4F6F]',
    stroke: '#3FC1D4',
    accent: '#8CE0EB',
    Icon: Cloud,
  },
  cyan: {
    bg: 'from-[#0B3142] via-[#0A5368] to-[#08778E]',
    stroke: '#7CE0CE',
    accent: '#B5EFE4',
    Icon: Terminal,
  },
  slate: {
    bg: 'from-[#1B2B3A] via-[#273E52] to-[#32516A]',
    stroke: '#58C4D4',
    accent: '#A1E0EA',
    Icon: Layers,
  },
  mint: {
    bg: 'from-[#0F3B3A] via-[#0E5C5E] to-[#117A7F]',
    stroke: '#73E0A9',
    accent: '#B3F0CF',
    Icon: Palette,
  },
};

export function ProgramVisual({
  theme,
  label,
  image,
  alt,
  compact = false,
  hideLabel = false,
  fill = false,
}: ProgramVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const { bg, stroke, accent, Icon } = themeStyles[theme];
  const aspectClass = fill ? 'h-full min-h-[160px]' : compact ? 'aspect-[16/9]' : 'aspect-[16/10]';

  if (image && !imgFailed) {
    return (
      <div className={`relative w-full overflow-hidden bg-[#0F273B] ${aspectClass}`}>
        <img
          src={image}
          alt={alt || label}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center"
        />
        {!hideLabel && (
          <>
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#091C2B]/80 via-[#091C2B]/20 to-transparent pointer-events-none"
              aria-hidden="true"
            />
            <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between">
              <p className="font-display text-[13px] font-semibold text-white tracking-tight line-clamp-1">
                {label}
              </p>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden bg-gradient-to-br ${bg} ${aspectClass}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 400 240"
        className="absolute inset-0 w-full h-full opacity-25"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        <path d="M310 -30 C 230 40, 210 150, 290 270" stroke={stroke} strokeWidth="2" />
        <path d="M342 -30 C 262 40, 242 150, 322 270" stroke={accent} strokeWidth="1.5" />
        <path d="M374 -30 C 294 40, 274 150, 354 270" stroke={stroke} strokeWidth="1.5" />
        <circle cx="340" cy="120" r="92" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      </svg>

      <div className="relative z-10 h-full w-full p-5 flex flex-col justify-between">
        <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white/12 border border-white/15 text-white">
          <Icon className="w-5 h-5" />
        </span>
        {!hideLabel && (
          <p className="font-display text-sm font-semibold text-white/95 tracking-tight line-clamp-1">
            {label}
          </p>
        )}
      </div>
    </div>
  );
}
