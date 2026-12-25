import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  tone?: 'light' | 'dark';
}

export function Breadcrumb({ items, tone = 'light' }: BreadcrumbProps) {
  const textClass = tone === 'dark' ? 'text-slate-300' : 'text-[#56687A]';
  const linkHover = tone === 'dark' ? 'hover:text-white' : 'hover:text-[#04798C]';
  const currentClass = tone === 'dark' ? 'text-white font-medium' : 'text-[#0F273B] font-medium';

  return (
    <nav aria-label="Breadcrumb" className={`flex flex-wrap items-center gap-1.5 text-sm ${textClass}`}>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" aria-hidden="true" />}
            {isLast || !item.to ? (
              <span className={currentClass} aria-current={isLast ? 'page' : undefined}>
                {item.label}
              </span>
            ) : (
              <Link to={item.to} className={`transition-colors ${linkHover}`}>
                {item.label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
