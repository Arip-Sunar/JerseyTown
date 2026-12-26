import { motion } from 'framer-motion';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { discountOf, npr, teamOf } from '../../lib/format';
import type { Product } from '../../lib/types';
import { JerseyArt } from './JerseyArt';

export function ProductCard({ product: p, list = false, index = 0 }: { product: Product; list?: boolean; index?: number }) {
  const { wishlist, toggleWish, setQuickView } = useApp();
  const off = discountOf(p);
  const wished = wishlist.includes(p._id);
  const soldOut = p.stock === 0;

  return (
    <motion.article initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
      transition={{ delay: (index % 4) * 0.06 }} whileHover={{ y: -6 }}
      className={`card group relative overflow-hidden hover:border-lime/40 ${list ? 'flex' : 'flex flex-col'}`}>
      <div className={`relative ${list ? 'w-32 shrink-0 sm:w-56' : ''}`}>
        <Link to={`/jersey/${p.slug}`} aria-label={p.name} className="block aspect-[4/5] p-4 sm:p-6"
          style={{ background: `radial-gradient(circle at 50% 40%, ${p.colors[0]?.hex}30, transparent 70%)` }}>
          <JerseyArt product={p} className="h-full w-full drop-shadow-2xl transition duration-500 group-hover:scale-110" />
        </Link>
        <div className="pointer-events-none absolute top-3 left-3 flex flex-col items-start gap-1.5 text-[10px] font-extrabold uppercase">
          {off > 0 && <span className="rounded-full bg-lime px-2.5 py-1 text-ink">-{off}%</span>}
          {p.isLimited && <span className="rounded-full bg-white px-2.5 py-1 text-ink">Limited</span>}
          {soldOut && <span className="rounded-full bg-red-500 px-2.5 py-1">Sold out</span>}
        </div>
        <button onClick={() => toggleWish(p._id)} aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={wished}
          className="glass absolute top-3 right-3 rounded-full p-2 hover:text-lime">
          <Heart size={16} className={wished ? 'fill-lime text-lime' : ''} />
        </button>
        {!list && (
          <div className="glass pointer-events-none absolute inset-x-3 bottom-2 hidden translate-y-3 rounded-2xl px-3 py-2 text-center text-xs font-semibold opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100 md:block">
            Sizes: {p.sizes.filter((s) => s.stock > 0).map((s) => s.size).join(' · ') || 'none in stock'}
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <p className="eyebrow truncate !text-[10px]">{teamOf(p)} · {p.season.name}</p>
        <h3 className="mt-1 font-bold"><Link to={`/jersey/${p.slug}`} className="hover:text-lime">{p.jerseyType} Jersey</Link></h3>
        <p className="text-xs text-muted">{p.category.name}</p>
        {list && <p className="mt-2 hidden max-w-xl text-sm text-muted sm:block">{p.description}</p>}
        <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
          <strong className="text-lg">{npr(p.price)}</strong>
          {off > 0 && <s className="text-xs text-muted">{npr(p.originalPrice!)}</s>}
        </p>
        <div className="mt-3 flex max-w-xs gap-2">
          <button className="btn-primary flex-1 !px-3 !py-2.5" disabled={soldOut} onClick={() => setQuickView(p)}>
            <ShoppingBag size={15} /> <span className="truncate">Add<span className="hidden sm:inline"> to cart</span></span>
          </button>
          <button className="btn-ghost !px-3 !py-2.5" aria-label="Quick view" onClick={() => setQuickView(p)}><Eye size={16} /></button>
        </div>
      </div>
    </motion.article>
  );
}

export const ProductGrid = ({ products, list = false }: { products: Product[]; list?: boolean }) => (
  <div className={list ? 'grid gap-4' : 'grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4'}>
    {products.map((p, i) => <ProductCard key={p._id} product={p} list={list} index={i} />)}
  </div>
);

export const GridSkeleton = ({ count = 4 }: { count?: number }) => (
  <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
    {Array.from({ length: count }, (_, i) => <div key={i} className="skeleton aspect-[3/5]" />)}
  </div>
);
