import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BookOpen, MessageCircle, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';
import { useEnquiry } from '../../context/EnquiryContext';
import { siteConfig } from '../../data/siteConfig';
import { Button } from '../common/Button';

const SESSION_KEY = 'ssr-welcome-offer-shown-v1';

/**
 * Displays once per session after the visitor scrolls past 40% of the page,
 * and strictly only when no other modal is open.
 */
export function WelcomeOfferModal() {
  const { activeModal, setActiveModal, closeAllModals } = useModal();
  const { openEnquiry } = useEnquiry();
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  // People who are logged in, already writing to us, watching or paying should not be interrupted.
  const quiet =
    loading ||
    user !== null ||
    /^\/(contact|enquiry-success|dashboard|exams|video-courses\/|ssr-pass|reset-password)/.test(pathname);
  const triggeredRef = useRef(false);
  const isOpen = activeModal === 'welcome';

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') {
        triggeredRef.current = true;
        return;
      }
    } catch {
      // Ignore storage errors
    }

    const onScroll = () => {
      if (triggeredRef.current || quiet) return;
      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) return;
      const progress = window.scrollY / maxScroll;
      if (progress >= 0.4) {
        if (activeModal !== null) return;
        if (document.activeElement?.matches('input, textarea, select')) return;
        triggeredRef.current = true;
        try {
          sessionStorage.setItem(SESSION_KEY, '1');
        } catch {
          // Ignore storage errors
        }
        setActiveModal('welcome');
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [activeModal, setActiveModal, quiet]);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAllModals();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, closeAllModals]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-offer-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-[#0F273B]/60 backdrop-blur-[3px]"
            onClick={closeAllModals}
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-lg rounded-[24px] bg-white shadow-2xl overflow-hidden"
          >
            <div className="bg-navy-circuit px-7 pt-8 pb-7 text-white relative">
              <button
                type="button"
                onClick={closeAllModals}
                aria-label="Close welcome guide"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6BD38B] text-[#0F273B] px-3 py-1 text-xs font-bold">
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                Free Program Guide
              </span>
              <h2
                id="welcome-offer-title"
                className="mt-4 font-display text-2xl sm:text-[28px] font-extrabold leading-tight text-white"
              >
                Need help picking the <span className="text-[#00ABC4]">right track</span>?
              </h2>
              <p className="mt-2.5 text-sm text-slate-200 leading-relaxed">
                Request the latest syllabus PDF and upcoming batch timings directly from the SSR
                Technologies team—no guesswork required.
              </p>
            </div>

            <div className="p-6 sm:p-7 space-y-3">
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                onClick={() => openEnquiry({ source: 'Welcome Offer Modal' })}
              >
                Request Syllabus &amp; Schedule
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="w-full"
                href={siteConfig.buildWhatsAppUrl(
                  'Hello SSR Technologies team, please share the latest program syllabus and batch timings.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={closeAllModals}
              >
                <MessageCircle className="w-4 h-4 text-[#04798C]" aria-hidden="true" />
                Chat on WhatsApp
              </Button>
              <button
                type="button"
                onClick={closeAllModals}
                className="w-full pt-1 text-xs font-semibold text-[#526270] hover:text-[#0F273B] cursor-pointer"
              >
                Maybe later, keep browsing
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
