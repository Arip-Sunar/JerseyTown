import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const Logo = () => (
  <Link to="/" className="display flex shrink-0 items-center gap-2 text-2xl">
    <span className="grid size-8 place-items-center rounded-lg bg-lime text-base text-ink">JT</span>
    <span className="max-[439px]:hidden">Jersey<span className="text-lime">Town</span></span>
  </Link>
);

export function Navbar() {
  const { meta, count, wishlist, user, setCartOpen } = useApp();
  const [menu, setMenu] = useState('');
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => { setMenu(''); setMobile(false); setSearch(false); }, [location.pathname, location.search]);

  const clubs = (meta?.clubs ?? []).map((c) => ({ label: c.name, sub: c.league, to: `/shop?club=${c.slug}` }));
  const countries = (meta?.countries ?? []).map((c) => ({ label: c.name, sub: c.confederation, to: `/shop?country=${c.slug}` }));
  const links = [
    { label: 'Home', to: '/' }, { label: 'All Jerseys', to: '/shop' },
    { label: 'Clubs', menu: clubs }, { label: 'Countries', menu: countries },
    { label: 'Retro Collection', to: '/shop?retro=true' }, { label: 'New Arrivals', to: '/shop?newArrival=true' },
  ];
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get('q')).trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
    setSearch(false);
  };
  const badge = (n: number) => n > 0 && <span className="absolute -top-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-lime text-[9px] font-black text-ink">{n}</span>;
  const icon = 'relative rounded-full p-2 sm:p-2.5 hover:bg-white/10 hover:text-lime';

  return (
    <header className="sticky top-0 z-40 pt-3" onMouseLeave={() => setMenu('')} onKeyDown={(e) => e.key === 'Escape' && setMenu('')}>
      <div className="wrap">
        <nav aria-label="Main" className="glass flex h-16 items-center justify-between gap-2 rounded-full pr-2 pl-4">
          <Logo />
          <ul className="hidden items-center gap-1 text-sm font-semibold xl:flex">
            {links.map((l) => (
              <li key={l.label} onMouseEnter={() => setMenu(l.menu ? l.label : '')}>
                {l.menu
                  ? <button className="flex items-center gap-1 px-3 py-2 hover:text-lime" aria-expanded={menu === l.label} onClick={() => setMenu(menu === l.label ? '' : l.label)}>{l.label}<ChevronDown size={14} /></button>
                  : <Link to={l.to!} className="block px-3 py-2 hover:text-lime">{l.label}</Link>}
              </li>
            ))}
          </ul>
          <div className="flex items-center">
            <button className={icon} aria-label="Search" aria-expanded={search} onClick={() => setSearch(!search)}><Search size={19} /></button>
            <Link className={icon} to="/wishlist" aria-label="Wishlist"><Heart size={19} />{badge(wishlist.length)}</Link>
            <button className={icon} aria-label={`Cart, ${count} items`} onClick={() => setCartOpen(true)}><ShoppingBag size={19} />{badge(count)}</button>
            <Link className={icon} to={user ? '/account' : '/login'} aria-label="Account"><User size={19} /></Link>
            <button className={`${icon} xl:hidden`} aria-label="Menu" aria-expanded={mobile} onClick={() => setMobile(!mobile)}>{mobile ? <X size={20} /> : <Menu size={20} />}</button>
          </div>
        </nav>

        <AnimatePresence>
          {search && (
            <motion.form initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} onSubmit={submit} className="glass mt-2 flex gap-2 rounded-full p-2">
              <input autoFocus name="q" aria-label="Search jerseys" placeholder="Search a club, country or jersey" className="min-w-0 flex-1 bg-transparent px-4 outline-none" />
              <button className="btn-primary !py-2">Search</button>
            </motion.form>
          )}
          {menu && (
            <motion.div key={menu} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="glass absolute inset-x-8 mx-auto mt-1 hidden max-w-3xl grid-cols-3 gap-1 rounded-3xl !bg-panel/95 p-4 xl:grid">
              {links.find((l) => l.label === menu)!.menu!.map((m) => (
                <Link key={m.to} to={m.to} className="rounded-2xl px-4 py-2.5 hover:bg-white/5 hover:text-lime">
                  <span className="block text-sm font-bold">{m.label}</span><span className="text-xs text-muted">{m.sub}</span>
                </Link>
              ))}
            </motion.div>
          )}
          {mobile && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              className="mt-2 max-h-[75dvh] overflow-y-auto rounded-3xl border border-white/10 bg-panel xl:hidden">
              <ul className="p-3 font-bold">
                {links.map((l) => (
                  <li key={l.label}>
                    {l.menu ? (
                      <details>
                        <summary className="cursor-pointer px-4 py-3">{l.label}</summary>
                        <div className="grid grid-cols-2 pl-4 text-sm font-medium text-muted">
                          {l.menu.map((m) => <Link key={m.to} to={m.to} className="py-2">{m.label}</Link>)}
                        </div>
                      </details>
                    ) : <Link to={l.to!} className="block px-4 py-3">{l.label}</Link>}
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
