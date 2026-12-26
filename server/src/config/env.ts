import 'dotenv/config';
import { randomBytes } from 'node:crypto';

const e = process.env;
const production = e.NODE_ENV === 'production';

if (production && (!e.JWT_SECRET || e.JWT_SECRET.length < 32)) {
  throw new Error('JWT_SECRET (32+ characters) is required in production');
}

export const env = {
  production,
  port: Number(e.PORT ?? 5000),
  mongoUri: e.MONGODB_URI || 'mongodb://127.0.0.1:27017/jerseytown',
  // In development a missing secret is replaced per process, so sessions end on restart.
  jwtSecret: e.JWT_SECRET || randomBytes(32).toString('hex'),
  clientUrl: e.CLIENT_URL || 'http://localhost:5173',
  adminEmail: e.ADMIN_EMAIL || 'admin@example.com',
  adminPassword: e.ADMIN_PASSWORD || '',
  shipping: {
    valley: Number(e.SHIPPING_VALLEY ?? 150),
    outside: Number(e.SHIPPING_OUTSIDE ?? 250),
    freeAbove: Number(e.FREE_SHIPPING_ABOVE ?? 8000),
  },
  stripe: {
    secretKey: e.STRIPE_SECRET_KEY || '',
    webhookSecret: e.STRIPE_WEBHOOK_SECRET || '',
    currency: (e.STRIPE_CURRENCY || 'npr').toLowerCase(),
  },
  cloudinary: {
    cloudName: e.CLOUDINARY_CLOUD_NAME || '',
    apiKey: e.CLOUDINARY_API_KEY || '',
    apiSecret: e.CLOUDINARY_API_SECRET || '',
  },
};
