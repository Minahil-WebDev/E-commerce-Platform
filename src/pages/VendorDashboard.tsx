import { useEffect, useState, type FormEvent } from 'react';
import {
  Package,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Plus,
  Pencil,
  Trash2,
  Store,
  X,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  BarChart, Bar,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useCurrency } from '@/context/CurrencyContext';
import type { Product, Store as StoreType, OrderItem, CATEGORIES } from '@/types';
import { CATEGORIES as CATS } from '@/types';
import { Spinner } from '@/components/Spinner';
import { Modal } from '@/components/Modal';
import { cn } from '@/lib/utils';

interface ProductFormData {
  name: string;
  description: string;
  price: string;
  category: string;
  stock: string;
  image_url: string;
}

const EMPTY_FORM: ProductFormData = {
  name: '', description: '', price: '', category: 'Electronics', stock: '0', image_url: '',
};

export function VendorDashboard() {
  const { profile } = useAuth();
  const { format } = useCurrency();

  const [store, setStore] = useState<StoreType | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Product form modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormData>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSaving, setFormSaving] = useState(false);

  // Store setup modal
  const [storeModalOpen, setStoreModalOpen] = useState(false);
  const [storeForm, setStoreForm] = useState({ name: '', description: '' });

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data: storeData } = await supabase
        .from('stores')
        .select('*')
        .eq('vendor_id', profile.id)
        .maybeSingle();
      setStore((storeData as StoreType) ?? null);

      if (storeData) {
        const { data: prods } = await supabase
          .from('products')
          .select('*')
          .eq('store_id', storeData.id)
          .order('created_at', { ascending: false });
        setProducts((prods as Product[]) ?? []);

        // Get order items for this store's products
        const productIds = (prods as Product[])?.map((p) => p.id) ?? [];
        if (productIds.length > 0) {
          const { data: oiData } = await supabase
            .from('order_items')
            .select('*')
            .in('product_id', productIds);
          setOrderItems((oiData as OrderItem[]) ?? []);
        }
      }
      setLoading(false);
    })();
  }, [profile]);

  const totalRevenue = orderItems.reduce((s, oi) => s + Number(oi.unit_price) * oi.quantity, 0);
  const totalUnits = orderItems.reduce((s, oi) => s + oi.quantity, 0);
  const lowStockProducts = products.filter((p) => p.stock > 0 && p.stock <= 5);
  const outOfStockProducts = products.filter((p) => p.stock <= 0);

  // Build sales chart data - last 7 days
  const salesChartData = (() => {
    const days: { date: string; label: string; revenue: number; units: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      days.push({
        date: dateStr,
        label: d.toLocaleDateString(undefined, { weekday: 'short' }),
        revenue: 0,
        units: 0,
      });
    }
    // We need order dates to map revenue to days, but order_items don't have dates.
    // Approximate: fetch orders for this store's products
    return days;
  })();

  // Fetch orders for chart data
  const [chartData, setChartData] = useState<{ label: string; revenue: number; units: number }[]>([]);

  useEffect(() => {
    if (!store || products.length === 0) {
      setChartData(salesChartData);
      return;
    }
    (async () => {
      const productIds = products.map((p) => p.id);
      // Get order_items joined with orders for dates
      const { data: oiWithOrders } = await supabase
        .from('order_items')
        .select('*, orders(created_at)')
        .in('product_id', productIds);

      const days: { label: string; revenue: number; units: number; date: string }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        days.push({
          date: d.toISOString().slice(0, 10),
          label: d.toLocaleDateString(undefined, { weekday: 'short' }),
          revenue: 0,
          units: 0,
        });
      }

      for (const oi of (oiWithOrders ?? []) as (OrderItem & { orders?: { created_at: string } })[]) {
        const orderDate = oi.orders?.created_at?.slice(0, 10);
        const day = days.find((d) => d.date === orderDate);
        if (day) {
          day.revenue += Number(oi.unit_price) * oi.quantity;
          day.units += oi.quantity;
        }
      }

      setChartData(days);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, products]);

  // Category sales data for bar chart
  const categoryData = (CATS as readonly string[]).map((cat) => {
    const catProducts = products.filter((p) => p.category === cat);
    const catProductIds = catProducts.map((p) => p.id);
    const catItems = orderItems.filter((oi) => catProductIds.includes(oi.product_id));
    return {
      category: cat.length > 8 ? cat.slice(0, 8) : cat,
      revenue: catItems.reduce((s, oi) => s + Number(oi.unit_price) * oi.quantity, 0),
    };
  }).filter((d) => d.revenue > 0);

  function openAddProduct() {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditProduct(p: Product) {
    setEditingProduct(p);
    setForm({
      name: p.name,
      description: p.description,
      price: String(p.price),
      category: p.category,
      stock: String(p.stock),
      image_url: p.image_url ?? '',
    });
    setFormError(null);
    setModalOpen(true);
  }

  async function handleProductSubmit(e: FormEvent) {
    e.preventDefault();
    if (!store) return;
    setFormError(null);
    const price = parseFloat(form.price);
    const stock = parseInt(form.stock, 10);
    if (isNaN(price) || price < 0) {
      setFormError('Please enter a valid price.');
      return;
    }
    if (isNaN(stock) || stock < 0) {
      setFormError('Please enter a valid stock quantity.');
      return;
    }
    setFormSaving(true);

    const payload = {
      store_id: store.id,
      name: form.name,
      description: form.description,
      price,
      category: form.category,
      stock,
      image_url: form.image_url || null,
    };

    if (editingProduct) {
      const { error } = await supabase.from('products').update(payload).eq('id', editingProduct.id);
      if (error) { setFormError(error.message); setFormSaving(false); return; }
      setProducts((prev) => prev.map((p) => p.id === editingProduct.id ? { ...p, ...payload } : p));
    } else {
      const { data, error } = await supabase.from('products').insert(payload).select().single();
      if (error) { setFormError(error.message); setFormSaving(false); return; }
      setProducts((prev) => [data as Product, ...prev]);
    }

    setFormSaving(false);
    setModalOpen(false);
  }

  async function handleDeleteProduct(p: Product) {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    await supabase.from('products').delete().eq('id', p.id);
    setProducts((prev) => prev.filter((x) => x.id !== p.id));
  }

  async function handleCreateStore(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setFormSaving(true);
    const { data, error } = await supabase
      .from('stores')
      .insert({ vendor_id: profile.id, name: storeForm.name, description: storeForm.description })
      .select()
      .single();
    setFormSaving(false);
    if (error) { setFormError(error.message); return; }
    setStore((data as StoreType) ?? null);
    setStoreModalOpen(false);
    setStoreForm({ name: '', description: '' });
  }

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size={32} /></div>;
  }

  // No store yet
  if (!store) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="w-20 h-20 rounded-full bg-primary-50 flex items-center justify-center mx-auto mb-4">
          <Store className="text-primary-600" size={40} />
        </div>
        <h1 className="font-display font-bold text-2xl text-ink-900">Set up your store</h1>
        <p className="text-ink-500 mt-2 mb-6">Create your storefront to start selling products on ShopHub.</p>
        <button onClick={() => setStoreModalOpen(true)} className="btn-primary">
          <Plus size={18} /> Create your store
        </button>

        <Modal open={storeModalOpen} onClose={() => setStoreModalOpen(false)} title="Create your store">
          <form onSubmit={handleCreateStore} className="space-y-4">
            {formError && <div className="p-3 rounded-xl bg-error-50 border border-error-200 text-error-700 text-sm">{formError}</div>}
            <div>
              <label className="label" htmlFor="store-name">Store name</label>
              <input id="store-name" required value={storeForm.name} onChange={(e) => setStoreForm((f) => ({ ...f, name: e.target.value }))} className="input" placeholder="Acme Electronics" />
            </div>
            <div>
              <label className="label" htmlFor="store-desc">Description</label>
              <textarea id="store-desc" rows={3} value={storeForm.description} onChange={(e) => setStoreForm((f) => ({ ...f, description: e.target.value }))} className="input resize-none" placeholder="What does your store sell?" />
            </div>
            <button type="submit" disabled={formSaving} className="btn-primary w-full">
              {formSaving ? 'Creating...' : 'Create store'}
            </button>
          </form>
        </Modal>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display font-bold text-2xl text-ink-900">{store.name}</h1>
          <p className="text-ink-500 text-sm mt-1">Vendor dashboard</p>
        </div>
        <button onClick={openAddProduct} className="btn-primary">
          <Plus size={18} /> Add product
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { icon: DollarSign, label: 'Total revenue', value: format(totalRevenue), color: 'success' },
          { icon: TrendingUp, label: 'Units sold', value: totalUnits, color: 'primary' },
          { icon: Package, label: 'Products', value: products.length, color: 'accent' },
          { icon: AlertTriangle, label: 'Low stock alerts', value: lowStockProducts.length + outOfStockProducts.length, color: 'warning' },
        ].map((s, i) => (
          <div key={i} className="card p-5">
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center mb-3', `bg-${s.color}-100`)}>
              <s.icon className={`text-${s.color}-600`} size={20} />
            </div>
            <p className="font-display font-bold text-xl text-ink-900">{s.value}</p>
            <p className="text-sm text-ink-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <div className="card p-5">
          <h3 className="font-display font-bold text-base text-ink-900 mb-1">Revenue (last 7 days)</h3>
          <p className="text-xs text-ink-400 mb-4">Daily sales across all products</p>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3380fc" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3380fc" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef0f4" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#737d93' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#737d93' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: '1px solid #dde1e9', fontSize: 13 }}
                formatter={(v: number) => [`$${v.toFixed(2)}`, 'Revenue']}
              />
              <Area type="monotone" dataKey="revenue" stroke="#3380fc" strokeWidth={2.5} fill="url(#revGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h3 className="font-display font-bold text-base text-ink-900 mb-1">Sales by category</h3>
          <p className="text-xs text-ink-400 mb-4">Revenue breakdown across categories</p>
          {categoryData.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-ink-400 text-sm">
              No sales data yet
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef0f4" />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#737d93' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#737d93' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #dde1e9', fontSize: 13 }}
                  formatter={(v: number) => [`$${v.toFixed(2)}`, 'Revenue']}
                />
                <Bar dataKey="revenue" fill="#facc15" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Inventory alerts */}
      {(lowStockProducts.length > 0 || outOfStockProducts.length > 0) && (
        <div className="card p-5 mb-6 border-warning-200 bg-warning-50/30">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="text-warning-600" size={20} />
            <h3 className="font-display font-bold text-base text-ink-900">Inventory alerts</h3>
          </div>
          <div className="space-y-2">
            {outOfStockProducts.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-sm">
                <span className="text-ink-700">{p.name}</span>
                <span className="badge bg-error-50 text-error-700">Out of stock</span>
              </div>
            ))}
            {lowStockProducts.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-sm">
                <span className="text-ink-700">{p.name}</span>
                <span className="badge bg-warning-100 text-warning-700">{p.stock} left</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Products table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-ink-200">
          <h3 className="font-display font-bold text-base text-ink-900">Your products</h3>
        </div>
        {products.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="mx-auto text-ink-300 mb-3" size={40} />
            <p className="text-ink-500">No products yet. Add your first product to start selling.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-ink-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">Product</th>
                  <th className="text-left px-5 py-3 font-semibold">Category</th>
                  <th className="text-right px-5 py-3 font-semibold">Price</th>
                  <th className="text-right px-5 py-3 font-semibold">Stock</th>
                  <th className="text-right px-5 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-ink-50/50 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-ink-100 overflow-hidden shrink-0">
                          {p.image_url ? (
                            <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center"><Store className="text-ink-300" size={16} /></div>
                          )}
                        </div>
                        <span className="font-medium text-ink-900 line-clamp-1">{p.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-ink-600">{p.category}</td>
                    <td className="px-5 py-3 text-right font-semibold text-ink-900">{format(p.price)}</td>
                    <td className="px-5 py-3 text-right">
                      <span className={cn(
                        'badge',
                        p.stock <= 0 ? 'bg-error-50 text-error-700' : p.stock <= 5 ? 'bg-warning-50 text-warning-700' : 'bg-success-50 text-success-700'
                      )}>
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEditProduct(p)} className="p-1.5 rounded-lg text-ink-500 hover:bg-ink-100 hover:text-primary-600 transition-colors">
                          <Pencil size={16} />
                        </button>
                        <button onClick={() => handleDeleteProduct(p)} className="p-1.5 rounded-lg text-ink-500 hover:bg-error-50 hover:text-error-600 transition-colors">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Product form modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingProduct ? 'Edit product' : 'Add product'}>
        {formError && (
          <div className="mb-4 p-3 rounded-xl bg-error-50 border border-error-200 text-error-700 text-sm">{formError}</div>
        )}
        <form onSubmit={handleProductSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="p-name">Product name</label>
            <input id="p-name" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="input" placeholder="Wireless Headphones" />
          </div>
          <div>
            <label className="label" htmlFor="p-desc">Description</label>
            <textarea id="p-desc" rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="input resize-none" placeholder="Describe your product..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="p-price">Price (USD)</label>
              <input id="p-price" type="number" step="0.01" min="0" required value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} className="input" placeholder="29.99" />
            </div>
            <div>
              <label className="label" htmlFor="p-stock">Stock quantity</label>
              <input id="p-stock" type="number" min="0" required value={form.stock} onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))} className="input" placeholder="100" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="p-cat">Category</label>
            <select id="p-cat" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className="input">
              {(CATS as readonly string[]).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="p-img">Image URL (optional)</label>
            <input id="p-img" type="url" value={form.image_url} onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))} className="input" placeholder="https://example.com/image.jpg" />
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={formSaving} className="btn-primary flex-1">
              {formSaving ? 'Saving...' : editingProduct ? 'Save changes' : 'Add product'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
