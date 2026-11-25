'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CreditCard, ShoppingBag, Store } from 'lucide-react';
import { errorMessage, useAppConfigQuery, useCreateOrderMutation } from '@/services/api';
import { useAppDispatch, useAppSelector } from '@/store';
import { cartActions, cartTotal } from '@/store/cartSlice';
import { formatPaise } from '@/lib/money';
import type { OrderConflict, PaymentMode } from '@/lib/types';
import { cn } from '@/lib/cn';
import { uuid } from '@/lib/uuid';
import CartGroups from '../../components/student/CartLines';
import {
  Card,
  EmptyState,
  PrimaryButton,
  pillClass,
} from '../../components/ui';

const MODES: {
  key: PaymentMode;
  title: string;
  body: string;
  icon: typeof Store;
}[] = [
  {
    key: 'counter',
    title: 'Pay at counter',
    body: 'Get your token now, pay when you collect.',
    icon: Store,
  },
  {
    key: 'online',
    title: 'Pay online (UPI / card)',
    body: 'Skip the payment queue too.',
    icon: CreditCard,
  },
];

export default function CartPage() {
  const cart = useAppSelector((s) => s.cart);
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [mode, setMode] = useState<PaymentMode>('counter');
  const [error, setError] = useState<string | null>(null);
  const [flagged, setFlagged] = useState<string | null>(null);
  const [createOrder, { isLoading }] = useCreateOrderMutation();
  const { data: config } = useAppConfigQuery();
  const offline = (k: PaymentMode) =>
    k === 'online' && !config?.online_payments ? 'Coming soon' : undefined;
  // One key per checkout attempt: a double tap or retry can't create two orders.
  const idemKey = useRef<string>();

  if (!cart.hydrated) return null;

  if (!cart.groups.length)
    return (
      <EmptyState
        icon={<ShoppingBag className='size-7' aria-hidden />}
        title='Your cart is empty'
        body='Pick a counter and add something.'
        action={
          <Link href='/home' className={pillClass()}>
            Browse counters
          </Link>
        }
      />
    );

  async function placeOrder() {
    setError(null);
    setFlagged(null);
    // A rejected checkout creates nothing, so the same key is safe to retry.
    idemKey.current ??= uuid();
    try {
      const res = await createOrder({
        groups: cart.groups.map((g) => ({
          vendor_id: g.vendor.id,
          items: g.lines.map((l) => ({ menu_item_id: l.id, qty: l.qty })),
        })),
        payment_mode: mode,
        idempotency_key: idemKey.current,
      }).unwrap();
      router.replace(
        res.orders.length === 1
          ? `/orders/${res.orders[0].id}`
          : `/orders?group=${encodeURIComponent(res.group_id)}`
      );
      dispatch(cartActions.clear());
    } catch (e) {
      setFlagged((e as { data?: OrderConflict })?.data?.vendor_id ?? null);
      setError(errorMessage(e, 'Couldn’t place your order. Try again.'));
    }
  }

  return (
    <div className='mx-auto max-w-xl md:max-w-none'>
      <Link
        href='/home'
        className='-ml-2 mb-3 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-meta text-pink hover:text-white'
      >
        <ArrowLeft className='size-4' aria-hidden /> All counters
      </Link>
      <h1 className='text-h1 font-semibold text-white'>Your order</h1>

      <div className='mt-5 grid gap-5 md:grid-cols-[1fr_24rem] md:items-start md:gap-8'>
        <Card className='p-5'>
          <CartGroups flagged={flagged} />
        </Card>

        <div className='space-y-5 md:sticky md:top-28'>
          <fieldset>
            <legend className='mb-3 text-meta font-medium text-white'>
              How will you pay?
            </legend>
            <div className='space-y-2'>
              {MODES.map((m) => {
                const Icon = m.icon;
                const selected = mode === m.key;
                const disabled = offline(m.key);
                return (
                  <label
                    key={m.key}
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-2xl bg-burgundy p-4 ring-1 ring-inset transition-colors duration-150',
                      selected
                        ? 'ring-pink'
                        : 'ring-white/[0.07] hover:ring-white/20',
                      disabled && 'cursor-not-allowed opacity-55'
                    )}
                  >
                    <input
                      type='radio'
                      name='pay'
                      value={m.key}
                      checked={selected}
                      disabled={!!disabled}
                      onChange={() => setMode(m.key)}
                      className='mt-1 size-5 border-pink bg-transparent text-dark-pink focus:ring-pink focus:ring-offset-burgundy'
                    />
                    <Icon
                      className='mt-0.5 size-5 shrink-0 text-pink'
                      aria-hidden
                    />
                    <span className='min-w-0'>
                      <span className='flex items-center gap-2 text-body font-medium text-white'>
                        {m.title}
                        {disabled && (
                          <span className='whitespace-nowrap rounded-full bg-white/10 px-2 py-0.5 text-caption font-normal text-pink'>
                            {disabled}
                          </span>
                        )}
                      </span>
                      <span className='block text-meta text-pink/75'>
                        {m.body}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {error && (
            <p
              role='alert'
              className='rounded-xl bg-danger/10 px-4 py-3 text-meta text-danger'
            >
              {error}
            </p>
          )}

          <PrimaryButton
            onClick={placeOrder}
            loading={isLoading}
            className='min-h-14'
          >
            Place{' '}
            {cart.groups.length > 1 ? `${cart.groups.length} orders` : 'order'}{' '}
            · <span className='tabular'>{formatPaise(cartTotal(cart))}</span>
          </PrimaryButton>
          <p className='text-center text-caption text-white/50'>
            {mode === 'online'
              ? cart.groups.length > 1
                ? 'Next you pay each counter separately. Each token appears once its payment goes through.'
                : 'Next you pay online. Your token appears once the payment goes through.'
              : cart.groups.length > 1
                ? 'You’ll get one token per counter. Pay each counter when you collect.'
                : 'You’ll get a token number to collect your food.'}
          </p>
        </div>
      </div>
    </div>
  );
}
