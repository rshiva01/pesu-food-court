import { cn } from '@/lib/cn';

export default function Card({
  as: Tag = 'div',
  className,
  ...rest
}: React.HTMLAttributes<HTMLElement> & { as?: React.ElementType }) {
  return (
    <Tag
      className={cn('ring-hair rounded-2xl bg-burgundy p-4', className)}
      {...rest}
    />
  );
}
