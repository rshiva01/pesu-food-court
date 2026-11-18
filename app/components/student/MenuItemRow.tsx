import { Plus } from 'lucide-react';
import type { MenuItem } from '@/lib/types';
import { formatPaise } from '@/lib/money';
import { cn } from '@/lib/cn';
import { QtyStepper } from '../ui';

export function VegMark({ veg }: { veg?: boolean }) {
  if (veg == null) return null;
  return (
    <span
      role='img'
      aria-label={veg ? 'Vegetarian' : 'Non-vegetarian'}
      className={cn(
        'inline-flex size-3.5 shrink-0 items-center justify-center rounded-[3px] border',
        veg ? 'border-ready' : 'border-danger',
      )}
    >
      <span className={cn('size-1.5 rounded-full', veg ? 'bg-ready' : 'bg-danger')} />
    </span>
  );
}

export default function MenuItemRow({
  item,
  qty,
  disabled,
  onAdd,
  onDec,
}: {
  item: MenuItem;
  qty: number;
  disabled?: boolean;
  onAdd: () => void;
  onDec: () => void;
}) {
  const off = !item.is_available || disabled;
  return (
    <li className={cn('flex items-center gap-4 py-4', !item.is_available && 'opacity-55')}>
      <div className='min-w-0 flex-1'>
        <div className='flex items-center gap-2'>
          <VegMark veg={item.is_veg} />
          <p className='truncate text-body font-medium text-white'>{item.name}</p>
        </div>
        {item.description && (
          <p className='mt-0.5 line-clamp-2 text-meta text-pink/75'>{item.description}</p>
        )}
        <p className='tabular mt-1 text-meta font-semibold text-white'>
          {formatPaise(item.price_paise)}
          {!item.is_available && (
            <span className='ml-2 font-normal text-white/60'>· Sold out</span>
          )}
        </p>
      </div>
      {qty > 0 ? (
        <QtyStepper qty={qty} name={item.name} onInc={onAdd} onDec={onDec} />
      ) : (
        <button
          type='button'
          onClick={onAdd}
          disabled={off}
          aria-label={`Add ${item.name}`}
          className='inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-meta font-semibold text-white ring-1 ring-inset ring-pink/40 transition-[transform,background-color] duration-150 ease-out hover:bg-dark-pink hover:ring-dark-pink active:scale-[0.95] disabled:pointer-events-none disabled:opacity-40'
        >
          <Plus className='size-4' aria-hidden /> Add
        </button>
      )}
    </li>
  );
}
