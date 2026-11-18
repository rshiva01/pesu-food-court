import { forwardRef, useId } from 'react';
import { cn } from '@/lib/cn';

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string | null;
  hint?: string;
  prefix?: string;
};

// Login-page input: label above, transparent field, pink bottom rule.
const UnderlineInput = forwardRef<HTMLInputElement, Props>(
  function UnderlineInput({ label, error, hint, prefix, className, id, ...rest }, ref) {
    const auto = useId();
    const inputId = id ?? auto;
    const msgId = `${inputId}-msg`;
    return (
      <div className={className}>
        <label htmlFor={inputId} className='block text-meta text-white'>
          {label}
        </label>
        <div
          className={cn(
            'flex items-center gap-2 border-b py-2 transition-colors duration-150 focus-within:border-white',
            error ? 'border-danger' : 'border-pink',
          )}
        >
          {prefix && (
            <span className='text-body text-pink/70' aria-hidden>
              {prefix}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={!!error || undefined}
            aria-describedby={error || hint ? msgId : undefined}
            className='tabular w-full border-none bg-transparent p-0 py-1 text-body leading-tight text-pink placeholder:text-pink/50 focus:outline-none focus:ring-0'
            {...rest}
          />
        </div>
        {(error || hint) && (
          <p
            id={msgId}
            role={error ? 'alert' : undefined}
            className={cn('mt-1.5 text-caption', error ? 'text-danger' : 'text-pink/70')}
          >
            {error || hint}
          </p>
        )}
      </div>
    );
  },
);

export default UnderlineInput;
