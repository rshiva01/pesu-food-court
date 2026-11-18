'use client';

import { useState } from 'react';
import { ReceiptText } from 'lucide-react';
import {
  errorMessage,
  useAdminOrderActionMutation,
  useAdminOrdersQuery,
  useAdminVendorsQuery,
} from '@/services/api';
import type { VendorOrder } from '@/lib/types';
import { formatPaise } from '@/lib/money';
import { Dialog, EmptyState, PrimaryButton, Select, Skeleton, StatusChip } from '../../../components/ui';

const STATUSES = [
  ['', 'All statuses'],
  ['awaiting_payment', 'Unpaid'],
  ['confirmed', 'New'],
  ['preparing', 'Preparing'],
  ['ready', 'Ready'],
  ['collected', 'Collected'],
  ['cancelled', 'Cancelled'],
  ['refunded', 'Refunded'],
] as const;

type Action = { order: VendorOrder; action: 'refund' | 'cancel' };

const time = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

function actionFor(o: VendorOrder): Action['action'] | null {
  if (o.payment_status === 'paid' && o.status !== 'refunded') return 'refund';
  if (o.payment_status === 'unpaid' && !['collected', 'cancelled', 'refunded'].includes(o.status)) return 'cancel';
  return null;
}

export default function AdminOrders() {
  const [vendor, setVendor] = useState('');
  const [status, setStatus] = useState('');
  const { data: vendors } = useAdminVendorsQuery();
  const { data, isLoading, isFetching } = useAdminOrdersQuery({ vendor, status }, { pollingInterval: 10000 });
  const [run, runState] = useAdminOrderActionMutation();
  const [pending, setPending] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (!pending) return;
    setError(null);
    try {
      await run({ id: pending.order.id, action: pending.action }).unwrap();
      setPending(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  const ActionBtn = ({ o }: { o: VendorOrder }) => {
    const a = actionFor(o);
    if (!a) return <span className='text-caption text-white/30'>—</span>;
    return (
      <button
        type='button'
        onClick={() => setPending({ order: o, action: a })}
        className='min-h-11 rounded-full px-3 text-meta font-medium text-pink ring-1 ring-inset ring-pink/30 hover:bg-white/5'
      >
        {a === 'refund' ? 'Refund' : 'Cancel'}
      </button>
    );
  };

  return (
    <>
      <div className='mb-5 flex flex-wrap items-end justify-between gap-4'>
        <div>
          <h1 className='text-h2 font-semibold text-white'>Orders</h1>
          <p className='text-meta text-pink/75'>
            {data?.length ?? 0} shown{isFetching && !isLoading ? ' · updating…' : ''}
          </p>
        </div>
        <div className='grid w-full grid-cols-2 gap-3 md:w-auto md:grid-cols-[12rem_12rem]'>
          <Select label='Vendor' value={vendor} onChange={(e) => setVendor(e.target.value)}>
            <option value=''>All vendors</option>
            {vendors?.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </Select>
          <Select label='Status' value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className='space-y-2'>
          <Skeleton className='h-14' />
          <Skeleton className='h-14' />
          <Skeleton className='h-14' />
        </div>
      ) : !data?.length ? (
        <EmptyState icon={<ReceiptText className='size-7' aria-hidden />} title='No orders match' body='Try another vendor or status.' />
      ) : (
        <>
          {/* tablet/desktop: table */}
          <div className='ring-hair hidden overflow-hidden rounded-2xl bg-burgundy tabup:block'>
            <table className='w-full text-left text-meta'>
              <thead className='text-caption uppercase tracking-[0.12em] text-pink/70'>
                <tr className='border-b border-white/[0.06]'>
                  <th scope='col' className='px-4 py-3 font-medium'>Token</th>
                  <th scope='col' className='px-4 py-3 font-medium'>Vendor</th>
                  <th scope='col' className='hidden px-4 py-3 font-medium md:table-cell'>Student</th>
                  <th scope='col' className='px-4 py-3 text-right font-medium'>Total</th>
                  <th scope='col' className='px-4 py-3 font-medium'>Status</th>
                  <th scope='col' className='hidden px-4 py-3 font-medium lg:table-cell'>Placed</th>
                  <th scope='col' className='px-4 py-3 text-right font-medium'>
                    <span className='sr-only'>Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className='divide-y divide-white/[0.06]'>
                {data.map((o) => (
                  <tr key={o.id} className='hover:bg-white/[0.02]'>
                    <td className='tabular px-4 py-2 font-semibold text-pure-white'>{o.token_no}</td>
                    <td className='px-4 py-2 text-white'>{o.vendor.name}</td>
                    <td className='hidden px-4 py-2 text-pink/80 md:table-cell'>{o.student_label}</td>
                    <td className='tabular px-4 py-2 text-right text-white'>
                      {formatPaise(o.total_paise)}
                      <span className='block text-caption text-pink/60'>
                        {o.payment_mode === 'counter' ? 'Counter' : 'Online'} · {o.payment_status}
                      </span>
                    </td>
                    <td className='px-4 py-2'>
                      <StatusChip status={o.status} />
                    </td>
                    <td className='tabular hidden px-4 py-2 text-pink/70 lg:table-cell'>{time(o.created_at)}</td>
                    <td className='px-4 py-2 text-right'>
                      <ActionBtn o={o} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* phone: cards */}
          <ul className='space-y-2 tabup:hidden'>
            {data.map((o) => (
              <li key={o.id} className='ring-hair flex items-center gap-3 rounded-2xl bg-burgundy p-4'>
                <div className='min-w-0 flex-1'>
                  <p className='flex items-center gap-2'>
                    <span className='tabular text-body font-semibold text-pure-white'>{o.token_no}</span>
                    <StatusChip status={o.status} />
                  </p>
                  <p className='truncate text-caption text-pink/70'>
                    {o.vendor.name} · {formatPaise(o.total_paise)} · {time(o.created_at)}
                  </p>
                </div>
                <ActionBtn o={o} />
              </li>
            ))}
          </ul>
        </>
      )}

      <Dialog
        open={!!pending}
        onClose={() => setPending(null)}
        title={
          pending?.action === 'refund'
            ? `Refund ${pending.order.token_no}?`
            : `Cancel ${pending?.order.token_no ?? ''}?`
        }
        description={
          pending?.action === 'refund'
            ? `${formatPaise(pending.order.total_paise)} goes back to the student (${pending.order.payment_mode === 'online' ? 'via the payment gateway' : 'hand back cash at the counter'}). This is logged.`
            : 'The order is unpaid, so nothing is refunded. The student sees it as cancelled.'
        }
      >
        {error && <p role='alert' className='mb-3 text-meta text-danger'>{error}</p>}
        <div className='flex flex-col gap-2'>
          <PrimaryButton onClick={confirm} loading={runState.isLoading} variant='danger'>
            {pending?.action === 'refund' ? 'Refund order' : 'Cancel order'}
          </PrimaryButton>
          <PrimaryButton variant='ghost' onClick={() => setPending(null)}>
            Back
          </PrimaryButton>
        </div>
      </Dialog>
    </>
  );
}
