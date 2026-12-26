import { Router } from 'express';
import bcrypt from 'bcrypt';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { User } from '../models/commerce.js';
import { HttpError, parse, requireAuth, signToken } from '../middleware/index.js';

export const auth = Router();
const limiter = rateLimit({ windowMs: 15 * 60_000, limit: 30, message: { message: 'Too many attempts. Try again later.' } });

const email = z.email().max(120).transform((s) => s.toLowerCase());
const password = z.string().min(8, 'Use at least 8 characters').max(72);
const publicUser = (u: any) => ({ id: u.id, name: u.name, email: u.email, role: u.role, addresses: u.addresses });

auth.post('/register', limiter, async (req, res) => {
  const body = parse(z.object({ name: z.string().trim().min(2).max(60), email, password }), req.body);
  if (await User.exists({ email: body.email })) throw new HttpError(409, 'An account with this email already exists');
  const user = await User.create({ name: body.name, email: body.email, passwordHash: await bcrypt.hash(body.password, 12) });
  res.status(201).json({ token: signToken(user.id), user: publicUser(user) });
});

auth.post('/login', limiter, async (req, res) => {
  const body = parse(z.object({ email, password: z.string().max(72) }), req.body);
  const user = await User.findOne({ email: body.email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
    throw new HttpError(401, 'Email or password is incorrect');
  }
  res.json({ token: signToken(user.id), user: publicUser(user) });
});

// Tokens are stateless, so logout is handled by the client discarding its token.
auth.get('/me', requireAuth, async (req, res) => {
  res.json(publicUser(await User.findById(req.user!.id)));
});

const address = z.object({
  fullName: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^\+?[\d\s-]{7,16}$/, 'Enter a valid phone number'),
  line1: z.string().trim().min(3).max(160),
  city: z.string().trim().min(2).max(60),
  district: z.string().trim().max(60).default(''),
  region: z.enum(['valley', 'outside']),
});
export const addressSchema = address;

auth.put('/profile', requireAuth, async (req, res) => {
  const body = parse(z.object({
    name: z.string().trim().min(2).max(60).optional(),
    addresses: z.array(address).max(6).optional(),
  }), req.body);
  res.json(publicUser(await User.findByIdAndUpdate(req.user!.id, body, { returnDocument: 'after' })));
});
