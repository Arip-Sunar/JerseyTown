import type { RequestHandler } from 'express';
import Stripe from 'stripe';
import { env } from '../config/env.js';
import { Order } from '../models/commerce.js';
import { cancelOrder } from '../services/orders.js';

export const stripeWebhook: RequestHandler = async (req, res) => {
  if (!env.stripe.secretKey || !env.stripe.webhookSecret) return void res.status(404).end();
  let event: Stripe.Event;
  try {
    event = new Stripe(env.stripe.secretKey).webhooks.constructEvent(req.body, String(req.headers['stripe-signature']), env.stripe.webhookSecret);
  } catch {
    return void res.status(400).json({ message: 'Invalid signature' });
  }
  if (event.type.startsWith('checkout.session.')) {
    const session = event.data.object as Stripe.Checkout.Session;
    const orderId = session.metadata?.orderId;
    if (orderId && session.payment_status === 'paid') {
      await Order.updateOne(
        { _id: orderId, paymentStatus: 'unpaid', status: 'pending' },
        { paymentStatus: 'paid', status: 'confirmed', $push: { history: { status: 'confirmed', note: 'Card payment received' } } },
      );
    } else if (orderId && (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed')) {
      await cancelOrder({ _id: orderId, paymentStatus: 'unpaid' }, 'Card payment was not completed');
    }
  }
  res.json({ received: true });
};
