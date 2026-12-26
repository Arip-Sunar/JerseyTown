import { Router, type Request } from 'express';
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { env } from '../config/env.js';
import { Category, Club, Country, Product, productRefs, Season } from '../models/catalog.js';
import { Coupon, Order, ORDER_STATUSES, User } from '../models/commerce.js';
import { HttpError, objectId, parse, requireAdmin, requireAuth } from '../middleware/index.js';
import { cancelOrder } from '../services/orders.js';

export const admin = Router();
admin.use(requireAuth, requireAdmin);

export const uploadDir = path.resolve('uploads');

admin.get('/stats', async (_req, res) => {
  const [products, customers, orders, revenue, lowStock] = await Promise.all([
    Product.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Order.countDocuments(),
    Order.aggregate([{ $match: { status: { $ne: 'cancelled' } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Product.find({ stock: { $lt: 8 }, isActive: true }).select('name stock').sort('stock').limit(8),
  ]);
  res.json({ products, customers, orders, orderValue: revenue[0]?.total ?? 0, lowStock });
});

// ---------- Products ----------
const assetUrl = z.string().max(500).regex(/^(https:\/\/|\/uploads\/)/, 'Use an https or uploaded file URL');
const price = z.number().int().min(0).max(1_000_000);
const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const productBody = z.object({
  name: z.string().trim().min(3).max(120),
  slug: z.string().trim().max(140).optional(),
  club: objectId.nullable().default(null),
  country: objectId.nullable().default(null),
  season: objectId, category: objectId,
  jerseyType: z.enum(['Home', 'Away', 'Third', 'Special']),
  gender: z.enum(['Men', 'Women', 'Kids', 'Unisex']),
  collectionName: z.string().max(80),
  releaseYear: z.number().int().min(1900).max(2100),
  description: z.string().max(3000), material: z.string().max(300), authenticity: z.string().max(600),
  price, originalPrice: price.nullable(),
  sizes: z.array(z.object({ size: z.string().trim().min(1).max(10), stock: z.number().int().min(0).max(100000) })).min(1),
  colors: z.array(z.object({ name: z.string().max(30), hex: z.string().regex(/^#[\da-f]{6}$/i) })).min(1).max(3),
  pattern: z.enum(['solid', 'stripes', 'hoops', 'sash', 'halves', 'pinstripes', 'chevron', 'gradient']),
  images: z.array(assetUrl).max(8),
  model3DUrl: z.union([z.literal(''), assetUrl]),
  patches: z.array(z.object({ name: z.string().min(1).max(60), price })).max(8),
  namePrice: price, numberPrice: price,
  isFeatured: z.boolean(), isTrending: z.boolean(), isRetro: z.boolean(), isNewArrival: z.boolean(),
  isBestSeller: z.boolean(), isLimited: z.boolean(), isActive: z.boolean(),
});

const checkTeam = (b: { club: string | null; country: string | null }) => {
  if (Boolean(b.club) === Boolean(b.country)) throw new HttpError(400, 'Choose either a club or a country');
};

admin.get('/products', async (_req, res) => {
  res.json(await Product.find().sort('-createdAt').populate(productRefs));
});
admin.post('/products', async (req, res) => {
  const body = parse(productBody, req.body);
  checkTeam(body);
  res.status(201).json(await Product.create({ ...body, slug: slugify(body.slug || body.name) }));
});
admin.put('/products/:id', async (req, res) => {
  const body = parse(productBody, req.body);
  checkTeam(body);
  const doc = await Product.findById(parse(objectId, req.params.id));
  if (!doc) throw new HttpError(404, 'Product not found');
  doc.set({ ...body, slug: slugify(body.slug || body.name) });
  res.json(await doc.save());
});
// Home page sections are driven by these flags.
admin.patch('/products/:id/flags', async (req, res) => {
  const body = parse(z.object({
    isFeatured: z.boolean(), isTrending: z.boolean(), isRetro: z.boolean(), isNewArrival: z.boolean(),
    isBestSeller: z.boolean(), isLimited: z.boolean(), isActive: z.boolean(),
  }).partial().strict(), req.body);
  const doc = await Product.findByIdAndUpdate(parse(objectId, req.params.id), body, { returnDocument: 'after' });
  if (!doc) throw new HttpError(404, 'Product not found');
  res.json(doc);
});
admin.delete('/products/:id', async (req, res) => {
  if (!(await Product.findByIdAndDelete(parse(objectId, req.params.id)))) throw new HttpError(404, 'Product not found');
  res.status(204).end();
});

// ---------- Reference data and coupons ----------
const label = z.string().trim().min(1).max(80);
const resources = {
  clubs: { Model: Club, schema: z.object({ name: label, league: z.string().max(60).default(''), country: objectId }), usedBy: 'club' },
  countries: { Model: Country, schema: z.object({ name: label, code: z.string().max(3).default(''), confederation: z.string().max(20).default('') }), usedBy: 'country' },
  seasons: { Model: Season, schema: z.object({ name: label, startYear: z.number().int().min(1900).max(2100), isCurrent: z.boolean().default(false) }), usedBy: 'season' },
  categories: { Model: Category, schema: z.object({ name: label, description: z.string().max(400), rank: z.number().int().default(0) }), usedBy: 'category' },
  coupons: { Model: Coupon, schema: z.object({ code: z.string().trim().regex(/^[A-Za-z0-9]{3,20}$/).transform((s) => s.toUpperCase()), type: z.enum(['percent', 'flat']), value: price, minSubtotal: price.default(0), usageLimit: z.number().int().min(0).default(0), expiresAt: z.coerce.date().nullable().default(null), isActive: z.boolean().default(true) })
    .refine((c) => c.type !== 'percent' || c.value <= 100, { message: 'Percent cannot exceed 100', path: ['value'] }), usedBy: '' },
} as const;

const resource = (req: Request) => {
  const r = resources[req.params.kind as keyof typeof resources];
  if (!r) throw new HttpError(404, 'Unknown resource');
  return r as { Model: any; schema: z.ZodType<any>; usedBy: string };
};

admin.get('/ref/:kind', async (req, res) => res.json(await resource(req).Model.find().sort('-createdAt')));
admin.post('/ref/:kind', async (req, res) => {
  const r = resource(req);
  const body = parse(r.schema, req.body);
  res.status(201).json(await r.Model.create(body.name ? { ...body, slug: slugify(body.name) } : body));
});
admin.put('/ref/:kind/:id', async (req, res) => {
  const r = resource(req);
  // Slugs stay fixed on rename so existing links keep working.
  const doc = await r.Model.findByIdAndUpdate(parse(objectId, req.params.id), parse(r.schema, req.body), { returnDocument: 'after', runValidators: true });
  if (!doc) throw new HttpError(404, 'Not found');
  res.json(doc);
});
admin.delete('/ref/:kind/:id', async (req, res) => {
  const r = resource(req);
  const id = parse(objectId, req.params.id);
  if (r.usedBy && (await Product.exists({ [r.usedBy]: id }))) throw new HttpError(409, 'Products still use this. Move them first.');
  if (r.usedBy === 'country' && (await Club.exists({ country: id }))) throw new HttpError(409, 'Clubs still use this country');
  await r.Model.findByIdAndDelete(id);
  res.status(204).end();
});

// ---------- Customers and orders ----------
admin.get('/customers', async (_req, res) => {
  res.json(await User.find({ role: 'customer' }).select('name email createdAt').sort('-createdAt').limit(500));
});
admin.get('/orders', async (_req, res) => {
  res.json(await Order.find().sort('-createdAt').limit(500).populate('user', 'name email'));
});
admin.put('/orders/:id', async (req, res) => {
  const id = parse(objectId, req.params.id);
  const body = parse(z.object({ status: z.enum(ORDER_STATUSES).optional(), paymentStatus: z.enum(['unpaid', 'paid']).optional() }), req.body);
  const order = await Order.findById(id);
  if (!order) throw new HttpError(404, 'Order not found');
  if (order.status === 'cancelled') throw new HttpError(409, 'A cancelled order cannot be changed');
  if (body.status === 'cancelled') return void res.json(await cancelOrder({ _id: id }, 'Cancelled by JerseyTown'));
  if (body.status && body.status !== order.status) {
    order.status = body.status;
    order.history.push({ status: body.status, note: 'Updated by JerseyTown' });
  }
  if (body.paymentStatus) order.paymentStatus = body.paymentStatus;
  res.json(await order.save());
});

// ---------- Uploads ----------
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 1 } });

/** File type comes from the content, not the name or the browser's claim. */
function sniff(b: Buffer) {
  if (b.subarray(0, 4).toString() === 'glTF') return { ext: 'glb', kind: 'raw' as const };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', kind: 'image' as const };
  if (b.subarray(0, 4).toString('hex') === '89504e47') return { ext: 'png', kind: 'image' as const };
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return { ext: 'webp', kind: 'image' as const };
  if (b.subarray(0, 1).toString() === '{') {
    try {
      const gltf = JSON.parse(b.toString());
      if (gltf?.asset?.version) return { ext: 'gltf', kind: 'raw' as const };
    } catch { /* not JSON */ }
  }
  return null;
}

admin.post('/upload', upload.single('file'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'No file received');
  const type = sniff(req.file.buffer);
  if (!type) throw new HttpError(415, 'Use a JPG, PNG, WebP, GLB or self-contained GLTF file');
  const filename = `${randomUUID()}.${type.ext}`;
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  if (cloudName && apiKey && apiSecret) {
    cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
    const url = await new Promise<string>((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        { folder: 'jerseytown', resource_type: type.kind, public_id: type.kind === 'raw' ? filename : filename.split('.')[0] },
        (err, result) => (err || !result ? reject(err) : resolve(result.secure_url)),
      ).end(req.file!.buffer);
    });
    // Ask Cloudinary to pick the best format and quality for each browser.
    return void res.json({ url: type.kind === 'image' ? url.replace('/upload/', '/upload/f_auto,q_auto/') : url });
  }
  if (env.production) throw new HttpError(503, 'Configure Cloudinary to upload files in production');
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), req.file.buffer);
  res.json({ url: `/uploads/${filename}` });
});
