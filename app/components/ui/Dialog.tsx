'use client';

import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

// Native <dialog>: focus trap, Esc, inert background built in.
export default function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // showModal focuses the first button (Close); prefer the first field
      // or an element marked data-autofocus.
      d.querySelector<HTMLElement>('[data-autofocus], input:not([type=hidden]), select, textarea')?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-t`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // backdrop click
      }}
      className={cn(
        'max-h-[calc(100dvh-2rem)] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-3xl bg-burgundy p-0 text-white backdrop:bg-black/60 backdrop:backdrop-blur-sm open:animate-rise',
        className,
      )}
    >
      {open && (
        <div className='p-6'>
          <div className='flex items-start justify-between gap-4'>
            <div>
              <h2 id={`${id}-t`} className='text-h3 font-semibold'>
                {title}
              </h2>
              {description && <div className='mt-1 text-meta text-pink/85'>{description}</div>}
            </div>
            <button
              type='button'
              onClick={onClose}
              aria-label='Close'
              className='-mr-2 -mt-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-pink hover:bg-white/10 hover:text-white'
            >
              <X className='size-5' aria-hidden />
            </button>
          </div>
          <div className='mt-5'>{children}</div>
        </div>
      )}
    </dialog>
  );
}
