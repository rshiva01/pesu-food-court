import type { OrderStatus } from '@/lib/types';
import { cn } from '@/lib/cn';

const MAP: Record<OrderStatus, { label: string; cls: string }> = {
  pending_payment: { label: 'Pending payment', cls: 'bg-danger/15 text-danger' },
  awaiting_payment: { label: 'Unpaid', cls: 'bg-danger/15 text-danger' },
  confirmed: { label: 'New', cls: 'bg-pink/15 text-pink' },
  preparing: { label: 'Preparing', cls: 'bg-dark-pink text-white' },
  ready: { label: 'Ready', cls: 'bg-ready text-purple' },
  collected: { label: 'Collected', cls: 'bg-white/10 text-white/80' },
  cancelled: { label: 'Cancelled', cls: 'bg-white/5 text-white/50' },
  refunded: { label: 'Refunded', cls: 'bg-white/5 text-white/50' },
};

export default function StatusChip({ status, className }: { status: OrderStatus; className?: string }) {
  const s = MAP[status];
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-caption font-medium',
        s.cls,
        className,
      )}
    >
      {s.label}
    </span>
  );
}
