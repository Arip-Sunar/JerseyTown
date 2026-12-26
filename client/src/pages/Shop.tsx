import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GridSkeleton, ProductGrid } from '../components/product/ProductCard';
import { Empty, ErrorState } from '../components/ui';
import { useApi } from '../lib/api';
import { useSeo } from '../lib/format';
import type { Product } from '../lib/types';

const toggles = [['inStock', 'In stock only'], ['newArrival', 'New arrivals'], ['bestSeller', 'Best sellers'], ['retro', 'Retro'], ['limited', 'Limited edition']];

export default function Shop() {
  const { meta } = useApp();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const list = params.get('view') === 'list';
  const query = new URLSearchParams(params);
  query.delete('view');
  const { data, error, loading, reload } = useApi<{ items: Product[]; total: number; page: number; pages: number }>(`/products?${query}`);

  const set = (key: string, value: string, replace = false) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page' && key !== 'view') next.delete('page');
    setParams(next, { replace });
  };

  const team = meta?.clubs.find((c) => c.slug === params.get('club'))?.name ?? meta?.countries.find((c) => c.slug === params.get('country'))?.name;
  const title = team ? `${team} jerseys` : params.get('retro') ? 'Retro collection' : params.get('newArrival') ? 'New arrivals' : params.get('q') ? `Results for “${params.get('q')}”` : 'All jerseys';
  useSeo(title, `Shop ${title.toLowerCase()} at JerseyTown.`);

  const select = (key: string, label: string, options: (string | [string, string])[] = []) => (
    <label className="block text-xs font-bold text-muted">{label}
      <select className="field mt-1 text-white" value={params.get(key) ?? ''} onChange={(e) => set(key, e.target.value)}>
        <option value="">Any</option>
        {options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}
      </select>
    </label>
  );
  const bySlug = (items?: { slug: string; name: string }[]) => items?.map((i) => [i.slug, i.name] as [string, string]);
  const priceInput = (key: string, label: string) => (
    <input key={params.get(key) ?? key} className="field" type="number" min="0" step="100" aria-label={label} placeholder={label} defaultValue={params.get(key) ?? ''}
      onBlur={(e) => e.target.value !== (params.get(key) ?? '') && set(key, e.target.value)} onKeyDown={(e) => e.key === 'Enter' && set(key, e.currentTarget.value)} />
  );

  return (
    <div className="wrap pt-10">
      <p className="eyebrow mb-2">{data ? `${data.total} jerseys` : 'Browsing'}</p>
      <h1 className="display mb-8 text-5xl sm:text-7xl">{title}</h1>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <input key={params.get('q') ?? ''} className="field !rounded-full sm:!w-auto sm:min-w-0 sm:flex-1" type="search" aria-label="Search" placeholder="Search jerseys, clubs, countries"
          defaultValue={params.get('q') ?? ''} onKeyDown={(e) => e.key === 'Enter' && set('q', e.currentTarget.value.trim())} />
        <button className="btn-ghost !py-2.5 lg:hidden" aria-expanded={open} onClick={() => setOpen(!open)}><SlidersHorizontal size={15} /> Filters</button>
        <select aria-label="Sort by" className="field !w-auto !rounded-full" value={params.get('sort') ?? 'newest'} onChange={(e) => set('sort', e.target.value)}>
          <option value="newest">Newest</option><option value="popular">Popularity</option>
          <option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option>
        </select>
        <div className="flex rounded-full border border-white/15 p-1">
          {([['grid', LayoutGrid], ['list', List]] as const).map(([v, Icon]) => (
            <button key={v} aria-label={`${v} view`} aria-pressed={list === (v === 'list')} className={`rounded-full p-2 ${list === (v === 'list') ? 'bg-lime text-ink' : ''}`}
              onClick={() => set('view', v === 'list' ? 'list' : '')}><Icon size={15} /></button>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[15rem_1fr]">
        <aside aria-label="Filters" className={`card space-y-3 p-5 ${open ? 'grid grid-cols-2 gap-3 space-y-0 lg:block lg:space-y-3' : 'hidden lg:block'}`}>
          {select('club', 'Club', bySlug(meta?.clubs))}
          {select('country', 'Country', bySlug(meta?.countries))}
          {select('league', 'League', meta?.leagues)}
          {select('season', 'Season', bySlug(meta?.seasons))}
          {select('type', 'Jersey type', ['Home', 'Away', 'Third', 'Special'])}
          {select('category', 'Category', bySlug(meta?.categories))}
          {select('gender', 'Gender', ['Men', 'Women', 'Kids', 'Unisex'])}
          {select('size', 'Size', ['S', 'M', 'L', 'XL', 'XXL'])}
          <fieldset className="col-span-2">
            <legend className="mb-1 text-xs font-bold text-muted">Price (NPR)</legend>
            <div className="grid grid-cols-2 gap-2">{priceInput('minPrice', 'Min')}{priceInput('maxPrice', 'Max')}</div>
          </fieldset>
          <div className="col-span-2 space-y-2 pt-1">
            {toggles.map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-4 accent-[#D7FF3F]" checked={params.has(key)} onChange={(e) => set(key, e.target.checked ? 'true' : '')} />{label}
              </label>
            ))}
          </div>
          <button className="col-span-2 text-sm font-bold text-lime underline" onClick={() => setParams({})}>Clear all</button>
        </aside>

        <div>
          {loading && <GridSkeleton count={8} />}
          {error && <ErrorState message={error} retry={reload} />}
          {data && !data.items.length && (
            <Empty title="No jerseys match"><p>Try removing a filter or searching for something else.</p><button className="btn-primary" onClick={() => setParams({})}>Clear filters</button></Empty>
          )}
          {data && data.items.length > 0 && (
            <div className={list ? '' : '[&>div]:lg:grid-cols-3'}>
              <ProductGrid products={data.items} list={list} />
            </div>
          )}
          {data && data.pages > 1 && (
            <nav aria-label="Pagination" className="mt-10 flex flex-wrap justify-center gap-2">
              {Array.from({ length: data.pages }, (_, i) => (
                <button key={i} aria-current={data.page === i + 1 ? 'page' : undefined} className={`chip min-w-11 ${data.page === i + 1 ? 'chip-on' : ''}`}
                  onClick={() => { set('page', i ? String(i + 1) : ''); scrollTo({ top: 0, behavior: 'smooth' }); }}>{i + 1}</button>
              ))}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
