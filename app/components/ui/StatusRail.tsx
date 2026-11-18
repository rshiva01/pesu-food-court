import { Check } from 'lucide-react';
import type { OrderStatus } from '@/lib/types';
import { cn } from '@/lib/cn';

const STEPS = [
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
] as const;

const rank: Partial<Record<OrderStatus, number>> = {
  pending_payment: -1,
  awaiting_payment: -1,
  confirmed: 0,
  preparing: 1,
  ready: 2,
  collected: 3,
};

export default function StatusRail({ status }: { status: OrderStatus }) {
  const r = rank[status] ?? -1;
  return (
    <ol className='grid grid-cols-3 gap-2' aria-label='Order progress'>
      {STEPS.map((s, i) => {
        const done = r > i || (r === i && s.key === 'ready');
        const current = r === i && s.key !== 'ready';
        return (
          <li key={s.key} className='flex flex-col gap-2' aria-current={current ? 'step' : undefined}>
            <span
              className={cn(
                'h-1.5 rounded-full transition-colors duration-300',
                done ? (s.key === 'ready' ? 'bg-ready' : 'bg-pink') : current ? 'animate-pulse-soft bg-pink' : 'bg-white/10',
              )}
            />
            <span
              className={cn(
                'flex items-center gap-1 text-caption font-medium',
                done || current ? 'text-white' : 'text-white/45',
              )}
            >
              {done && <Check className='size-3.5' aria-hidden />}
              {s.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
