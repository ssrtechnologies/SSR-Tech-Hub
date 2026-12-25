import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type { Program } from '../types';
import { useModal } from './ModalContext';

interface CompareContextValue {
  compareSlugs: string[];
  toggleCompare: (slug: string) => void;
  removeCompare: (slug: string) => void;
  clearCompare: () => void;
  compareModalOpen: boolean;
  openCompareModal: () => void;
  closeCompareModal: () => void;
  quickViewProgram: Program | null;
  openQuickView: (program: Program) => void;
  closeQuickView: () => void;
  compareNotice: string | null;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: ReactNode }) {
  const { activeModal, setActiveModal } = useModal();
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [quickViewProgram, setQuickViewProgram] = useState<Program | null>(null);
  const [compareNotice, setCompareNotice] = useState<string | null>(null);

  const compareModalOpen = activeModal === 'compare';
  const activeQuickView = activeModal === 'syllabus' ? quickViewProgram : null;

  const toggleCompare = useCallback((slug: string) => {
    setCompareNotice(null);
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) {
        return prev.filter((item) => item !== slug);
      }
      if (prev.length >= 3) {
        setCompareNotice('You can compare up to 3 programs at a time.');
        setTimeout(() => setCompareNotice(null), 2800);
        return prev;
      }
      return [...prev, slug];
    });
  }, []);

  const removeCompare = useCallback((slug: string) => {
    setCompareSlugs((prev) => prev.filter((item) => item !== slug));
  }, []);

  const clearCompare = useCallback(() => {
    setCompareSlugs([]);
    if (activeModal === 'compare') setActiveModal(null);
  }, [activeModal, setActiveModal]);

  const openCompareModal = useCallback(() => setActiveModal('compare'), [setActiveModal]);
  const closeCompareModal = useCallback(() => setActiveModal(null), [setActiveModal]);

  const openQuickView = useCallback(
    (program: Program) => {
      setQuickViewProgram(program);
      setActiveModal('syllabus');
    },
    [setActiveModal]
  );
  const closeQuickView = useCallback(() => setActiveModal(null), [setActiveModal]);

  return (
    <CompareContext.Provider
      value={{
        compareSlugs,
        toggleCompare,
        removeCompare,
        clearCompare,
        compareModalOpen,
        openCompareModal,
        closeCompareModal,
        quickViewProgram: activeQuickView,
        openQuickView,
        closeQuickView,
        compareNotice,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare(): CompareContextValue {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error('useCompare must be used inside CompareProvider');
  }
  return ctx;
}
