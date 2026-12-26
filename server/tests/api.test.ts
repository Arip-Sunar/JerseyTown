import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';
process.env.ADMIN_EMAIL = 'admin@test.local';
process.env.ADMIN_PASSWORD = 'admin-test-password';
// A separate database that is dropped afterwards.
const uri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/jerseytown_test';

let base = '';
let server: import('node:http').Server;

const call = async (method: string, url: string, body?: unknown, token?: string) => {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() as any };
};

before(async () => {
  await mongoose.connect(uri);
  await mongoose.connection.dropDatabase();
  const { seed } = await import('../src/seed.js');
  const { createApp } = await import('../src/app.js');
  await seed();
  server = createApp().listen(0);
  base = `http://127.0.0.1:${(server.address() as any).port}/api`;
});
after(async () => {
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

const address = { fullName: 'Test Buyer', phone: '9800000000', line1: 'Ward 1', city: 'Pokhara', region: 'outside' };
const product = async () => (await call('GET', '/products?club=barcelona&type=Home')).body.items[0];

test('filters, search and sorting', async () => {
  const retro = (await call('GET', '/products?retro=true&sort=price-asc&limit=60')).body.items;
  assert.ok(retro.length > 3 && retro.every((p: any) => p.isRetro));
  assert.deepEqual(retro.map((p: any) => p.price), retro.map((p: any) => p.price).sort((a: number, b: number) => a - b));
  assert.ok((await call('GET', '/products?q=argentina')).body.total >= 2);
  assert.equal((await call('GET', '/products?q=.*(')).body.total, 0);
  assert.equal((await call('GET', '/products?club=nope')).body.total, 0);
});

test('roles are enforced', async () => {
  const reg = await call('POST', '/auth/register', { name: 'Eve', email: 'eve@test.local', password: 'password123', role: 'admin' });
  assert.equal(reg.body.user.role, 'customer');
  assert.equal((await call('GET', '/admin/stats', undefined, reg.body.token)).status, 403);
  assert.equal((await call('GET', '/admin/stats')).status, 401);
  assert.equal((await call('POST', '/auth/login', { email: 'eve@test.local', password: 'wrongpass1' })).status, 401);
});

test('server prices the order, reserves stock and restores it on cancel', async () => {
  const token = (await call('POST', '/auth/register', { name: 'Buyer', email: 'b@test.local', password: 'password123' })).body.token;
  const p = await product();
  const before = p.sizes.find((s: any) => s.size === 'M').stock;
  const items = [{ product: p._id, size: 'M', quantity: 2, playerName: 'Sam', playerNumber: '7', unitPrice: 1 }];
  const res = await call('POST', '/orders', { items, address, coupon: 'welcome10', paymentMethod: 'cod' }, token);
  assert.equal(res.status, 201);
  const subtotal = (p.price + p.namePrice + p.numberPrice) * 2;
  const discount = Math.round(subtotal * 0.1);
  assert.equal(res.body.order.total, subtotal - discount + (subtotal - discount >= 8000 ? 0 : 250));
  assert.equal((await product()).sizes.find((s: any) => s.size === 'M').stock, before - 2);
  assert.equal((await call('POST', `/orders/${res.body.order._id}/cancel`, {}, token)).body.status, 'cancelled');
  assert.equal((await product()).sizes.find((s: any) => s.size === 'M').stock, before);

  const other = (await call('POST', '/auth/register', { name: 'Other', email: 'o@test.local', password: 'password123' })).body.token;
  assert.equal((await call('GET', `/orders/${res.body.order._id}`, undefined, other)).status, 404);
  assert.equal((await call('POST', '/orders', { items, address, paymentMethod: 'stripe' }, token)).status, 400);
});

test('cannot oversell, even across two lines', async () => {
  const p = await product();
  const size = p.sizes.find((s: any) => s.stock > 0 && s.stock < 10);
  const line = { product: p._id, size: size.size, quantity: size.stock };
  assert.equal((await call('POST', '/quote', { items: [line, { ...line, quantity: 1 }] })).status, 409);
});

test('admin manages the catalogue', async () => {
  const token = (await call('POST', '/auth/login', { email: 'admin@test.local', password: 'admin-test-password' })).body.token;
  const p = (await call('GET', '/admin/products', undefined, token)).body[0];
  const body = { ...p, club: p.club?._id ?? null, country: p.country?._id ?? null, season: p.season._id, category: p.category._id, price: 999, name: 'Edited Test Jersey', slug: '' };
  const edited = await call('PUT', `/admin/products/${p._id}`, body, token);
  assert.equal(edited.body.slug, 'edited-test-jersey');
  assert.equal(edited.body.price, 999);
  assert.equal((await call('DELETE', `/admin/ref/seasons/${p.season._id}`, undefined, token)).status, 409);
  assert.equal((await call('DELETE', `/admin/products/${p._id}`, undefined, token)).status, 204);

  const fd = new FormData();
  fd.append('file', new Blob(['<svg onload=alert(1)>']), 'x.png');
  const up = await fetch(`${base}/admin/upload`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd });
  assert.equal(up.status, 415);
});
