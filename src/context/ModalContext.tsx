import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

export type ActiveModalType = 'enquiry' | 'auth' | 'syllabus' | 'compare' | 'welcome' | null;
export type AuthModalMode = 'login' | 'register';

interface ModalContextValue {
  activeModal: ActiveModalType;
  authMode: AuthModalMode;
  setActiveModal: (modal: ActiveModalType) => void;
  /** Page to open after logging in. Null keeps the person where they are. */
  authNext: string | null;
  openAuthModal: (mode?: AuthModalMode, next?: string) => void;
  closeAuthModal: () => void;
  closeAllModals: () => void;
  setAuthMode: (mode: AuthModalMode) => void;
}

const ModalContext = createContext<ModalContextValue | null>(null);

/**
 * Coordinates all pop-ups across the application so two modals can never appear at once.
 */
export function ModalProvider({ children }: { children: ReactNode }) {
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [authMode, setAuthMode] = useState<AuthModalMode>('login');

  const [authNext, setAuthNext] = useState<string | null>(null);

  const openAuthModal = useCallback((mode: AuthModalMode = 'login', next?: string) => {
    setAuthMode(mode);
    setAuthNext(next ?? null);
    setActiveModal('auth');
  }, []);

  const closeAuthModal = useCallback(() => {
    setActiveModal((prev) => (prev === 'auth' ? null : prev));
  }, []);

  const closeAllModals = useCallback(() => {
    setActiveModal(null);
  }, []);

  return (
    <ModalContext.Provider
      value={{
        activeModal,
        authMode,
        authNext,
        setActiveModal,
        openAuthModal,
        closeAuthModal,
        closeAllModals,
        setAuthMode,
      }}
    >
      {children}
    </ModalContext.Provider>
  );
}

export function useModal(): ModalContextValue {
  const ctx = useContext(ModalContext);
  if (!ctx) {
    throw new Error('useModal must be used inside ModalProvider');
  }
  return ctx;
}
