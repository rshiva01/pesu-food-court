'use client';

import { useEffect, useState } from 'react';
import { Minus, Plus, ShieldCheck } from 'lucide-react';
import {
  errorMessage,
  useUpdateShopMutation,
  useVendorMeQuery,
  useVendorStatsQuery,
} from '@/services/api';
import { formatPaise } from '@/lib/money';
import { Card, PrimaryButton, Switch, UnderlineInput } from '../../../components/ui';

export default function VendorSettings() {
  const { data: me } = useVendorMeQuery();
  const { data: stats } = useVendorStatsQuery(undefined, { pollingInterval: 10000 });
  const [updateShop, { isLoading }] = useUpdateShopMutation();
  const v = me!.vendor;

  const [prep, setPrep] = useState(v.prep_minutes ?? 10);
  const [tagline, setTagline] = useState(v.tagline ?? '');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setPrep(v.prep_minutes ?? 10);
    setTagline(v.tagline ?? '');
  }, [v.prep_minutes, v.tagline]);

  const dirty = prep !== (v.prep_minutes ?? 10) || tagline !== (v.tagline ?? '');

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await updateShop({ prep_minutes: prep, tagline }).unwrap();
      setMsg({ ok: true, text: 'Saved — students see the new details now.' });
    } catch (err) {
      setMsg({ ok: false, text: errorMessage(err, 'Couldn’t save') });
    }
  }

  const step =
    'inline-flex size-11 items-center justify-center rounded-full bg-purple text-white ring-1 ring-inset ring-white/10 hover:bg-white/10 active:scale-[0.94] disabled:opacity-40';

  return (
    <div className='grid gap-6 md:grid-cols-[1fr_20rem] md:items-start'>
      <div className='space-y-6'>
        <section aria-labelledby='today-h'>
          <h1 id='today-h' className='mb-3 text-h2 font-semibold text-white'>
            Today
          </h1>
          <Card className='grid grid-cols-2 gap-4 p-5 tab:grid-cols-3 md:grid-cols-3'>
            <div className='col-span-2 tab:col-span-1 md:col-span-1'>
              <p className='text-caption uppercase tracking-[0.14em] text-pink/70'>Collected</p>
              <p className='tabular mt-1 text-h1 font-semibold text-pure-white'>
                {stats ? formatPaise(stats.revenue_today_paise) : '—'}
              </p>
            </div>
            <div>
              <p className='text-caption uppercase tracking-[0.14em] text-pink/70'>Orders</p>
              <p className='tabular mt-1 text-h2 font-semibold text-white'>{stats?.orders_today ?? '—'}</p>
            </div>
            <div>
              <p className='text-caption uppercase tracking-[0.14em] text-pink/70'>Open now</p>
              <p className='tabular mt-1 text-h2 font-semibold text-white'>{stats?.open_orders ?? '—'}</p>
            </div>
          </Card>
        </section>

        <section aria-labelledby='shop-h'>
          <h2 id='shop-h' className='mb-3 text-h3 font-semibold text-white'>
            Counter
          </h2>
          <Card className='p-5'>
            <div className='flex items-center justify-between gap-4'>
              <div>
                <p className='text-body font-medium text-white'>Taking orders</p>
                <p className='text-meta text-pink/75'>
                  Turn off when you’re closing or swamped. Existing orders stay in your queue.
                </p>
              </div>
              <Switch
                checked={v.is_open}
                tone='ready'
                label='Taking orders'
                onChange={(is_open) => updateShop({ is_open })}
              />
            </div>

            <form onSubmit={save} className='mt-6 space-y-6 border-t border-white/[0.06] pt-6' noValidate>
              <div>
                <p id='prep-l' className='text-meta text-white'>
                  Usual prep time
                </p>
                <p className='text-caption text-pink/70'>Shown to students before they order.</p>
                <div className='mt-3 flex items-center gap-3' role='group' aria-labelledby='prep-l'>
                  <button type='button' className={step} onClick={() => setPrep((p) => Math.max(1, p - 1))} disabled={prep <= 1} aria-label='Less time'>
                    <Minus className='size-4' aria-hidden />
                  </button>
                  <span className='tabular min-w-20 text-center text-h2 font-semibold text-white' aria-live='polite'>
                    {prep} <span className='text-meta font-normal text-pink/80'>min</span>
                  </span>
                  <button type='button' className={step} onClick={() => setPrep((p) => Math.min(90, p + 1))} disabled={prep >= 90} aria-label='More time'>
                    <Plus className='size-4' aria-hidden />
                  </button>
                </div>
              </div>
              <UnderlineInput
                label='Tagline'
                maxLength={60}
                placeholder='e.g. Dosas, idli, filter coffee'
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                hint={`${tagline.length}/60 · shown under your name`}
              />
              {msg && (
                <p role='status' className={msg.ok ? 'text-meta text-ready' : 'text-meta text-danger'}>
                  {msg.text}
                </p>
              )}
              <PrimaryButton type='submit' disabled={!dirty} loading={isLoading} className='md:w-auto'>
                Save changes
              </PrimaryButton>
            </form>
          </Card>
        </section>
      </div>

      <aside aria-labelledby='acct-h'>
        <h2 id='acct-h' className='mb-3 text-h3 font-semibold text-white'>
          Account
        </h2>
        <Card className='space-y-4 p-5'>
          <div>
            <p className='text-caption uppercase tracking-[0.14em] text-pink/70'>Signed in as</p>
            <p className='mt-0.5 text-body font-medium text-white'>@{me!.user.username}</p>
            <p className='text-meta text-pink/75'>{me!.user.name}</p>
          </div>
          <p className='flex items-center gap-2 text-meta text-ready'>
            <ShieldCheck className='size-4' aria-hidden /> Two-factor sign-in is on
          </p>
          <p className='text-caption text-white/55'>
            Lost your phone or password? Ask the food court admin to reset your account.
          </p>
        </Card>
      </aside>
    </div>
  );
}
