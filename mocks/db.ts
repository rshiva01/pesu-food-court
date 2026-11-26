// Mock persistence: one JSON blob in localStorage, shared by every tab on
// this origin — so a vendor tab and a student tab see the same orders.
import type { AuditEntry, MenuItem, Order, Vendor } from '@/lib/types';
import { menus, tokenPrefix, vendors } from './fixtures';
import { uuid } from '@/lib/uuid';

export type DbVendor = Vendor & { token_prefix: string; is_active: boolean };
export type DbOrder = Order & { student_phone: string };
export type DbStaff = {
  id: string;
  username: string;
  password: string;
  name: string;
  role: 'vendor' | 'admin';
  vendor_id?: string;
  is_active: boolean;
  must_change_password?: boolean; // set by admin create / reset login
};

export type DB = {
  v: 4;
  vendors: DbVendor[];
  menus: Record<string, MenuItem[]>;
  orders: DbOrder[];
  staff: DbStaff[];
  audit: AuditEntry[];
};

const KEY = 'mock:db:v4';
export const MOCK_TOTP = '123456';
export const MOCK_OTP = '123456';

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

function seedOrders(): DbOrder[] {
  const d = vendors[0];
  const m = menus[d.id];
  const mk = (
    n: number,
    status: Order['status'],
    min: number,
    lines: [number, number][],
    mode: Order['payment_mode'] = 'counter',
    phone = '+919900011' + String(100 + n),
  ): DbOrder => {
    const items = lines.map(([i, qty]) => ({
      menu_item_id: m[i].id,
      name: m[i].name,
      unit_price_paise: m[i].price_paise,
      qty,
    }));
    return {
      id: `seed-${n}`,
      vendor: { id: d.id, slug: d.slug, name: d.name },
      token_no: `DOS-${String(n).padStart(3, '0')}`,
      group_id: null,
      status,
      payment_mode: mode,
      payment_status:
        status === 'awaiting_payment' ? 'unpaid' : 'paid',
      total_paise: items.reduce((s, l) => s + l.qty * l.unit_price_paise, 0),
      items,
      created_at: ago(min),
      ready_at: status === 'ready' || status === 'collected' ? ago(min - 6) : null,
      student_phone: phone,
    };
  };
  return [
    mk(7, 'awaiting_payment', 1, [[0, 2], [5, 2]]),
    mk(6, 'confirmed', 2, [[3, 1]], 'online'),
    mk(5, 'preparing', 5, [[0, 1], [2, 1], [6, 1]]),
    mk(4, 'preparing', 7, [[1, 3]]),
    mk(3, 'ready', 11, [[3, 2], [5, 2]], 'online'),
    mk(2, 'collected', 25, [[0, 1]]),
    mk(1, 'collected', 32, [[2, 1], [5, 1]]),
  ];
}

function seed(): DB {
  return {
    v: 4,
    vendors: vendors.map((v) => ({
      ...v,
      token_prefix: tokenPrefix[v.id],
      is_active: true,
    })),
    menus: structuredClone(menus),
    orders: seedOrders(),
    staff: [
      { id: 's-admin', username: 'admin', password: 'admin1234', name: 'Food court admin', role: 'admin', is_active: true },
      { id: 's-dosa', username: 'dosa', password: 'dosa1234', name: 'Dosa Corner staff', role: 'vendor', vendor_id: 'v-dosa', is_active: true },
      { id: 's-pizza', username: 'slice', password: 'slice1234', name: 'Slice House staff', role: 'vendor', vendor_id: 'v-pizza', is_active: true },
      { id: 's-chaat', username: 'chaat', password: 'chaat1234', name: 'Chaat Street staff', role: 'vendor', vendor_id: 'v-chaat', is_active: true },
      { id: 's-juice', username: 'juice', password: 'juice1234', name: 'Juice Bar staff', role: 'vendor', vendor_id: 'v-juice', is_active: true },
    ],
    audit: [
      { id: 'a0', at: ago(60 * 24), actor: 'admin', action: 'vendor.create', entity: 'Juice Bar' },
    ],
  };
}

export function readDb(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const db = JSON.parse(raw) as DB;
      if (db.v === 4) return db;
    }
  } catch {}
  const db = seed();
  writeDb(db);
  return db;
}

export function writeDb(db: DB) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {}
}

export function resetDb() {
  localStorage.removeItem(KEY);
  ['student', 'vendor', 'admin'].forEach((r) =>
    localStorage.removeItem(`mock:session:${r}`),
  );
}

// One session per role so student/vendor/admin tabs can coexist in a demo.
type Role = 'student' | 'vendor' | 'admin';
export const getSession = (r: Role) => localStorage.getItem(`mock:session:${r}`);
export const setSession = (r: Role, id: string) =>
  localStorage.setItem(`mock:session:${r}`, id);
export const clearSession = (r: Role) =>
  localStorage.removeItem(`mock:session:${r}`);

export const uid = () => uuid();
export const isToday = (iso: string) =>
  new Date(iso).toDateString() === new Date().toDateString();
