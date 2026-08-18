import { Link } from 'react-router-dom';
import { ShoppingCart, Star, Store } from 'lucide-react';
import type { ProductWithStats } from '@/types';
import { useCurrency } from '@/context/CurrencyContext';
import { useCart } from '@/context/CartContext';
import { Stars } from './Stars';
import { cn } from '@/lib/utils';

interface ProductCardProps {
  product: ProductWithStats;
}

export function ProductCard({ product }: ProductCardProps) {
  const { format } = useCurrency();
  const { addToCart } = useCart();
  const outOfStock = product.stock <= 0;

  return (
    <div className="group card overflow-hidden hover:shadow-card-hover transition-all duration-300 flex flex-col">
      <Link to={`/product/${product.id}`} className="relative block aspect-square overflow-hidden bg-ink-100">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-ink-100 to-ink-200">
            <Store className="text-ink-300" size={40} />
          </div>
        )}
        {outOfStock && (
          <div className="absolute inset-0 bg-ink-950/40 flex items-center justify-center">
            <span className="badge bg-white/90 text-ink-900 font-bold px-3 py-1">Out of stock</span>
          </div>
        )}
        {product.category && (
          <span className="absolute top-3 left-3 badge bg-white/90 text-ink-700 backdrop-blur-sm">
            {product.category}
          </span>
        )}
      </Link>

      <div className="p-4 flex flex-col flex-1">
        <Link to={`/product/${product.id}`} className="block">
          <h3 className="font-semibold text-sm text-ink-900 line-clamp-2 group-hover:text-primary-600 transition-colors">
            {product.name}
          </h3>
        </Link>

        {product.stores && (
          <p className="text-xs text-ink-500 mt-1">by {product.stores.name}</p>
        )}

        {product.review_count && product.review_count > 0 ? (
          <div className="flex items-center gap-1.5 mt-2">
            <Stars rating={product.review_avg ?? 0} />
            <span className="text-xs text-ink-500">({product.review_count})</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 mt-2">
            <Star size={14} className="text-ink-200" />
            <span className="text-xs text-ink-400">No reviews yet</span>
          </div>
        )}

        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          <span className="font-display font-bold text-lg text-ink-900">{format(product.price)}</span>
          <button
            disabled={outOfStock}
            onClick={() => addToCart(product)}
            className={cn(
              'p-2 rounded-lg transition-all',
              outOfStock
                ? 'bg-ink-100 text-ink-300 cursor-not-allowed'
                : 'bg-primary-50 text-primary-600 hover:bg-primary-600 hover:text-white active:scale-90'
            )}
            aria-label="Add to cart"
          >
            <ShoppingCart size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
