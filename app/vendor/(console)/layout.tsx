'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ClipboardList, LogOut, Settings, UtensilsCrossed } from 'lucide-react';
import {
  useUpdateShopMutation,
  useVendorLogoutMutation,
  useVendorMeQuery,
  useVendorOrdersQuery,
} from '@/services/api';
import { cn } from '@/lib/cn';
import { ConsoleNav, IconButton, Skeleton, Switch } from '../../components/ui';

const ACTIVE = new Set(['awaiting_payment', 'confirmed', 'preparing', 'ready']);

export default function VendorConsoleLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: me, isError, isLoading } = useVendorMeQuery();
  // shared subscription with the queue page; also feeds the tab badge
  const mustChange = !!me?.user.must_change_password;
  const { data: orders } = useVendorOrdersQuery(undefined, {
    pollingInterval: 4000,
    skip: !me || mustChange,
  });
  const [updateShop, shopState] = useUpdateShopMutation();
  const [logout] = useVendorLogoutMutation();

  useEffect(() => {
    if (isError) router.replace('/vendor/login');
    else if (mustChange) router.replace('/vendor/password');
  }, [isError, mustChange, router]);

  const open = orders?.filter((o) => ACTIVE.has(o.status)).length ?? 0;
  const v = me?.vendor;

  return (
    <div className='min-h-dvh bg-purple'>
      <header className='sticky top-0 z-30 border-b border-white/[0.06] bg-purple/95 backdrop-blur'>
        <div className='mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 md:px-8'>
          <Image src='/images/pesuFCLogo.png' alt='PESU Food Court' width={107} height={80} className='h-10 w-auto' />
          <div className='min-w-0 flex-1'>
            <p className='truncate text-body font-semibold text-white'>{v?.name ?? ' '}</p>
            <p className='text-caption text-pink/70'>Vendor console</p>
          </div>
          {v && (
            <div
              className={cn(
                'flex items-center gap-1 rounded-full py-0.5 pl-3 pr-0.5 ring-1 ring-inset',
                v.is_open ? 'ring-ready/40' : 'ring-white/10',
              )}
            >
              <span className={cn('text-caption font-semibold narrow:sr-only', v.is_open ? 'text-ready' : 'text-white/60')}>
                {v.is_open ? 'Taking orders' : 'Closed'}
              </span>
              <Switch
                checked={v.is_open}
                tone='ready'
                disabled={shopState.isLoading}
                label={v.is_open ? 'Stop taking orders' : 'Start taking orders'}
                onChange={(is_open) => updateShop({ is_open })}
              />
            </div>
          )}
          <IconButton
            label='Log out'
            onClick={async () => {
              await logout().unwrap().catch(() => {});
              router.replace('/vendor/login');
            }}
          >
            <LogOut className='size-5' aria-hidden />
          </IconButton>
        </div>
        <div className='mx-auto max-w-7xl px-2 md:px-6'>
          <ConsoleNav
            items={[
              { href: '/vendor', label: 'Orders', icon: ClipboardList, badge: open },
              { href: '/vendor/menu', label: 'Menu', icon: UtensilsCrossed },
              { href: '/vendor/settings', label: 'Shop', icon: Settings },
            ]}
          />
        </div>
      </header>
      <main className='mx-auto max-w-7xl px-4 pb-16 pt-5 md:px-8'>
        {isLoading || !me ? (
          <div className='grid gap-4 md:grid-cols-3'>
            <Skeleton className='h-64' />
            <Skeleton className='h-64' />
            <Skeleton className='h-64' />
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}
