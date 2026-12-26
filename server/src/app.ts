import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { env } from './config/env.js';
import { errorHandler } from './middleware/index.js';
import { Product } from './models/catalog.js';
import { auth } from './routes/auth.js';
import { shop } from './routes/shop.js';
import { account } from './routes/account.js';
import { admin, uploadDir } from './routes/admin.js';
import { stripeWebhook } from './routes/webhook.js';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function createApp() {
  const app = express();
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        connectSrc: ["'self'", 'blob:', 'data:', 'https:'],
        scriptSrc: ["'self'", "'wasm-unsafe-eval'", 'https://www.gstatic.com'],
        workerSrc: ["'self'", 'blob:'],
        upgradeInsecureRequests: env.production ? [] : null,
      },
    },
  }));
  app.use(compression());
  app.use(cors({ origin: env.clientUrl }));
  // Stripe signs the raw bytes, so this route must come before the JSON parser.
  app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), stripeWebhook);
  app.use(express.json({ limit: '200kb' }));
  app.use('/uploads', express.static(uploadDir, { maxAge: '30d' }));

  app.get('/api/health', (_req, res) => void res.json({ ok: true }));
  app.use('/api/auth', auth);
  app.use('/api/admin', admin);
  app.use('/api', shop);
  app.use('/api', account);
  app.use('/api', (_req, res) => void res.status(404).json({ message: 'Not found' }));

  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(`User-agent: *\nDisallow: /admin\nDisallow: /account\nSitemap: ${env.clientUrl}/sitemap.xml\n`);
  });
  app.get('/sitemap.xml', async (_req, res) => {
    const products = await Product.find({ isActive: true }).select('slug');
    const urls = ['/', '/shop', '/shop?retro=true', ...products.map((p) => `/jersey/${p.slug}`)];
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${esc(env.clientUrl + u)}</loc></url>`).join('')}</urlset>`);
  });

  // In production the API also serves the built site, adding per-product tags for link previews.
  const dist = path.resolve('../client/dist');
  if (existsSync(dist)) {
    app.use(express.static(dist, { index: false }));
    app.get('/{*splat}', async (req, res) => {
      let html = await readFile(path.join(dist, 'index.html'), 'utf8');
      const slug = req.path.match(/^\/jersey\/([a-z0-9-]+)$/)?.[1];
      const p = slug ? await Product.findOne({ slug, isActive: true }) : null;
      if (p) {
        const title = esc(`${p.name} | JerseyTown`);
        const desc = esc(p.description.slice(0, 160));
        html = html
          .replace(/<title>.*?<\/title>/, () => `<title>${title}</title>`)
          .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g, (_m, a) => a + desc)
          .replace(/(<meta property="og:title" content=")[^"]*/, (_m, a) => a + title);
        if (p.images[0]) {
          const image = p.images[0].startsWith('http') ? p.images[0] : env.clientUrl + p.images[0];
          html = html.replace('</head>', () => `<meta property="og:image" content="${esc(image)}"></head>`);
        }
      }
      res.type('html').send(html);
    });
  }
  app.use(errorHandler);
  return app;
}
