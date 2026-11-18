'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { formatPaise } from '@/lib/money';
import { cn } from '@/lib/cn';
import { useAppDispatch, useAppSelector } from '@/store';
import { cartActions, cartTotal, groupTotal, type CartGroup } from '@/store/cartSlice';
import { QtyStepper } from '../ui';

// Lines for one vendor.
export function CartGroupLines({ group }: { group: CartGroup }) {
  const dispatch = useAppDispatch();
  const { vendor } = group;
  return (
    <ul className='divide-y divide-white/[0.06]'>
      {group.lines.map((l) => (
        <li key={l.id} className='flex items-center gap-3 py-3'>
          <div className='min-w-0 flex-1'>
            <p className='truncate text-meta font-medium text-white'>{l.name}</p>
            <p className='tabular text-caption text-pink/75'>
              {formatPaise(l.price_paise)} × {l.qty}
            </p>
          </div>
          <QtyStepper
            qty={l.qty}
            name={l.name}
            onInc={() =>
              dispatch(cartActions.add({ vendor, item: { id: l.id, name: l.name, price_paise: l.price_paise } }))
            }
            onDec={() => dispatch(cartActions.decrement({ vendorId: vendor.id, itemId: l.id }))}
          />
        </li>
      ))}
    </ul>
  );
}

// Whole cart, grouped by vendor, each with subtotal + "Add more"; grand total at the end.
// `flagged` highlights a vendor the server rejected at checkout.
export default function CartGroups({
  flagged,
  className,
}: {
  flagged?: string | null;
  className?: string;
}) {
  const cart = useAppSelector((s) => s.cart);
  const many = cart.groups.length > 1;
  return (
    <div className={className}>
      {cart.groups.map((g, i) => (
        <section
          key={g.vendor.id}
          aria-label={g.vendor.name}
          className={cn(
            i > 0 && 'mt-4 border-t border-white/10 pt-4',
            flagged === g.vendor.id && '-mx-3 rounded-xl px-3 ring-1 ring-inset ring-danger/70',
          )}
        >
          <div className='flex items-center justify-between gap-3'>
            <p className='truncate text-caption font-medium uppercase tracking-[0.14em] text-pink/70'>
              {g.vendor.name}
            </p>
            <Link
              href={`/v/${g.vendor.slug}`}
              className='-mr-2 inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full px-2 text-caption font-medium text-pink hover:text-white'
            >
              <Plus className='size-3.5' aria-hidden /> Add more
            </Link>
          </div>
          <CartGroupLines group={g} />
          {many && (
            <div className='flex items-baseline justify-between pt-1 text-meta'>
              <span className='text-pink/70'>Subtotal</span>
              <span className='tabular font-medium text-white'>{formatPaise(groupTotal(g))}</span>
            </div>
          )}
        </section>
      ))}
      <div className='mt-3 flex items-baseline justify-between border-t border-white/10 pt-3'>
        <span className='text-meta text-pink/80'>Total</span>
        <span className='tabular text-h3 font-semibold text-pure-white'>{formatPaise(cartTotal(cart))}</span>
      </div>
      <p className='mt-1 text-caption text-white/50'>
        {many ? 'One token per counter. ' : ''}Final amount is confirmed by the counter.
      </p>
    </div>
  );
}
