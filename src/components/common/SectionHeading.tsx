interface SectionHeadingProps {
  kicker?: string;
  /** Supports two-tone highlights by wrapping the key phrase in [square brackets], e.g. "Explore our [most popular programs]" */
  title: string;
  description?: string;
  align?: 'left' | 'center';
  tone?: 'light' | 'dark';
  className?: string;
}

function renderTwoToneTitle(title: string, tone: 'light' | 'dark') {
  const accentClass = tone === 'dark' ? 'text-[#00ABC4]' : 'text-[#04798C]';
  const parts = title.split(/(\[[^\]]+\])/g);
  return parts.map((part, idx) => {
    if (part.startsWith('[') && part.endsWith(']')) {
      return (
        <span key={idx} className={accentClass}>
          {part.slice(1, -1)}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function SectionHeading({
  kicker,
  title,
  description,
  align = 'left',
  tone = 'light',
  className = '',
}: SectionHeadingProps) {
  const alignment = align === 'center' ? 'text-center mx-auto' : 'text-left';
  const kickerColor = tone === 'dark' ? 'text-[#6BD38B]' : 'text-[#04798C]';
  const titleColor = tone === 'dark' ? 'text-white' : 'text-[#0F273B]';
  const descColor = tone === 'dark' ? 'text-slate-200' : 'text-[#526270]';

  return (
    <div className={`max-w-2xl ${alignment} ${className}`}>
      {kicker && (
        <p className={`text-sm font-semibold tracking-tight mb-2.5 ${kickerColor}`}>
          {kicker}
        </p>
      )}
      <h2
        className={`font-display text-[26px] lg:text-[36px] font-extrabold tracking-[-0.025em] leading-[1.18] ${titleColor}`}
      >
        {renderTwoToneTitle(title, tone)}
      </h2>
      {description && (
        <p className={`mt-3.5 text-[15px] sm:text-base leading-relaxed ${descColor}`}>
          {description}
        </p>
      )}
    </div>
  );
}
