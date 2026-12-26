import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { api, getToken, setToken, store, useApi } from '../lib/api';
import type { CartLine, Meta, Product, User } from '../lib/types';

interface App {
  meta?: Meta;
  reloadMeta: () => void;
  user: User | null;
  authReady: boolean;
  login: (path: 'login' | 'register', body: object) => Promise<void>;
  logout: () => void;
  setUser: (u: User) => void;
  cart: CartLine[];
  count: number;
  addToCart: (line: CartLine) => void;
  setQuantity: (index: number, quantity: number) => void;
  removeLine: (index: number) => void;
  clearCart: () => void;
  wishlist: string[];
  toggleWish: (id: string) => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  quickView: Product | null;
  setQuickView: (p: Product | null) => void;
  toast: (message: string) => void;
}

const Ctx = createContext<App>(null!);
export const useApp = () => useContext(Ctx);

const key = (l: CartLine) => [l.product, l.size, l.playerName, l.playerNumber, l.patch].join('|');
const merge = (a: CartLine[], b: CartLine[]) => {
  const map = new Map(a.map((l) => [key(l), l]));
  for (const l of b) {
    const prev = map.get(key(l));
    map.set(key(l), prev ? { ...l, quantity: Math.min(10, Math.max(prev.quantity, l.quantity)) } : l);
  }
  return [...map.values()].slice(0, 30);
};

export function AppProvider({ children }: { children: ReactNode }) {
  const meta = useApi<Meta>('/meta');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!getToken());
  const [cart, setCart] = useState<CartLine[]>(() => store.get('jt_cart', []));
  const [wishlist, setWishlist] = useState<string[]>(() => store.get('jt_wish', []));
  const [cartOpen, setCartOpen] = useState(false);
  const [quickView, setQuickView] = useState<Product | null>(null);
  const [message, setMessage] = useState('');
  const synced = useRef(false);
  const timer = useRef<number>(undefined);

  const toast = useCallback((m: string) => {
    setMessage(m);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(''), 2800);
  }, []);

  /** Combines the guest cart and wishlist with the ones saved to the account. */
  const adopt = useCallback(async (u: User) => {
    const [saved, wished] = await Promise.all([api<CartLine[]>('/cart'), api<string[]>('/wishlist')]);
    setCart((c) => merge(saved, c));
    setWishlist((w) => [...new Set([...wished, ...w])].slice(0, 100));
    synced.current = true;
    setUser(u);
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    api<User>('/auth/me').then(adopt)
      .catch((e) => { if (e.status === 401) setToken(''); })
      .finally(() => setAuthReady(true));
  }, [adopt]);

  useEffect(() => {
    store.set('jt_cart', cart);
    if (synced.current) api('/cart', { method: 'PUT', body: { items: cart } }).catch(() => {});
  }, [cart, user]);
  useEffect(() => {
    store.set('jt_wish', wishlist);
    if (synced.current) api('/wishlist', { method: 'PUT', body: { products: wishlist } }).catch(() => {});
  }, [wishlist, user]);

  const login: App['login'] = async (path, body) => {
    const res = await api<{ token: string; user: User }>(`/auth/${path}`, { method: 'POST', body });
    setToken(res.token);
    await adopt(res.user);
  };

  const logout = () => {
    synced.current = false;
    setToken('');
    setUser(null);
    setCart([]);
    setWishlist([]);
    toast('Signed out');
  };

  const value: App = {
    meta: meta.data, reloadMeta: meta.reload, user, authReady, login, logout, setUser,
    cart, count: cart.reduce((s, l) => s + l.quantity, 0),
    addToCart: (line) => {
      setCart((c) => {
        const i = c.findIndex((l) => key(l) === key(line));
        if (i < 0) return [...c, line];
        return c.map((l, n) => (n === i ? { ...l, quantity: Math.min(10, l.quantity + line.quantity) } : l));
      });
      setCartOpen(true);
    },
    setQuantity: (i, q) => setCart((c) => c.map((l, n) => (n === i ? { ...l, quantity: Math.max(1, Math.min(10, q)) } : l))),
    removeLine: (i) => setCart((c) => c.filter((_, n) => n !== i)),
    clearCart: () => setCart([]),
    wishlist,
    toggleWish: (id) => {
      toast(wishlist.includes(id) ? 'Removed from wishlist' : 'Saved to wishlist');
      setWishlist((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]));
    },
    cartOpen, setCartOpen, quickView, setQuickView, toast,
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      <AnimatePresence>
        {message && (
          <motion.div role="status" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
            className="glass fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-full px-5 py-3 text-sm font-semibold whitespace-nowrap">
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  );
}
