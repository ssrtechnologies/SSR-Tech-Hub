import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface AccordionEntry {
  id: string;
  title: string;
  meta?: string;
  content: React.ReactNode;
}

interface AccordionProps {
  items: AccordionEntry[];
  allowMultiple?: boolean;
  defaultOpenIds?: string[];
  className?: string;
}

export function Accordion({
  items,
  allowMultiple = false,
  defaultOpenIds = [],
  className = '',
}: AccordionProps) {
  const [openIds, setOpenIds] = useState<string[]>(defaultOpenIds);

  const toggleItem = (id: string) => {
    setOpenIds((prev) => {
      const isOpen = prev.includes(id);
      if (isOpen) {
        return prev.filter((item) => item !== id);
      }
      return allowMultiple ? [...prev, id] : [id];
    });
  };

  return (
    <div className={`divide-y divide-[#DCE6EC] border-y border-[#DCE6EC] ${className}`}>
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        const panelId = `accordion-panel-${item.id}`;
        const triggerId = `accordion-trigger-${item.id}`;

        return (
          <div key={item.id}>
            <h3>
              <button
                id={triggerId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleItem(item.id)}
                className="w-full py-5 flex items-center justify-between gap-4 text-left group cursor-pointer"
              >
                <span className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 min-w-0">
                  <span className="font-display text-[16px] sm:text-[17px] font-semibold text-[#0F273B] group-hover:text-[#04798C] transition-colors">
                    {item.title}
                  </span>
                  {item.meta && (
                    <span className="text-xs font-mono text-[#56687A] shrink-0">
                      {item.meta}
                    </span>
                  )}
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-[#56687A] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[#04798C]' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              hidden={!isOpen}
              className="pb-5 text-[15px] text-[#243647] leading-relaxed"
            >
              {item.content}
            </div>
          </div>
        );
      })}
    </div>
  );
}
