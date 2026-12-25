import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Mail, Phone, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useEnquiry } from '../../context/EnquiryContext';
import { siteConfig } from '../../data/siteConfig';
import { EnquiryForm } from '../forms/EnquiryForm';

export function EnquiryDrawer() {
  const { isOpen, options, closeEnquiry } = useEnquiry();
  const location = useLocation();

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeEnquiry();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeEnquiry]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="enquiry-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-[#0F273B]/60 backdrop-blur-[3px]"
            onClick={closeEnquiry}
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl max-h-[90vh] rounded-[24px] bg-white shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="flex items-start justify-between gap-4 px-6 sm:px-7 py-5 bg-[#F4F8FA] border-b border-[#DDE6EC] shrink-0">
              <div>
                <h2
                  id="enquiry-modal-title"
                  className="font-display text-xl sm:text-2xl font-extrabold text-[#0F273B]"
                >
                  Enquire with <span className="text-[#04798C]">SSR Technologies</span>
                </h2>
                <p className="mt-1 text-sm text-[#526270]">
                  {options.programTitle
                    ? `Requesting syllabus and batch details for ${options.programTitle}`
                    : 'Share your details and the SSR Technologies team will get back to you.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeEnquiry}
                aria-label="Close enquiry modal"
                className="w-10 h-10 -mr-2 rounded-full text-[#526270] hover:text-[#0F273B] hover:bg-white transition-colors cursor-pointer flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-7 overflow-y-auto flex-1">
              <EnquiryForm
                key={options.programSlug || 'global-modal'}
                defaultProgramSlug={options.programSlug}
                pageSource={options.source || location.pathname}
                compact
                idPrefix="modal-enquiry"
                onSuccess={closeEnquiry}
              />

              <div className="mt-6 pt-5 border-t border-[#DDE6EC] flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#526270]">
                <a
                  href={siteConfig.contact.phoneHref}
                  className="inline-flex items-center gap-2 text-[#04798C] font-semibold hover:underline tabular-nums"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  {siteConfig.contact.phoneDisplay}
                </a>
                <a
                  href={siteConfig.contact.emailHref}
                  className="inline-flex items-center gap-2 text-[#04798C] font-semibold hover:underline break-all"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  {siteConfig.contact.email}
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
