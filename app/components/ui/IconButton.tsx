import { cn } from '@/lib/cn';

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
};

export default function IconButton({ label, className, children, ...rest }: Props) {
  return (
    <button
      type='button'
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-11 items-center justify-center rounded-full text-white transition-[transform,background-color] duration-150 ease-out hover:bg-white/10 active:scale-[0.94]',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
