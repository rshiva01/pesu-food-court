import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { MAX_CART_VENDORS, type MenuItem, type Vendor } from '@/lib/types';

// Cart holds display snapshots only; server recomputes prices on order.
export type CartLine = {
  id: string;
  name: string;
  price_paise: number;
  qty: number;
};

export type CartVendor = Pick<Vendor, 'id' | 'slug' | 'name'>;

// One group per vendor; checkout creates one order (and token) per group.
export type CartGroup = { vendor: CartVendor; lines: CartLine[] };

export type CartState = {
  groups: CartGroup[];
  hydrated?: boolean;
};

export const MAX_QTY = 20;
const initialState: CartState = { groups: [] };

const dropEmpty = (s: CartState) => {
  s.groups = s.groups.filter((g) => g.lines.length > 0);
};

const cart = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    hydrate: (_s, a: PayloadAction<CartState | null>) => ({
      ...(a.payload ?? initialState),
      hydrated: true,
    }),
    // UI checks canAddVendor() first; at the cap this is a no-op.
    add: (s, a: PayloadAction<{ vendor: CartVendor; item: Pick<MenuItem, 'id' | 'name' | 'price_paise'> }>) => {
      const { vendor, item } = a.payload;
      let g = s.groups.find((x) => x.vendor.id === vendor.id);
      if (!g) {
        if (s.groups.length >= MAX_CART_VENDORS) return;
        g = { vendor, lines: [] };
        s.groups.push(g);
      }
      const line = g.lines.find((l) => l.id === item.id);
      if (line) line.qty = Math.min(MAX_QTY, line.qty + 1);
      else g.lines.push({ id: item.id, name: item.name, price_paise: item.price_paise, qty: 1 });
    },
    decrement: (s, a: PayloadAction<{ vendorId: string; itemId: string }>) => {
      const g = s.groups.find((x) => x.vendor.id === a.payload.vendorId);
      const line = g?.lines.find((l) => l.id === a.payload.itemId);
      if (!g || !line) return;
      line.qty -= 1;
      if (line.qty <= 0) g.lines = g.lines.filter((l) => l !== line);
      dropEmpty(s);
    },
    removeVendor: (s, a: PayloadAction<string>) => {
      s.groups = s.groups.filter((g) => g.vendor.id !== a.payload);
    },
    clear: () => ({ ...initialState, hydrated: true }),
  },
});

export const cartActions = cart.actions;
export default cart.reducer;

export const groupCount = (g: CartGroup) => g.lines.reduce((n, l) => n + l.qty, 0);
export const groupTotal = (g: CartGroup) => g.lines.reduce((n, l) => n + l.qty * l.price_paise, 0);
export const cartCount = (s: CartState) => s.groups.reduce((n, g) => n + groupCount(g), 0);
export const cartTotal = (s: CartState) => s.groups.reduce((n, g) => n + groupTotal(g), 0);
export const groupOf = (s: CartState, vendorId: string) => s.groups.find((g) => g.vendor.id === vendorId);
export const canAddVendor = (s: CartState, vendorId: string) =>
  !!groupOf(s, vendorId) || s.groups.length < MAX_CART_VENDORS;
