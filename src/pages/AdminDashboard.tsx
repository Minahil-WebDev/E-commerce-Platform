import { useEffect, useState } from 'react';
import {
  Users,
  Store,
  Package,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend,
  BarChart, Bar,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useCurrency } from '@/context/CurrencyContext';
import type { Profile, Store as StoreType, Product, Order, OrderItem, Role } from '@/types';
import { CATEGORIES } from '@/types';
import { Spinner } from '@/components/Spinner';
import { cn } from '@/lib/utils';

const PIE_COLORS = ['#3380fc', '#facc15', '#10b981', '#f97316', '#ef4444', '#8ec5ff', '#fdba74', '#6ee7b7', '#f87171', '#9aa3b5'];

export function AdminDashboard() {
  const { format } = useCurrency();

  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [stores, setStores] = useState<StoreType[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<(Order & { order_items?: OrderItem[] })[]>([]);

  useEffect(() => {
    (async () => {
      const [{ data: p }, { data: s }, { data: pr }, { data: o }] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('stores').select('*').order('created_at', { ascending: false }),
        supabase.from('products').select('*').order('created_at', { ascending: false }),
        supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(200),
      ]);
      setProfiles((p as Profile[]) ?? []);
      setStores((s as StoreType[]) ?? []);
      setProducts((pr as Product[]) ?? []);
      setOrders((o as (Order & { order_items?: OrderItem[] })[]) ?? []);
      setLoading(false);
    })();
  }, []);

  const totalRevenue = orders.reduce((s, o) => s + Number(o.total), 0);
  const totalOrderItems = orders.reduce((s, o) => s + (o.order_items?.length ?? 0), 0);
  const buyers = profiles.filter((p) => p.role === 'buyer').length;
  const vendors = profiles.filter((p) => p.role === 'vendor').length;

  // Revenue chart - last 14 days
  const revenueChartData = (() => {
    const days: { label: string; revenue: number; orders: number; date: string }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push({
        date: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        revenue: 0,
        orders: 0,
      });
    }
    for (const o of orders) {
      const dateStr = o.created_at.slice(0, 10);
      const day = days.find((d) => d.date === dateStr);
      if (day) {
        day.revenue += Number(o.total);
        day.orders += 1;
      }
    }
    return days;
  })();

  // Category distribution pie chart
  const categoryData = CATEGORIES.map((cat) => ({
    name: cat,
    value: products.filter((p) => p.category === cat).length,
  })).filter((d) => d.value > 0);

  // Top stores by product count
  const storeData = stores.map((s) => ({
    name: s.name.length > 12 ? s.name.slice(0, 12) + '…' : s.name,
    products: products.filter((p) => p.store_id === s.id).length,
  })).sort((a, b) => b.products - a.products).slice(0, 8);

  // Recent orders
  const recentOrders = orders.slice(0, 8);

  const stats = [
    { icon: DollarSign, label: 'Total revenue', value: format(totalRevenue), color: 'success', trend: '+12.5%' },
    { icon: ShoppingBag, label: 'Total orders', value: orders.length, color: 'primary', trend: '+8.2%' },
    { icon: Users, label: 'Total users', value: profiles.length, color: 'accent', trend: `${buyers} buyers` },
    { icon: Store, label: 'Active stores', value: stores.length, color: 'warning', trend: `${vendors} vendors` },
  ];

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size={32} /></div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <span className="badge bg-primary-50 text-primary-700">
            <span className="w-1.5 h-1.5 rounded-full bg-success-500 animate-pulse" />
            Live
          </span>
        </div>
        <h1 className="font-display font-bold text-2xl text-ink-900">Admin Dashboard</h1>
        <p className="text-ink-500 text-sm mt-1">Platform-wide analytics and management</p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s, i) => (
          <div key={i} className="card p-5">
            <div className="flex items-start justify-between mb-3">
              <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', `bg-${s.color}-100`)}>
                <s.icon className={`text-${s.color}-600`} size={20} />
              </div>
              <span className="text-xs text-ink-400 flex items-center gap-0.5">
                <ArrowUpRight size={12} className="text-success-600" />
                {s.trend}
              </span>
            </div>
            <p className="font-display font-bold text-xl text-ink-900">{s.value}</p>
            <p className="text-sm text-ink-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Revenue chart - full width */}
      <div className="card p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display font-bold text-base text-ink-900">Revenue trend</h3>
            <p className="text-xs text-ink-400">Platform revenue over the last 14 days</p>
          </div>
          <div className="flex items-center gap-1.5 text-sm">
            <TrendingUp className="text-success-600" size={16} />
            <span className="font-semibold text-success-600">{format(totalRevenue)}</span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={revenueChartData}>
            <defs>
              <linearGradient id="adminRev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#eef0f4" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#737d93' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: '#737d93' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #dde1e9', fontSize: 13 }}
              formatter={(v: number, name: string) => name === 'revenue' ? [`$${v.toFixed(2)}`, 'Revenue'] : [v, 'Orders']}
            />
            <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2.5} fill="url(#adminRev)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Category distribution */}
        <div className="card p-5">
          <h3 className="font-display font-bold text-base text-ink-900 mb-1">Product categories</h3>
          <p className="text-xs text-ink-400 mb-4">Distribution across the marketplace</p>
          {categoryData.length === 0 ? (
            <div className="h-[260px] flex items-center justify-center text-ink-400 text-sm">No products yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} innerRadius={50} paddingAngle={2}>
                  {categoryData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #dde1e9', fontSize: 13 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top stores */}
        <div className="card p-5">
          <h3 className="font-display font-bold text-base text-ink-900 mb-1">Top stores by products</h3>
          <p className="text-xs text-ink-400 mb-4">Most active vendors on the platform</p>
          {storeData.length === 0 ? (
            <div className="h-[260px] flex items-center justify-center text-ink-400 text-sm">No stores yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={storeData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#eef0f4" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 12, fill: '#737d93' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#737d93' }} axisLine={false} tickLine={false} width={80} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #dde1e9', fontSize: 13 }} />
                <Bar dataKey="products" fill="#3380fc" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent orders */}
        <div className="lg:col-span-2 card overflow-hidden">
          <div className="px-5 py-4 border-b border-ink-200">
            <h3 className="font-display font-bold text-base text-ink-900">Recent orders</h3>
          </div>
          {recentOrders.length === 0 ? (
            <div className="p-12 text-center text-ink-400 text-sm">No orders yet</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-ink-50 text-ink-500 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="text-left px-5 py-3 font-semibold">Order</th>
                    <th className="text-left px-5 py-3 font-semibold">Items</th>
                    <th className="text-right px-5 py-3 font-semibold">Total</th>
                    <th className="text-left px-5 py-3 font-semibold">Status</th>
                    <th className="text-left px-5 py-3 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {recentOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-ink-50/50 transition-colors">
                      <td className="px-5 py-3 font-mono text-xs text-ink-600">#{o.id.slice(0, 8)}</td>
                      <td className="px-5 py-3 text-ink-600">{o.order_items?.length ?? 0}</td>
                      <td className="px-5 py-3 text-right font-semibold text-ink-900">{format(Number(o.total))}</td>
                      <td className="px-5 py-3">
                        <span className={cn(
                          'badge capitalize',
                          o.status === 'delivered' && 'bg-success-50 text-success-700',
                          o.status === 'shipped' && 'bg-primary-50 text-primary-700',
                          o.status === 'paid' && 'bg-warning-50 text-warning-700',
                          o.status === 'pending' && 'bg-warning-50 text-warning-700',
                          o.status === 'cancelled' && 'bg-error-50 text-error-700',
                        )}>
                          {o.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-ink-500 text-xs">
                        {new Date(o.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low stock across platform */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="text-warning-600" size={18} />
            <h3 className="font-display font-bold text-base text-ink-900">Low stock alerts</h3>
          </div>
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {products.filter((p) => p.stock <= 5).length === 0 ? (
              <p className="text-sm text-ink-400 py-8 text-center">All products well stocked</p>
            ) : (
              products.filter((p) => p.stock <= 5).map((p) => (
                <div key={p.id} className="flex items-center justify-between text-sm py-2 border-b border-ink-100 last:border-0">
                  <div className="min-w-0">
                    <p className="text-ink-700 font-medium truncate">{p.name}</p>
                    <p className="text-xs text-ink-400">{p.category}</p>
                  </div>
                  <span className={cn(
                    'badge shrink-0',
                    p.stock <= 0 ? 'bg-error-50 text-error-700' : 'bg-warning-50 text-warning-700'
                  )}>
                    {p.stock <= 0 ? 'Out' : `${p.stock} left`}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Users table */}
      <div className="card overflow-hidden mt-6">
        <div className="px-5 py-4 border-b border-ink-200">
          <h3 className="font-display font-bold text-base text-ink-900">Platform users</h3>
        </div>
        {profiles.length === 0 ? (
          <div className="p-12 text-center text-ink-400 text-sm">No users yet</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-ink-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">Name</th>
                  <th className="text-left px-5 py-3 font-semibold">Email</th>
                  <th className="text-left px-5 py-3 font-semibold">Role</th>
                  <th className="text-left px-5 py-3 font-semibold">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {profiles.slice(0, 20).map((p) => (
                  <tr key={p.id} className="hover:bg-ink-50/50 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-semibold text-xs">
                          {(p.full_name?.charAt(0) ?? p.email.charAt(0)).toUpperCase()}
                        </div>
                        <span className="font-medium text-ink-900">{p.full_name || '—'}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-ink-600">{p.email}</td>
                    <td className="px-5 py-3">
                      <span className={cn(
                        'badge capitalize',
                        p.role === 'admin' && 'bg-primary-50 text-primary-700',
                        p.role === 'vendor' && 'bg-accent-100 text-accent-700',
                        p.role === 'buyer' && 'bg-ink-100 text-ink-700',
                      )}>
                        {p.role as Role}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-ink-500 text-xs">
                      {new Date(p.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
