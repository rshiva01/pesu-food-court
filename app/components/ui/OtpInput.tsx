'use client';

import { forwardRef, useState } from 'react';
import { cn } from '@/lib/cn';

// Six visual boxes over ONE real <input>. A single field keeps iOS/Android SMS
// autofill (autocomplete=one-time-code), paste and screen readers working;
// the boxes are just a drawing of its value.
const OtpInput = forwardRef<
  HTMLInputElement,
  {
    value: string;
    onChange: (v: string) => void;
    length?: number;
    error?: string | null;
    hint?: string;
    shakeKey?: number; // bump to replay the shake animation
  }
>(function OtpInput(
  { value, onChange, length = 6, error, hint, shakeKey = 0 },
  ref
) {
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, length - 1);
  const msgId = 'otp-msg';

  return (
    <div>
      <div className='relative'>
        <input
          ref={ref}
          id='otp'
          type='text'
          inputMode='numeric'
          autoComplete='one-time-code'
          pattern={`\\d{${length}}`}
          maxLength={length}
          aria-label={`${length}-digit code`}
          aria-invalid={!!error}
          aria-describedby={error || hint ? msgId : undefined}
          value={value}
          onChange={(e) =>
            onChange(e.target.value.replace(/\D/g, '').slice(0, length))
          }
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          // invisible but on top, so taps anywhere on the boxes focus it
          className='absolute inset-0 z-10 h-full w-full cursor-text caret-transparent opacity-0'
        />
        {/* key restarts the shake; only the drawing remounts, the input keeps focus */}
        <div
          key={shakeKey}
          className={cn(
            'grid grid-cols-6 gap-2 narrow:gap-1.5',
            shakeKey > 0 && error && 'animate-shake'
          )}
          aria-hidden
        >
          {Array.from({ length }, (_, i) => {
            const ch = value[i];
            const isActive = focused && i === active;
            return (
              <div
                key={i}
                className={cn(
                  'tabular flex aspect-[4/5] items-center justify-center rounded-xl bg-burgundy text-h2 font-semibold text-pure-white ring-1 ring-inset transition-[box-shadow,background-color] duration-150 ease-out',
                  error
                    ? 'ring-danger'
                    : isActive
                      ? 'ring-2 ring-pink'
                      : ch
                        ? 'ring-pink/40'
                        : 'ring-white/10'
                )}
              >
                {ch ??
                  (isActive ? (
                    <span className='h-7 w-0.5 animate-pulse-soft rounded-full bg-pink' />
                  ) : (
                    ''
                  ))}
              </div>
            );
          })}
        </div>
      </div>
      {(error || hint) && (
        <p
          id={msgId}
          role={error ? 'alert' : undefined}
          className={cn(
            'mt-3 text-meta',
            error ? 'text-danger' : 'text-white/60'
          )}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
});

export default OtpInput;
