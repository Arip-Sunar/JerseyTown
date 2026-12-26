import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BuyBox, emptyChoice, unitPrice } from '../components/product/BuyBox';
import { JerseyArt } from '../components/product/JerseyArt';
import { ProductGrid } from '../components/product/ProductCard';
import { LazyViewer } from '../components/three/LazyViewer';
import { ErrorState, Heading, Spinner } from '../components/ui';
import { useApi } from '../lib/api';
import { discountOf, npr, teamOf, useSeo } from '../lib/format';
import type { Product } from '../lib/types';

function Detail({ product: p }: { product: Product }) {
  const { meta, wishlist, toggleWish } = useApp();
  const [choice, setChoice] = useState(emptyChoice);
  // Uploaded photos lead when there is no real 3D model; the generated mockup is only an illustration.
  const [mode, setMode] = useState<'3d' | 'front' | 'back'>(p.model3DUrl || !p.images.length ? '3d' : 'front');
  const [face, setFace] = useState<'front' | 'back'>('front');
  const off = discountOf(p);
  useSeo(p.name, p.description, p.images[0]);

  const update = (c: typeof choice) => {
    if (c.playerName !== choice.playerName || c.playerNumber !== choice.playerNumber) {
      setFace('back');
      if (mode !== '3d') setMode('back');
    }
    setChoice(c);
  };
  const art = (view: 'front' | 'back') => (
    <JerseyArt product={p} view={view} playerName={choice.playerName} playerNumber={choice.playerNumber} className="h-full w-full p-6 pb-16" />
  );
  const facts = [
    ['Club / country', teamOf(p)], ['Season', p.season.name], ['Collection', p.collectionName], ['Kit', p.jerseyType],
    ['Release year', p.releaseYear], ['Category', p.category.name], ['Fit', p.gender], ['Material', p.material],
    ['Colours', p.colors.map((c) => c.name).join(', ')], ['Sizes', p.sizes.map((s) => s.size).join(', ')],
    ['Stock', p.stock === 0 ? 'Sold out' : p.stock < 8 ? `Low stock (${p.stock})` : 'In stock'],
  ];
  const ship = meta?.shipping;

  return (
    <div className="wrap pt-6">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-muted">
        <Link to="/shop" className="hover:text-lime">All jerseys</Link> / <Link to={`/shop?${p.club ? `club=${p.club.slug}` : `country=${p.country!.slug}`}`} className="hover:text-lime">{teamOf(p)}</Link>
      </nav>
      <div className="grid items-start gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div className="lg:sticky lg:top-24">
          <div className="card relative h-[26rem] overflow-hidden sm:h-[38rem]" style={{ background: `radial-gradient(ellipse at 50% 35%, ${p.colors[0].hex}45, #171E2B 65%)` }}>
            <span className="display pointer-events-none absolute top-4 left-5 text-6xl text-white/[0.06] sm:text-8xl" aria-hidden>{p.season.name}</span>
            {mode === '3d'
              ? <LazyViewer modelUrl={p.model3DUrl || undefined} colors={p.colors} pattern={p.pattern} playerName={choice.playerName} playerNumber={choice.playerNumber}
                  patch={choice.patch} view={face} fallback={art(face)} />
              : art(mode)}
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {(['3d', 'front', 'back'] as const).map((m) => (
              <button key={m} className={`chip capitalize ${mode === m ? 'chip-on' : ''}`} aria-pressed={mode === m} onClick={() => setMode(m)}>{m === '3d' ? '3D view' : m}</button>
            ))}
          </div>
          {!p.model3DUrl && <p className="mt-2 text-center text-xs text-muted">The 3D shirt is an illustrative mockup, not a scan of this product.</p>}
        </div>

        <div>
          <p className="eyebrow">{teamOf(p)} · {p.season.name}</p>
          <h1 className="display mt-2 text-4xl sm:text-5xl">{p.name}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <strong className="text-3xl">{npr(unitPrice(p, choice))}</strong>
            {unitPrice(p, choice) > p.price && <span className="text-xs text-muted">includes personalisation</span>}
            {off > 0 && <><s className="text-muted">{npr(p.originalPrice! + unitPrice(p, choice) - p.price)}</s><span className="rounded-full bg-lime px-3 py-1 text-xs font-black text-ink">-{off}%</span></>}
            <button className="btn-ghost ml-auto !px-4 !py-2" onClick={() => toggleWish(p._id)}>
              <Heart size={15} className={wishlist.includes(p._id) ? 'fill-lime text-lime' : ''} /> {wishlist.includes(p._id) ? 'Saved' : 'Wishlist'}
            </button>
          </div>
          <p className="my-5 text-muted">{p.description}</p>
          <BuyBox product={p} choice={choice} onChange={update} />

          <dl className="card mt-8 grid grid-cols-2 gap-x-4 gap-y-3 p-5 text-sm">
            {facts.map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
          </dl>
          <div className="mt-4 space-y-2">
            <details className="card p-5" open>
              <summary className="cursor-pointer font-bold">Quality categories explained</summary>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                {meta?.categories.map((c) => <li key={c._id} className={c._id === p.category._id ? 'text-white' : ''}><strong>{c.name}:</strong> {c.description}</li>)}
              </ul>
            </details>
            <details className="card p-5"><summary className="cursor-pointer font-bold">Authenticity</summary><p className="mt-3 text-sm text-muted">{p.authenticity || 'Ask us about the source of this shirt before ordering.'}</p></details>
            <details className="card p-5"><summary className="cursor-pointer font-bold">Shipping</summary>
              <p className="mt-3 text-sm text-muted">{ship ? `Kathmandu Valley ${npr(ship.valley)}, elsewhere in Nepal ${npr(ship.outside)}. Free on orders of ${npr(ship.freeAbove)} or more.` : 'Shipping is calculated at checkout.'}</p>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProductPage() {
  const { slug } = useParams();
  const { data, error, loading, reload } = useApi<{ product: Product; related: Product[] }>(`/products/${slug}`);
  if (loading) return <Spinner />;
  if (error || !data) return <ErrorState message={error ?? 'Not found'} retry={reload} />;
  return (
    <>
      <Detail key={data.product._id} product={data.product} />
      {data.related.length > 0 && <section className="wrap mt-20"><Heading eyebrow="Keep exploring" title="You may also like" /><ProductGrid products={data.related} /></section>}
    </>
  );
}
