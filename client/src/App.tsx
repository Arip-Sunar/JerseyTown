import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { Overlays } from './components/layout/Overlays';
import { Empty, Spinner } from './components/ui';
import { useSeo } from './lib/format';
import Home from './pages/Home';

// Everything past the home page is split into its own chunk.
const Shop = lazy(() => import('./pages/Shop'));
const ProductPage = lazy(() => import('./pages/ProductPage'));
const Admin = lazy(() => import('./pages/admin/AdminPage'));
const named = <K extends string>(load: () => Promise<Record<K, React.ComponentType<any>>>, key: K) => lazy(async () => ({ default: (await load())[key] }));
const CartPage = named(() => import('./pages/CartCheckout'), 'CartPage');
const CheckoutPage = named(() => import('./pages/CartCheckout'), 'CheckoutPage');
const AuthPage = named(() => import('./pages/Account'), 'AuthPage');
const AccountPage = named(() => import('./pages/Account'), 'AccountPage');
const OrderPage = named(() => import('./pages/Account'), 'OrderPage');
const WishlistPage = named(() => import('./pages/Account'), 'WishlistPage');

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <Empty title="Something broke"><p>Reload the page to carry on.</p><button className="btn-primary" onClick={() => location.reload()}>Reload</button></Empty>;
  }
}

function NotFound() {
  useSeo('Page not found');
  return <Empty title="Offside!"><p>That page does not exist.</p><Link to="/" className="btn-primary">Back home</Link></Empty>;
}

export default function App() {
  const location = useLocation();
  const { pathname } = location;
  useEffect(() => { scrollTo(0, 0); }, [pathname]);
  return (
    <MotionConfig reducedMotion="user">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-lime focus:p-3 focus:text-ink">Skip to content</a>
      <Navbar />
      <AnimatePresence mode="wait" initial={false}>
        <motion.main id="main" key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="min-h-[60vh]">
          <ErrorBoundary>
            <Suspense fallback={<Spinner />}>
              <Routes location={location}>
                <Route path="/" element={<Home />} />
                <Route path="/shop" element={<Shop />} />
                <Route path="/jersey/:slug" element={<ProductPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/login" element={<AuthPage mode="login" />} />
                <Route path="/register" element={<AuthPage mode="register" />} />
                <Route path="/account" element={<AccountPage />} />
                <Route path="/order/:id" element={<OrderPage />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </motion.main>
      </AnimatePresence>
      <Footer />
      <Overlays />
    </MotionConfig>
  );
}
