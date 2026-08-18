import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShoppingBag,
  Store,
  ShieldCheck,
  Truck,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { ProductWithStats } from '@/types';
import { ProductCard } from '@/components/ProductCard';
import { Spinner } from '@/components/Spinner';
import { CATEGORIES } from '@/types';

export function HomePage() {
  const [products, setProducts] = useState<ProductWithStats[]>([]);
  const [storeCount, setStoreCount] = useState(0);
  const [productCount, setProductCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data: productData }, { count: sCount }, { count: pCount }] = await Promise.all([
        supabase
          .from('products')
          .select('*, stores(*)')
          .order('created_at', { ascending: false })
          .limit(8),
        supabase.from('stores').select('*', { count: 'exact', head: true }),
        supabase.from('products').select('*', { count: 'exact', head: true }),
      ]);

      const productIds = (productData ?? []).map((p) => p.id);
      let reviewMap: Record<string, { avg: number; count: number }> = {};
      if (productIds.length > 0) {
        const { data: reviews } = await supabase
          .from('reviews')
          .select('product_id, rating')
          .in('product_id', productIds);
        if (reviews) {
          for (const r of reviews) {
            const entry = reviewMap[r.product_id] ?? { avg: 0, count: 0 };
            entry.avg = (entry.avg * entry.count + r.rating) / (entry.count + 1);
            entry.count += 1;
            reviewMap[r.product_id] = entry;
          }
        }
      }

      const enriched: ProductWithStats[] = (productData ?? []).map((p) => ({
        ...p,
        review_avg: reviewMap[p.id]?.avg,
        review_count: reviewMap[p.id]?.count,
      }));
      setProducts(enriched);
      setStoreCount(sCount ?? 0);
      setProductCount(pCount ?? 0);
      setLoading(false);
    })();
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-ink-950 via-ink-900 to-primary-950 text-white">
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(51,128,252,0.3) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(250,204,21,0.15) 0%, transparent 50%)'
        }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="max-w-2xl animate-slide-up">
            <span className="badge bg-white/10 text-white backdrop-blur-sm border border-white/10 mb-4">
              <TrendingUp size={12} /> Live multi-vendor marketplace
            </span>
            <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl leading-[1.1]">
              Everything you love,<br />
              <span className="bg-gradient-to-r from-primary-400 to-accent-400 bg-clip-text text-transparent">
                from sellers you trust
              </span>
            </h1>
            <p className="mt-5 text-lg text-ink-300 max-w-xl">
              Discover thousands of products from independent sellers. Shop deals, track orders, and experience a marketplace built for everyone.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link to="/products" className="btn-accent text-base px-6 py-3">
                Start shopping <ArrowRight size={20} />
              </Link>
              <Link to="/signup?role=vendor" className="btn bg-white/10 text-white border border-white/20 hover:bg-white/20 backdrop-blur-sm text-base px-6 py-3">
                <Store size={20} /> Become a seller
              </Link>
            </div>

            {/* Stats */}
            <div className="mt-12 grid grid-cols-3 gap-6 max-w-md">
              <div>
                <p className="font-display font-bold text-3xl text-white">{productCount.toLocaleString()}</p>
                <p className="text-sm text-ink-400">Products</p>
              </div>
              <div>
                <p className="font-display font-bold text-3xl text-white">{storeCount.toLocaleString()}</p>
                <p className="text-sm text-ink-400">Sellers</p>
              </div>
              <div>
                <p className="font-display font-bold text-3xl text-white">6</p>
                <p className="text-sm text-ink-400">Currencies</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature strip */}
      <section className="border-b border-ink-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { icon: Truck, title: 'Fast delivery', desc: 'On every order' },
              { icon: ShieldCheck, title: 'Secure checkout', desc: 'Protected buying' },
              { icon: Tag, title: 'Best prices', desc: 'Competitive marketplace' },
              { icon: ShoppingBag, title: 'Easy returns', desc: 'Hassle-free policy' },
            ].map((f, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
                  <f.icon className="text-primary-600" size={20} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink-900">{f.title}</p>
                  <p className="text-xs text-ink-500">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="font-display font-bold text-2xl text-ink-900 mb-6">Shop by category</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat}
              to={`/products?category=${encodeURIComponent(cat)}`}
              className="group card p-5 hover:shadow-card-hover hover:border-primary-300 transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Tag className="text-white" size={18} />
              </div>
              <p className="font-semibold text-sm text-ink-900">{cat}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* New arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-16">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="font-display font-bold text-2xl text-ink-900">New arrivals</h2>
            <p className="text-ink-500 text-sm mt-1">Fresh from our sellers</p>
          </div>
          <Link to="/products" className="text-sm font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1 transition-colors">
            View all <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Spinner size={32} /></div>
        ) : products.length === 0 ? (
          <div className="card p-12 text-center">
            <Store className="mx-auto text-ink-300 mb-3" size={48} />
            <p className="text-ink-500">No products yet. Be the first seller!</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
