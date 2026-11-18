'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Plus, Store } from 'lucide-react';
import { errorMessage, useAdminVendorsQuery, useUpdateVendorMutation } from '@/services/api';
import type { AdminVendor } from '@/lib/types';
import { formatPaise } from '@/lib/money';
import { cn } from '@/lib/cn';
import NewVendorDialog from '../../../components/staff/NewVendorDialog';
import { Dialog, EmptyState, PrimaryButton, Skeleton } from '../../../components/ui';

export default function AdminVendors() {
  const { data, isLoading } = useAdminVendorsQuery(undefined, { pollingInterval: 15000 });
  const [update, updateState] = useUpdateVendorMutation();
  const [creating, setCreating] = useState(false);
  const [toggling, setToggling] = useState<AdminVendor | null>(null);
  const [error, setError] = useState<string | null>(null);

  const totalRev = data?.reduce((s, v) => s + v.revenue_today_paise, 0) ?? 0;
  const totalOrders = data?.reduce((s, v) => s + v.orders_today, 0) ?? 0;

  async function confirmToggle() {
    if (!toggling) return;
    setError(null);
    try {
      await update({ id: toggling.id, is_active: !toggling.is_active }).unwrap();
      setToggling(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <>
      <div className='mb-5 flex flex-wrap items-end justify-between gap-3'>
        <div>
          <h1 className='text-h2 font-semibold text-white'>Vendors</h1>
          <p className='tabular text-meta text-pink/75'>
            {data?.length ?? 0} counters · {totalOrders} orders today · {formatPaise(totalRev)} collected
          </p>
        </div>
        <PrimaryButton onClick={() => setCreating(true)} fit>
          <Plus className='size-4' aria-hidden /> New vendor
        </PrimaryButton>
      </div>

      {isLoading ? (
        <div className='space-y-3'>
          <Skeleton className='h-20' />
          <Skeleton className='h-20' />
        </div>
      ) : !data?.length ? (
        <EmptyState icon={<Store className='size-7' aria-hidden />} title='No vendors yet' body='Create the first counter to get started.' />
      ) : (
        <ul className='ring-hair divide-y divide-white/[0.06] rounded-2xl bg-burgundy'>
          {data.map((v) => (
            <li key={v.id} className={cn('flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4', !v.is_active && 'opacity-60')}>
              <div className='relative size-12 shrink-0 overflow-hidden rounded-full'>
                <Image src={v.image_url} alt='' fill sizes='48px' className={cn('object-cover', !v.is_active && 'grayscale')} />
              </div>
              <div className='min-w-0 flex-1 basis-40'>
                <p className='flex items-center gap-2 text-body font-semibold text-white'>
                  <span className='truncate'>{v.name}</span>
                  <span className='tabular rounded-md bg-white/10 px-1.5 text-caption font-medium text-pink'>{v.token_prefix}</span>
                </p>
                <p className='truncate text-caption text-pink/70'>
                  /v/{v.slug} · @{v.username}
                </p>
              </div>
              <div className='flex items-center gap-2'>
                {!v.is_active ? (
                  <span className='rounded-full bg-white/5 px-2.5 py-0.5 text-caption font-medium text-white/60'>Disabled</span>
                ) : v.is_open ? (
                  <span className='rounded-full bg-ready/15 px-2.5 py-0.5 text-caption font-medium text-ready'>Open</span>
                ) : (
                  <span className='rounded-full bg-white/10 px-2.5 py-0.5 text-caption font-medium text-white/70'>Closed</span>
                )}
              </div>
              <div className='tabular w-28 text-right phone:ml-auto phone:w-auto phone:text-left'>
                <p className='text-body font-semibold text-white'>{formatPaise(v.revenue_today_paise)}</p>
                <p className='text-caption text-pink/70'>{v.orders_today} orders today</p>
              </div>
              <button
                type='button'
                onClick={() => setToggling(v)}
                className={cn(
                  'min-h-11 rounded-full px-4 text-meta font-medium ring-1 ring-inset transition-colors',
                  v.is_active ? 'text-pink ring-pink/30 hover:bg-white/5' : 'text-white ring-ready/40 hover:bg-ready/10',
                )}
              >
                {v.is_active ? 'Disable' : 'Enable'}
              </button>
            </li>
          ))}
        </ul>
      )}

      <NewVendorDialog open={creating} onClose={() => setCreating(false)} />

      <Dialog
        open={!!toggling}
        onClose={() => setToggling(null)}
        title={toggling?.is_active ? `Disable ${toggling?.name}?` : `Enable ${toggling?.name}?`}
        description={
          toggling?.is_active
            ? 'The counter disappears for students, stops taking orders, and its staff are signed out. Open orders stay visible to you.'
            : 'The counter and its staff login work again. It stays closed until the vendor opens it.'
        }
      >
        {error && <p role='alert' className='mb-3 text-meta text-danger'>{error}</p>}
        <div className='flex flex-col gap-2'>
          <PrimaryButton
            onClick={confirmToggle}
            loading={updateState.isLoading}
            variant={toggling?.is_active ? 'danger' : 'solid'}
          >
            {toggling?.is_active ? 'Disable vendor' : 'Enable vendor'}
          </PrimaryButton>
          <PrimaryButton variant='ghost' onClick={() => setToggling(null)}>
            Cancel
          </PrimaryButton>
        </div>
      </Dialog>
    </>
  );
}
