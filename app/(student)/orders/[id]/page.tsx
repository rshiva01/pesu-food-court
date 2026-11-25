'use client';

import Link from 'next/link';
import { ArrowLeft, ReceiptText } from 'lucide-react';
import { useOrderQuery } from '@/services/api';
import { formatPaise } from '@/lib/money';
import { Card, EmptyState, Skeleton, TokenTicket, pillClass } from '../../../components/ui';
import PayButton from '../../../components/student/PayButton';

const PAYMENT_LABEL = { paid: 'Paid', unpaid: 'Unpaid', refunded: 'Refunded' } as const;

const LIVE = new Set(['pending_payment', 'awaiting_payment', 'confirmed', 'preparing']);

export default function OrderPage({ params }: { params: { id: string } }) {
  // Polling now; switches to SSE (/orders/{id}/events) once the backend exists.
  const { data: order, isLoading, isError } = useOrderQuery(params.id, {
    pollingInterval: 3000,
    skipPollingIfUnfocused: true,
  });
  const live = order && LIVE.has(order.status);

  if (isLoading)
    return (
      <div className='mx-auto max-w-md space-y-4'>
        <Skeleton className='h-96 rounded-3xl' />
      </div>
    );
  if (isError || !order)
    return (
      <EmptyState
        icon={<ReceiptText className='size-7' aria-hidden />}
        title='Order not found'
        action={
          <Link href='/orders' className={pillClass()}>
            My orders
          </Link>
        }
      />
    );

  return (
    <div className='mx-auto max-w-md'>
      <Link
        href='/home'
        className='-ml-2 mb-3 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-meta text-pink hover:text-white'
      >
        <ArrowLeft className='size-4' aria-hidden /> Home
      </Link>

      <TokenTicket order={order} />

      {order.status === 'pending_payment' && <PayButton order={order} />}

      {live && (
        <p className='mt-3 flex items-center justify-center gap-2 text-caption text-white/55'>
          <span className='size-1.5 animate-pulse-soft rounded-full bg-pink' aria-hidden />
          Live — this page updates by itself
        </p>
      )}

      <Card className='mt-5 p-5'>
        <h2 className='text-caption font-medium uppercase tracking-[0.14em] text-pink/70'>
          Order details
        </h2>
        <ul className='mt-2 divide-y divide-white/[0.06]'>
          {order.items.map((l) => (
            <li key={l.menu_item_id} className='flex justify-between gap-3 py-2.5 text-meta'>
              <span className='text-white'>
                <span className='tabular text-pink/80'>{l.qty}×</span> {l.name}
              </span>
              <span className='tabular text-white'>{formatPaise(l.unit_price_paise * l.qty)}</span>
            </li>
          ))}
        </ul>
        <div className='mt-1 flex items-baseline justify-between border-t border-white/10 pt-3'>
          <span className='text-meta text-pink/80'>
            {order.payment_mode === 'counter' ? 'Pay at counter' : 'Online'} ·{' '}
            {PAYMENT_LABEL[order.payment_status]}
          </span>
          <span className='tabular text-h3 font-semibold text-pure-white'>
            {formatPaise(order.total_paise)}
          </span>
        </div>
      </Card>
    </div>
  );
}
