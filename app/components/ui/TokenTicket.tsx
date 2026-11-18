import type { Order } from '@/lib/types';
import { cn } from '@/lib/cn';
import { formatPaise } from '@/lib/money';
import StatusRail from './StatusRail';

export const statusCopy: Record<
  Order['status'],
  { title: string; sub: string }
> = {
  pending_payment: {
    title: 'Waiting for payment',
    sub: 'Complete payment to get your token.',
  },
  awaiting_payment: {
    title: 'Pay at the counter',
    sub: 'Show this token and pay. Then we start cooking.',
  },
  confirmed: { title: 'Order received', sub: 'The kitchen has your order.' },
  preparing: {
    title: 'Being prepared',
    sub: 'Hang tight — we’ll tell you when it’s ready.',
  },
  ready: {
    title: 'Ready — go collect!',
    sub: 'Show this token at the counter.',
  },
  collected: { title: 'Collected', sub: 'Enjoy your food.' },
  cancelled: { title: 'Cancelled', sub: 'This order was cancelled.' },
  refunded: { title: 'Refunded', sub: 'Your payment was refunded.' },
};

// Signature element: the counter coupon. Big token on top, a perforated tear,
// payment on the stub.
export default function TokenTicket({
  order,
  size = 'lg',
}: {
  order: Order;
  size?: 'lg' | 'sm';
}) {
  const copy = statusCopy[order.status];
  const ready = order.status === 'ready';
  if (size === 'sm') {
    return (
      <div className='ticket rounded-2xl px-5 pb-3 pt-4'>
        <div className='flex items-start justify-between gap-3'>
          <div className='min-w-0'>
            <p className='truncate text-caption font-medium uppercase tracking-wider text-pink/80'>
              {order.vendor.name}
            </p>
            <p className='tabular text-h2 font-semibold text-white'>
              {order.token_no ?? '—'}
            </p>
          </div>
          <span
            className={cn(
              'shrink-0 rounded-full px-2.5 py-1 text-caption font-medium',
              ready ? 'bg-ready text-purple' : 'bg-white/10 text-white'
            )}
          >
            {copy.title.replace(' — go collect!', '')}
          </span>
        </div>
        <div className='ticket-perf -mx-5 [--notch:10px]' aria-hidden />
        <p className='text-caption text-pink/70'>
          {order.items.reduce((n, l) => n + l.qty, 0)} items ·{' '}
          {new Date(order.created_at).toLocaleString('en-IN', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })}
        </p>
      </div>
    );
  }
  return (
    <section
      aria-label={`Token ${order.token_no ?? 'pending'}`}
      className='ticket animate-rise px-6 pb-6 pt-7'
    >
      <p className='text-caption font-medium uppercase tracking-[0.14em] text-pink/80'>
        {order.vendor.name} · Token
      </p>
      <p
        className={cn(
          'tabular mt-2 whitespace-nowrap text-token font-semibold transition-colors duration-300',
          ready ? 'text-ready' : 'text-pure-white'
        )}
      >
        {order.token_no ?? '———'}
      </p>
      <div aria-live='polite' className='mt-4'>
        <p className='text-h3 font-semibold text-white'>{copy.title}</p>
        <p className='mt-0.5 text-meta text-pink/80'>{copy.sub}</p>
      </div>
      <div className='mt-5'>
        <StatusRail status={order.status} />
      </div>
      <div className='ticket-perf -mx-6 mt-6 [--notch:14px]' aria-hidden />
      <div className='mt-2 flex items-end justify-between gap-4'>
        <div>
          <p className='text-caption uppercase tracking-[0.14em] text-pink/70'>
            {order.payment_status === 'unpaid'
              ? 'Pay at counter'
              : order.payment_status === 'refunded'
                ? 'Refunded'
                : 'Paid'}
          </p>
          <p className='tabular text-h2 font-semibold text-white'>
            {formatPaise(order.total_paise)}
          </p>
        </div>
        <p className='text-right text-caption text-pink/70'>
          Show this token
          <br />
          at {order.vendor.name}
        </p>
      </div>
    </section>
  );
}
