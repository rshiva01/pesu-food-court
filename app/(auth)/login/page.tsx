'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { MessageSquareText, Pencil } from 'lucide-react';
import { OtpInput, PrimaryButton, UnderlineInput } from '../../components/ui';
import {
  errorMessage,
  useRequestOtpMutation,
  useVerifyOtpMutation,
} from '@/services/api';
import { maskPhone, normalizeIndianMobile, toTenDigits } from '@/lib/phone';

const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === '1';

function safeNext(raw: string | null) {
  // only same-site relative paths — no open redirect
  return raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/home';
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [rawPhone, setRawPhone] = useState('');
  const [phone, setPhone] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [shake, setShake] = useState(0);
  const otpRef = useRef<HTMLInputElement>(null);

  const [requestOtp, reqState] = useRequestOtpMutation();
  const [verifyOtp, verState] = useVerifyOtpMutation();

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    if (step === 'otp') otpRef.current?.focus();
  }, [step]);

  async function sendOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    const p = normalizeIndianMobile(rawPhone);
    if (!p) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }
    try {
      const r = await requestOtp({ phone: p }).unwrap();
      setPhone(p);
      setStep('otp');
      setCode('');
      setCooldown(r.resend_after ?? 30);
    } catch (err) {
      setError(errorMessage(err, 'Could not send OTP. Try again shortly.'));
    }
  }

  async function verify(e?: React.FormEvent, value = code) {
    e?.preventDefault();
    if (verState.isLoading) return;
    setError(null);
    if (!/^\d{6}$/.test(value)) {
      setError('Enter the 6-digit code');
      setShake((n) => n + 1);
      return;
    }
    try {
      await verifyOtp({ phone: phone!, code: value, remember }).unwrap();
      router.replace(safeNext(params.get('next')));
    } catch (err) {
      setError(errorMessage(err, 'That code didn’t work'));
      setShake((n) => n + 1);
      setCode('');
      otpRef.current?.focus();
    }
  }

  // Auto-submit once all 6 digits are in (typed, pasted or SMS-autofilled).
  function onCode(v: string) {
    setCode(v);
    if (error) setError(null);
    if (v.length === 6) void verify(undefined, v);
  }

  const mmss = `${Math.floor(cooldown / 60)}:${String(cooldown % 60).padStart(2, '0')}`;

  return (
    <div className='space-y-6 rounded-2xl bg-purple/80 px-5 py-8 backdrop-blur-sm md:px-8 md:py-10'>
      {step === 'phone' ? (
        <>
          <div>
            <h1 className='text-h1 font-semibold text-white'>Sign In</h1>
            <p className='mt-1 text-meta text-white/80'>
              New here? Just enter your number — we’ll create your account.
            </p>
          </div>
          <form onSubmit={sendOtp} className='space-y-6' noValidate>
            <UnderlineInput
              label='Mobile Number'
              type='tel'
              inputMode='numeric'
              autoComplete='tel-national'
              placeholder='Enter mobile number'
              prefix='+91'
              pattern='[0-9]{10}'
              value={rawPhone}
              onChange={(e) => setRawPhone(toTenDigits(e.target.value))}
              error={error}
              autoFocus
            />
            <label className='flex min-h-11 cursor-pointer items-center gap-3 text-meta text-pure-white'>
              <input
                type='checkbox'
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className='size-5 rounded border-pink bg-transparent text-dark-pink focus:ring-pink focus:ring-offset-purple'
              />
              Remember me
            </label>
            <PrimaryButton type='submit' loading={reqState.isLoading}>
              Send OTP
            </PrimaryButton>
          </form>
        </>
      ) : (
        <>
          <div>
            <span className='mb-4 flex size-12 items-center justify-center rounded-2xl bg-dark-pink/20 text-pink'>
              <MessageSquareText className='size-6' aria-hidden />
            </span>
            <h1 className='text-h1 font-semibold text-white'>Enter the code</h1>
            <p className='mt-2 flex flex-wrap items-center gap-2 text-meta text-white/80'>
              Sent by SMS to
              <button
                type='button'
                onClick={() => {
                  setStep('phone');
                  setError(null);
                  setCode('');
                }}
                aria-label={`Change number ${maskPhone(phone!)}`}
                className='inline-flex min-h-9 items-center gap-1.5 rounded-full bg-burgundy px-3 font-medium text-white ring-1 ring-inset ring-white/10 hover:ring-pink/50'
              >
                <span className='tabular'>{maskPhone(phone!)}</span>
                <Pencil className='size-3.5 text-pink' aria-hidden />
              </button>
            </p>
          </div>
          <form onSubmit={verify} className='space-y-6' noValidate>
            <OtpInput
              ref={otpRef}
              value={code}
              onChange={onCode}
              error={error}
              shakeKey={shake}
              hint={USE_MOCKS ? 'Dev mode: use 123456' : undefined}
            />
            <PrimaryButton type='submit' loading={verState.isLoading}>
              Verify &amp; continue
            </PrimaryButton>
            <p className='text-center text-meta text-white/70'>
              {cooldown > 0 ? (
                <>
                  Resend code in{' '}
                  <span className='tabular text-white'>{mmss}</span>
                </>
              ) : (
                <>
                  Didn’t get it?{' '}
                  <button
                    type='button'
                    onClick={() => sendOtp()}
                    className='min-h-11 font-medium text-pink underline-offset-4 hover:underline'
                  >
                    Resend code
                  </button>
                </>
              )}
            </p>
          </form>
        </>
      )}
    </div>
  );
}

export default function Login() {
  return (
    <main className='min-h-dvh bg-purple bg-cover bg-center sm:bg-login-page-background'>
      <header className='px-4 pt-4 md:px-8'>
        <Image
          src='/images/pesuFCLogo.png'
          alt='PESU Food Court'
          width={107}
          height={80}
          priority
          className='h-12 w-auto md:h-16'
        />
      </header>
      <div className='mx-auto flex max-w-6xl flex-col px-4 pb-10 pt-8 md:flex-row md:items-center md:justify-evenly md:gap-10 md:px-8 md:pt-6 tab:max-w-md'>
        <div className='w-full md:max-w-sm'>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
        <div className='ring-hair rounded-2xl bg-burgundy p-8 sm:hidden md:max-w-lg'>
          <Image
            src='/images/foodImage.png'
            alt=''
            width={791}
            height={593}
            className='mx-auto h-auto max-h-[52vh] w-auto'
            priority
          />
          <div className='pt-8 text-white'>
            <p className='text-h2 font-semibold'>Sign into PESU Food Court</p>
            <p className='mt-1 text-body text-white/80'>Ordering made easy.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
