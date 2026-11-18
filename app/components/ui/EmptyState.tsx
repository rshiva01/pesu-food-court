export default function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  body?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className='mx-auto flex max-w-sm flex-col items-center px-4 py-16 text-center'>
      <div className='mb-4 flex size-16 items-center justify-center rounded-full bg-burgundy text-pink'>
        {icon}
      </div>
      <h2 className='text-h3 font-semibold text-white'>{title}</h2>
      {body && <p className='mt-1 text-meta text-pink/80'>{body}</p>}
      {action && <div className='mt-6 w-full'>{action}</div>}
    </div>
  );
}
