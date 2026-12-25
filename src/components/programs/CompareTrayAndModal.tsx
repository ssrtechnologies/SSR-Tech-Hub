import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Scale, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCompare } from '../../context/CompareContext';
import { useEnquiry } from '../../context/EnquiryContext';
import { useModal } from '../../context/ModalContext';
import { getPublishedPrograms } from '../../data/programs';
import { Button } from '../common/Button';

export function CompareTrayAndModal() {
  const {
    compareSlugs,
    removeCompare,
    clearCompare,
    compareModalOpen,
    openCompareModal,
    closeCompareModal,
    compareNotice,
  } = useCompare();
  const { openEnquiry } = useEnquiry();
  const { activeModal } = useModal();

  const allPrograms = getPublishedPrograms();
  const selectedPrograms = compareSlugs
    .map((slug) => allPrograms.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  useEffect(() => {
    if (!compareModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCompareModal();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [compareModalOpen, closeCompareModal]);

  return (
    <>
      {compareNotice && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 rounded-full bg-[#0F273B] text-white px-5 py-2.5 text-sm font-semibold shadow-lg whitespace-nowrap"
        >
          {compareNotice}
        </div>
      )}

      {selectedPrograms.length > 0 && activeModal === null && (
        <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-30 max-w-2xl">
          <div className="rounded-full bg-[#0F273B] text-white pl-5 pr-2.5 py-2.5 shadow-2xl border border-white/15 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Scale className="w-4 h-4 text-[#00ABC4] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">
                  {selectedPrograms.length} of 3 selected to compare
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={clearCompare}
                aria-label="Clear selected programs"
                className="w-9 h-9 rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <Button variant="green" size="sm" onClick={openCompareModal}>
                Compare ({selectedPrograms.length})
              </Button>
            </div>
          </div>
        </div>
      )}

      <AnimatePresence>
        {compareModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="compare-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-[#0F273B]/60 backdrop-blur-[3px]"
              onClick={closeCompareModal}
              aria-hidden="true"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-5xl max-h-[88vh] rounded-[24px] bg-white shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="px-6 py-5 border-b border-[#DDE6EC] bg-[#F4F8FA] flex items-center justify-between gap-4 shrink-0">
                <div>
                  <h2
                    id="compare-modal-title"
                    className="font-display text-xl font-extrabold text-[#0F273B]"
                  >
                    Compare programs <span className="text-[#04798C]">side by side</span>
                  </h2>
                  <p className="text-xs text-[#526270] mt-0.5">
                    Review level, format, duration, module count, and core technologies.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeCompareModal}
                  aria-label="Close comparison"
                  className="w-10 h-10 rounded-full hover:bg-white flex items-center justify-center cursor-pointer text-[#0F273B]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-auto p-6 flex-1">
                {selectedPrograms.length === 0 ? (
                  <p className="text-center text-sm text-[#526270] py-12">
                    Select programs using the compare icon on any course card.
                  </p>
                ) : (
                  <div className="min-w-[600px]">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#DDE6EC]">
                          <th className="w-36 py-3 pr-4 text-xs font-semibold text-[#526270] align-top">
                            Criteria
                          </th>
                          {selectedPrograms.map((prog) => (
                            <th key={prog.id} className="px-4 py-3 align-top">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-xs font-semibold text-[#04798C]">
                                    {prog.categoryName}
                                  </p>
                                  <p className="mt-1 font-display text-[15px] font-bold text-[#0F273B] leading-snug">
                                    {prog.title}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeCompare(prog.slug)}
                                  aria-label={`Remove ${prog.title}`}
                                  className="p-1.5 rounded-full text-[#526270] hover:bg-[#F4F8FA] hover:text-[#0F273B] cursor-pointer shrink-0"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EBF0F4]">
                        <tr>
                          <td className="py-4 pr-4 font-semibold text-[#0F273B] align-top">Level</td>
                          {selectedPrograms.map((p) => (
                            <td key={p.id} className="px-4 py-4 text-[#202020] align-top">
                              {p.level || 'Ask for details'}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-4 pr-4 font-semibold text-[#0F273B] align-top">Format</td>
                          {selectedPrograms.map((p) => (
                            <td key={p.id} className="px-4 py-4 text-[#202020] align-top">
                              {p.learningMode || 'Ask for details'}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-4 pr-4 font-semibold text-[#0F273B] align-top">
                            Duration &amp; Fee
                          </td>
                          {selectedPrograms.map((p) => (
                            <td key={p.id} className="px-4 py-4 font-semibold text-[#04798C] align-top">
                              {[p.duration, p.fee].filter(Boolean).join(' · ') || 'Ask for details'}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-4 pr-4 font-semibold text-[#0F273B] align-top">
                            Modules
                          </td>
                          {selectedPrograms.map((p) => (
                            <td
                              key={p.id}
                              className="px-4 py-4 font-mono tabular-nums text-[#202020] align-top"
                            >
                              {p.curriculum.length} modules
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-4 pr-4 font-semibold text-[#0F273B] align-top">
                            Technologies
                          </td>
                          {selectedPrograms.map((p) => (
                            <td
                              key={p.id}
                              className="px-4 py-4 text-[#202020] leading-relaxed align-top"
                            >
                              {p.technologies.join(' · ')}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-4 pr-4" />
                          {selectedPrograms.map((p) => (
                            <td key={p.id} className="px-4 py-4 align-top">
                              <div className="flex flex-col gap-2">
                                <Link
                                  to={`/programs/${p.slug}`}
                                  onClick={closeCompareModal}
                                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-full bg-[#04798C] hover:bg-[#036272] text-white text-xs font-semibold transition-colors"
                                >
                                  View Program
                                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                </Link>
                                <button
                                  type="button"
                                  onClick={() =>
                                    openEnquiry({
                                      programSlug: p.slug,
                                      programTitle: p.title,
                                      source: `Program Comparison: ${p.title}`,
                                    })
                                  }
                                  className="inline-flex items-center justify-center min-h-[38px] px-4 rounded-full border border-[#04798C]/40 text-xs font-semibold text-[#0F273B] hover:border-[#04798C] hover:text-[#04798C] cursor-pointer"
                                >
                                  Ask for Details
                                </button>
                              </div>
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
