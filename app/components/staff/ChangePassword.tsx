'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { KeyRound } from 'lucide-react';
import { PrimaryButton, UnderlineInput } from '../ui';
import {
  errorMessage,
  useAdminMeQuery,
  useChangeStaffPasswordMutation,
  useVendorMeQuery,
} from '@/services/api';

const MIN = 10;

// Shown right after signing in with a temporary password from the admin
// (new account or "Reset login"). The server refuses everything else until
// this is done, so this page is the only way forward.
export default function ChangePassword({ role }: { role: 'vendor' | 'admin' }) {
  const router = useRouter();
  const vendorMe = useVendorMeQuery(undefined, { skip: role !== 'vendor' });
  const adminMe = useAdminMeQuery(undefined, { skip: role !== 'admin' });
  const me = role === 'vendor' ? vendorMe : adminMe;
  const [change, { isLoading }] = useChangeStaffPasswordMutation();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const home = role === 'vendor' ? '/vendor' : '/admin/vendors';

  useEffect(() => {
    if (me.isError) router.replace(`/${role}/login`);
  }, [me.isError, role, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (next.length < MIN) return setError(`Use at least ${MIN} characters`);
    if (next !== repeat) return setError('The two new passwords don’t match');
    try {
      await change({ current_password: current, new_password: next }).unwrap();
      router.replace(home);
    } catch (err) {
      setError(errorMessage(err, 'Couldn’t change password'));
    }
  }

  return (
    <main className='flex min-h-dvh flex-col bg-purple'>
      <header className='px-4 pt-4 md:px-8'>
        <Image src='/images/pesuFCLogo.png' alt='PESU Food Court' width={107} height={80} priority className='h-12 w-auto md:h-16' />
      </header>
      <div className='flex flex-1 items-center justify-center px-4 py-10'>
        <div className='ring-hair w-full max-w-sm rounded-2xl bg-burgundy px-6 py-8 md:px-8'>
          <p className='inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-caption font-medium text-pink'>
            <KeyRound className='size-3.5' aria-hidden />
            One more step
          </p>
          <h1 className='mt-3 text-h1 font-semibold text-white'>Set your password</h1>
          <p className='mt-1 text-meta text-white/80'>
            The password from the admin was temporary. Pick one only you know.
          </p>
          <form onSubmit={submit} className='mt-6 space-y-5' noValidate>
            {/* hidden username helps password managers save the new one */}
            <input type='text' autoComplete='username' value={me.data && 'user' in me.data ? me.data.user.username : me.data?.username ?? ''} readOnly hidden />
            <UnderlineInput
              label='Temporary password'
              type='password'
              autoComplete='current-password'
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              autoFocus
            />
            <UnderlineInput
              label='New password'
              type='password'
              autoComplete='new-password'
              value={next}
              onChange={(e) => setNext(e.target.value)}
              hint={`At least ${MIN} characters`}
            />
            <UnderlineInput
              label='Repeat new password'
              type='password'
              autoComplete='new-password'
              value={repeat}
              onChange={(e) => setRepeat(e.target.value)}
              error={error}
            />
            <PrimaryButton type='submit' loading={isLoading} disabled={!current || !next || !repeat}>
              Save &amp; continue
            </PrimaryButton>
          </form>
        </div>
      </div>
    </main>
  );
}
