import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { CartLines } from '../components/layout/Overlays';
import { Empty, Field, Spinner } from '../components/ui';
import { api, store } from '../lib/api';
import { npr, useSeo } from '../lib/format';
import type { Address, Order, Quote } from '../lib/types';
import { useQuote } from '../lib/useQuote';

function CouponBox({ code, onApply, quote }: { code: string; onApply: (c: string) => void; quote?: Quote }) {
  const [value, setValue] = useState(code);
  return (
    <div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const c = value.trim().toUpperCase(); store.set('jt_coupon', c); onApply(c); }}>
        <input className="field uppercase" aria-label="Discount code" placeholder="Discount code" value={value} onChange={(e) => setValue(e.target.value)} />
        <button className="btn-ghost !py-2">Apply</button>
      </form>
      {quote?.couponError && <p role="alert" className="mt-2 text-sm text-red-400">{quote.couponError}</p>}
      {quote?.coupon && <p className="mt-2 text-sm text-lime">{quote.coupon} applied</p>}
    </div>
  );
}

const Totals = ({ quote }: { quote?: Quote }) => (
  <dl className="space-y-2 text-sm">
    {([['Subtotal', quote?.subtotal], ['Discount', quote && -quote.discount], ['Shipping', quote?.shipping]] as const).map(([k, v]) => (
      <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd>{v === undefined ? '…' : v < 0 ? `- ${npr(-v)}` : npr(v)}</dd></div>
    ))}
    <div className="flex justify-between border-t border-white/10 pt-3 text-lg font-extrabold"><dt>Total</dt><dd>{quote ? npr(quote.total) : '…'}</dd></div>
  </dl>
);

const useCoupon = () => useState(() => store.get('jt_coupon', ''));

export function CartPage() {
  const { cart } = useApp();
  const [coupon, setCoupon] = useCoupon();
  const q = useQuote(coupon);
  useSeo('Your cart');
  if (!cart.length) return <Empty title="Your cart is empty"><Link to="/shop" className="btn-primary">Explore jerseys</Link></Empty>;
  return (
    <div className="wrap pt-10">
      <h1 className="display mb-6 text-5xl">Your cart</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="card px-5"><CartLines quote={q} /></div>
        <div className="card space-y-5 p-5">
          <CouponBox code={coupon} onApply={setCoupon} quote={q.quote} />
          <Totals quote={q.quote} />
          <p className="text-xs text-muted">Shipping shown for Kathmandu Valley.</p>
          {q.error && <p role="alert" className="text-sm text-red-400">{q.error}</p>}
          <Link to="/checkout" className="btn-primary w-full">Checkout</Link>
        </div>
      </div>
    </div>
  );
}

const blank: Address = { fullName: '', phone: '', line1: '', city: '', district: '', region: 'valley' };

export function CheckoutPage() {
  const { cart, user, authReady, meta, clearCart, setUser } = useApp();
  const [coupon, setCoupon] = useCoupon();
  const [address, setAddress] = useState<Address>(() => user?.addresses[0] ?? { ...blank, fullName: user?.name ?? '' });
  const [method, setMethod] = useState<'cod' | 'stripe'>('cod');
  const [save, setSave] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState(false);
  const navigate = useNavigate();
  const q = useQuote(coupon, address.region);
  useSeo('Checkout');

  if (!authReady) return <Spinner />;
  if (!user) return <Navigate to="/login?next=/checkout" replace />;
  if (!cart.length && !placed) return <Navigate to="/cart" replace />;

  const input = (key: keyof Address, label: string, extra: object = {}) => (
    <Field label={label} value={address[key]} onChange={(e) => setAddress({ ...address, [key]: e.target.value })} required {...extra} />
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { fullName, phone, line1, city, district, region } = address;
      const res = await api<{ order: Order; paymentUrl: string | null }>('/orders', {
        method: 'POST',
        body: { items: cart, address: { fullName, phone, line1, city, district, region }, coupon: q.quote?.coupon ?? '', paymentMethod: method, saveAddress: save },
      });
      setPlaced(true);
      clearCart();
      store.set('jt_coupon', '');
      api<typeof user>('/auth/me').then(setUser).catch(() => {});
      if (res.paymentUrl) location.assign(res.paymentUrl);
      else navigate(`/order/${res.order._id}?placed=1`, { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="wrap pt-10">
      <h1 className="display mb-6 text-5xl">Checkout</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <form id="checkout" onSubmit={submit} className="space-y-6">
          <fieldset className="card grid gap-4 p-5 sm:grid-cols-2">
            <legend className="sr-only">Shipping address</legend>
            <h2 className="display text-2xl sm:col-span-2">Shipping address</h2>
            {user.addresses.length > 0 && (
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                {user.addresses.map((a, i) => <button type="button" key={i} className={`chip ${a.line1 === address.line1 ? 'chip-on' : ''}`} onClick={() => setAddress(a)}>{a.line1}, {a.city}</button>)}
              </div>
            )}
            {input('fullName', 'Full name', { autoComplete: 'name' })}
            {input('phone', 'Phone', { type: 'tel', autoComplete: 'tel' })}
            {input('line1', 'Street / tole / landmark', { className: 'sm:col-span-2', autoComplete: 'street-address' })}
            {input('city', 'City / municipality')}
            {input('district', 'District', { required: false })}
            <label className="text-sm font-semibold sm:col-span-2"><span className="mb-1.5 block text-muted">Delivery area</span>
              <select className="field" value={address.region} onChange={(e) => setAddress({ ...address, region: e.target.value as Address['region'] })}>
                <option value="valley">Inside Kathmandu Valley</option><option value="outside">Outside Kathmandu Valley</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="accent-[#D7FF3F]" checked={save} onChange={(e) => setSave(e.target.checked)} /> Save this address</label>
          </fieldset>
          <fieldset className="card space-y-3 p-5">
            <legend className="sr-only">Payment</legend>
            <h2 className="display text-2xl">Payment</h2>
            {([['cod', 'Cash on Delivery', 'Pay when the parcel arrives.'], ['stripe', 'Card (Stripe)', meta?.payments.stripe ? 'You will be sent to Stripe to pay.' : 'Not available at the moment.']] as const).map(([v, label, hint]) => (
              <label key={v} className={`flex gap-3 rounded-2xl border p-4 ${method === v ? 'border-lime' : 'border-white/10'} ${v === 'stripe' && !meta?.payments.stripe ? 'opacity-40' : ''}`}>
                <input type="radio" name="pay" className="accent-[#D7FF3F]" checked={method === v} disabled={v === 'stripe' && !meta?.payments.stripe} onChange={() => setMethod(v)} />
                <span><span className="block font-bold">{label}</span><span className="text-sm text-muted">{hint}</span></span>
              </label>
            ))}
          </fieldset>
        </form>
        <div className="card space-y-5 p-5 lg:sticky lg:top-24">
          <ul className="space-y-2 text-sm">
            {q.quote?.items.map((i, n) => <li key={n} className="flex justify-between gap-3"><span className="text-muted">{i.quantity} × {i.name} ({i.size})</span><span className="shrink-0">{npr(i.unitPrice * i.quantity)}</span></li>)}
          </ul>
          <CouponBox code={coupon} onApply={setCoupon} quote={q.quote} />
          <Totals quote={q.quote} />
          {(error || q.error) && <p role="alert" className="text-sm text-red-400">{error || q.error} <Link to="/cart" className="underline">Review cart</Link></p>}
          <button form="checkout" className="btn-primary w-full" disabled={busy || !q.quote}>{busy ? 'Placing order…' : 'Place order'}</button>
        </div>
      </div>
    </div>
  );
}
