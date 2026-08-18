import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ShoppingBag, Clock, CheckCircle2, ArrowRight, Truck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useCurrency } from '@/context/CurrencyContext';
import type { OrderWithItems } from '@/types';
import { Spinner } from '@/components/Spinner';
import { cn } from '@/lib/utils';

export function BuyerDashboard() {
  const { profile } = useAuth();
  const { format } = useCurrency();
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .eq('buyer_id', profile.id)
        .order('created_at', { ascending: false });
      setOrders((data as OrderWithItems[]) ?? []);
      setLoading(false);
    })();
  }, [profile]);

  const totalSpent = orders.reduce((s, o) => s + Number(o.total), 0);
  const pendingCount = orders.filter((o) => o.status === 'pending' || o.status === 'paid').length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size={32} /></div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8">
        <h1 className="font-display font-bold text-2xl text-ink-900">My Account</h1>
        <p className="text-ink-500 text-sm mt-1">Welcome back, {profile?.full_name}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {[
          { icon: ShoppingBag, label: 'Total orders', value: orders.length, color: 'primary' },
          { icon: Clock, label: 'In progress', value: pendingCount, color: 'warning' },
          { icon: CheckCircle2, label: 'Delivered', value: deliveredCount, color: 'success' },
        ].map((s, i) => (
          <div key={i} className="card p-5 flex items-center gap-4">
            <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', `bg-${s.color}-100`)}>
              <s.icon className={`text-${s.color}-600`} size={24} />
            </div>
            <div>
              <p className="font-display font-bold text-2xl text-ink-900">{s.value}</p>
              <p className="text-sm text-ink-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Orders */}
        <div className="lg:col-span-2">
          <h2 className="font-display font-bold text-lg text-ink-900 mb-4">Order history</h2>

          {orders.length === 0 ? (
            <div className="card p-12 text-center">
              <Package className="mx-auto text-ink-300 mb-3" size={48} />
              <p className="text-ink-500 font-medium">No orders yet</p>
              <Link to="/products" className="btn-primary mt-4 inline-flex">
                Start shopping <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <div key={order.id} className="card p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-mono text-xs text-ink-400">#{order.id.slice(0, 8)}</p>
                      <p className="text-sm text-ink-500">
                        {new Date(order.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                    <span className={cn(
                      'badge capitalize',
                      order.status === 'delivered' && 'bg-success-50 text-success-700',
                      order.status === 'shipped' && 'bg-primary-50 text-primary-700',
                      order.status === 'paid' && 'bg-warning-50 text-warning-700',
                      order.status === 'pending' && 'bg-warning-50 text-warning-700',
                      order.status === 'cancelled' && 'bg-error-50 text-error-700',
                    )}>
                      {order.status === 'shipped' && <Truck size={12} />}
                      {order.status === 'delivered' && <CheckCircle2 size={12} />}
                      {order.status}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {order.order_items?.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-sm">
                        <span className="text-ink-700">
                          {item.product_name} <span className="text-ink-400">× {item.quantity}</span>
                        </span>
                        <span className="font-semibold text-ink-900">{format(Number(item.unit_price) * item.quantity)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-ink-200 mt-3 pt-3 flex justify-between items-center">
                    <span className="text-sm text-ink-500">Total</span>
                    <span className="font-display font-bold text-lg text-ink-900">{format(Number(order.total) * 1.08)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div>
          <div className="card p-5 sticky top-24">
            <h3 className="font-display font-bold text-base text-ink-900 mb-4">Spending summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-ink-500">Total spent</span>
                <span className="font-bold text-ink-900">{format(totalSpent * 1.08)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-ink-500">Avg. order value</span>
                <span className="font-bold text-ink-900">{format(orders.length > 0 ? (totalSpent / orders.length) * 1.08 : 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-ink-500">Items purchased</span>
                <span className="font-bold text-ink-900">
                  {orders.reduce((s, o) => s + (o.order_items?.reduce((ss, i) => ss + i.quantity, 0) ?? 0), 0)}
                </span>
              </div>
            </div>
            <Link to="/products" className="btn-secondary w-full mt-5">
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
