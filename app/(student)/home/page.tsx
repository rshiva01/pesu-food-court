'use client';

import Link from 'next/link';
import { ChevronRight, Store } from 'lucide-react';
import VendorCard from '../../components/student/VendorCard';
import { EmptyState, PrimaryButton, Skeleton, TokenTicket } from '../../components/ui';
import { useMyOrdersQuery, useVendorsQuery } from '@/services/api';

const ACTIVE = new Set(['awaiting_payment', 'confirmed', 'preparing', 'ready']);

export default function Home() {
  const { data: vendors, isLoading, isError, refetch } = useVendorsQuery();
  const { data: orders } = useMyOrdersQuery(undefined, { pollingInterval: 10000 });
  const active = orders?.filter((o) => ACTIVE.has(o.status)) ?? [];
  const open = vendors?.filter((v) => v.is_open) ?? [];
  const closed = vendors?.filter((v) => !v.is_open) ?? [];

  return (
    <div className='space-y-8'>
      {active.length > 0 && (
        <section aria-labelledby='active-h' className='animate-rise'>
          <h2 id='active-h' className='mb-3 text-meta font-medium uppercase tracking-wider text-pink/80'>
            Your active {active.length === 1 ? 'order' : 'orders'}
          </h2>
          <ul className='grid gap-3 tab:grid-cols-2 md:grid-cols-3'>
            {active.map((o) => (
              <li key={o.id}>
                <Link href={`/orders/${o.id}`} className='block rounded-2xl transition-transform duration-150 ease-out active:scale-[0.98]'>
                  <TokenTicket order={o} size='sm' />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby='vendors-h'>
        <div className='mb-4 flex items-end justify-between'>
          <div>
            <h1 id='vendors-h' className='text-h1 font-semibold text-white'>
              What are you craving?
            </h1>
            <p className='mt-1 text-meta text-pink/80'>
              Order now, collect with your token — skip the queue.
            </p>
          </div>
          <Link
            href='/orders'
            className='hidden min-h-11 items-center gap-1 rounded-full px-3 text-meta font-medium text-pink hover:text-white md:inline-flex'
          >
            Order history <ChevronRight className='size-4' aria-hidden />
          </Link>
        </div>

        {isLoading ? (
          <ul className='grid gap-3 tab:grid-cols-2 md:grid-cols-3 md:gap-6 lg:grid-cols-4'>
            {Array.from({ length: 4 }).map((_, i) => (
              <li key={i}>
                <Skeleton className='h-[7.5rem] md:h-80' />
              </li>
            ))}
          </ul>
        ) : isError ? (
          <EmptyState
            icon={<Store className='size-7' aria-hidden />}
            title='Couldn’t load vendors'
            body='Check your connection and try again.'
            action={<PrimaryButton onClick={() => refetch()}>Retry</PrimaryButton>}
          />
        ) : !vendors?.length ? (
          <EmptyState
            icon={<Store className='size-7' aria-hidden />}
            title='No counters yet'
            body='Vendors will show up here once they’re set up.'
          />
        ) : (
          <ul className='grid gap-3 tab:grid-cols-2 md:grid-cols-3 md:gap-6 lg:grid-cols-4'>
            {[...open, ...closed].map((v, i) => (
              <li key={v.id} className='animate-rise' style={{ animationDelay: `${i * 40}ms` }}>
                <VendorCard vendor={v} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
