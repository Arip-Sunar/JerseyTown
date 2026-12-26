import { z } from 'zod';
import { env } from '../config/env.js';
import { Product } from '../models/catalog.js';
import { Coupon } from '../models/commerce.js';
import { HttpError, objectId } from '../middleware/index.js';

export const lineSchema = z.object({
  product: objectId,
  size: z.string().min(1).max(10),
  quantity: z.number().int().min(1).max(10),
  playerName: z.string().trim().max(12).regex(/^[\p{L} .'-]*$/u, 'Letters only').default(''),
  playerNumber: z.string().regex(/^([1-9]?\d)?$/, 'Use 0 to 99').default(''),
  patch: z.string().max(60).default(''),
});
export type Line = z.infer<typeof lineSchema>;

/** The only place prices are calculated. Client-sent prices are never used. */
export async function quote(lines: Line[], couponCode = '', region: 'valley' | 'outside' = 'valley') {
  const products = await Product.find({ _id: { $in: lines.map((l) => l.product) }, isActive: true });
  const byId = new Map(products.map((p) => [p.id as string, p]));
  const wanted = new Map<string, number>();

  const items = lines.map((l) => {
    const p = byId.get(l.product);
    if (!p) throw new HttpError(400, 'An item in your cart is no longer available. Remove it to continue.');
    const size = p.sizes.find((s) => s.size === l.size);
    if (!size) throw new HttpError(400, `${p.name} is not made in size ${l.size}`);
    const key = `${p.id}:${l.size}`;
    wanted.set(key, (wanted.get(key) ?? 0) + l.quantity);
    if (wanted.get(key)! > (size.stock ?? 0)) {
      throw new HttpError(409, `Only ${size.stock ?? 0} left of ${p.name} in size ${l.size}`);
    }
    let unitPrice = p.price;
    if (l.playerName) unitPrice += p.namePrice;
    if (l.playerNumber) unitPrice += p.numberPrice;
    if (l.patch) {
      const patch = p.patches.find((x) => x.name === l.patch);
      if (!patch) throw new HttpError(400, `That sleeve patch is not offered on ${p.name}`);
      unitPrice += patch.price ?? 0;
    }
    return { ...l, name: p.name, slug: p.slug, image: p.images[0] ?? '', unitPrice };
  });

  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  let discount = 0;
  let coupon = '';
  let couponError = '';
  const code = couponCode.trim().toUpperCase();
  if (code) {
    const c = await Coupon.findOne({ code, isActive: true });
    if (!c || (c.expiresAt && c.expiresAt < new Date())) couponError = 'That code is not valid';
    else if (c.usageLimit && c.used >= c.usageLimit) couponError = 'That code has been fully used';
    else if (subtotal < c.minSubtotal) couponError = `Spend NPR ${c.minSubtotal} to use this code`;
    else {
      discount = Math.min(subtotal, c.type === 'percent' ? Math.round((subtotal * c.value) / 100) : c.value);
      coupon = c.code;
    }
  }
  const { valley, outside, freeAbove } = env.shipping;
  const shipping = !items.length || subtotal - discount >= freeAbove ? 0 : region === 'valley' ? valley : outside;
  return { items, subtotal, discount, shipping, total: subtotal - discount + shipping, coupon, couponError };
}
