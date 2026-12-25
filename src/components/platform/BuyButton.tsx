import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';
import { siteConfig } from '../../data/siteConfig';
import { purchase, type Purchase } from '../../lib/checkout';
import { useAction } from '../../lib/hooks';
import { Button } from '../common/Button';
import { BusyButton, Notice } from './ui';

interface BuyButtonProps {
  /** Read when the button is pressed. Return null to stop, for example when the form is not complete. */
  getPurchase: () => Purchase | null;
  itemTitle: string;
  label: string;
  onPaid: () => void;
}

export function BuyButton({ getPurchase, itemTitle, label, onPaid }: BuyButtonProps) {
  const { user, features } = useAuth();
  const { openAuthModal } = useModal();
  const { pathname } = useLocation();
  const action = useAction();
  const [message, setMessage] = useState<'pending' | 'cancelled' | null>(null);

  const buy = () => {
    if (!user) {
      openAuthModal('register', pathname);
      return;
    }
    const wanted = getPurchase();
    if (!wanted) return;
    setMessage(null);
    void action.run(async () => {
      const result = await purchase(wanted, user);
      if (result === 'paid') onPaid();
      else setMessage(result);
    });
  };

  if (!features.paymentsEnabled) {
    return (
      <div className="space-y-3">
        <Button
          className="w-full"
          href={siteConfig.buildWhatsAppUrl(`Hello SSR Technologies team, I would like to join "${itemTitle}".`)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          Join through WhatsApp
        </Button>
        <p className="text-xs text-[#526270] leading-relaxed">
          Online payment is not open yet. Pay the SSR Technologies team directly and they will add this
          to your account.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <BusyButton busy={action.busy} size="lg" className="w-full" onClick={buy}>
        {action.busy ? 'Please wait…' : label}
      </BusyButton>
      {features.paymentMode === 'test' && (
        <p className="text-xs text-[#526270]">Test mode: no real money is taken.</p>
      )}
      {message === 'pending' && (
        <Notice tone="warning">
          We are confirming your payment. Please do not pay again. Check My Purchases in a few minutes.
        </Notice>
      )}
      {message === 'cancelled' && <Notice>No payment was made. You can try again whenever you are ready.</Notice>}
      {action.error && <Notice tone="error">{action.error}</Notice>}
    </div>
  );
}
