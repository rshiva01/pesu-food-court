'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Leaf,
  ShoppingBag,
  UtensilsCrossed,
} from 'lucide-react';
import { useMenuQuery } from '@/services/api';
import { useAppDispatch, useAppSelector } from '@/store';
import {
  canAddVendor,
  cartActions,
  cartCount,
  cartTotal,
  groupOf,
} from '@/store/cartSlice';
import { formatPaise } from '@/lib/money';
import { MAX_CART_VENDORS, type MenuItem } from '@/lib/types';
import { cn } from '@/lib/cn';
import MenuItemRow from '../../../components/student/MenuItemRow';
import CartGroups from '../../../components/student/CartLines';
import {
  Card,
  EmptyState,
  PrimaryButton,
  Skeleton,
  Switch,
  pillClass,
} from '../../../components/ui';

const VEG_KEY = 'menu:vegOnly';

export default function VendorMenuPage({
  params,
}: {
  params: { slug: string };
}) {
  const { data, isLoading, isError, refetch } = useMenuQuery(params.slug);
  const cart = useAppSelector((s) => s.cart);
  const dispatch = useAppDispatch();
  const [capHit, setCapHit] = useState(false);
  const [vegOnly, setVegOnly] = useState(false);

  // Remembered across menus and visits; storage may be blocked, so try/catch.
  useEffect(() => {
    try {
      setVegOnly(localStorage.getItem(VEG_KEY) === '1');
    } catch {}
  }, []);
  const toggleVeg = (v: boolean) => {
    setVegOnly(v);
    try {
      localStorage.setItem(VEG_KEY, v ? '1' : '0');
    } catch {}
  };

  const hasVeg = !!data?.items.some((i) => i.is_veg);
  const groups = useMemo(() => {
    const m = new Map<string, MenuItem[]>();
    data?.items
      .filter((i) => !vegOnly || i.is_veg)
      .forEach((i) => m.set(i.category, [...(m.get(i.category) ?? []), i]));
    return Array.from(m.entries());
  }, [data, vegOnly]);

  if (isLoading)
    return (
      <div className='space-y-4'>
        <Skeleton className='h-24' />
        <Skeleton className='h-16' />
        <Skeleton className='h-16' />
        <Skeleton className='h-16' />
      </div>
    );
  if (isError || !data)
    return (
      <EmptyState
        icon={<UtensilsCrossed className='size-7' aria-hidden />}
        title='Couldn’t load this menu'
        action={<PrimaryButton onClick={() => refetch()}>Retry</PrimaryButton>}
      />
    );

  const { vendor } = data;
  const vRef = { id: vendor.id, slug: vendor.slug, name: vendor.name };
  const here = groupOf(cart, vendor.id);
  const qtyOf = (id: string) => here?.lines.find((l) => l.id === id)?.qty ?? 0;
  const count = cartCount(cart);
  const otherCounters = cart.groups.filter(
    (g) => g.vendor.id !== vendor.id
  ).length;

  const add = (item: MenuItem) => {
    if (!canAddVendor(cart, vendor.id)) return setCapHit(true);
    dispatch(cartActions.add({ vendor: vRef, item }));
  };

  return (
    <>
      <Link
        href='/home'
        className='-ml-2 mb-3 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-meta text-pink hover:text-white'
      >
        <ArrowLeft className='size-4' aria-hidden /> All counters
      </Link>

      <div className='md:grid md:grid-cols-[1fr_22rem] md:items-start md:gap-8'>
        <div>
          <Card className='flex items-center gap-4'>
            <div className='relative size-16 shrink-0 overflow-hidden rounded-full md:size-20'>
              <Image
                src={vendor.image_url}
                alt=''
                fill
                sizes='80px'
                className='object-cover'
              />
            </div>
            <div className='min-w-0'>
              <h1 className='text-h2 font-semibold text-white'>
                {vendor.name}
              </h1>
              {vendor.tagline && (
                <p className='text-meta text-pink/80'>{vendor.tagline}</p>
              )}
              <p className='mt-1 flex items-center gap-1.5 text-caption font-medium'>
                {vendor.is_open ? (
                  <>
                    <span
                      className='size-1.5 rounded-full bg-ready'
                      aria-hidden
                    />
                    Open
                    {vendor.prep_minutes != null && (
                      <span className='flex items-center gap-1 text-pink/80'>
                        · <Clock className='size-3.5' aria-hidden /> ready in ~
                        {vendor.prep_minutes} min
                      </span>
                    )}
                  </>
                ) : (
                  <span className='text-danger'>
                    Closed — you can browse, ordering is paused
                  </span>
                )}
              </p>
            </div>
          </Card>

          {capHit && (
            <p
              role='alert'
              className='mt-4 rounded-xl bg-danger/10 px-4 py-3 text-meta text-danger'
            >
              You can order from up to {MAX_CART_VENDORS} counters at once.
              Place or clear your current cart to add {vendor.name}.{' '}
              <Link
                href='/cart'
                className='font-medium underline underline-offset-2'
              >
                Go to cart
              </Link>
            </p>
          )}

          {(groups.length > 1 || hasVeg) && (
            <nav
              aria-label='Menu categories'
              className='sticky top-16 z-20 -mx-4 mt-4 flex items-center gap-2 overflow-x-auto bg-purple/95 px-4 py-2 backdrop-blur [scrollbar-width:none] md:top-20 md:mx-0 md:px-0'
            >
              {hasVeg && (
                <label className='flex shrink-0 items-center gap-0.5 rounded-full bg-burgundy pl-3 text-meta font-medium text-white ring-1 ring-inset ring-white/[0.07]'>
                  <Leaf className='size-4 text-ready' aria-hidden />
                  <span className='pl-1.5'>Veg only</span>
                  <Switch
                    checked={vegOnly}
                    onChange={toggleVeg}
                    label='Veg only'
                    tone='ready'
                  />
                </label>
              )}
              {groups.length > 1 &&
                groups.map(([cat]) => (
                  <a
                    key={cat}
                    href={`#cat-${cat}`}
                    className='inline-flex min-h-9 shrink-0 items-center rounded-full bg-burgundy px-4 text-meta font-medium text-white ring-1 ring-inset ring-white/[0.07] hover:bg-dark-pink'
                  >
                    {cat}
                  </a>
                ))}
            </nav>
          )}

          {groups.length === 0 && vegOnly && data.items.length > 0 ? (
            <EmptyState
              icon={<Leaf className='size-7' aria-hidden />}
              title='No veg items here'
              body='Turn off “Veg only” to see the full menu.'
              action={
                <PrimaryButton onClick={() => toggleVeg(false)}>
                  Show all items
                </PrimaryButton>
              }
            />
          ) : groups.length === 0 ? (
            <EmptyState
              icon={<UtensilsCrossed className='size-7' aria-hidden />}
              title='Menu coming soon'
              body='This counter hasn’t added items yet.'
            />
          ) : (
            groups.map(([cat, items]) => (
              <section
                key={cat}
                id={`cat-${cat}`}
                className='scroll-mt-32 pt-4 md:scroll-mt-36'
              >
                <h2 className='text-caption font-medium uppercase tracking-[0.14em] text-pink/70'>
                  {cat}
                </h2>
                <ul className='divide-y divide-white/[0.06]'>
                  {items.map((i) => (
                    <MenuItemRow
                      key={i.id}
                      item={i}
                      qty={qtyOf(i.id)}
                      disabled={!vendor.is_open}
                      onAdd={() => add(i)}
                      onDec={() =>
                        dispatch(
                          cartActions.decrement({
                            vendorId: vendor.id,
                            itemId: i.id,
                          })
                        )
                      }
                    />
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>

        {/* Desktop: side cart */}
        <aside aria-label='Your cart' className='sticky top-28 hidden md:block'>
          <Card className='p-5'>
            <h2 className='flex items-center gap-2 text-h3 font-semibold text-white'>
              <ShoppingBag className='size-5' aria-hidden /> Your order
            </h2>
            {count > 0 ? (
              <>
                <CartGroups className='mt-2' />
                <Link href='/cart' className={cn(pillClass(), 'mt-4')}>
                  Checkout <ArrowRight className='size-4' aria-hidden />
                </Link>
              </>
            ) : (
              <p className='mt-3 text-meta text-pink/75'>
                Add something tasty — it’ll show up here.
              </p>
            )}
          </Card>
        </aside>
      </div>

      {/* Phone/iPad: sticky bottom cart bar */}
      <div
        className={cn(
          'pb-safe fixed inset-x-0 bottom-0 z-30 px-4 pt-3 transition-[transform,opacity] duration-200 ease-out md:hidden',
          count > 0
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-full opacity-0'
        )}
      >
        <Link
          href='/cart'
          tabIndex={count > 0 ? 0 : -1}
          className='mx-auto flex min-h-14 max-w-xl items-center justify-between rounded-full bg-dark-pink px-6 text-white shadow-[0_8px_24px_rgba(0,0,0,0.45)] active:scale-[0.98]'
        >
          <span className='tabular text-meta font-medium'>
            {count} item{count === 1 ? '' : 's'}
            {otherCounters > 0 &&
              ` · ${otherCounters + (here ? 1 : 0)} counters`}{' '}
            · {formatPaise(cartTotal(cart))}
          </span>
          <span className='flex items-center gap-1 text-body font-semibold'>
            View cart <ArrowRight className='size-4' aria-hidden />
          </span>
        </Link>
      </div>
    </>
  );
}
