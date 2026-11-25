// Razorpay Checkout, loaded only when a student actually pays.
// The popup's "success" is just a hint: the server re-verifies everything.
import type { PayInfo, PayVerifyBody } from '@/lib/types';

const SRC = 'https://checkout.razorpay.com/v1/checkout.js';

type RazorpayCtor = new (opts: Record<string, unknown>) => {
  open: () => void;
  on: (ev: string, cb: (r: { error?: { description?: string } }) => void) => void;
};

let loading: Promise<RazorpayCtor> | null = null;

function load(): Promise<RazorpayCtor> {
  const w = window as unknown as { Razorpay?: RazorpayCtor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SRC;
    s.async = true;
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error('load')));
    s.onerror = () => {
      loading = null;
      reject(new Error('Couldn’t reach the payment service. Check your connection.'));
    };
    document.head.appendChild(s);
  });
  return loading;
}

export class PaymentCancelled extends Error {}

export async function openCheckout(info: PayInfo): Promise<PayVerifyBody> {
  const Razorpay = await load();
  return new Promise((resolve, reject) => {
    const rzp = new Razorpay({
      key: info.key_id,
      order_id: info.provider_order_id,
      amount: info.amount_paise,
      currency: info.currency,
      name: info.name,
      description: info.description,
      prefill: info.prefill_contact ? { contact: info.prefill_contact } : undefined,
      theme: { color: '#854F6C' },
      handler: (r: PayVerifyBody) => resolve(r),
      modal: { ondismiss: () => reject(new PaymentCancelled('Payment cancelled')) },
    });
    rzp.on('payment.failed', (r) =>
      reject(new Error(r.error?.description ?? 'Payment failed. Try again.'))
    );
    rzp.open();
  });
}
