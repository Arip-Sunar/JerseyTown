import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { npr } from '../../lib/format';
import type { CartLine, Product } from '../../lib/types';
import { useQuote } from '../../lib/useQuote';
import { BuyBox, emptyChoice } from '../product/BuyBox';
import { JerseyArt } from '../product/JerseyArt';
import { Modal } from '../ui';

const extras = (l: CartLine) =>
  [`Size ${l.size}`, l.playerName && l.playerName.toUpperCase(), l.playerNumber && `#${l.playerNumber}`, l.patch].filter(Boolean).join(' · ');

export function CartLines({ quote }: { quote: ReturnType<typeof useQuote> }) {
  const { cart, setQuantity, removeLine, setCartOpen } = useApp();
  return (
    <ul className="divide-y divide-white/10">
      {cart.map((l, i) => {
        const product = quote.products.get(l.product);
        const priced = quote.quote?.items[i];
        return (
          <li key={[l.product, l.size, l.playerName, l.playerNumber, l.patch].join()} className="flex gap-4 py-4">
            <div className="h-24 w-20 shrink-0 rounded-xl bg-card p-1.5">
              {product && <JerseyArt product={product} className="h-full w-full" />}
            </div>
            <div className="min-w-0 flex-1">
              {product
                ? <Link to={`/jersey/${product.slug}`} onClick={() => setCartOpen(false)} className="block truncate text-sm font-bold">{product.name}</Link>
                : <p className="text-sm font-bold text-muted">{quote.loading ? 'Loading…' : 'No longer available'}</p>}
              <p className="text-xs text-muted">{extras(l)}</p>
              <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center gap-1 rounded-full border border-white/15">
                  <button aria-label="Decrease quantity" className="p-2" onClick={() => setQuantity(i, l.quantity - 1)}><Minus size={12} /></button>
                  <span className="w-5 text-center text-sm font-bold">{l.quantity}</span>
                  <button aria-label="Increase quantity" className="p-2" onClick={() => setQuantity(i, l.quantity + 1)}><Plus size={12} /></button>
                </div>
                {priced && <strong className="text-sm">{npr(priced.unitPrice * priced.quantity)}</strong>}
                <button aria-label="Remove item" className="p-2 text-muted hover:text-red-400" onClick={() => removeLine(i)}><Trash2 size={15} /></button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function CartDrawer() {
  const { cart, setCartOpen, count } = useApp();
  const quote = useQuote();
  const navigate = useNavigate();
  const go = (to: string) => { setCartOpen(false); navigate(to); };
  return (
    <Modal side label="Shopping cart" onClose={() => setCartOpen(false)}>
      <h2 className="display border-b border-white/10 p-5 text-3xl">Your cart <span className="text-lime">({count})</span></h2>
      {cart.length === 0 ? (
        <div className="grid flex-1 place-content-center gap-4 p-8 text-center text-muted">
          <p>Your cart is empty.</p>
          <button className="btn-primary" onClick={() => go('/shop')}>Explore jerseys</button>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto px-5"><CartLines quote={quote} /></div>
          <div className="space-y-3 border-t border-white/10 p-5">
            {quote.error && <p role="alert" className="text-sm text-red-400">{quote.error}</p>}
            <p className="flex justify-between font-bold"><span>Subtotal</span><span>{quote.quote ? npr(quote.quote.subtotal) : '…'}</span></p>
            <p className="text-xs text-muted">Shipping and discount codes are applied at checkout.</p>
            <button className="btn-primary w-full" disabled={!quote.quote} onClick={() => go('/checkout')}>Checkout</button>
            <button className="btn-ghost w-full" onClick={() => go('/cart')}>View cart</button>
          </div>
        </>
      )}
    </Modal>
  );
}

function QuickView({ product: p }: { product: Product }) {
  const { setQuickView } = useApp();
  const [choice, setChoice] = useState(emptyChoice);
  const [view, setView] = useState<'front' | 'back'>('front');
  const update = (c: typeof choice) => {
    if (c.playerName !== choice.playerName || c.playerNumber !== choice.playerNumber) setView('back');
    setChoice(c);
  };
  return (
    <Modal label={p.name} onClose={() => setQuickView(null)}>
      <div className="grid md:grid-cols-2">
        <div className="bg-card p-6">
          <JerseyArt product={p} view={view} playerName={choice.playerName} playerNumber={choice.playerNumber} className="mx-auto h-64 w-full md:h-96" />
          <div className="mt-3 flex justify-center gap-2">
            {(['front', 'back'] as const).map((v) => <button key={v} className={`chip capitalize ${view === v ? 'chip-on' : ''}`} onClick={() => setView(v)}>{v}</button>)}
          </div>
        </div>
        <div className="p-6">
          <h2 className="display mr-10 mb-2 text-3xl">{p.name}</h2>
          <Link to={`/jersey/${p.slug}`} onClick={() => setQuickView(null)} className="mb-5 inline-block text-sm font-bold text-lime underline">Full details and 3D preview</Link>
          <BuyBox product={p} choice={choice} onChange={update} onAdded={() => setQuickView(null)} />
        </div>
      </div>
    </Modal>
  );
}

export function Overlays() {
  const { cartOpen, quickView } = useApp();
  return (
    <>
      {cartOpen && <CartDrawer />}
      {quickView && <QuickView key={quickView._id} product={quickView} />}
    </>
  );
}
