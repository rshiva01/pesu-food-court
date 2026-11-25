'use client';

import { useState } from 'react';
import { CreditCard } from 'lucide-react';
import {
  errorMessage,
  useFakeCompletePaymentMutation,
  useStartPaymentMutation,
  useVerifyPaymentMutation,
} from '@/services/api';
import { formatPaise } from '@/lib/money';
import { PaymentCancelled, openCheckout } from '@/lib/razorpay';
import type { Order } from '@/lib/types';
import { PrimaryButton } from '../ui';

// One payment per order (a multi-counter cart pays each counter separately).
// The token appears only after the server has verified the payment.
export default function PayButton({ order, compact }: { order: Order; compact?: boolean }) {
  const [start] = useStartPaymentMutation();
  const [fakeComplete] = useFakeCompletePaymentMutation();
  const [verify] = useVerifyPaymentMutation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    setError(null);
    setBusy(true);
    try {
      const info = await start(order.id).unwrap();
      const result =
        info.provider === 'fake'
          ? await fakeComplete(info.provider_order_id).unwrap()
          : await openCheckout(info);
      await verify({ id: order.id, ...result }).unwrap();
    } catch (e) {
      if (!(e instanceof PaymentCancelled))
        setError(
          e instanceof Error ? e.message : errorMessage(e, 'Payment failed. Try again.')
        );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={compact ? 'mt-2' : 'mt-4'}>
      <PrimaryButton onClick={pay} loading={busy} className={compact ? undefined : 'min-h-14'}>
        <CreditCard className='size-5' aria-hidden />
        Pay <span className='tabular'>{formatPaise(order.total_paise)}</span>
        {compact ? '' : ' online'}
      </PrimaryButton>
      {error && (
        <p role='alert' className='mt-2 rounded-xl bg-danger/10 px-4 py-3 text-meta text-danger'>
          {error}
        </p>
      )}
    </div>
  );
}
