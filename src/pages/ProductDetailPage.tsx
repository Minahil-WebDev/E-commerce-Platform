import { useEffect, useState, type FormEvent } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Store,
  ArrowLeft,
  Minus,
  Plus,
  Truck,
  ShieldCheck,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useCurrency } from '@/context/CurrencyContext';
import type { Product, Store as StoreType, Review, Profile } from '@/types';
import { Stars } from '@/components/Stars';
import { Spinner } from '@/components/Spinner';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { addToCart } = useCart();
  const { format } = useCurrency();

  const [product, setProduct] = useState<Product | null>(null);
  const [store, setStore] = useState<StoreType | null>(null);
  const [reviews, setReviews] = useState<(Review & { profiles?: Pick<Profile, 'full_name'> })[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState(false);

  // Review form
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoading(true);
      const { data: prod } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (!prod) {
        setLoading(false);
        return;
      }
      setProduct(prod as Product);

      const { data: storeData } = await supabase
        .from('stores')
        .select('*')
        .eq('id', (prod as Product).store_id)
        .maybeSingle();
      setStore((storeData as StoreType) ?? null);

      const { data: reviewData } = await supabase
        .from('reviews')
        .select('*, profiles(full_name)')
        .eq('product_id', id)
        .order('created_at', { ascending: false });
      setReviews((reviewData as (Review & { profiles?: Pick<Profile, 'full_name'> })[]) ?? []);

      setLoading(false);
    })();
  }, [id]);

  const avgRating = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  function handleAddToCart() {
    if (!product) return;
    addToCart(product, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  async function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    if (!profile || !id) return;
    setReviewError(null);
    if (profile.role === 'vendor') {
      setReviewError('Vendors cannot leave reviews.');
      return;
    }
    setReviewSubmitting(true);
    const { error } = await supabase.from('reviews').insert({
      product_id: id,
      buyer_id: profile.id,
      rating: reviewRating,
      comment: reviewComment,
    });
    setReviewSubmitting(false);
    if (error) {
      setReviewError(error.message);
      return;
    }
    // Refresh reviews
    const { data: reviewData } = await supabase
      .from('reviews')
      .select('*, profiles(full_name)')
      .eq('product_id', id)
      .order('created_at', { ascending: false });
    setReviews((reviewData as (Review & { profiles?: Pick<Profile, 'full_name'> })[]) ?? []);
    setReviewComment('');
    setReviewRating(5);
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20"><Spinner size={32} /></div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <Store className="mx-auto text-ink-300 mb-3" size={48} />
        <h1 className="font-display font-bold text-xl text-ink-900">Product not found</h1>
        <Link to="/products" className="btn-primary mt-4 inline-flex">Back to products</Link>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <Link to="/products" className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-primary-600 transition-colors mb-6">
        <ArrowLeft size={16} /> Back to products
      </Link>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Image */}
        <div className="card overflow-hidden aspect-square bg-ink-100">
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-ink-100 to-ink-200">
              <Store className="text-ink-300" size={64} />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col">
          <span className="badge bg-primary-50 text-primary-700 w-fit mb-3">{product.category}</span>
          <h1 className="font-display font-bold text-3xl text-ink-900 leading-tight">{product.name}</h1>

          {store && (
            <Link to={`/products?q=${encodeURIComponent(store.name)}`} className="text-sm text-ink-600 mt-2 hover:text-primary-600 transition-colors">
              by <span className="font-semibold">{store.name}</span>
            </Link>
          )}

          <div className="flex items-center gap-2 mt-3">
            <Stars rating={avgRating} size={18} />
            <span className="text-sm text-ink-500">
              {reviews.length > 0 ? `${avgRating.toFixed(1)} (${reviews.length} review${reviews.length !== 1 ? 's' : ''})` : 'No reviews yet'}
            </span>
          </div>

          <p className="font-display font-extrabold text-3xl text-ink-900 mt-5">{format(product.price)}</p>

          <p className="text-ink-600 mt-4 leading-relaxed">{product.description || 'No description available.'}</p>

          {/* Stock */}
          <div className="mt-5">
            {outOfStock ? (
              <span className="badge bg-error-50 text-error-700">Out of stock</span>
            ) : product.stock <= 5 ? (
              <span className="badge bg-warning-50 text-warning-700">Only {product.stock} left in stock</span>
            ) : (
              <span className="badge bg-success-50 text-success-700">In stock ({product.stock} available)</span>
            )}
          </div>

          {/* Quantity + add to cart */}
          {!outOfStock && (
            <div className="flex items-center gap-3 mt-6">
              <div className="flex items-center border border-ink-200 rounded-xl overflow-hidden">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-ink-600 hover:bg-ink-100 transition-colors"
                >
                  <Minus size={18} />
                </button>
                <span className="w-12 text-center font-semibold text-ink-900">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="p-2.5 text-ink-600 hover:bg-ink-100 transition-colors"
                >
                  <Plus size={18} />
                </button>
              </div>
              <button
                onClick={handleAddToCart}
                className={`btn-primary flex-1 ${added ? 'bg-success-600 hover:bg-success-600' : ''}`}
              >
                {added ? (
                  <>Added to cart!</>
                ) : (
                  <><ShoppingCart size={18} /> Add to cart</>
                )}
              </button>
              <button
                onClick={() => {
                  handleAddToCart();
                  setTimeout(() => navigate('/cart'), 300);
                }}
                className="btn-secondary"
                disabled={outOfStock}
              >
                Buy now
              </button>
            </div>
          )}

          {/* Trust badges */}
          <div className="grid grid-cols-3 gap-3 mt-8 pt-6 border-t border-ink-200">
            {[
              { icon: Truck, label: 'Fast delivery' },
              { icon: ShieldCheck, label: 'Secure payment' },
              { icon: RotateCcw, label: 'Easy returns' },
            ].map((f, i) => (
              <div key={i} className="flex flex-col items-center text-center gap-1.5">
                <f.icon className="text-primary-600" size={22} />
                <span className="text-xs text-ink-600 font-medium">{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Reviews section */}
      <div className="mt-12 grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <h2 className="font-display font-bold text-xl text-ink-900 mb-4">
            Reviews ({reviews.length})
          </h2>

          {reviews.length === 0 ? (
            <div className="card p-8 text-center">
              <p className="text-ink-500">No reviews yet. Be the first to share your experience!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="card p-5">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-semibold text-sm">
                        {(r.profiles?.full_name?.charAt(0) ?? 'U').toUpperCase()}
                      </div>
                      <span className="font-semibold text-sm text-ink-900">{r.profiles?.full_name ?? 'Anonymous'}</span>
                    </div>
                    <Stars rating={r.rating} />
                  </div>
                  {r.comment && <p className="text-sm text-ink-600 leading-relaxed">{r.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Review form */}
        <div>
          {profile ? (
            <div className="card p-5 sticky top-24">
              <h3 className="font-display font-bold text-lg text-ink-900 mb-3">Write a review</h3>
              {reviewError && (
                <div className="mb-3 flex items-start gap-2 p-3 rounded-xl bg-error-50 border border-error-200 text-error-700 text-sm">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <span>{reviewError}</span>
                </div>
              )}
              <form onSubmit={handleReviewSubmit} className="space-y-3">
                <div>
                  <label className="label">Rating</label>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setReviewRating(i)}
                        className="p-1 hover:scale-110 transition-transform"
                      >
                        <svg
                          width="28"
                          height="28"
                          viewBox="0 0 24 24"
                          fill={i <= reviewRating ? '#facc15' : 'none'}
                          stroke={i <= reviewRating ? '#facc15' : '#c2c8d4'}
                          strokeWidth="2"
                        >
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="comment">Comment</label>
                  <textarea
                    id="comment"
                    rows={4}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    className="input resize-none"
                    placeholder="Share your thoughts..."
                  />
                </div>
                <button type="submit" disabled={reviewSubmitting} className="btn-primary w-full">
                  {reviewSubmitting ? 'Submitting...' : 'Submit review'}
                </button>
              </form>
            </div>
          ) : (
            <div className="card p-6 text-center">
              <p className="text-ink-600 text-sm mb-3">Sign in to leave a review</p>
              <Link to="/signin" className="btn-primary w-full">Sign in</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
