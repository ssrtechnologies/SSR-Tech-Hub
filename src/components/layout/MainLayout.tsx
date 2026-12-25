import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, MessageCircle } from 'lucide-react';
import { Outlet, useLocation } from 'react-router-dom';
import { useCompare } from '../../context/CompareContext';
import { useModal } from '../../context/ModalContext';
import { siteConfig } from '../../data/siteConfig';
import { EnquiryDrawer } from '../common/EnquiryDrawer';
import { AuthModal } from '../modals/AuthModal';
import { WelcomeOfferModal } from '../modals/WelcomeOfferModal';
import { CompareTrayAndModal } from '../programs/CompareTrayAndModal';
import { ProgramQuickViewModal } from '../programs/ProgramQuickViewModal';
import { Footer } from './Footer';
import { Header } from './Header';

export function MainLayout() {
  const { pathname } = useLocation();
  const { activeModal } = useModal();
  const { compareSlugs } = useCompare();
  const [showBackTop, setShowBackTop] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setShowBackTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  const isProgramDetail = pathname.startsWith('/programs/') && pathname !== '/programs/';
  // Lessons, quizzes and exams use the full width of a phone, so nothing floats over them.
  const isStudying = pathname.startsWith('/learn/') || pathname.startsWith('/exams/');
  const hideFloatingControls = activeModal !== null || isProgramDetail || isStudying || compareSlugs.length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-white overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:bg-[#0F273B] focus:text-white focus:rounded-full"
      >
        Skip to main content
      </a>

      <Header />

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <Footer />

      {/* Unified Modals (only one can open at a time via ModalContext) */}
      <EnquiryDrawer />
      <AuthModal />
      <ProgramQuickViewModal />
      <CompareTrayAndModal />
      <WelcomeOfferModal />

      {/* Floating WhatsApp (Brand green with navy text) + Back-to-top button */}
      {!hideFloatingControls && (
        <div className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 sm:right-6 z-30 flex flex-col items-end gap-2.5">
          <AnimatePresence>
            {showBackTop && (
              <motion.button
                type="button"
                initial={{ opacity: 0, y: 8, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.9 }}
                transition={{ duration: 0.18 }}
                onClick={scrollToTop}
                aria-label="Back to top"
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#0F273B] text-[#00ABC4] border border-white/15 shadow-lg hover:bg-[#193A56] transition-colors cursor-pointer"
              >
                <ArrowUp className="w-5 h-5" aria-hidden="true" />
              </motion.button>
            )}
          </AnimatePresence>

          <a
            href={siteConfig.buildWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat with SSR Technologies on WhatsApp"
            className="inline-flex items-center gap-2 rounded-full bg-[#6BD38B] text-[#0F273B] px-4 py-3 shadow-lg hover:bg-[#58C479] transition-colors text-sm font-bold"
          >
            <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>
        </div>
      )}
    </div>
  );
}
