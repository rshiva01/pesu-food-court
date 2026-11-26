'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { LogOut, ReceiptText, ScrollText, Store } from 'lucide-react';
import { useAdminLogoutMutation, useAdminMeQuery } from '@/services/api';
import { ConsoleNav, IconButton, Skeleton } from '../../components/ui';

export default function AdminConsoleLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: me, isError, isLoading } = useAdminMeQuery();
  const [logout] = useAdminLogoutMutation();

  useEffect(() => {
    if (isError) router.replace('/admin/login');
    else if (me?.must_change_password) router.replace('/admin/password');
  }, [isError, me, router]);

  return (
    <div className='min-h-dvh bg-purple'>
      <header className='sticky top-0 z-30 border-b border-white/[0.06] bg-purple/95 backdrop-blur'>
        <div className='mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 md:px-8'>
          <Image src='/images/pesuFCLogo.png' alt='PESU Food Court' width={107} height={80} className='h-10 w-auto' />
          <div className='min-w-0 flex-1'>
            <p className='text-body font-semibold text-white'>Admin</p>
            <p className='truncate text-caption text-pink/70'>{me ? `@${me.username}` : ' '}</p>
          </div>
          <IconButton
            label='Log out'
            onClick={async () => {
              await logout().unwrap().catch(() => {});
              router.replace('/admin/login');
            }}
          >
            <LogOut className='size-5' aria-hidden />
          </IconButton>
        </div>
        <div className='mx-auto max-w-7xl px-2 md:px-6'>
          <ConsoleNav
            items={[
              { href: '/admin/vendors', label: 'Vendors', icon: Store },
              { href: '/admin/orders', label: 'Orders', icon: ReceiptText },
              { href: '/admin/audit', label: 'Audit log', icon: ScrollText },
            ]}
          />
        </div>
      </header>
      <main className='mx-auto max-w-7xl px-4 pb-16 pt-5 md:px-8'>
        {isLoading || !me ? (
          <div className='space-y-3'>
            <Skeleton className='h-10 w-56' />
            <Skeleton className='h-20' />
            <Skeleton className='h-20' />
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}
