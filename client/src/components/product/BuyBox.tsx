import { Minus, Plus, ShoppingBag } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { npr } from '../../lib/format';
import type { Personalisation, Product } from '../../lib/types';

export interface Choice extends Personalisation { size: string; quantity: number }
export const emptyChoice: Choice = { size: '', quantity: 1, playerName: '', playerNumber: '', patch: '' };

export const unitPrice = (p: Product, c: Choice) =>
  p.price + (c.playerName.trim() ? p.namePrice : 0) + (c.playerNumber ? p.numberPrice : 0) + (p.patches.find((x) => x.name === c.patch)?.price ?? 0);

/** Size, personalisation and quantity, with a live total. */
export function BuyBox({ product: p, choice, onChange, onAdded }: { product: Product; choice: Choice; onChange: (c: Choice) => void; onAdded?: () => void }) {
  const { addToCart, toast } = useApp();
  const set = (patch: Partial<Choice>) => onChange({ ...choice, ...patch });
  const stock = p.sizes.find((s) => s.size === choice.size)?.stock ?? 0;
  const max = Math.min(10, stock || 10);

  const add = () => {
    if (!choice.size) return toast('Choose a size first');
    addToCart({ product: p._id, ...choice, playerName: choice.playerName.trim(), quantity: Math.min(choice.quantity, max) });
    onAdded?.();
  };

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-bold">Size</legend>
        <div className="flex flex-wrap gap-2">
          {p.sizes.map((s) => (
            <button key={s.size} type="button" disabled={!s.stock} aria-pressed={choice.size === s.size}
              className={`chip min-w-14 ${choice.size === s.size ? 'chip-on' : ''}`}
              onClick={() => set({ size: s.size, quantity: Math.min(choice.quantity, s.stock) })}>{s.size}</button>
          ))}
        </div>
        {choice.size && stock < 5 && <p className="mt-2 text-xs font-semibold text-amber-300">Only {stock} left in {choice.size}</p>}
      </fieldset>

      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <label className="text-sm font-bold">Player name <span className="font-normal text-muted">+{npr(p.namePrice)}</span>
          <input className="field mt-1.5 uppercase" maxLength={12} value={choice.playerName} placeholder="Your name"
            onChange={(e) => set({ playerName: e.target.value.replace(/[^\p{L} .'-]/gu, '') })} />
        </label>
        <label className="text-sm font-bold">Number <span className="block font-normal text-muted sm:inline">+{npr(p.numberPrice)}</span>
          <input className="field mt-1.5" inputMode="numeric" maxLength={2} value={choice.playerNumber} placeholder="10"
            onChange={(e) => set({ playerNumber: e.target.value.replace(/\D/g, '').replace(/^0(?=\d)/, '') })} />
        </label>
      </div>

      {p.patches.length > 0 && (
        <label className="block text-sm font-bold">Sleeve patch
          <select className="field mt-1.5" value={choice.patch} onChange={(e) => set({ patch: e.target.value })}>
            <option value="">No patch</option>
            {p.patches.map((x) => <option key={x.name} value={x.name}>{x.name} (+{npr(x.price)})</option>)}
          </select>
        </label>
      )}

      <div className="flex items-center gap-3">
        <div className="flex items-center rounded-full border border-white/15">
          <button type="button" aria-label="Decrease quantity" className="p-3" onClick={() => set({ quantity: Math.max(1, choice.quantity - 1) })}><Minus size={14} /></button>
          <span className="w-6 text-center font-bold">{choice.quantity}</span>
          <button type="button" aria-label="Increase quantity" className="p-3" onClick={() => set({ quantity: Math.min(max, choice.quantity + 1) })}><Plus size={14} /></button>
        </div>
        <button type="button" className="btn-primary flex-1" disabled={p.stock === 0} onClick={add}>
          <ShoppingBag size={17} /> {p.stock === 0 ? 'Sold out' : `Add · ${npr(unitPrice(p, choice) * choice.quantity)}`}
        </button>
      </div>
    </div>
  );
}
