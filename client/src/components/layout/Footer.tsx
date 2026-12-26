import { Link } from 'react-router-dom';
import { Logo } from './Navbar';

const columns = [
  ['Shop', [['All jerseys', '/shop'], ['New arrivals', '/shop?newArrival=true'], ['Retro collection', '/shop?retro=true'], ['Limited editions', '/shop?limited=true']]],
  ['Teams', [['National teams', '/shop?kind=national'], ['Clubs', '/shop?kind=club'], ['Best sellers', '/shop?bestSeller=true']]],
  ['Account', [['My account', '/account'], ['Orders', '/account'], ['Wishlist', '/wishlist'], ['Cart', '/cart']]],
] as const;

export const Footer = () => (
  <footer className="mt-24 overflow-hidden border-t border-white/10 bg-panel/60">
    <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <Logo />
        <p className="mt-4 max-w-xs text-sm text-muted">Football jerseys from clubs and nations, past and present. Demo store with placeholder artwork; not affiliated with any club or federation.</p>
      </div>
      {columns.map(([title, links]) => (
        <div key={title}>
          <h3 className="eyebrow mb-4">{title}</h3>
          <ul className="space-y-2.5 text-sm">{links.map(([label, to]) => <li key={label}><Link to={to} className="text-muted hover:text-white">{label}</Link></li>)}</ul>
        </div>
      ))}
    </div>
    <p className="display wrap text-center text-[16vw] leading-none text-white/[0.04] lg:text-[13rem]" aria-hidden>JerseyTown</p>
    <p className="border-t border-white/10 py-5 text-center text-xs text-muted">© {new Date().getFullYear()} JerseyTown</p>
  </footer>
);
