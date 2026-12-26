import { Schema, model } from 'mongoose';

const slug = { type: String, required: true, unique: true, lowercase: true, trim: true };
const name = { type: String, required: true, trim: true };

export const Country = model('Country', new Schema({
  name, slug, code: String, confederation: String,
}, { timestamps: true }));

export const Club = model('Club', new Schema({
  name, slug, league: { type: String, default: '' },
  country: { type: Schema.Types.ObjectId, ref: 'Country' },
}, { timestamps: true }));

export const Season = model('Season', new Schema({
  name, slug, startYear: { type: Number, required: true }, isCurrent: { type: Boolean, default: false },
}, { timestamps: true }));

export const Category = model('Category', new Schema({
  name, slug, description: { type: String, default: '' }, rank: { type: Number, default: 0 },
}, { timestamps: true }));

const productSchema = new Schema({
  name, slug,
  club: { type: Schema.Types.ObjectId, ref: 'Club', default: null },
  country: { type: Schema.Types.ObjectId, ref: 'Country', default: null },
  season: { type: Schema.Types.ObjectId, ref: 'Season', required: true },
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  jerseyType: { type: String, enum: ['Home', 'Away', 'Third', 'Special'], default: 'Home' },
  gender: { type: String, enum: ['Men', 'Women', 'Kids', 'Unisex'], default: 'Unisex' },
  collectionName: { type: String, default: 'Matchday' },
  releaseYear: Number,
  description: { type: String, default: '' },
  material: { type: String, default: '' },
  authenticity: { type: String, default: '' },
  price: { type: Number, required: true, min: 0 }, // NPR
  originalPrice: { type: Number, default: null, min: 0 }, // NPR
  sizes: [{ _id: false, size: { type: String, required: true }, stock: { type: Number, default: 0, min: 0 } }],
  stock: { type: Number, default: 0 }, // total of sizes, kept in step by the hook below
  colors: [{ _id: false, name: String, hex: String }],
  pattern: { type: String, enum: ['solid', 'stripes', 'hoops', 'sash', 'halves', 'pinstripes', 'chevron', 'gradient'], default: 'solid' },
  images: [String], // front first, then back
  model3DUrl: { type: String, default: '' },
  patches: [{ _id: false, name: String, price: Number }],
  namePrice: { type: Number, default: 400 },
  numberPrice: { type: Number, default: 300 },
  sold: { type: Number, default: 0 },
  isFeatured: { type: Boolean, default: false },
  isTrending: { type: Boolean, default: false },
  isRetro: { type: Boolean, default: false },
  isNewArrival: { type: Boolean, default: false },
  isBestSeller: { type: Boolean, default: false },
  isLimited: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

productSchema.pre('validate', function () {
  this.stock = this.sizes.reduce((sum, s) => sum + (s.stock ?? 0), 0);
});

export const Product = model('Product', productSchema);
export const productRefs = [
  { path: 'club', populate: { path: 'country' } },
  { path: 'country' }, { path: 'season' }, { path: 'category' },
];
