import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import Stripe from 'stripe';
import { z } from 'zod';
import { env } from '../config/env.js';
import { Cart, Order, User, Wishlist } from '../models/commerce.js';
import { HttpError, objectId, parse, requireAuth } from '../middleware/index.js';
import { lineSchema, quote } from '../services/pricing.js';
import { cancelOrder, claimCoupon, releaseStock, reserveStock } from '../services/orders.js';
import { addressSchema } from './auth.js';

export const account = Router();
account.use(['/cart', '/wishlist', '/orders'], requireAuth);

const stripe = env.stripe.secretKey ? new Stripe(env.stripe.secretKey) : null;

account.get('/cart', async (req, res) => {
  res.json((await Cart.findOne({ user: req.user!.id }))?.items ?? []);
});
account.put('/cart', async (req, res) => {
  const { items } = parse(z.object({ items: z.array(lineSchema).max(30) }), req.body);
  await Cart.updateOne({ user: req.user!.id }, { items }, { upsert: true });
  res.json(items);
});

account.get('/wishlist', async (req, res) => {
  res.json((await Wishlist.findOne({ user: req.user!.id }))?.products ?? []);
});
account.put('/wishlist', async (req, res) => {
  const { products } = parse(z.object({ products: z.array(objectId).max(100) }), req.body);
  await Wishlist.updateOne({ user: req.user!.id }, { products }, { upsert: true });
  res.json(products);
});

account.post('/orders', async (req, res) => {
  const body = parse(z.object({
    items: z.array(lineSchema).min(1, 'Your cart is empty').max(30),
    address: addressSchema,
    coupon: z.string().max(30).default(''),
    paymentMethod: z.enum(['cod', 'stripe']),
    saveAddress: z.boolean().default(false),
  }), req.body);
  if (body.paymentMethod === 'stripe' && !stripe) throw new HttpError(400, 'Card payment is not set up yet');

  const q = await quote(body.items, body.coupon, body.address.region);
  if (q.couponError) throw new HttpError(400, q.couponError);

  await reserveStock(q.items);
  let order;
  try {
    await claimCoupon(q.coupon);
    order = await Order.create({
      number: `JT-${randomBytes(4).toString('hex').toUpperCase()}`,
      user: req.user!.id, items: q.items, address: body.address,
      subtotal: q.subtotal, shipping: q.shipping, discount: q.discount, total: q.total,
      couponCode: q.coupon, paymentMethod: body.paymentMethod,
      history: [{ status: 'pending', note: 'Order placed' }],
    });
  } catch (err) {
    await releaseStock(q.items);
    throw err;
  }

  let paymentUrl: string | null = null;
  if (body.paymentMethod === 'stripe') {
    try {
      const session = await stripe!.checkout.sessions.create({
        mode: 'payment',
        line_items: [{ quantity: 1, price_data: { currency: env.stripe.currency, unit_amount: Math.round(order.total! * 100), product_data: { name: `JerseyTown order ${order.number}` } } }],
        metadata: { orderId: order.id },
        success_url: `${env.clientUrl}/order/${order.id}?placed=1`,
        cancel_url: `${env.clientUrl}/order/${order.id}`,
      });
      order.stripeSessionId = session.id;
      await order.save();
      paymentUrl = session.url;
    } catch (err) {
      console.error(err);
      await cancelOrder({ _id: order._id }, 'Card payment could not be started');
      throw new HttpError(502, 'Card payment could not be started. Try Cash on Delivery.');
    }
  }

  if (body.saveAddress) {
    const user = await User.findById(req.user!.id);
    if (user && user.addresses.length < 6 && !user.addresses.some((a) => a.line1 === body.address.line1 && a.phone === body.address.phone)) {
      user.addresses.push(body.address);
      await user.save();
    }
  }
  await Cart.updateOne({ user: req.user!.id }, { items: [] });
  res.status(201).json({ order, paymentUrl });
});

account.get('/orders', async (req, res) => {
  res.json(await Order.find({ user: req.user!.id }).sort('-createdAt').limit(100));
});
account.get('/orders/:id', async (req, res) => {
  const order = await Order.findOne({ _id: parse(objectId, req.params.id), user: req.user!.id });
  if (!order) throw new HttpError(404, 'Order not found');
  res.json(order);
});
account.post('/orders/:id/cancel', async (req, res) => {
  const id = parse(objectId, req.params.id);
  const own = await Order.findOne({ _id: id, user: req.user!.id });
  if (!own) throw new HttpError(404, 'Order not found');
  if (own.status !== 'pending' || own.paymentStatus === 'paid') throw new HttpError(409, 'This order can no longer be cancelled online');
  // Close the Stripe page first so a cancelled order cannot still be paid.
  if (own.stripeSessionId && stripe) await stripe.checkout.sessions.expire(own.stripeSessionId).catch(() => {
    throw new HttpError(409, 'Payment is already in progress for this order');
  });
  const order = await cancelOrder({ _id: id, status: 'pending', paymentStatus: 'unpaid' }, 'Cancelled by customer');
  res.json(order ?? (await Order.findById(id)));
});
