'use client';

import { useMemo, useState } from 'react';
import { Pencil, Plus, UtensilsCrossed } from 'lucide-react';
import {
  errorMessage,
  useCreateMenuItemMutation,
  useDeleteMenuItemMutation,
  useUpdateMenuItemMutation,
  useVendorMenuQuery,
} from '@/services/api';
import type { MenuItem, MenuItemInput } from '@/lib/types';
import { formatPaise } from '@/lib/money';
import { cn } from '@/lib/cn';
import { VegMark } from '../../../components/student/MenuItemRow';
import MenuItemDialog from '../../../components/staff/MenuItemDialog';
import { EmptyState, IconButton, PrimaryButton, Skeleton, Switch } from '../../../components/ui';

export default function VendorMenu() {
  const { data: items, isLoading } = useVendorMenuQuery();
  const [create, createState] = useCreateMenuItemMutation();
  const [update, updateState] = useUpdateMenuItemMutation();
  const [remove] = useDeleteMenuItemMutation();
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [adding, setAdding] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);

  const groups = useMemo(() => {
    const m = new Map<string, MenuItem[]>();
    items?.forEach((i) => m.set(i.category, [...(m.get(i.category) ?? []), i]));
    return Array.from(m.entries());
  }, [items]);
  const categories = useMemo(() => groups.map(([c]) => c), [groups]);
  const soldOut = items?.filter((i) => !i.is_available).length ?? 0;

  const close = () => {
    setEditing(null);
    setAdding(false);
    setServerError(null);
  };

  async function save(v: MenuItemInput) {
    setServerError(null);
    try {
      if (editing) await update({ id: editing.id, ...v }).unwrap();
      else await create(v).unwrap();
      close();
    } catch (e) {
      setServerError(errorMessage(e, 'Couldn’t save'));
    }
  }

  async function toggle(i: MenuItem, is_available: boolean) {
    setToggling(i.id);
    await update({ id: i.id, is_available }).unwrap().catch(() => {});
    setToggling(null);
  }

  return (
    <>
      <div className='mb-5 flex flex-wrap items-end justify-between gap-3'>
        <div>
          <h1 className='text-h2 font-semibold text-white'>Menu</h1>
          <p className='text-meta text-pink/75'>
            {items?.length ?? 0} items{soldOut ? ` · ${soldOut} sold out` : ''} · changes show to students instantly
          </p>
        </div>
        <PrimaryButton onClick={() => setAdding(true)} fit>
          <Plus className='size-4' aria-hidden /> Add item
        </PrimaryButton>
      </div>

      {isLoading ? (
        <div className='space-y-3'>
          <Skeleton className='h-16' />
          <Skeleton className='h-16' />
          <Skeleton className='h-16' />
        </div>
      ) : !items?.length ? (
        <EmptyState
          icon={<UtensilsCrossed className='size-7' aria-hidden />}
          title='Your menu is empty'
          body='Add your first item — students will see it right away.'
          action={<PrimaryButton onClick={() => setAdding(true)}>Add item</PrimaryButton>}
        />
      ) : (
        <div className='grid gap-6 lg:grid-cols-2'>
          {groups.map(([cat, list]) => (
            <section key={cat} className='ring-hair rounded-2xl bg-burgundy px-4 py-2'>
              <h2 className='flex items-center justify-between py-2 text-caption font-medium uppercase tracking-[0.14em] text-pink/70'>
                {cat}
                <span className='tabular normal-case tracking-normal text-white/40'>{list.length}</span>
              </h2>
              <ul className='divide-y divide-white/[0.06]'>
                {list.map((i) => (
                  <li key={i.id} className={cn('flex items-center gap-2 py-2', !i.is_available && 'text-white/50')}>
                    <div className='min-w-0 flex-1'>
                      <div className='flex items-center gap-2'>
                        <VegMark veg={i.is_veg} />
                        <p className={cn('truncate text-body font-medium', i.is_available ? 'text-white' : 'text-white/55')}>
                          {i.name}
                        </p>
                      </div>
                      <p className='tabular text-meta text-pink/75'>
                        {formatPaise(i.price_paise)}
                        {!i.is_available && <span className='ml-2 text-danger'>Sold out</span>}
                      </p>
                    </div>
                    <Switch
                      checked={i.is_available}
                      disabled={toggling === i.id}
                      label={`${i.name} available`}
                      onChange={(v) => toggle(i, v)}
                    />
                    <IconButton label={`Edit ${i.name}`} onClick={() => setEditing(i)} className='text-pink'>
                      <Pencil className='size-4' aria-hidden />
                    </IconButton>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <MenuItemDialog
        open={adding || !!editing}
        item={editing}
        categories={categories}
        saving={createState.isLoading || updateState.isLoading}
        serverError={serverError}
        onClose={close}
        onSave={save}
        onDelete={
          editing
            ? async () => {
                await remove(editing.id).unwrap().catch(() => {});
                close();
              }
            : undefined
        }
      />
    </>
  );
}
