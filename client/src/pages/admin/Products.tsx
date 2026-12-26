import { useState, type FormEvent } from 'react';
import { useApp } from '../../context/AppContext';
import { Field, Modal } from '../../components/ui';
import { api } from '../../lib/api';
import { npr } from '../../lib/format';
import type { Product } from '../../lib/types';
import { Load, Table } from './AdminPage';

const flags = [['isFeatured', 'Featured'], ['isTrending', 'Trending'], ['isRetro', 'Retro'], ['isNewArrival', 'New'], ['isBestSeller', 'Best seller'], ['isLimited', 'Limited'], ['isActive', 'Visible']] as const;
const patterns = ['solid', 'stripes', 'hoops', 'sash', 'halves', 'pinstripes', 'chevron', 'gradient'];

/** "A:1, B:2" style text keeps sizes and patches quick to edit. */
const pairs = (text: string) => text.split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
  const i = s.lastIndexOf(':');
  return [s.slice(0, i).trim(), Number(s.slice(i + 1))] as const;
});

function ProductForm({ product: p, onDone }: { product: Product | null; onDone: () => void }) {
  const { meta, toast } = useApp();
  const [images, setImages] = useState(p?.images ?? []);
  const [model, setModel] = useState(p?.model3DUrl ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const upload = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return (await api<{ url: string }>('/admin/upload', { method: 'POST', body: fd })).url;
  };
  const attach = async (files: FileList | null, kind: 'image' | 'model') => {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const f of files) {
        const url = await upload(f);
        if (kind === 'model') setModel(url); else setImages((x) => [...x, url]);
      }
      setError('');
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const s = (k: string) => String(fd.get(k) ?? '');
    const n = (k: string) => Number(fd.get(k));
    const [kind, teamId] = s('team').split(':');
    const body = {
      name: s('name'), slug: s('slug'), club: kind === 'club' ? teamId : null, country: kind === 'country' ? teamId : null,
      season: s('season'), category: s('category'), jerseyType: s('jerseyType'), gender: s('gender'), pattern: s('pattern'),
      collectionName: s('collectionName'), releaseYear: n('releaseYear'), description: s('description'), material: s('material'), authenticity: s('authenticity'),
      price: n('price'), originalPrice: s('originalPrice') ? n('originalPrice') : null, namePrice: n('namePrice'), numberPrice: n('numberPrice'),
      sizes: pairs(s('sizes')).map(([size, stock]) => ({ size, stock })),
      patches: pairs(s('patches')).map(([name, price]) => ({ name, price })),
      colors: [1, 2].map((i) => ({ name: s(`colorName${i}`) || `Colour ${i}`, hex: s(`color${i}`) })),
      images, model3DUrl: model.trim(),
      ...Object.fromEntries(flags.map(([k]) => [k, fd.get(k) === 'on'])),
    };
    setBusy(true);
    try {
      await api(p ? `/admin/products/${p._id}` : '/admin/products', { method: p ? 'PUT' : 'POST', body });
      toast('Jersey saved');
      onDone();
    } catch (err) { setError((err as Error).message); setBusy(false); }
  };

  const select = (name: string, label: string, value: string | undefined, options: [string, string][]) => (
    <label className="text-sm font-semibold text-muted">{label}
      <select name={name} required className="field mt-1.5 text-white" defaultValue={value}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    </label>
  );
  const ids = (list: { _id: string; name: string }[] = []) => list.map((x) => [x._id, x.name] as [string, string]);
  const same = (list: string[]) => list.map((x) => [x, x] as [string, string]);

  return (
    <form onSubmit={submit} className="grid gap-4 p-6 sm:grid-cols-2">
      <h2 className="display text-3xl sm:col-span-2">{p ? 'Edit jersey' : 'Add jersey'}</h2>
      <Field label="Name" name="name" required defaultValue={p?.name} />
      <Field label="URL slug (blank = from name)" name="slug" defaultValue={p?.slug} />
      {select('team', 'Club or country', p ? (p.club ? `club:${p.club._id}` : `country:${p.country?._id}`) : undefined,
        [...ids(meta?.clubs).map(([v, l]) => [`club:${v}`, l] as [string, string]), ...ids(meta?.countries).map(([v, l]) => [`country:${v}`, `${l} (national)`] as [string, string])])}
      {select('season', 'Season', p?.season._id, ids(meta?.seasons))}
      {select('category', 'Category', p?.category._id, ids(meta?.categories))}
      {select('jerseyType', 'Kit', p?.jerseyType, same(['Home', 'Away', 'Third', 'Special']))}
      {select('gender', 'Gender', p?.gender ?? 'Unisex', same(['Men', 'Women', 'Kids', 'Unisex']))}
      <Field label="Collection" name="collectionName" defaultValue={p?.collectionName ?? 'New Season'} />
      <Field label="Release year" name="releaseYear" type="number" required min={1900} max={2100} defaultValue={p?.releaseYear ?? new Date().getFullYear()} />
      <Field label="Price (NPR)" name="price" type="number" required min={0} defaultValue={p?.price} />
      <Field label="Original price (NPR, for a discount)" name="originalPrice" type="number" min={0} defaultValue={p?.originalPrice ?? ''} />
      <Field label="Name printing (NPR)" name="namePrice" type="number" min={0} defaultValue={p?.namePrice ?? 400} />
      <Field label="Number printing (NPR)" name="numberPrice" type="number" min={0} defaultValue={p?.numberPrice ?? 300} />
      <Field label="Stock by size" name="sizes" required pattern="\s*([^:,]+:\s*\d+\s*,?\s*)+" defaultValue={p?.sizes.map((x) => `${x.size}:${x.stock}`).join(', ') ?? 'S:0, M:0, L:0, XL:0'} />
      <Field label="Patches (name:price, …)" name="patches" pattern="\s*([^:,]+:\s*\d+\s*,?\s*)*" defaultValue={p?.patches.map((x) => `${x.name}:${x.price}`).join(', ')} />
      {[1, 2].map((i) => (
        <div key={i} className="flex items-end gap-2">
          <Field className="flex-1" label={`Colour ${i} name`} name={`colorName${i}`} defaultValue={p?.colors[i - 1]?.name} />
          <input type="color" name={`color${i}`} aria-label={`Colour ${i}`} className="h-10 w-14" defaultValue={p?.colors[i - 1]?.hex ?? (i === 1 ? '#1f3a93' : '#ffffff')} />
        </div>
      ))}
      {select('pattern', 'Placeholder pattern', p?.pattern, same(patterns))}
      <Field label="Material" name="material" defaultValue={p?.material} />
      {(['description', 'authenticity'] as const).map((k) => (
        <label key={k} className="text-sm font-semibold text-muted capitalize sm:col-span-2">{k}
          <textarea name={k} rows={3} className="field mt-1.5 text-white normal-case" defaultValue={p?.[k]} />
        </label>
      ))}
      <div className="text-sm sm:col-span-2">
        <label className="font-semibold text-muted">Product images (front first, then back)
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="field mt-1.5" onChange={(e) => attach(e.target.files, 'image')} />
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          {images.map((u, i) => <button type="button" key={u} title="Remove" onClick={() => setImages(images.filter((_, n) => n !== i))} className="relative"><img src={u} alt="" className="size-16 rounded-lg object-cover" /><span className="absolute top-0 right-0 rounded bg-black/80 px-1">×</span></button>)}
        </div>
      </div>
      <div className="text-sm sm:col-span-2">
        <label className="font-semibold text-muted">3D model (.glb, or self-contained .gltf)
          <input type="file" accept=".glb,.gltf" className="field mt-1.5" onChange={(e) => attach(e.target.files, 'model')} />
        </label>
        <input className="field mt-2" aria-label="3D model URL" placeholder="…or paste a model URL (https)" value={model} onChange={(e) => setModel(e.target.value)} />
      </div>
      <div className="flex flex-wrap gap-4 text-sm sm:col-span-2">
        {flags.map(([k, label]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" name={k} defaultChecked={p ? p[k] : k === 'isActive'} />{label}</label>)}
      </div>
      {error && <p role="alert" className="text-red-400 sm:col-span-2">{error}</p>}
      <button className="btn-primary sm:col-span-2" disabled={busy}>{busy ? 'Working…' : 'Save jersey'}</button>
    </form>
  );
}

export function ProductsTab() {
  const { toast } = useApp();
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  return (
    <Load<Product[]> path="/admin/products">
      {(products, reload) => (
        <>
          <button className="btn-primary mb-4" onClick={() => setEditing('new')}>Add jersey</button>
          <Table head={['Jersey', 'Price', 'Stock', 'Visible', '']}>
            {products.map((p) => (
              <tr key={p._id}>
                <td className="font-semibold">{p.name}</td><td>{npr(p.price)}</td><td>{p.stock}</td><td>{p.isActive ? 'Yes' : 'No'}</td>
                <td className="whitespace-nowrap">
                  <button className="mr-3 font-bold text-lime" onClick={() => setEditing(p)}>Edit</button>
                  <button className="text-red-400" onClick={() => confirm(`Delete ${p.name}?`) && api(`/admin/products/${p._id}`, { method: 'DELETE' }).then(reload).catch((e) => toast(e.message))}>Delete</button>
                </td>
              </tr>
            ))}
          </Table>
          {editing && (
            <Modal label="Jersey editor" onClose={() => setEditing(null)}>
              <ProductForm product={editing === 'new' ? null : editing} onDone={() => { setEditing(null); reload(); }} />
            </Modal>
          )}
        </>
      )}
    </Load>
  );
}

export function FeaturedTab() {
  const { toast } = useApp();
  return (
    <Load<Product[]> path="/admin/products">
      {(products, reload) => (
        <>
          <p className="mb-3 text-sm text-muted">Tick a box to place a jersey in that home page section. Each section shows up to four.</p>
          <Table head={['Jersey', ...flags.map((f) => f[1])]}>
            {products.map((p) => (
              <tr key={p._id}>
                <td className="font-semibold">{p.name}</td>
                {flags.map(([k, label]) => (
                  <td key={k}><input type="checkbox" aria-label={`${label}: ${p.name}`} checked={p[k]}
                    onChange={(e) => api(`/admin/products/${p._id}/flags`, { method: 'PATCH', body: { [k]: e.target.checked } }).then(reload).catch((err) => toast(err.message))} /></td>
                ))}
              </tr>
            ))}
          </Table>
        </>
      )}
    </Load>
  );
}
