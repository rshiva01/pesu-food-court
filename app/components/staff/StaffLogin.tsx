'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { PrimaryButton, UnderlineInput } from '../ui';
import { errorMessage, useStaffLoginMutation } from '@/services/api';

const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === '1';

// Vendor/admin sign-in: username + password + authenticator code in one step.
export default function StaffLogin({ role }: { role: 'vendor' | 'admin' }) {
  const router = useRouter();
  const [login, { isLoading }] = useStaffLoginMutation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [totp, setTotp] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!username || !password || !/^\d{6}$/.test(totp)) {
      setError('Fill in all three fields');
      return;
    }
    try {
      const u = await login({ username, password, totp }).unwrap();
      if (u.role !== role) {
        setError(`This is a ${u.role} account — use the ${u.role} login`);
        return;
      }
      if (u.must_change_password) router.replace(`/${role}/password`);
      else router.replace(role === 'vendor' ? '/vendor' : '/admin/vendors');
    } catch (err) {
      setError(errorMessage(err, 'Couldn’t sign in'));
      setTotp('');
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
            <ShieldCheck className='size-3.5' aria-hidden />
            {role === 'vendor' ? 'Vendor console' : 'Admin'}
          </p>
          <h1 className='mt-3 text-h1 font-semibold text-white'>Sign In</h1>
          <p className='mt-1 text-meta text-white/80'>
            {role === 'vendor'
              ? 'Use the account the food court admin gave you.'
              : 'Restricted. All actions are logged.'}
          </p>
          <form onSubmit={submit} className='mt-6 space-y-5' noValidate>
            <UnderlineInput
              label='Username'
              autoComplete='username'
              autoCapitalize='none'
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
            />
            <UnderlineInput
              label='Password'
              type='password'
              autoComplete='current-password'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <UnderlineInput
              label='Authenticator code'
              inputMode='numeric'
              autoComplete='one-time-code'
              maxLength={6}
              placeholder='6 digits'
              className='[&_input:not(:placeholder-shown)]:tracking-[0.4em]'
              value={totp}
              onChange={(e) => setTotp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              error={error}
              hint={
                USE_MOCKS
                  ? role === 'vendor'
                    ? 'Dev: dosa / dosa1234 / 123456'
                    : 'Dev: admin / admin1234 / 123456'
                  : 'From Google Authenticator or similar'
              }
            />
            <PrimaryButton type='submit' loading={isLoading}>
              Sign in
            </PrimaryButton>
          </form>
          {USE_MOCKS && (
            <button
              type='button'
              onClick={async () => {
                const { resetDb } = await import('@/mocks/db');
                resetDb();
                location.reload();
              }}
              className='mt-4 min-h-11 w-full rounded-full text-caption text-pink/60 hover:text-white'
            >
              Dev: reset demo data
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
