import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { useModal } from './ModalContext';

interface EnquiryModalOptions {
  programSlug?: string;
  programTitle?: string;
  source?: string;
}

interface EnquiryContextValue {
  isOpen: boolean;
  options: EnquiryModalOptions;
  openEnquiry: (options?: EnquiryModalOptions) => void;
  closeEnquiry: () => void;
}

const EnquiryContext = createContext<EnquiryContextValue | null>(null);

export function EnquiryProvider({ children }: { children: ReactNode }) {
  const { activeModal, setActiveModal } = useModal();
  const [options, setOptions] = useState<EnquiryModalOptions>({});

  const isOpen = activeModal === 'enquiry';

  const openEnquiry = useCallback(
    (next?: EnquiryModalOptions) => {
      setOptions(next || {});
      setActiveModal('enquiry');
    },
    [setActiveModal]
  );

  const closeEnquiry = useCallback(() => {
    setActiveModal(null);
  }, [setActiveModal]);

  return (
    <EnquiryContext.Provider value={{ isOpen, options, openEnquiry, closeEnquiry }}>
      {children}
    </EnquiryContext.Provider>
  );
}

export function useEnquiry(): EnquiryContextValue {
  const ctx = useContext(EnquiryContext);
  if (!ctx) {
    throw new Error('useEnquiry must be used inside EnquiryProvider');
  }
  return ctx;
}
