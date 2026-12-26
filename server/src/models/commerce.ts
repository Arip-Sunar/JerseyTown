import { Schema, model } from 'mongoose';

const userRef = { type: Schema.Types.ObjectId, ref: 'User', required: true };

const address = new Schema({
  fullName: String, phone: String, line1: String, city: String, district: String,
  region: { type: String, enum: ['valley', 'outside'], default: 'valley' },
});

export const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  addresses: [address],
}, { timestamps: true }));

const line = {
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  size: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1, max: 10 },
  playerName: { type: String, default: '' },
  playerNumber: { type: String, default: '' },
  patch: { type: String, default: '' },
};

export const Cart = model('Cart', new Schema({
  user: { ...userRef, unique: true },
  items: [new Schema(line, { _id: false })],
}, { timestamps: true }));

export const Wishlist = model('Wishlist', new Schema({
  user: { ...userRef, unique: true },
  products: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
}, { timestamps: true }));

export const Coupon = model('Coupon', new Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  type: { type: String, enum: ['percent', 'flat'], required: true },
  value: { type: Number, required: true, min: 0 },
  minSubtotal: { type: Number, default: 0 },
  usageLimit: { type: Number, default: 0 }, // 0 = unlimited
  used: { type: Number, default: 0 },
  expiresAt: { type: Date, default: null },
  isActive: { type: Boolean, default: true },
}, { timestamps: true }));

export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'] as const;

export const Order = model('Order', new Schema({
  number: { type: String, required: true, unique: true },
  user: userRef,
  items: [new Schema({ ...line, name: String, image: String, unitPrice: Number }, { _id: false })],
  address: { type: address, required: true },
  subtotal: Number, shipping: Number, discount: Number, total: Number,
  couponCode: { type: String, default: '' },
  paymentMethod: { type: String, enum: ['cod', 'stripe'], required: true },
  paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
  stripeSessionId: String,
  status: { type: String, enum: ORDER_STATUSES, default: 'pending' },
  history: [{ _id: false, status: String, note: String, at: { type: Date, default: Date.now } }],
}, { timestamps: true }));

export const Subscriber = model('Subscriber', new Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
}, { timestamps: true }));
