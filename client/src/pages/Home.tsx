import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Box, PenLine, ShieldCheck, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { JerseyArt } from '../components/product/JerseyArt';
import { GridSkeleton, ProductGrid } from '../components/product/ProductCard';
import { LazyViewer } from '../components/three/LazyViewer';
import { ErrorState, Heading, Reveal } from '../components/ui';
import { api, useApi } from '../lib/api';
import { useSeo } from '../lib/format';
import type { Color, Pattern, Product } from '../lib/types';

const heroLook: { colors: Color[]; pattern: Pattern; playerNumber: string; playerName: string } = {
  colors: [{ name: 'Night', hex: '#141c2e' }, { name: 'Volt', hex: '#D7FF3F' }],
  pattern: 'chevron', playerName: 'JerseyTown', playerNumber: '10',
};

function Hero() {
  const item = { hidden: { opacity: 0, y: 40 }, show: { opacity: 1, y: 0 } };
  return (
    <section className="relative -mt-19 flex min-h-[100svh] items-center overflow-hidden pt-24 pb-10">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,#1a2740_0%,#080B12_70%)]" />
      {[-1, 1].map((s) => (
        <motion.div key={s} aria-hidden className="absolute -top-20 h-[110%] w-40 origin-top bg-gradient-to-b from-white/20 to-transparent blur-2xl"
          style={{ [s < 0 ? 'left' : 'right']: '8%' }} animate={{ rotate: [s * 22, s * 38, s * 22], opacity: [0.45, 0.9, 0.45] }} transition={{ duration: 7, repeat: Infinity }} />
      ))}
      <div aria-hidden className="pitch absolute inset-x-[-20%] bottom-0 h-1/2" />
      <motion.div className="wrap relative grid items-center gap-4 lg:grid-cols-[1.05fr_1fr]" initial="hidden" animate="show" transition={{ staggerChildren: 0.12 }}>
        <div className="text-center lg:text-left">
          <motion.p variants={item} className="eyebrow mb-4">The global jersey marketplace</motion.p>
          <motion.h1 variants={item} className="display text-[clamp(3rem,9vw,6rem)] lg:text-[clamp(3.5rem,5.6vw,5.25rem)]">
            Wear your club.<br /><span className="text-lime">Own the history.</span>
          </motion.h1>
          <motion.p variants={item} className="mx-auto mt-5 max-w-md text-lg text-muted lg:mx-0">Explore football jerseys from every club, country, and era.</motion.p>
          <motion.div variants={item} className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
            <Link to="/shop" className="btn-primary">Explore Jerseys <ArrowRight size={16} /></Link>
            <Link to="/shop?retro=true" className="btn-ghost">Explore Retro Collection</Link>
          </motion.div>
        </div>
        <motion.div variants={item} className="h-[22rem] sm:h-[30rem] lg:h-[38rem]">
          <motion.div className="h-full" animate={{ y: [0, -16, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
            <LazyViewer showcase {...heroLook}
              fallback={<JerseyArt product={{ ...heroLook, images: [], name: 'JerseyTown shirt' }} className="h-full w-full" />} />
          </motion.div>
        </motion.div>
      </motion.div>
    </section>
  );
}

function Shelf({ eyebrow, title, query }: { eyebrow: string; title: string; query: string }) {
  const { data, error, loading, reload } = useApi<{ items: Product[] }>(`/products?${query}&limit=4`);
  if (data && !data.items.length) return null;
  return (
    <section className="wrap mt-24">
      <Reveal><Heading eyebrow={eyebrow} title={title} to={`/shop?${query}`} /></Reveal>
      {loading && <GridSkeleton />}
      {error && <ErrorState message={error} retry={reload} />}
      {data && <ProductGrid products={data.items} />}
    </section>
  );
}

function TrendingClubs() {
  const { data } = useApi<{ items: Product[] }>('/products?trending=true&kind=club&limit=12&sort=popular');
  const clubs = [...new Map((data?.items ?? []).map((p) => [p.club!._id, p])).values()].slice(0, 6);
  if (!clubs.length) return null;
  return (
    <section className="wrap mt-24">
      <Reveal><Heading eyebrow="On everyone's back" title="Trending clubs" /></Reveal>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {clubs.map((p) => (
          <motion.div key={p.club!._id} whileHover={{ y: -6 }}>
            <Link to={`/shop?club=${p.club!.slug}`} className="card block p-4 text-center hover:border-lime/50" style={{ background: `linear-gradient(160deg, ${p.colors[0].hex}55, #171E2B 65%)` }}>
              <JerseyArt product={p} className="mx-auto h-28 w-full" />
              <p className="mt-2 text-sm font-bold">{p.club!.name}</p>
              <p className="text-xs text-muted">{p.club!.league}</p>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

const reasons = [
  [Box, 'See it in 3D', 'Turn, zoom and preview your name and number before you buy.'],
  [PenLine, 'Made yours', 'Add a player name, number and sleeve patch where offered.'],
  [ShieldCheck, 'Honest listings', 'Every jersey states its quality category and authenticity.'],
  [Wallet, 'Pay your way', 'Cash on Delivery, with prices shown in Nepali rupees.'],
] as const;

function Newsletter() {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    try {
      await api('/newsletter', { method: 'POST', body: { email: new FormData(form).get('email') } });
      form.reset();
      toast('You are on the list');
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Reveal className="wrap mt-24">
      <div className="rounded-[2.5rem] bg-lime p-8 text-center text-ink sm:p-14">
        <h2 className="display text-4xl sm:text-6xl">First to the new drop</h2>
        <p className="mx-auto mt-3 max-w-md font-semibold">New seasons, retro restocks and limited releases, in your inbox.</p>
        <form onSubmit={submit} className="mx-auto mt-6 flex max-w-md flex-col gap-2 sm:flex-row">
          <input name="email" type="email" required aria-label="Email address" placeholder="you@example.com" className="min-w-0 flex-1 rounded-full bg-ink px-5 py-3 text-sm text-white" />
          <button className="btn bg-ink text-white" disabled={busy}>Subscribe</button>
        </form>
      </div>
    </Reveal>
  );
}

export default function Home() {
  useSeo('Wear your club. Own the history', 'Explore football jerseys from every club, country, and era.');
  return (
    <>
      <Hero />
      <Shelf eyebrow="Hand picked" title="Featured jerseys" query="featured=true&sort=popular" />
      <TrendingClubs />
      <Shelf eyebrow="For flag and country" title="National team collection" query="kind=national&sort=newest" />
      <Shelf eyebrow="From the museum" title="Retro legends" query="retro=true&sort=popular" />
      <Shelf eyebrow="Fresh on the pitch" title="New season collection" query="newArrival=true&sort=newest" />
      <Shelf eyebrow="Fan favourites" title="Best sellers" query="bestSeller=true&sort=popular" />
      <Shelf eyebrow="When they're gone" title="Limited edition jerseys" query="limited=true&sort=newest" />
      <section className="wrap mt-24">
        <Reveal><Heading eyebrow="The difference" title="Why JerseyTown?" /></Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map(([Icon, title, body]) => (
            <Reveal key={title} className="card p-6">
              <Icon className="mb-4 text-lime" size={28} />
              <h3 className="mb-1 font-extrabold">{title}</h3>
              <p className="text-sm text-muted">{body}</p>
            </Reveal>
          ))}
        </div>
      </section>
      <Newsletter />
    </>
  );
}
