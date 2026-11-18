import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  variant?: Variant;
  /** size to content instead of full width */
  fit?: boolean;
};

type Variant = 'solid' | 'ghost' | 'ready' | 'danger';

const VARIANTS: Record<Variant, string> = {
  solid: 'bg-dark-pink text-white hover:brightness-110',
  ghost: 'bg-transparent text-pink ring-1 ring-inset ring-pink/40 hover:bg-pink/10',
  ready: 'bg-ready text-purple hover:brightness-110',
  danger: 'bg-danger text-purple hover:brightness-110',
};

export const pillClass = (variant: Variant = 'solid', fit = false) =>
  cn(
    fit ? 'w-auto' : 'w-full',
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 font-poppins text-body font-medium',
    'transition-[transform,background-color,opacity] duration-150 ease-out active:scale-[0.97]',
    'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
    VARIANTS[variant],
  );

// The original MUI Chip pill, as a real <button>: full width, rounded-full,
// dark-pink fill, cream label.
const PrimaryButton = forwardRef<HTMLButtonElement, Props>(
  function PrimaryButton(
    { loading, disabled, className, children, variant = 'solid', fit, ...rest },
    ref,
  ) {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(pillClass(variant, fit), className)}
        {...rest}
      >
        {loading && <Loader2 className='size-5 animate-spin' aria-hidden />}
        {children}
      </button>
    );
  },
);

export default PrimaryButton;
