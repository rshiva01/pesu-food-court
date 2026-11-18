'use client';

import { useEffect, useRef } from 'react';
import { Provider } from 'react-redux';
import { makeStore, readPersistedCart, type AppStore } from '@/store';
import { cartActions } from '@/store/cartSlice';

export default function Providers({ children }: { children: React.ReactNode }) {
  const storeRef = useRef<AppStore>();
  if (!storeRef.current) storeRef.current = makeStore();

  useEffect(() => {
    // hydrate after mount to avoid SSR mismatch
    storeRef.current!.dispatch(cartActions.hydrate(readPersistedCart()));
  }, []);

  return <Provider store={storeRef.current}>{children}</Provider>;
}
