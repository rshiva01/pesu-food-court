'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  ChefHat,
  Inbox,
  PackageCheck,
  Volume2,
} from 'lucide-react';
import {
  errorMessage,
  useCollectOrderMutation,
  useMarkPaidMutation,
  useSetOrderStatusMutation,
  useVendorMeQuery,
  useVendorOrdersQuery,
} from '@/services/api';
import type { VendorOrder } from '@/lib/types';
import { formatPaise } from '@/lib/money';
import { cn } from '@/lib/cn';
import VendorOrderCard from '../../components/staff/VendorOrderCard';
import { useNewOrderChime } from '../../components/staff/useNewOrderChime';
import { Dialog, PrimaryButton } from '../../components/ui';

const UNDO_MS = 5000;

type ColKey = 'new' | 'preparing' | 'ready';

const COLS: {
  key: ColKey;
  title: string;
  empty: string;
  icon: typeof Inbox;
}[] = [
  { key: 'new', title: 'New', empty: 'No new orders', icon: Inbox },
  {
    key: 'preparing',
    title: 'Preparing',
    empty: 'Nothing on the stove',
    icon: ChefHat,
  },
  {
    key: 'ready',
    title: 'Ready',
    empty: 'Nothing waiting for pickup',
    icon: PackageCheck,
  },
];

const byOldest = (a: VendorOrder, b: VendorOrder) =>
  Date.parse(a.created_at) - Date.parse(b.created_at);

