import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

// Native select (keyboard + screen readers for free), styled to the system.
const Select = forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; hideLabel?: boolean }
>(function Select({ label, hideLabel, className, id, children, ...rest }, ref) {
  const auto = useId();
  const sid = id ?? auto;
  return (
    <div className={className}>
      <label htmlFor={sid} className={cn('mb-1 block text-caption text-pink/80', hideLabel && 'sr-only')}>
        {label}
      </label>
      <div className='relative'>
        <select
          ref={ref}
          id={sid}
          className='min-h-11 w-full appearance-none rounded-xl border-0 bg-purple py-2 pl-3 pr-10 text-meta text-white ring-1 ring-inset ring-white/10 focus:ring-2 focus:ring-pink'
          {...rest}
        >
          {children}
        </select>
        <ChevronDown className='pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-pink' aria-hidden />
      </div>
    </div>
  );
});

export default Select;
