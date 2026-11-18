import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { api } from '@/services/api';
import cart, { type CartState } from './cartSlice';

// v2 = multi-vendor groups; old v1 carts are simply dropped.
export const CART_KEY = 'pfc:cart:v2';

export const makeStore = () => {
  const store = configureStore({
    reducer: { cart, [api.reducerPath]: api.reducer },
    middleware: (gDM) => gDM().concat(api.middleware),
  });
  // Persist cart only (never auth) — localStorage is readable by any script.
  // Starts after hydrate so the empty initial cart can't clobber the saved one.
  let last: CartState | null = null;
  store.subscribe(() => {
    const c = store.getState().cart;
    if (!c.hydrated || c === last) return;
    last = c;
    try {
      const { hydrated: _h, ...rest } = c;
      localStorage.setItem(CART_KEY, JSON.stringify(rest));
    } catch {}
  });
  return store;
};

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

export function readPersistedCart(): CartState | null {
  try {
    localStorage.removeItem('pfc:cart:v1');
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as CartState;
    return Array.isArray(c?.groups) ? c : null;
  } catch {
    return null;
  }
}
