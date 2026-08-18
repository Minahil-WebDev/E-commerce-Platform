import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  Search,
  ShoppingCart,
  User,
  Menu,
  X,
  Store,
  LayoutDashboard,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useCurrency } from '@/context/CurrencyContext';
import { CURRENCIES } from '@/types';
import { cn } from '@/lib/utils';

export function Header() {
  const { profile, signOut } = useAuth();
  const { totalItems } = useCart();
  const { currency, setCurrencyByCode } = useCurrency();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);

  const dashboardLink =
    profile?.role === 'admin'
      ? '/admin'
      : profile?.role === 'vendor'
      ? '/vendor'
      : '/buyer';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-ink-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center">
              <ShoppingBag className="text-white" size={20} />
            </div>
            <span className="font-display font-extrabold text-xl text-ink-900 hidden sm:block">
              ShopHub
            </span>
          </Link>

          {/* Search */}
          <form
            action="/products"
            className="hidden md:flex flex-1 max-w-xl"
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const q = formData.get('q') as string;
              window.location.href = `/products?q=${encodeURIComponent(q)}`;
            }}
          >
            <div className="relative w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" size={18} />
              <input
                name="q"
                type="search"
                placeholder="Search products, brands, and categories..."
                className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-ink-200 bg-ink-50 text-sm focus:outline-none focus:ring-4 focus:ring-primary-500/15 focus:border-primary-500 focus:bg-white transition-all"
              />
            </div>
          </form>

          {/* Right nav */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Currency */}
            <div className="relative hidden sm:block">
              <button
                onClick={() => setCurrencyOpen((v) => !v)}
                onBlur={() => setTimeout(() => setCurrencyOpen(false), 150)}
                className="flex items-center gap-1 px-2.5 py-2 rounded-lg text-sm font-medium text-ink-700 hover:bg-ink-100 transition-colors"
              >
                {currency.code}
                <ChevronDown size={14} className={cn('transition-transform', currencyOpen && 'rotate-180')} />
              </button>
              {currencyOpen && (
                <div className="absolute right-0 mt-2 w-44 card p-1.5 animate-scale-in z-50">
                  {CURRENCIES.map((c) => (
                    <button
                      key={c.code}
                      onClick={() => {
                        setCurrencyByCode(c.code);
                        setCurrencyOpen(false);
                      }}
                      className={cn(
                        'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between',
                        c.code === currency.code ? 'bg-primary-50 text-primary-700 font-semibold' : 'text-ink-700 hover:bg-ink-100'
                      )}
                    >
                      <span>{c.label}</span>
                      <span className="text-ink-400">{c.code}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Become a seller */}
            {!profile && (
              <Link to="/signup?role=vendor" className="hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-ink-700 hover:bg-ink-100 transition-colors">
                <Store size={16} />
                Sell
              </Link>
            )}

            {/* Cart */}
            <Link to="/cart" className="relative p-2 rounded-lg text-ink-700 hover:bg-ink-100 transition-colors">
              <ShoppingCart size={22} />
              {totalItems > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-primary-600 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                  {totalItems}
                </span>
              )}
            </Link>

            {/* User menu */}
            {profile ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen((v) => !v)}
                  onBlur={() => setTimeout(() => setUserMenuOpen(false), 200)}
                  className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-ink-100 transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-semibold text-sm">
                    {profile.full_name.charAt(0).toUpperCase() || profile.email.charAt(0).toUpperCase()}
                  </div>
                  <ChevronDown size={14} className={cn('text-ink-500 transition-transform hidden sm:block', userMenuOpen && 'rotate-180')} />
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 card p-1.5 animate-scale-in z-50">
                    <div className="px-3 py-2 border-b border-ink-100 mb-1">
                      <p className="text-sm font-semibold text-ink-900 truncate">{profile.full_name || 'User'}</p>
                      <p className="text-xs text-ink-500 truncate">{profile.email}</p>
                      <span className="badge bg-primary-50 text-primary-700 mt-1.5 capitalize">{profile.role}</span>
                    </div>
                    <Link to={dashboardLink} className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-ink-700 hover:bg-ink-100 transition-colors">
                      <LayoutDashboard size={16} /> Dashboard
                    </Link>
                    <button
                      onClick={() => signOut()}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-error-600 hover:bg-error-50 transition-colors"
                    >
                      <LogOut size={16} /> Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link to="/signin" className="btn-ghost text-sm">Sign in</Link>
                <Link to="/signup" className="btn-primary text-sm">Sign up</Link>
              </div>
            )}

            {/* Mobile toggle */}
            <button onClick={() => setMenuOpen((v) => !v)} className="md:hidden p-2 rounded-lg text-ink-700 hover:bg-ink-100 transition-colors">
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden py-4 border-t border-ink-200 animate-slide-up">
            <form
              action="/products"
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const q = formData.get('q') as string;
                window.location.href = `/products?q=${encodeURIComponent(q)}`;
                setMenuOpen(false);
              }}
              className="mb-3"
            >
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" size={18} />
                <input name="q" type="search" placeholder="Search products..." className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-ink-200 bg-ink-50 text-sm focus:outline-none focus:border-primary-500" />
              </div>
            </form>
            {!profile ? (
              <div className="flex gap-2">
                <Link to="/signin" className="btn-secondary flex-1" onClick={() => setMenuOpen(false)}>Sign in</Link>
                <Link to="/signup" className="btn-primary flex-1" onClick={() => setMenuOpen(false)}>Sign up</Link>
              </div>
            ) : (
              <Link to={dashboardLink} className="btn-secondary w-full" onClick={() => setMenuOpen(false)}>
                <LayoutDashboard size={16} /> Dashboard
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Category bar */}
      <nav className="hidden md:block border-t border-ink-100 bg-ink-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-1 h-10 overflow-x-auto">
            <Link to="/products" className="px-3 py-1.5 text-sm font-medium text-ink-600 hover:text-primary-600 whitespace-nowrap transition-colors">
              All Products
            </Link>
            {['Electronics', 'Audio', 'Wearables', 'Home & Kitchen', 'Books', 'Fashion', 'Gaming', 'Fitness', 'Beauty', 'Outdoor'].map((cat) => (
              <Link
                key={cat}
                to={`/products?category=${encodeURIComponent(cat)}`}
                className="px-3 py-1.5 text-sm font-medium text-ink-600 hover:text-primary-600 whitespace-nowrap transition-colors"
              >
                {cat}
              </Link>
            ))}
          </div>
        </div>
      </nav>
    </header>
  );
}
