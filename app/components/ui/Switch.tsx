import { cn } from '@/lib/cn';

export default function Switch({
  checked,
  onChange,
  label,
  disabled,
  tone = 'pink',
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
  tone?: 'pink' | 'ready';
}) {
  return (
    <button
      type='button'
      role='switch'
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className='group inline-flex min-h-11 min-w-14 shrink-0 items-center justify-center disabled:opacity-50'
    >
      <span
        className={cn(
          'relative h-7 w-12 rounded-full transition-colors duration-200 ease-out',
          checked ? (tone === 'ready' ? 'bg-ready' : 'bg-dark-pink') : 'bg-white/15',
        )}
      >
        <span
          className={cn(
            'absolute left-1 top-1 size-5 rounded-full bg-pure-white transition-transform duration-200 ease-out',
            checked && 'translate-x-5',
          )}
        />
      </span>
    </button>
  );
}
