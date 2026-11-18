'use client';

import { Banknote, CreditCard } from 'lucide-react';
import type { VendorOrder } from '@/lib/types';
import { formatPaise } from '@/lib/money';
import { cn } from '@/lib/cn';
import { PrimaryButton } from '../ui';

export function ageLabel(iso: string, now: number) {
  const min = Math.max(0, Math.floor((now - Date.parse(iso)) / 60000));
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${min % 60} m`;
}

const ACTION: Partial<Record<VendorOrder['status'], string>> = {
  awaiting_payment: 'Mark paid',
  confirmed: 'Start preparing',
  preparing: 'Mark ready',
  ready: 'Hand over',
};

// One ticket on the counter rail. Built to be read from arm's length on a
// tablet: token + age on top, items in the middle, one big action at the bottom.
export default function VendorOrderCard({
  order,
  now,
  busy,
  onPrimary,
  onCancel,
}: {
  order: VendorOrder;
  now: number;
  busy?: boolean;
  onPrimary: () => void;
  onCancel?: () => void;
}) {
  const fresh = now - Date.parse(order.created_at) < 60_000 && ['awaiting_payment', 'confirmed'].includes(order.status);
  const unpaid = order.payment_status === 'unpaid';
  const waitingMin = order.ready_at ? (now - Date.parse(order.ready_at)) / 60000 : 0;
  const count = order.items.reduce((n, l) => n + l.qty, 0);

  return (
    <article
      aria-label={`Token ${order.token_no}`}
      className={cn(
        'animate-rise rounded-2xl bg-burgundy p-4 ring-1 ring-inset transition-shadow duration-300',
        fresh ? 'ring-pink' : 'ring-white/[0.07]',
      )}
    >
      <header className='flex items-start justify-between gap-3'>
        <div className='shrink-0'>
          <p className='tabular whitespace-nowrap text-h1 font-semibold leading-none text-pure-white'>{order.token_no}</p>
          <p className='mt-1.5 text-caption text-pink/70'>
            {order.student_label} · {count} item{count === 1 ? '' : 's'}
          </p>
        </div>
        <div className='min-w-0 text-right'>
          <p className={cn('tabular text-meta font-semibold', fresh ? 'text-pink' : 'text-white/80')}>
            {fresh && <span className='mr-1.5 inline-block size-2 animate-pulse-soft rounded-full bg-pink align-middle' aria-hidden />}
            {order.status === 'ready' && order.ready_at
              ? `waiting ${ageLabel(order.ready_at, now)}`
              : ageLabel(order.created_at, now)}
          </p>
          {order.status === 'ready' && waitingMin > 10 && (
            <p className='text-caption text-danger'>Call out token</p>
          )}
        </div>
      </header>

      <ul className='mt-3 space-y-1 border-t border-white/[0.06] pt-3'>
        {order.items.map((l) => (
          <li key={l.menu_item_id} className='flex gap-2 text-body text-white'>
            <span className='tabular w-7 shrink-0 font-semibold text-pink'>{l.qty}×</span>
            <span className='min-w-0'>{l.name}</span>
          </li>
        ))}
      </ul>

      <div className='mt-3 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3'>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 text-meta font-medium',
            unpaid ? 'text-danger' : 'text-white/70',
          )}
        >
          {order.payment_mode === 'counter' ? (
            <Banknote className='size-4' aria-hidden />
          ) : (
            <CreditCard className='size-4' aria-hidden />
          )}
          {unpaid ? `Collect ${formatPaise(order.total_paise)}` : `Paid ${formatPaise(order.total_paise)}`}
        </span>
        {onCancel && (
          <button
            type='button'
            onClick={onCancel}
            className='min-h-11 rounded-full px-3 text-caption font-medium text-pink/70 hover:bg-white/5 hover:text-white'
          >
            Cancel
          </button>
        )}
      </div>

      {ACTION[order.status] && (
        <PrimaryButton
          onClick={onPrimary}
          loading={busy}
          variant={order.status === 'preparing' ? 'ready' : 'solid'}
          className='mt-3 min-h-14 text-h3'
        >
          {ACTION[order.status]}
        </PrimaryButton>
      )}
    </article>
  );
}
