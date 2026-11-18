'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Header from '../components/header';
import { useMeQuery } from '@/services/api';
import { Skeleton } from '../components/ui';

// UX-only guard; the API is the real gatekeeper.
export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const { isError, isLoading } = useMeQuery();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isError) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [isError, pathname, router]);

  return (
    <div className='min-h-dvh bg-purple'>
      <Header />
      <main className='mx-auto max-w-6xl px-4 pb-32 pt-4 md:px-8 md:pb-16 md:pt-8'>
        {isLoading || isError ? (
          <div className='space-y-4' aria-busy>
            <Skeleton className='h-8 w-48' />
            <Skeleton className='h-28' />
            <Skeleton className='h-28' />
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}
