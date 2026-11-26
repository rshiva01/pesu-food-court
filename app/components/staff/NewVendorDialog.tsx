'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, KeyRound, TriangleAlert } from 'lucide-react';
import { errorMessage, useCreateVendorMutation } from '@/services/api';
import type { NewVendorResult } from '@/lib/types';
import { Dialog, PrimaryButton, UnderlineInput } from '../ui';

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

function CopyRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className='rounded-xl bg-purple px-4 py-3'>
      <p className='text-caption uppercase tracking-[0.14em] text-pink/70'>{label}</p>
      <div className='mt-1 flex items-center justify-between gap-3'>
        <p className={mono ? 'tabular break-all font-mono text-body text-pure-white' : 'text-body text-pure-white'}>{value}</p>
        <button
          type='button'
          onClick={async () => {
            await navigator.clipboard.writeText(value.replace(/\s/g, '')).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          aria-label={`Copy ${label}`}
          className='inline-flex size-11 shrink-0 items-center justify-center rounded-full text-pink hover:bg-white/10 hover:text-white'
        >
          {copied ? <Check className='size-4 text-ready' aria-hidden /> : <Copy className='size-4' aria-hidden />}
        </button>
      </div>
    </div>
  );
}

// One-time login details (new vendor or "Reset login").
export function CredentialsView({
  result,
  onDone,
  note,
}: {
  result: NewVendorResult;
  onDone: () => void;
  note?: string;
}) {
  return (
    <div className='space-y-3'>
      <CopyRow label='Username' value={result.vendor.username} />
      <CopyRow label='Temporary password' value={result.temp_password} mono />
      <CopyRow label='Authenticator key' value={result.totp_secret.replace(/(.{4})/g, '$1 ').trim()} mono />
      <p className='flex gap-2 rounded-xl bg-danger/10 px-4 py-3 text-meta text-danger'>
        <TriangleAlert className='mt-0.5 size-4 shrink-0' aria-hidden />
        <span>
          The vendor adds the key to Google Authenticator (“Enter a setup key”), then sets a new
          password on first sign-in.{note ? ` ${note}` : ''}
        </span>
      </p>
      <PrimaryButton onClick={onDone}>Done</PrimaryButton>
    </div>
  );
}

export default function NewVendorDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [create, { isLoading }] = useCreateVendorMutation();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [prefix, setPrefix] = useState('');
  const [prefixTouched, setPrefixTouched] = useState(false);
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NewVendorResult | null>(null);

  useEffect(() => {
    if (!open) return;
    setName('');
    setSlug('');
    setSlugTouched(false);
    setPrefix('');
    setPrefixTouched(false);
    setUsername('');
    setError(null);
    setResult(null);
  }, [open]);

  function onName(v: string) {
    setName(v);
    if (!slugTouched) setSlug(slugify(v));
    if (!prefixTouched) setPrefix(v.replace(/[^a-z]/gi, '').slice(0, 3).toUpperCase());
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      setResult(await create({ name, slug, token_prefix: prefix, username }).unwrap());
    } catch (err) {
      setError(errorMessage(err, 'Couldn’t create vendor'));
    }
  }

  if (result)
    return (
      <Dialog
        open={open}
        onClose={onClose}
        title={`${result.vendor.name} is set up`}
        description='Give these to the vendor in person. They are shown only once.'
      >
        <CredentialsView result={result} onDone={onClose} note='The counter starts closed.' />
      </Dialog>
    );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title='New vendor'
      description='Creates the counter and its staff login with two-factor sign-in.'
    >
      <form onSubmit={submit} className='space-y-5' noValidate>
        <UnderlineInput label='Counter name' maxLength={40} value={name} onChange={(e) => onName(e.target.value)} autoFocus />
        <div className='grid grid-cols-[1fr_6rem] gap-4'>
          <UnderlineInput
            label='Link'
            prefix='/v/'
            maxLength={40}
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(slugify(e.target.value));
            }}
          />
          <UnderlineInput
            label='Token'
            maxLength={3}
            value={prefix}
            onChange={(e) => {
              setPrefixTouched(true);
              setPrefix(e.target.value.replace(/[^a-z]/gi, '').toUpperCase().slice(0, 3));
            }}
            hint={`${prefix || 'ABC'}-001`}
          />
        </div>
        <UnderlineInput
          label='Staff username'
          prefix='@'
          maxLength={20}
          autoCapitalize='none'
          spellCheck={false}
          value={username}
          onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
          error={error}
        />
        <PrimaryButton type='submit' loading={isLoading} disabled={!name || !slug || prefix.length !== 3 || username.length < 3}>
          <KeyRound className='size-4' aria-hidden /> Create &amp; generate login
        </PrimaryButton>
      </form>
    </Dialog>
  );
}
