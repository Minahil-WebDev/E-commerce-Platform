import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Minus,
  Plus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Store,
  AlertCircle,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useCurrency } from '@/context/CurrencyContext';
import { supabase } from '@/lib/supabase';
import { Modal } from '@/components/Modal';

export function CartPage() {
  const { items, updateQuantity, removeFromCart, clearCart, totalItems, totalPrice } = useCart();
  const { profile } = useAuth();
  const { format } = useCurrency();
  const navigate = useNavigate();

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [shipping, setShipping] = useState('');
  const [city, setCity] = useState('');
  const [zip, setZip] = useState('');
  const [country, setCountry] = useState('');
  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);

  async function handleCheckout(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setOrderError(null);
    setPlacing(true);

    try {
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          buyer_id: profile.id,
          total: totalPrice,
          status: 'paid',
        })
        .select()
        .single();

      if (orderError || !order) throw new Error(orderError?.message ?? 'Failed to create order');

      const orderItems = items.map((i) => ({
        order_id: order.id,
        product_id: i.product.id,
        product_name: i.product.name,
        quantity: i.quantity,
        unit_price: i.product.price,
      }));

      const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
      if (itemsError) throw new Error(itemsError.message);

      // Decrement stock for each purchased product
      for (const item of items) {
        await supabase
          .from('products')
          .update({ stock: Math.max(0, item.product.stock - item.quantity) })
          .eq('id', item.product.id);
      }

      clearCart();
      setOrderSuccess(order.id);
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setPlacing(false);
    }
  }

  // Empty cart state
  if (items.length === 0 && !orderSuccess) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 rounded-full bg-ink-100 flex items-center justify-center mx-auto mb-4">
          <ShoppingCart className="text-ink-400" size={36} />
        </div>
        <h1 className="font-display font-bold text-2xl text-ink-900">Your cart is empty</h1>
        <p className="text-ink-500 mt-2">Browse products and add items to your cart.</p>
        <Link to="/products" className="btn-primary mt-6 inline-flex">
          Browse products <ArrowRight size={18} />
        </Link>
      </div>
    );
  }

  // Success state
  if (orderSuccess) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 rounded-full bg-success-100 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="text-success-600" size={40} />
        </div>
        <h1 className="font-display font-bold text-2xl text-ink-900">Order placed successfully!</h1>
        <p className="text-ink-500 mt-2">
          Your order <span className="font-mono font-semibold text-ink-700">#{orderSuccess.slice(0, 8)}</span> has been confirmed.
        </p>
        <div className="flex gap-3 justify-center mt-6">
          <Link to="/buyer" className="btn-primary">View orders</Link>
          <Link to="/products" className="btn-secondary">Continue shopping</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <Link to="/products" className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-primary-600 transition-colors mb-4">
        <ArrowLeft size={16} /> Continue shopping
      </Link>

      <h1 className="font-display font-bold text-2xl text-ink-900 mb-6">
        Shopping Cart <span className="text-ink-400 text-lg font-normal">({totalItems} item{totalItems !== 1 ? 's' : ''})</span>
      </h1>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Items */}
        <div className="lg:col-span-2 space-y-3">
          {items.map((item) => (
            <div key={item.product.id} className="card p-4 flex gap-4">
              <Link to={`/product/${item.product.id}`} className="w-24 h-24 rounded-xl overflow-hidden bg-ink-100 shrink-0">
                {item.product.image_url ? (
                  <img src={item.product.image_url} alt={item.product.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Store className="text-ink-300" size={28} />
                  </div>
                )}
              </Link>

              <div className="flex-1 min-w-0">
                <Link to={`/product/${item.product.id}`} className="font-semibold text-sm text-ink-900 hover:text-primary-600 transition-colors line-clamp-2">
                  {item.product.name}
                </Link>
                <p className="text-xs text-ink-500 mt-0.5">{item.product.category}</p>
                <p className="font-display font-bold text-lg text-ink-900 mt-1">{format(item.product.price)}</p>

                <div className="flex items-center gap-3 mt-2">
                  <div className="flex items-center border border-ink-200 rounded-lg overflow-hidden">
                    <button onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className="p-1.5 text-ink-600 hover:bg-ink-100 transition-colors">
                      <Minus size={16} />
                    </button>
                    <span className="w-10 text-center text-sm font-semibold">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className="p-1.5 text-ink-600 hover:bg-ink-100 transition-colors">
                      <Plus size={16} />
                    </button>
                  </div>
                  <button onClick={() => removeFromCart(item.product.id)} className="text-error-500 hover:text-error-700 p-1.5 transition-colors">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-xs text-ink-400">Subtotal</p>
                <p className="font-display font-bold text-ink-900">{format(item.product.price * item.quantity)}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="card p-5 sticky top-24">
            <h2 className="font-display font-bold text-lg text-ink-900 mb-4">Order Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-ink-600">
                <span>Subtotal</span>
                <span className="font-semibold text-ink-900">{format(totalPrice)}</span>
              </div>
              <div className="flex justify-between text-ink-600">
                <span>Shipping</span>
                <span className="font-semibold text-success-600">Free</span>
              </div>
              <div className="flex justify-between text-ink-600">
                <span>Tax</span>
                <span className="font-semibold text-ink-900">{format(totalPrice * 0.08)}</span>
              </div>
            </div>
            <div className="border-t border-ink-200 mt-4 pt-4 flex justify-between items-center">
              <span className="font-display font-bold text-ink-900">Total</span>
              <span className="font-display font-extrabold text-xl text-primary-600">{format(totalPrice * 1.08)}</span>
            </div>

            {profile ? (
              <button onClick={() => setCheckoutOpen(true)} className="btn-primary w-full mt-5">
                Proceed to checkout <ArrowRight size={18} />
              </button>
            ) : (
              <div className="mt-5">
                <Link to="/signin" className="btn-primary w-full">Sign in to checkout</Link>
                <p className="text-xs text-ink-400 text-center mt-2">You need an account to place an order</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Checkout Modal */}
      <Modal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} title="Checkout">
        {orderError && (
          <div className="mb-4 flex items-start gap-2 p-3 rounded-xl bg-error-50 border border-error-200 text-error-700 text-sm">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{orderError}</span>
          </div>
        )}
        <form onSubmit={handleCheckout} className="space-y-4">
          <div>
            <label className="label" htmlFor="shipping">Shipping address</label>
            <input id="shipping" required value={shipping} onChange={(e) => setShipping(e.target.value)} className="input" placeholder="123 Main Street, Apt 4B" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="city">City</label>
              <input id="city" required value={city} onChange={(e) => setCity(e.target.value)} className="input" placeholder="New York" />
            </div>
            <div>
              <label className="label" htmlFor="zip">ZIP / Postal</label>
              <input id="zip" required value={zip} onChange={(e) => setZip(e.target.value)} className="input" placeholder="10001" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="country">Country</label>
            <input id="country" required value={country} onChange={(e) => setCountry(e.target.value)} className="input" placeholder="United States" />
          </div>

          <div className="p-3 rounded-xl bg-ink-50 border border-ink-200 text-sm">
            <div className="flex justify-between text-ink-600">
              <span>Order total</span>
              <span className="font-bold text-ink-900">{format(totalPrice * 1.08)}</span>
            </div>
          </div>

          <button type="submit" disabled={placing} className="btn-primary w-full">
            {placing ? 'Placing order...' : 'Place order'}
          </button>
          <p className="text-xs text-ink-400 text-center">This is a demo — no real payment is processed.</p>
        </form>
      </Modal>
    </div>
  );
}
