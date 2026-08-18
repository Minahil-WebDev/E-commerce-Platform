import { useEffect, useMemo, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Store, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { ProductWithStats } from '@/types';
import { CATEGORIES } from '@/types';
import { ProductCard } from '@/components/ProductCard';
import { Spinner } from '@/components/Spinner';
import { useCurrency } from '@/context/CurrencyContext';
import { cn } from '@/lib/utils';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_low', label: 'Price: Low to High' },
  { value: 'price_high', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
] as const;

const PAGE_SIZE = 12;

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { format } = useCurrency();
  const [products, setProducts] = useState<ProductWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  const query = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? '';
  const sort = (searchParams.get('sort') as typeof SORT_OPTIONS[number]['value']) ?? 'newest';
  const page = parseInt(searchParams.get('page') ?? '1', 10);
  const minPrice = searchParams.get('minPrice') ?? '';
  const maxPrice = searchParams.get('maxPrice') ?? '';

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    let q = supabase.from('products').select('*, stores(*)', { count: 'exact' });

    if (query) {
      q = q.or(`name.ilike.%${query}%,description.ilike.%${query}%,category.ilike.%${query}%`);
    }
    if (category) {
      q = q.eq('category', category);
    }
    if (minPrice) {
      q = q.gte('price', parseFloat(minPrice));
    }
    if (maxPrice) {
      q = q.lte('price', parseFloat(maxPrice));
    }

    if (sort === 'price_low') q = q.order('price', { ascending: true });
    else if (sort === 'price_high') q = q.order('price', { ascending: false });
    else if (sort === 'rating') q = q.order('created_at', { ascending: false });
    else q = q.order('created_at', { ascending: false });

    q = q.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

    const { data, count } = await q;

    const productIds = (data ?? []).map((p) => p.id);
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

    const enriched: ProductWithStats[] = (data ?? []).map((p) => ({
      ...p,
      review_avg: reviewMap[p.id]?.avg,
      review_count: reviewMap[p.id]?.count,
    }));

    // Client-side sort for rating since we compute it from reviews
    if (sort === 'rating') {
      enriched.sort((a, b) => (b.review_avg ?? 0) - (a.review_avg ?? 0));
    }

    setProducts(enriched);
    setTotal(count ?? 0);
    setLoading(false);
  }, [query, category, sort, page, minPrice, maxPrice]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  }

  const totalPages = Math.ceil(total / PAGE_SIZE) || 1;

  const activeFilters = useMemo(() => {
    const count = 0;
    let n = count;
    if (category) n++;
    if (minPrice) n++;
    if (maxPrice) n++;
    return n;
  }, [category, minPrice, maxPrice]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Page heading */}
      <div className="mb-6">
        <h1 className="font-display font-bold text-2xl text-ink-900">
          {category ? category : query ? `Results for "${query}"` : 'All Products'}
        </h1>
        <p className="text-ink-500 text-sm mt-1">{total} product{total !== 1 ? 's' : ''} found</p>
      </div>

      {/* Search bar */}
      <div className="mb-6">
        <div className="relative max-w-2xl">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" size={18} />
          <input
            type="search"
            defaultValue={query}
            placeholder="Search products..."
            className="input pl-11"
            onChange={(e) => {
              const val = e.target.value;
              clearTimeout((window as Record<string, unknown>).__searchTimer as number);
              (window as Record<string, unknown>).__searchTimer = setTimeout(() => updateParam('q', val), 400);
            }}
          />
        </div>
      </div>

      <div className="flex gap-6">
        {/* Sidebar filters */}
        <aside className="hidden lg:block w-60 shrink-0">
          <div className="card p-5 sticky top-24">
            <div className="flex items-center gap-2 mb-4">
              <SlidersHorizontal size={18} className="text-ink-700" />
              <h3 className="font-display font-bold text-sm text-ink-900">Filters</h3>
              {activeFilters > 0 && (
                <button onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  next.delete('category');
                  next.delete('minPrice');
                  next.delete('maxPrice');
                  next.set('page', '1');
                  setSearchParams(next);
                }} className="ml-auto text-xs text-primary-600 hover:underline">
                  Clear
                </button>
              )}
            </div>

            {/* Categories */}
            <div className="mb-5">
              <p className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2">Category</p>
              <div className="space-y-1">
                <button
                  onClick={() => updateParam('category', '')}
                  className={cn('block w-full text-left text-sm px-2.5 py-1.5 rounded-lg transition-colors', !category ? 'bg-primary-50 text-primary-700 font-medium' : 'text-ink-700 hover:bg-ink-100')}
                >
                  All categories
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => updateParam('category', cat)}
                    className={cn('block w-full text-left text-sm px-2.5 py-1.5 rounded-lg transition-colors', category === cat ? 'bg-primary-50 text-primary-700 font-medium' : 'text-ink-700 hover:bg-ink-100')}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Price range */}
            <div>
              <p className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2">Price range (USD)</p>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  defaultValue={minPrice}
                  onBlur={(e) => updateParam('minPrice', e.target.value)}
                  className="input text-sm py-2"
                />
                <span className="text-ink-400">-</span>
                <input
                  type="number"
                  placeholder="Max"
                  defaultValue={maxPrice}
                  onBlur={(e) => updateParam('maxPrice', e.target.value)}
                  className="input text-sm py-2"
                />
              </div>
            </div>
          </div>
        </aside>

        {/* Products grid */}
        <div className="flex-1 min-w-0">
          {/* Sort + mobile filter toggle */}
          <div className="flex items-center justify-between mb-4 gap-2">
            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="input py-2 text-sm w-auto"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>

            {/* Mobile category chips */}
            <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto">
              <button
                onClick={() => updateParam('category', '')}
                className={cn('chip text-xs whitespace-nowrap', !category ? 'chip-active' : 'chip-idle')}
              >
                All
              </button>
              {CATEGORIES.slice(0, 5).map((cat) => (
                <button
                  key={cat}
                  onClick={() => updateParam('category', cat)}
                  className={cn('chip text-xs whitespace-nowrap', category === cat ? 'chip-active' : 'chip-idle')}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-20"><Spinner size={32} /></div>
          ) : products.length === 0 ? (
            <div className="card p-12 text-center">
              <Store className="mx-auto text-ink-300 mb-3" size={48} />
              <p className="text-ink-500 font-medium">No products match your filters</p>
              <p className="text-ink-400 text-sm mt-1">Try adjusting your search or filters</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button
                    disabled={page <= 1}
                    onClick={() => updateParam('page', String(page - 1))}
                    className="btn-secondary px-3 py-2 text-sm"
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                    .map((p, idx, arr) => (
                      <span key={p} className="flex items-center">
                        {idx > 0 && arr[idx - 1] !== p - 1 && <span className="text-ink-400 px-1">…</span>}
                        <button
                          onClick={() => updateParam('page', String(p))}
                          className={cn(
                            'w-9 h-9 rounded-lg text-sm font-medium transition-colors',
                            p === page ? 'bg-primary-600 text-white' : 'text-ink-700 hover:bg-ink-100'
                          )}
                        >
                          {p}
                        </button>
                      </span>
                    ))}
                  <button
                    disabled={page >= totalPages}
                    onClick={() => updateParam('page', String(page + 1))}
                    className="btn-secondary px-3 py-2 text-sm"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
