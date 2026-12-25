import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, X } from 'lucide-react';
import { useCompare } from '../../context/CompareContext';
import { useEnquiry } from '../../context/EnquiryContext';
import { Button } from '../common/Button';
import { ProgramVisual } from '../common/ProgramVisual';

export function ProgramQuickViewModal() {
  const { quickViewProgram, closeQuickView } = useCompare();
  const { openEnquiry } = useEnquiry();

  useEffect(() => {
    if (!quickViewProgram) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeQuickView();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [quickViewProgram, closeQuickView]);

  return (
    <AnimatePresence>
      {quickViewProgram && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-view-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-[#0F273B]/60 backdrop-blur-[3px]"
            onClick={closeQuickView}
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl max-h-[88vh] rounded-[24px] bg-white shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="relative shrink-0">
              <ProgramVisual
                theme={quickViewProgram.accentTheme}
                label={quickViewProgram.categoryName}
                image={quickViewProgram.image}
                compact
                hideLabel
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F273B]/92 via-[#0F273B]/45 to-transparent" />
              <button
                type="button"
                onClick={closeQuickView}
                aria-label="Close syllabus preview"
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white text-[#0F273B] hover:bg-[#F4F8FA] flex items-center justify-center shadow cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-0 inset-x-0 p-6 text-white">
                <p className="text-xs font-semibold text-[#6BD38B]">
                  {quickViewProgram.categoryName}
                  {quickViewProgram.level ? ` · ${quickViewProgram.level}` : ''}
                </p>
                <h2
                  id="quick-view-title"
                  className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-white leading-snug"
                >
                  {quickViewProgram.title}
                </h2>
              </div>
            </div>

            <div className="overflow-y-auto p-6 space-y-6 flex-1">
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#202020]">
                {quickViewProgram.fullDescription}
              </p>

              <div>
                <h3 className="font-display text-sm font-bold text-[#0F273B] mb-3">
                  Module overview ({quickViewProgram.curriculum.length} modules)
                </h3>
                <ol className="space-y-3">
                  {quickViewProgram.curriculum.map((mod) => (
                    <li
                      key={mod.moduleNumber}
                      className="rounded-2xl border border-[#DDE6EC] bg-[#F4F8FA] p-4"
                    >
                      <p className="text-xs font-mono text-[#04798C] font-semibold">
                        Module {String(mod.moduleNumber).padStart(2, '0')}
                      </p>
                      <h4 className="mt-0.5 font-display text-[15px] font-bold text-[#0F273B]">
                        {mod.title}
                      </h4>
                      <p className="mt-1 text-xs text-[#526270] leading-relaxed">
                        {mod.topics.join(' · ')}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-[#0F273B] mb-2.5">
                  Key outcomes
                </h3>
                <ul className="space-y-2 text-sm text-[#202020]">
                  {quickViewProgram.outcomes.map((outcome) => (
                    <li key={outcome} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#04798C] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="shrink-0 p-5 border-t border-[#DDE6EC] bg-[#F4F8FA] flex flex-col sm:flex-row gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  const prog = quickViewProgram;
                  openEnquiry({
                    programSlug: prog.slug,
                    programTitle: prog.title,
                    source: `Quick Syllabus Preview: ${prog.title}`,
                  });
                }}
              >
                Ask for Details
              </Button>
              <Button
                variant="primary"
                to={`/programs/${quickViewProgram.slug}`}
                onClick={closeQuickView}
              >
                View Program
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
