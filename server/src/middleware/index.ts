import type { ErrorRequestHandler, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { z, ZodError } from 'zod';
import { env } from '../config/env.js';
import { User } from '../models/commerce.js';

declare global {
  namespace Express {
    interface Request { user?: { id: string; role: string } }
  }
}

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export const signToken = (id: string) => jwt.sign({ sub: id }, env.jwtSecret, { expiresIn: '7d' });

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!token) throw new HttpError(401, 'Please sign in');
  let id: string;
  try {
    id = String((jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] }) as jwt.JwtPayload).sub);
  } catch {
    throw new HttpError(401, 'Your session has expired. Please sign in again.');
  }
  // Read the role from the database so a removed or demoted account loses access at once.
  const user = await User.findById(id);
  if (!user) throw new HttpError(401, 'Account not found');
  req.user = { id, role: user.role };
  next();
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') throw new HttpError(403, 'Admin access required');
  next();
};

export const parse = <T extends z.ZodType>(schema: T, data: unknown): z.infer<T> => schema.parse(data);

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    const i = err.issues[0];
    return void res.status(400).json({ message: `${i.path.join('.') || 'input'}: ${i.message}` });
  }
  if (err?.code === 11000) return void res.status(409).json({ message: 'That value already exists' });
  if (err?.name === 'CastError' || err?.name === 'ValidationError') {
    return void res.status(400).json({ message: err.message });
  }
  const status = err instanceof HttpError ? err.status : (err?.status ?? err?.statusCode ?? 500);
  if (status >= 500) console.error(err);
  res.status(status).json({ message: status >= 500 ? 'Something went wrong' : err.message });
};
