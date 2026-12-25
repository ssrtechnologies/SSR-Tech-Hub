import type { CheckoutDetails, OrderKind, PublicUser, RenterDetails, StudyMode } from '../types/platform';
import { api } from './api';

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

export function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error(`Could not load ${src}`));
    };
    document.head.appendChild(script);
  });
}

export interface Purchase {
  kind: OrderKind;
  itemId: string;
  studyMode?: StudyMode;
  batchId?: string;
  details?: RenterDetails;
}

export type PurchaseResult = 'paid' | 'pending' | 'cancelled';

/** Runs one purchase from start to finish. The server decides whether it was really paid. */
export async function purchase(wanted: Purchase, user: PublicUser): Promise<PurchaseResult> {
  const { checkout } = await api.post<{ checkout: CheckoutDetails }>('/payments/orders', wanted);
  if (!window.Razorpay) await loadScript(SCRIPT);

  const paid = await new Promise<RazorpayResponse | null>((resolve) => {
    new window.Razorpay!({
      key: checkout.keyId,
      order_id: checkout.razorpayOrderId,
      amount: checkout.amountPaise,
      currency: checkout.currency,
      name: 'SSR Technologies',
      description: checkout.itemTitle,
      prefill: { name: user.fullName, email: user.email, contact: user.phone },
      theme: { color: '#04798C' },
      handler: resolve,
      modal: { confirm_close: true, ondismiss: () => resolve(null) },
    }).open();
  });

  if (!paid) {
    // A UPI payment can finish after the window is closed, so ask before saying "cancelled".
    const { status } = await api.post<{ status: 'paid' | 'pending' }>(`/payments/orders/${checkout.orderId}/check`);
    return status === 'paid' ? 'paid' : 'cancelled';
  }
  const { status } = await api.post<{ status: 'paid' | 'pending' }>('/payments/verify', {
    orderId: checkout.orderId,
    paymentId: paid.razorpay_payment_id,
    signature: paid.razorpay_signature,
  });
  return status;
}
