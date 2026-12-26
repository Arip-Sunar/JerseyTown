import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { ErrorState, Spinner } from '../../components/ui';
import { api, useApi } from '../../lib/api';
import { npr, useSeo } from '../../lib/format';
import type { Order } from '../../lib/types';
import { ProductsTab, FeaturedTab } from './Products';
import { RefTab } from './RefTab';

const tabs = ['overview', 'products', 'homepage', 'orders', 'customers', 'clubs', 'countries', 'categories', 'seasons', 'coupons'] as const;

export const Table = ({ head, children }: { head: string[]; children: React.ReactNode }) => (
  <div className="card overflow-x-auto">
    <table className="w-full min-w-[36rem] text-left text-sm [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-3">
      <thead className="text-xs text-muted uppercase"><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody className="divide-y divide-white/8">{children}</tbody>
    </table>
  </div>
);

export function Load<T>({ path, children }: { path: string; children: (data: T, reload: () => void) => React.ReactNode }) {
  const { data, error, reload } = useApi<T>(path);
  const [last, setLast] = useState<T>();
  if (data && data !== last) setLast(data); // keep the table on screen while refreshing
  if (error) return <ErrorState message={error} retry={reload} />;
  const shown = data ?? last;
  return shown ? <>{children(shown, reload)}</> : <Spinner />;
}

function Overview() {
  return (
    <Load<{ products: number; customers: number; orders: number; orderValue: number; lowStock: { _id: string; name: string; stock: number }[] }> path="/admin/stats">
      {(s) => (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[['Products', s.products], ['Customers', s.customers], ['Orders', s.orders], ['Order value', npr(s.orderValue)]].map(([k, v]) => (
              <div key={k} className="card p-5"><p className="text-xs text-muted">{k}</p><p className="display mt-1 text-3xl">{v}</p></div>
            ))}
          </div>
          <h2 className="display mt-8 mb-3 text-2xl">Low stock</h2>
          {s.lowStock.length ? <Table head={['Jersey', 'Units left']}>{s.lowStock.map((p) => <tr key={p._id}><td>{p.name}</td><td>{p.stock}</td></tr>)}</Table> : <p className="text-muted">Nothing is running low.</p>}
        </>
      )}
    </Load>
  );
}

function Orders() {
  const { toast } = useApp();
  return (
    <Load<Order[]> path="/admin/orders">
      {(orders, reload) => {
        const update = (id: string, body: object) => api(`/admin/orders/${id}`, { method: 'PUT', body }).then(() => toast('Order updated')).catch((e) => toast(e.message)).finally(reload);
        return (
          <Table head={['Order', 'Customer', 'Items', 'Total', 'Payment', 'Status']}>
            {orders.map((o) => (
              <tr key={o._id}>
                <td><strong>{o.number}</strong><span className="block text-xs text-muted">{new Date(o.createdAt).toLocaleDateString()}</span></td>
                <td>{o.address.fullName}<span className="block text-xs text-muted">{o.address.phone} · {o.address.line1}, {o.address.city}</span></td>
                <td className="text-xs">{o.items.map((i, n) => <span key={n} className="block">{i.quantity}× {i.name} ({i.size}) {i.playerName} {i.playerNumber && `#${i.playerNumber}`} {i.patch}</span>)}</td>
                <td>{npr(o.total)}</td>
                <td>{o.paymentMethod.toUpperCase()}
                  <select aria-label="Payment status" className="field mt-1 !py-1" value={o.paymentStatus} disabled={o.status === 'cancelled'} onChange={(e) => update(o._id, { paymentStatus: e.target.value })}>
                    <option>unpaid</option><option>paid</option>
                  </select>
                </td>
                <td>
                  <select aria-label="Order status" className="field !py-1" value={o.status} disabled={o.status === 'cancelled'}
                    onChange={(e) => (e.target.value !== 'cancelled' || confirm(`Cancel order ${o.number}?`)) && update(o._id, { status: e.target.value })}>
                    {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </Table>
        );
      }}
    </Load>
  );
}

export default function AdminPage() {
  const { user, authReady } = useApp();
  const [params, setParams] = useSearchParams();
  const tab = tabs.find((t) => t === params.get('tab')) ?? 'overview';
  useSeo('Admin');
  // The API enforces the role; this only avoids showing an unusable screen.
  if (!authReady) return <Spinner />;
  if (!user) return <Navigate to="/login?next=/admin" replace />;
  if (user.role !== 'admin') return <ErrorState message="This area is for administrators." />;

  return (
    <div className="wrap pt-10">
      <h1 className="display mb-6 text-5xl">Admin</h1>
      <div className="mb-6 flex flex-wrap gap-2" role="tablist">
        {tabs.map((t) => <button key={t} role="tab" aria-selected={t === tab} className={`chip capitalize ${t === tab ? 'chip-on' : ''}`} onClick={() => setParams({ tab: t })}>{t}</button>)}
      </div>
      {tab === 'overview' && <Overview />}
      {tab === 'products' && <ProductsTab />}
      {tab === 'homepage' && <FeaturedTab />}
      {tab === 'orders' && <Orders />}
      {tab === 'customers' && (
        <Load<{ _id: string; name: string; email: string; createdAt: string }[]> path="/admin/customers">
          {(list) => <Table head={['Name', 'Email', 'Joined']}>{list.map((c) => <tr key={c._id}><td>{c.name}</td><td>{c.email}</td><td>{new Date(c.createdAt).toLocaleDateString()}</td></tr>)}</Table>}
        </Load>
      )}
      {(tab === 'clubs' || tab === 'countries' || tab === 'categories' || tab === 'seasons' || tab === 'coupons') && <RefTab key={tab} kind={tab} />}
    </div>
  );
}
