'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, ReceiptText } from 'lucide-react';
import { useMyOrdersQuery } from '@/services/api';
import {
  EmptyState,
  Skeleton,
  TokenTicket,
  pillClass,
} from '../../components/ui';
import PayButton from '../../components/student/PayButton';

export default function OrdersPage() {
  return (
    <Suspense>
      <Orders />
    </Suspense>
  );
}

function Orders() {
  const groupId = useSearchParams().get('group');
  const { data, isLoading } = useMyOrdersQuery(undefined, {
    pollingInterval: 10000,
  });
  // Just placed a multi-counter order: show those tickets first, one per counter.
  const group = groupId
    ? data?.filter((o) => o.group_id === groupId) ?? []
    : [];
  const rest = group.length
    ? data?.filter((o) => o.group_id !== groupId) ?? []
    : data;

  return (
    <div>
      {group.length > 0 && (
        <section aria-labelledby='placed-h' className='mb-8 animate-rise'>
          <h1
            id='placed-h'
            className='flex items-center gap-2 text-h1 font-semibold text-white'
          >
            <CheckCircle2 className='size-7 text-ready' aria-hidden /> Orders
            placed
          </h1>
          <p className='mt-1 text-meta text-pink/80'>
            One token per counter. Each updates on its own; tap one for details.
          </p>
          <ul className='mt-5 grid gap-3 md:grid-cols-3 tab:grid-cols-2'>
            {group.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/orders/${o.id}`}
                  className='block rounded-2xl transition-transform duration-150 ease-out active:scale-[0.98]'
                >
                  <TokenTicket order={o} size='sm' />
                </Link>
                {o.status === 'pending_payment' && <PayButton order={o} compact />}
              </li>
            ))}
          </ul>
        </section>
      )}
      {group.length > 0 ? (
        rest?.length ? (
          <h2 className='text-h3 font-semibold text-white'>Earlier orders</h2>
        ) : null
      ) : (
        <h1 className='text-h1 font-semibold text-white'>My orders</h1>
      )}
      {isLoading ? (
        <div className='mt-5 grid gap-3 md:grid-cols-3 tab:grid-cols-2'>
          <Skeleton className='h-28' />
          <Skeleton className='h-28' />
        </div>
      ) : !data?.length ? (
        <EmptyState
          icon={<ReceiptText className='size-7' aria-hidden />}
          title='No orders yet'
          body='Your tokens will show up here.'
          action={
            <Link href='/home' className={pillClass()}>
              Order something
            </Link>
          }
        />
      ) : (
        <ul className='mt-5 grid gap-3 md:grid-cols-3 tab:grid-cols-2'>
          {rest?.map((o) => (
            <li key={o.id}>
              <Link
                href={`/orders/${o.id}`}
                className='block rounded-2xl transition-transform duration-150 ease-out active:scale-[0.98]'
              >
                <TokenTicket order={o} size='sm' />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
