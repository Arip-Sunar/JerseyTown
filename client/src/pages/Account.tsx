import { useState, type FormEvent } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Check, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ProductGrid } from '../components/product/ProductCard';
import { Empty, ErrorState, Field, Spinner } from '../components/ui';
import { api, useApi } from '../lib/api';
import { npr, useSeo } from '../lib/format';
import type { Order, Product, User } from '../lib/types';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, login } = useApp();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const register = mode === 'register';
  useSeo(register ? 'Create account' : 'Sign in');

  // Only follow paths within this site.
  const raw = params.get('next') ?? '/account';
  const next = /^\/(?![/\\])/.test(raw) ? raw : '/account';
  if (user) return <Navigate to={next} replace />;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(mode, Object.fromEntries(new FormData(e.currentTarget)));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card mx-auto mt-14 w-[min(26rem,92vw)] space-y-4 p-8">
      <h1 className="display text-4xl">{register ? 'Join the town' : 'Welcome back'}</h1>
      {register && <Field label="Name" name="name" required minLength={2} autoComplete="name" />}
      <Field label="Email" name="email" type="email" required autoComplete="email" />
      <Field label="Password" name="password" type="password" required minLength={register ? 8 : 1} maxLength={72} autoComplete={register ? 'new-password' : 'current-password'} />
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <button className="btn-primary w-full" disabled={busy}>{register ? 'Create account' : 'Sign in'}</button>
      <p className="text-center text-sm text-muted">
        {register ? 'Already have an account? ' : 'New here? '}
        <Link className="font-bold text-lime" to={`/${register ? 'login' : 'register'}?next=${encodeURIComponent(next)}`}>{register ? 'Sign in' : 'Create an account'}</Link>
      </p>
    </form>
  );
}

