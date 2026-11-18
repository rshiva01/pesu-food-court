import { Minus, Plus } from 'lucide-react';

export default function QtyStepper({
  qty,
  onInc,
  onDec,
  name,
  max = 20,
}: {
  qty: number;
  onInc: () => void;
  onDec: () => void;
  name: string;
  max?: number;
}) {
  const btn =
    'inline-flex size-11 items-center justify-center rounded-full text-white transition-[transform,background-color] duration-150 ease-out hover:bg-white/10 active:scale-[0.92] disabled:opacity-40';
  return (
    <div className='inline-flex items-center rounded-full bg-dark-pink'>
      <button type='button' className={btn} onClick={onDec} aria-label={`Remove one ${name}`}>
        <Minus className='size-4' aria-hidden />
      </button>
      <span className='tabular min-w-6 text-center text-body font-semibold' aria-live='polite'>
        {qty}
      </span>
      <button
        type='button'
        className={btn}
        onClick={onInc}
        disabled={qty >= max}
        aria-label={`Add one more ${name}`}
      >
        <Plus className='size-4' aria-hidden />
      </button>
    </div>
  );
}