export default function VendorQueue() {
  const { data: me } = useVendorMeQuery();
  const { data: orders } = useVendorOrdersQuery(undefined, {
    pollingInterval: 4000,
  });
  const [setStatus] = useSetOrderStatusMutation();
  const [markPaid] = useMarkPaidMutation();
  const [collect] = useCollectOrderMutation();

  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  // Hand over = one tap. The request waits UNDO_MS so a mis-tap can be undone;
  // meanwhile the card is hidden from the Ready column.
  const pending = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const [handing, setHanding] = useState<VendorOrder[]>([]);
  const [cancelling, setCancelling] = useState<VendorOrder | null>(null);
  const [tab, setTab] = useState<ColKey>('new');

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);
  const commitHandover = useCallback(
    async (o: VendorOrder) => {
      pending.current.delete(o.id);
      try {
        await collect(o.id).unwrap();
      } catch (e) {
        setToast(errorMessage(e, `Couldn’t hand over ${o.token_no}`));
      } finally {
        setHanding((h) => h.filter((x) => x.id !== o.id));
      }
    },
    [collect]
  );

  // Leaving the page commits anything still waiting on Undo.
  const commitRef = useRef(commitHandover);
  commitRef.current = commitHandover;
  const handingRef = useRef(handing);
  handingRef.current = handing;
  useEffect(
    () => () => {
      handingRef.current.forEach((o) => {
        const t = pending.current.get(o.id);
        if (t) {
          clearTimeout(t);
          void commitRef.current(o);
        }
      });
    },
    []
  );

  function handOver(o: VendorOrder) {
    if (pending.current.has(o.id)) return;
    setToast(null);
    setHanding((h) => [...h, o]);
    pending.current.set(
      o.id,
      setTimeout(() => void commitHandover(o), UNDO_MS)
    );
  }

  function undoHandover(o: VendorOrder) {
    const t = pending.current.get(o.id);
    if (!t) return;
    clearTimeout(t);
    pending.current.delete(o.id);
    setHanding((h) => h.filter((x) => x.id !== o.id));
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const cols = useMemo(() => {
    const hidden = new Set(handing.map((o) => o.id));
    const list = (orders ?? []).filter((o) => !hidden.has(o.id));
    return {
      new: list
        .filter(
          (o) => o.status === 'awaiting_payment' || o.status === 'confirmed'
        )
        .sort(byOldest),
      preparing: list.filter((o) => o.status === 'preparing').sort(byOldest),
      ready: list
        .filter((o) => o.status === 'ready')
        .sort(
          (a, b) =>
            Date.parse(a.ready_at ?? a.created_at) -
            Date.parse(b.ready_at ?? b.created_at)
        ),
    };
  }, [orders, handing]);
  const ids = useMemo(() => orders?.map((o) => o.id), [orders]);
  const chime = useNewOrderChime(ids);
  const done = orders?.filter((o) => o.status === 'collected') ?? [];

  async function primary(o: VendorOrder) {
    if (o.status === 'ready') return handOver(o);
    setBusy(o.id);
    try {
      if (o.status === 'awaiting_payment') await markPaid(o.id).unwrap();
      else if (o.status === 'confirmed')
        await setStatus({ id: o.id, status: 'preparing' }).unwrap();
      else if (o.status === 'preparing')
        await setStatus({ id: o.id, status: 'ready' }).unwrap();
    } catch (e) {
      setToast(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  async function confirmCancel() {
    if (!cancelling) return;
    try {
      await setStatus({ id: cancelling.id, status: 'cancelled' }).unwrap();
      setToast(`${cancelling.token_no} cancelled`);
    } catch (e) {
      setToast(errorMessage(e));
    }
    setCancelling(null);
  }

  return (
    <>
      <div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
        <div>
          <h1 className='text-h2 font-semibold text-white'>Today’s orders</h1>
          <p className='text-meta text-pink/75'>
            {done.length} handed over · oldest first in each column
          </p>
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          {chime.enabled && (
            <button
              type='button'
              onClick={chime.test}
              className='inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-meta font-medium text-pink ring-1 ring-inset ring-pink/40 transition-colors duration-150 hover:bg-white/5'
            >
              <Volume2 className='size-4' aria-hidden /> Test sound
            </button>
          )}
          <button
            type='button'
            onClick={chime.toggle}
            aria-pressed={chime.enabled}
            className={cn(
              'inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-meta font-medium ring-1 ring-inset transition-colors duration-150',
              chime.enabled
                ? 'bg-dark-pink text-white ring-dark-pink'
                : 'text-pink ring-pink/40 hover:bg-white/5'
            )}
          >
            {chime.enabled ? (
              <Bell className='size-4' aria-hidden />
            ) : (
              <BellOff className='size-4' aria-hidden />
            )}
            {chime.enabled ? 'Sound on' : 'Turn on sound'}
          </button>
        </div>
      </div>

      {chime.blocked && (
        <button
          type='button'
          onClick={chime.test}
          className='mb-4 flex w-full items-center gap-3 rounded-xl bg-dark-pink px-4 py-3 text-left text-meta font-medium text-white'
        >
          <BellRing
            className='size-5 shrink-0 animate-pulse-soft'
            aria-hidden
          />
          Tap anywhere to enable new-order alerts
        </button>
      )}

      {me && !me.vendor.is_open && (
        <p className='mb-4 rounded-xl bg-white/5 px-4 py-3 text-meta text-white/80'>
          Your counter is <strong className='text-white'>closed</strong> —
          students can browse but can’t order. Flip the switch at the top to
          start taking orders.
        </p>
      )}

      {/* Phone: one column at a time */}
      <div
        role='tablist'
        aria-label='Order columns'
        className='mb-4 grid grid-cols-3 gap-1 rounded-full bg-burgundy p-1 tabup:hidden'
      >
        {COLS.map((c) => (
          <button
            key={c.key}
            role='tab'
            aria-selected={tab === c.key}
            onClick={() => setTab(c.key)}
            className={cn(
              'min-h-11 rounded-full text-meta font-medium transition-colors duration-150',
              tab === c.key ? 'bg-dark-pink text-white' : 'text-pink/80'
            )}
          >
            {c.title} <span className='tabular'>{cols[c.key].length}</span>
          </button>
        ))}
      </div>

      {/* Any touch on the queue acknowledges new orders (stops ringing + title flash). */}
      <div
        className='grid gap-4 md:gap-6 tabup:grid-cols-3'
        onPointerDown={chime.ack}
      >
        {COLS.map((c) => {
          const list = cols[c.key];
          const Icon = c.icon;
          return (
            <section
              key={c.key}
              aria-labelledby={`col-${c.key}`}
              className={cn('min-w-0', tab !== c.key && 'phone:hidden')}
            >
              <h2
                id={`col-${c.key}`}
                className='mb-3 hidden items-center gap-2 text-meta font-semibold uppercase tracking-[0.12em] text-pink/80 tabup:flex'
              >
                <Icon className='size-4' aria-hidden />
                {c.title}
                <span className='tabular rounded-full bg-white/10 px-2 text-caption text-white'>
                  {list.length}
                </span>
              </h2>
              {list.length === 0 ? (
                <div className='flex min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-4 text-center'>
                  <Icon className='mb-2 size-6 text-pink/40' aria-hidden />
                  <p className='text-meta text-white/50'>{c.empty}</p>
                </div>
              ) : (
                <div className='space-y-3'>
                  {list.map((o) => (
                    <VendorOrderCard
                      key={o.id}
                      order={o}
                      now={now}
                      busy={busy === o.id}
                      onPrimary={() => primary(o)}
                      onCancel={
                        o.status === 'ready'
                          ? undefined
                          : () => setCancelling(o)
                      }
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <Dialog
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        title={`Cancel ${cancelling?.token_no ?? ''}?`}
        description={
          cancelling?.payment_status === 'paid'
            ? `This order is paid — ${formatPaise(cancelling.total_paise)} will be refunded to the student.`
            : 'The student will see this order as cancelled.'
        }
      >
        <div className='flex flex-col gap-2'>
          <PrimaryButton onClick={confirmCancel} variant='danger'>
            Yes, cancel order
          </PrimaryButton>
          <PrimaryButton
            variant='ghost'
            onClick={() => setCancelling(null)}
            data-autofocus
          >
            Keep it
          </PrimaryButton>
        </div>
      </Dialog>

      <div
        role='status'
        aria-live='polite'
        className={cn(
          'pb-safe pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 transition-[transform,opacity] duration-200 ease-out',
          toast || handing.length
            ? 'translate-y-0 opacity-100'
            : 'translate-y-4 opacity-0'
        )}
      >
        {handing.length > 0 ? (
          <p className='pointer-events-auto flex items-center gap-2 rounded-full bg-pure-white py-1.5 pl-5 pr-1.5 text-meta font-medium text-purple shadow-[0_8px_24px_rgba(0,0,0,0.45)]'>
            <span className='tabular'>
              {handing[handing.length - 1].token_no}
            </span>{' '}
            handed over
            <button
              type='button'
              onClick={() => undoHandover(handing[handing.length - 1])}
              className='min-h-11 rounded-full bg-purple px-5 font-semibold text-pure-white active:scale-[0.97]'
            >
              Undo
            </button>
          </p>
        ) : (
          toast && (
            <p className='rounded-full bg-pure-white px-5 py-3 text-meta font-medium text-purple shadow-[0_8px_24px_rgba(0,0,0,0.45)]'>
              {toast}
            </p>
          )
        )}
      </div>
    </>
  );
}
