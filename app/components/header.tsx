'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { LogOut, ShoppingBag, User } from 'lucide-react';
import { useLogoutMutation } from '@/services/api';
import { useAppDispatch, useAppSelector } from '@/store';
import { cartActions, cartCount } from '@/store/cartSlice';
import { IconButton } from './ui';

const iconLink =
  'relative inline-flex size-11 items-center justify-center rounded-full text-white transition-[transform,background-color] duration-150 ease-out hover:bg-white/10 active:scale-[0.94]';

// Original layout: logo left, white icons right (Logout · Bag · Person).
const Header = () => {
  const count = useAppSelector((s) => cartCount(s.cart));
  const [logout] = useLogoutMutation();
  const dispatch = useAppDispatch();
  const router = useRouter();

  return (
    <header className='sticky top-0 z-30 bg-purple/90 backdrop-blur'>
      <div className='mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:h-20 md:px-8'>
        <Link href='/home' aria-label='PESU Food Court home' className='rounded-lg'>
          <Image
            src='/images/pesuFCLogo.png'
            alt='PESU Food Court'
            width={107}
            height={80}
            priority
            className='h-11 w-auto md:h-14'
          />
        </Link>
        <nav className='flex items-center gap-1 md:gap-3' aria-label='Account'>
          <IconButton
            label='Log out'
            onClick={async () => {
              await logout().unwrap().catch(() => {});
              dispatch(cartActions.clear());
              router.replace('/login');
            }}
          >
            <LogOut className='size-6' aria-hidden />
          </IconButton>
          <Link href='/cart' className={iconLink} aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}>
            <ShoppingBag className='size-6' aria-hidden />
            {count > 0 && (
              <span className='tabular absolute right-0.5 top-0.5 flex min-w-5 items-center justify-center rounded-full bg-dark-pink px-1 text-[0.6875rem] font-semibold leading-5 text-white ring-2 ring-purple'>
                {count > 99 ? '99+' : count}
              </span>
            )}
          </Link>
          <Link href='/orders' className={iconLink} aria-label='My orders'>
            <User className='size-6' aria-hidden />
          </Link>
        </nav>
      </div>
    </header>
  );
};

export default Header;
