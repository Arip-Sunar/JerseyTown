import { Product } from '../models/catalog.js';
import { Coupon, Order } from '../models/commerce.js';
import { HttpError } from '../middleware/index.js';

type StockLine = { product: unknown; size: string; quantity: number };

async function adjust(l: StockLine, delta: number) {
  // The stock condition and the decrement happen in one operation, so two buyers cannot take the last shirt.
  const res = await Product.updateOne(
    { _id: l.product, sizes: { $elemMatch: { size: l.size, ...(delta < 0 && { stock: { $gte: -delta } }) } } },
    { $inc: { 'sizes.$.stock': delta, stock: delta, sold: -delta } },
  );
  return res.modifiedCount === 1;
}

export async function reserveStock(lines: StockLine[]) {
  const done: StockLine[] = [];
  for (const l of lines) {
    if (!(await adjust(l, -l.quantity))) {
      await releaseStock(done);
      throw new HttpError(409, 'Some items just sold out. Please review your cart.');
    }
    done.push(l);
  }
}

export async function releaseStock(lines: StockLine[]) {
  for (const l of lines) await adjust(l, l.quantity);
}

export async function claimCoupon(code: string) {
  if (!code) return;
  const res = await Coupon.updateOne(
    { code, $or: [{ usageLimit: 0 }, { $expr: { $lt: ['$used', '$usageLimit'] } }] },
    { $inc: { used: 1 } },
  );
  if (!res.modifiedCount) throw new HttpError(409, 'That code has been fully used');
}

/** Cancels once only, returning stock and the coupon use. */
export async function cancelOrder(filter: Record<string, unknown>, note: string) {
  const order = await Order.findOneAndUpdate(
    { $and: [filter, { status: { $nin: ['cancelled', 'delivered'] } }] },
    { status: 'cancelled', $push: { history: { status: 'cancelled', note } } },
    { returnDocument: 'after' },
  );
  if (!order) return null;
  await releaseStock(order.items as unknown as StockLine[]);
  if (order.couponCode) await Coupon.updateOne({ code: order.couponCode, used: { $gt: 0 } }, { $inc: { used: -1 } });
  return order;
}
