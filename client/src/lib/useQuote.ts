import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { api, useApi } from './api';
import type { Product, Quote } from './types';

/** Server-priced totals for the current cart. */
export function useQuote(coupon = '', region: 'valley' | 'outside' = 'valley') {
  const { cart } = useApp();
  const ids = [...new Set(cart.map((l) => l.product))].sort().join(',');
  const list = useApi<{ items: Product[] }>(ids ? `/products?limit=60&ids=${ids}` : null);
  const body = JSON.stringify({ items: cart, coupon, region });
  const [state, setState] = useState<{ body: string; quote?: Quote; error?: string }>({ body: '' });

  useEffect(() => {
    let live = true;
    api<Quote>('/quote', { method: 'POST', body: JSON.parse(body) })
      .then((quote) => live && setState({ body, quote }))
      .catch((e: Error) => live && setState({ body, error: e.message }));
    return () => { live = false; };
  }, [body]);

  const fresh = state.body === body;
  return {
    quote: fresh ? state.quote : undefined,
    error: fresh ? state.error : undefined,
    loading: !fresh || list.loading,
    products: new Map((list.data?.items ?? []).map((p) => [p._id, p])),
  };
}