export function AccountPage() {
  const { user, authReady, logout, setUser, toast } = useApp();
  const orders = useApi<Order[]>(user ? '/orders' : null);
  useSeo('My account');
  if (!authReady) return <Spinner />;
  if (!user) return <Navigate to="/login?next=/account" replace />;

  const save = async (body: Partial<User>) => {
    try {
      setUser(await api<User>('/auth/profile', { method: 'PUT', body }));
      toast('Saved');
    } catch (e) {
      toast((e as Error).message);
    }
  };
  const clean = user.addresses.map(({ fullName, phone, line1, city, district, region }) => ({ fullName, phone, line1, city, district, region }));

  return (
    <div className="wrap pt-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="display text-5xl">Hi, {user.name}</h1>
        <div className="flex gap-2">
          {user.role === 'admin' && <Link to="/admin" className="btn-primary">Admin dashboard</Link>}
          <Link to="/wishlist" className="btn-ghost">Wishlist</Link>
          <button className="btn-ghost" onClick={logout}>Log out</button>
        </div>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <section>
          <h2 className="display mb-4 text-3xl">Order history</h2>
          {orders.loading && <Spinner />}
          {orders.error && <ErrorState message={orders.error} retry={orders.reload} />}
          {orders.data?.length === 0 && <Empty title="No orders yet"><Link to="/shop" className="btn-primary">Start shopping</Link></Empty>}
          <ul className="space-y-3">
            {orders.data?.map((o) => (
              <li key={o._id}>
                <Link to={`/order/${o._id}`} className="card flex flex-wrap items-center justify-between gap-3 p-5 hover:border-lime/40">
                  <span><strong>{o.number}</strong><span className="block text-xs text-muted">{new Date(o.createdAt).toLocaleDateString()} · {o.items.length} item(s)</span></span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold capitalize">{o.status}</span>
                  <strong>{npr(o.total)}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <aside className="space-y-4">
          <form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); save({ name: String(new FormData(e.currentTarget).get('name')) }); }}>
            <h2 className="display text-2xl">Profile</h2>
            <Field label="Name" name="name" defaultValue={user.name} required />
            <p className="text-sm text-muted">{user.email}</p>
            <button className="btn-ghost w-full">Save profile</button>
          </form>
          <div className="card space-y-3 p-5">
            <h2 className="display text-2xl">Saved addresses</h2>
            {!clean.length && <p className="text-sm text-muted">Addresses you save at checkout appear here.</p>}
            {clean.map((a, i) => (
              <div key={i} className="flex justify-between gap-3 rounded-2xl border border-white/10 p-3 text-sm">
                <p><strong>{a.fullName}</strong><br />{a.line1}, {a.city}<br />{a.phone}</p>
                <button aria-label="Delete address" className="self-start p-1 text-muted hover:text-red-400" onClick={() => save({ addresses: clean.filter((_, n) => n !== i) })}><Trash2 size={15} /></button>
              </div>
            ))}
            {clean.length < 6 && (
              <details>
                <summary className="cursor-pointer text-sm font-bold text-lime">Add an address</summary>
                <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); save({ addresses: [...clean, Object.fromEntries(new FormData(e.currentTarget)) as never] }); e.currentTarget.reset(); }}>
                  <Field label="Full name" name="fullName" required />
                  <Field label="Phone" name="phone" type="tel" required />
                  <Field label="Street / tole" name="line1" required />
                  <Field label="City" name="city" required />
                  <Field label="District" name="district" />
                  <select name="region" className="field" aria-label="Delivery area"><option value="valley">Inside Kathmandu Valley</option><option value="outside">Outside Kathmandu Valley</option></select>
                  <button className="btn-primary w-full">Add address</button>
                </form>
              </details>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

const steps = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export function OrderPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user, authReady, toast } = useApp();
  const { data: o, error, loading, reload } = useApi<Order>(user ? `/orders/${id}` : null);
  useSeo('Order tracking');
  if (!authReady || loading) return <Spinner />;
  if (!user) return <Navigate to={`/login?next=/order/${id}`} replace />;
  if (error || !o) return <ErrorState message={error ?? 'Order not found'} retry={reload} />;

  const at = steps.indexOf(o.status);
  const cancel = () => api(`/orders/${o._id}/cancel`, { method: 'POST', body: {} }).then(reload).catch((e) => toast(e.message));

  return (
    <div className="wrap max-w-3xl pt-10">
      {params.get('placed') && o.status !== 'cancelled' && (
        <div className="mb-6 rounded-3xl bg-lime p-6 text-ink">
          <h2 className="display text-3xl">Order confirmed</h2>
          <p className="font-semibold">{o.paymentMethod === 'cod' ? 'Thank you. Have the cash ready on delivery.' : o.paymentStatus === 'paid' ? 'Thank you, your payment was received.' : 'Thank you. Your payment is being confirmed; refresh in a moment.'}</p>
        </div>
      )}
      <h1 className="display text-4xl">Order {o.number}</h1>
      <p className="mt-1 text-sm text-muted">{new Date(o.createdAt).toLocaleString()} · {o.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Card'} · {o.paymentStatus}</p>
      {o.status === 'cancelled' ? <p className="card mt-6 p-5 font-bold text-red-400">This order was cancelled.</p> : (
        <ol className="card mt-6 grid grid-cols-5 p-5 text-center text-[11px] font-bold capitalize sm:text-sm" aria-label="Order progress">
          {steps.map((s, i) => (
            <li key={s} aria-current={i === at ? 'step' : undefined} className={i <= at ? 'text-white' : 'text-muted/50'}>
              <span className={`mx-auto mb-2 grid size-8 place-items-center rounded-full ${i <= at ? 'bg-lime text-ink' : 'bg-white/10'}`}>{i <= at ? <Check size={15} /> : i + 1}</span>{s}
            </li>
          ))}
        </ol>
      )}
      <div className="card mt-4 p-5">
        <ul className="divide-y divide-white/10 text-sm">
          {o.items.map((i, n) => (
            <li key={n} className="flex justify-between gap-4 py-3">
              <span><strong>{i.name}</strong><span className="block text-muted">{[`Size ${i.size}`, i.playerName, i.playerNumber && `#${i.playerNumber}`, i.patch, `Qty ${i.quantity}`].filter(Boolean).join(' · ')}</span></span>
              <span className="shrink-0">{npr(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex justify-between text-sm text-muted"><span>Shipping {npr(o.shipping)}{o.discount > 0 && ` · Discount ${npr(o.discount)}`}</span></p>
        <p className="mt-1 flex justify-between text-lg font-extrabold"><span>Total</span><span>{npr(o.total)}</span></p>
      </div>
      <div className="card mt-4 p-5 text-sm">
        <p className="font-bold">Delivering to</p>
        <p className="text-muted">{o.address.fullName}, {o.address.phone}<br />{o.address.line1}, {o.address.city} {o.address.district}</p>
        <ul className="mt-4 space-y-1">{o.history.map((h, i) => <li key={i} className="text-muted"><span className="text-white capitalize">{h.status}</span> · {h.note} · {new Date(h.at).toLocaleString()}</li>)}</ul>
      </div>
      <div className="mt-5 flex gap-3">
        <Link to="/account" className="btn-ghost">All orders</Link>
        {o.status === 'pending' && o.paymentStatus === 'unpaid' && <button className="btn-ghost" onClick={cancel}>Cancel order</button>}
      </div>
    </div>
  );
}

export function WishlistPage() {
  const { wishlist } = useApp();
  const { data, error, loading } = useApi<{ items: Product[] }>(wishlist.length ? `/products?limit=60&ids=${wishlist.join(',')}` : null);
  useSeo('Wishlist');
  return (
    <div className="wrap pt-10">
      <h1 className="display mb-6 text-5xl">Wishlist</h1>
      {loading && <Spinner />}
      {error && <ErrorState message={error} />}
      {!wishlist.length && <Empty title="Nothing saved yet"><p>Tap the heart on any jersey to keep it here.</p><Link to="/shop" className="btn-primary">Explore jerseys</Link></Empty>}
      {data && wishlist.length > 0 && <ProductGrid products={data.items} />}
    </div>
  );
}
