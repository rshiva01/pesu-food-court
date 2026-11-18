'use client';

import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { MenuItem, MenuItemInput } from '@/lib/types';
import { cn } from '@/lib/cn';
import { Dialog, PrimaryButton, Switch, UnderlineInput } from '../ui';

type Errors = Partial<Record<'name' | 'price' | 'category' | 'description', string>>;

export default function MenuItemDialog({
  open,
  item,
  categories,
  saving,
  serverError,
  onClose,
  onSave,
  onDelete,
}: {
  open: boolean;
  item: MenuItem | null; // null = new
  categories: string[];
  saving: boolean;
  serverError: string | null;
  onClose: () => void;
  onSave: (v: MenuItemInput) => void;
  onDelete?: () => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [veg, setVeg] = useState(true);
  const [available, setAvailable] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(item?.name ?? '');
    setDescription(item?.description ?? '');
    setPrice(item ? String(item.price_paise / 100) : '');
    setCategory(item?.category ?? categories[0] ?? '');
    setVeg(item?.is_veg ?? true);
    setAvailable(item?.is_available ?? true);
    setErrors({});
    setConfirmDelete(false);
  }, [open, item, categories]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const err: Errors = {};
    const rupees = Number(price);
    if (name.trim().length < 2) err.name = 'At least 2 characters';
    if (!/^\d+(\.\d{1,2})?$/.test(price) || rupees < 1 || rupees > 5000) err.price = 'Between ₹1 and ₹5000';
    if (category.trim().length < 2) err.category = 'Pick or type a category';
    if (description.length > 140) err.description = 'Keep it under 140 characters';
    setErrors(err);
    if (Object.keys(err).length) return;
    onSave({
      name: name.trim(),
      description: description.trim() || undefined,
      price_paise: Math.round(rupees * 100),
      category: category.trim(),
      is_veg: veg,
      is_available: available,
    });
  }

  return (
    <Dialog open={open} onClose={onClose} title={item ? 'Edit item' : 'Add item'}>
      <form onSubmit={submit} className='space-y-5' noValidate>
        <UnderlineInput label='Name' maxLength={60} value={name} onChange={(e) => setName(e.target.value)} error={errors.name} autoFocus />
        <UnderlineInput
          label='Short description (optional)'
          maxLength={140}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          error={errors.description}
          hint={`${description.length}/140`}
        />
        <div className='grid grid-cols-2 gap-4'>
          <UnderlineInput
            label='Price'
            prefix='₹'
            inputMode='decimal'
            value={price}
            onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ''))}
            error={errors.price}
          />
          <div>
            <UnderlineInput
              label='Category'
              list='menu-categories'
              maxLength={30}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              error={errors.category}
            />
            <datalist id='menu-categories'>
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
        </div>

        <fieldset>
          <legend className='mb-2 text-meta text-white'>Type</legend>
          <div className='grid grid-cols-2 gap-2'>
            {[
              { v: true, label: 'Veg' },
              { v: false, label: 'Non-veg' },
            ].map((o) => (
              <label
                key={o.label}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full text-meta font-medium ring-1 ring-inset transition-colors',
                  veg === o.v ? 'bg-white/10 text-white ring-pink' : 'text-pink/80 ring-white/10',
                )}
              >
                <input type='radio' name='veg' className='sr-only' checked={veg === o.v} onChange={() => setVeg(o.v)} />
                <span className={cn('size-2 rounded-full', o.v ? 'bg-ready' : 'bg-danger')} aria-hidden />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className='flex items-center justify-between rounded-xl bg-purple/60 px-4 py-1'>
          <span className='text-meta text-white'>Available to order</span>
          <Switch checked={available} onChange={setAvailable} label='Available to order' />
        </div>

        {serverError && (
          <p role='alert' className='rounded-xl bg-danger/10 px-4 py-3 text-meta text-danger'>
            {serverError}
          </p>
        )}

        <PrimaryButton type='submit' loading={saving}>
          {item ? 'Save changes' : 'Add to menu'}
        </PrimaryButton>

        {item && onDelete && (
          <button
            type='button'
            onClick={() => (confirmDelete ? onDelete() : setConfirmDelete(true))}
            className={cn(
              'flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-meta font-medium transition-colors',
              confirmDelete ? 'bg-danger/15 text-danger' : 'text-pink/70 hover:text-white',
            )}
          >
            <Trash2 className='size-4' aria-hidden />
            {confirmDelete ? 'Tap again to delete permanently' : 'Delete item'}
          </button>
        )}
      </form>
    </Dialog>
  );
}
