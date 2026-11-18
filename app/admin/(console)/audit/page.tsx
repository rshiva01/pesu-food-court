'use client';

import { useMemo, useState } from 'react';
import { ScrollText, Search } from 'lucide-react';
import { useAuditQuery } from '@/services/api';
import { cn } from '@/lib/cn';
import { EmptyState, Skeleton } from '../../../components/ui';

const tone = (action: string) =>
  /refund|cancel|disable|delete|bad_code/.test(action)
    ? 'text-danger'
    : /create|enable|collected|mark_paid/.test(action)
      ? 'text-ready'
      : 'text-pink';

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', second: '2-digit' });

export default function AuditLog() {
  const { data, isLoading } = useAuditQuery(undefined, { pollingInterval: 10000 });
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return data ?? [];
    return (data ?? []).filter((e) =>
      [e.actor, e.action, e.entity, e.detail].some((x) => x?.toLowerCase().includes(s)),
    );
  }, [data, q]);

  return (
    <>
      <div className='mb-5 flex flex-wrap items-end justify-between gap-4'>
        <div>
          <h1 className='text-h2 font-semibold text-white'>Audit log</h1>
          <p className='text-meta text-pink/75'>Every vendor and admin action. Read-only.</p>
        </div>
        <label className='relative w-full md:w-72'>
          <span className='sr-only'>Filter log</span>
          <Search className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-pink' aria-hidden />
          <input
            type='search'
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder='Filter by user, action, token…'
            className='min-h-11 w-full rounded-xl border-0 bg-burgundy py-2 pl-9 pr-3 text-meta text-white ring-1 ring-inset ring-white/10 placeholder:text-pink/50 focus:ring-2 focus:ring-pink'
          />
        </label>
      </div>

      {isLoading ? (
        <Skeleton className='h-64' />
      ) : !list.length ? (
        <EmptyState icon={<ScrollText className='size-7' aria-hidden />} title='Nothing logged' />
      ) : (
        <ol className='ring-hair divide-y divide-white/[0.06] rounded-2xl bg-burgundy'>
          {list.map((e) => (
            <li key={e.id} className='grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 px-4 py-3 md:grid-cols-[10rem_8rem_12rem_1fr]'>
              <time dateTime={e.at} className='tabular text-caption text-pink/60 md:order-none md:text-meta'>
                {fmt(e.at)}
              </time>
              <span className='text-right text-meta text-white md:text-left'>@{e.actor}</span>
              <span className={cn('font-mono text-meta', tone(e.action))}>{e.action}</span>
              <span className='col-span-2 min-w-0 text-meta text-white/85 md:col-span-1'>
                {e.entity}
                {e.detail && <span className='ml-2 text-pink/60'>{e.detail}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
