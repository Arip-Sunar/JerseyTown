import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { Types } from 'mongoose';
import { env } from '../config/env.js';
import { Category, Club, Country, Product, productRefs, Season } from '../models/catalog.js';
import { Subscriber } from '../models/commerce.js';
import { HttpError, objectId, parse } from '../middleware/index.js';
import { lineSchema, quote } from '../services/pricing.js';

export const shop = Router();
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

shop.get('/meta', async (_req, res) => {
  const [clubs, countries, seasons, categories] = await Promise.all([
    Club.find().populate('country').sort('name'),
    Country.find().sort('name'),
    Season.find().sort('-startYear'),
    Category.find().sort('rank'),
  ]);
  res.json({
    clubs, countries, seasons, categories,
    leagues: [...new Set(clubs.map((c) => c.league).filter(Boolean))].sort(),
    shipping: env.shipping,
    payments: { cod: true, stripe: Boolean(env.stripe.secretKey) },
  });
});

const flag = z.enum(['true']).optional();
const text = z.string().max(80).optional();
const listQuery = z.object({
  q: text, club: text, country: text, league: text, season: text, type: text, category: text,
  gender: text, size: text,
  minPrice: z.coerce.number().min(0).optional(), maxPrice: z.coerce.number().min(0).optional(),
  inStock: flag, newArrival: flag, bestSeller: flag, featured: flag, trending: flag, retro: flag, limited: flag,
  kind: z.enum(['club', 'national']).optional(),
  ids: z.string().max(2000).optional(),
  sort: z.enum(['newest', 'price-asc', 'price-desc', 'popular']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(12),
});

shop.get('/products', async (req, res) => {
  const f = parse(listQuery, req.query);
  const and: Record<string, unknown>[] = [{ isActive: true }];
  // An unknown slug must match nothing; `null` would match every product without that field.
  const bySlug = async (Model: any, slug: string) => (await Model.findOne({ slug }))?._id ?? new Types.ObjectId();

  if (f.q) {
    const rx = new RegExp(escape(f.q.trim()), 'i');
    const [clubs, countries] = await Promise.all([Club.find({ name: rx }), Country.find({ name: rx })]);
    and.push({ $or: [{ name: rx }, { collectionName: rx }, { club: { $in: clubs.map((c) => c._id) } }, { country: { $in: countries.map((c) => c._id) } }] });
  }
  if (f.club) and.push({ club: await bySlug(Club, f.club) });
  if (f.country) {
    // A country page shows its national shirts and the clubs based there.
    const id = await bySlug(Country, f.country);
    const clubs = await Club.find({ country: id });
    and.push({ $or: [{ country: id }, { club: { $in: clubs.map((c) => c._id) } }] });
  }
  if (f.league) and.push({ club: { $in: (await Club.find({ league: f.league })).map((c) => c._id) } });
  if (f.season) and.push({ season: await bySlug(Season, f.season) });
  if (f.category) and.push({ category: await bySlug(Category, f.category) });
  if (f.type) and.push({ jerseyType: f.type });
  if (f.gender) and.push({ gender: f.gender });
  if (f.size) and.push({ sizes: { $elemMatch: { size: f.size, stock: { $gt: 0 } } } });
  if (f.minPrice !== undefined) and.push({ price: { $gte: f.minPrice } });
  if (f.maxPrice !== undefined) and.push({ price: { $lte: f.maxPrice } });
  if (f.inStock) and.push({ stock: { $gt: 0 } });
  if (f.newArrival) and.push({ isNewArrival: true });
  if (f.bestSeller) and.push({ isBestSeller: true });
  if (f.featured) and.push({ isFeatured: true });
  if (f.trending) and.push({ isTrending: true });
  if (f.retro) and.push({ isRetro: true });
  if (f.limited) and.push({ isLimited: true });
  if (f.kind === 'national') and.push({ country: { $ne: null } });
  if (f.kind === 'club') and.push({ club: { $ne: null } });
  if (f.ids !== undefined) and.push({ _id: { $in: f.ids.split(',').filter((i) => objectId.safeParse(i).success) } });

  const sort = { newest: '-releaseYear -createdAt _id', 'price-asc': 'price _id', 'price-desc': '-price _id', popular: '-sold _id' }[f.sort];
  const where = { $and: and };
  const [items, total] = await Promise.all([
    Product.find(where).sort(sort).skip((f.page - 1) * f.limit).limit(f.limit).populate(productRefs),
    Product.countDocuments(where),
  ]);
  res.json({ items, total, page: f.page, pages: Math.max(1, Math.ceil(total / f.limit)) });
});

shop.get('/products/:slug', async (req, res) => {
  const product = await Product.findOne({ slug: String(req.params.slug), isActive: true }).populate(productRefs);
  if (!product) throw new HttpError(404, 'Jersey not found');
  const related = await Product.find({
    _id: { $ne: product._id }, isActive: true,
    $or: [...(product.club ? [{ club: product.club }] : []), ...(product.country ? [{ country: product.country }] : []), { category: product.category }],
  }).limit(4).populate(productRefs);
  res.json({ product, related });
});

shop.post('/quote', async (req, res) => {
  const body = parse(z.object({
    items: z.array(lineSchema).max(30),
    coupon: z.string().max(30).default(''),
    region: z.enum(['valley', 'outside']).default('valley'),
  }), req.body);
  res.json(await quote(body.items, body.coupon, body.region));
});

shop.post('/newsletter', rateLimit({ windowMs: 3_600_000, limit: 10 }), async (req, res) => {
  const { email } = parse(z.object({ email: z.email().max(120) }), req.body);
  await Subscriber.updateOne({ email: email.toLowerCase() }, {}, { upsert: true });
  res.status(201).json({ message: 'You are on the list' });
});
