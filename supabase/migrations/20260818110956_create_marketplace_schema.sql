/*
# Multi-Vendor Marketplace Schema

Creates the full data model for an Amazon-style multi-vendor e-commerce platform
with buyer, vendor, and admin roles.

## 1. New Tables

- **profiles**: extends auth.users with a display name and role (buyer / vendor / admin).
  - `id` uuid PK, references auth.users, ON DELETE CASCADE
  - `email` text
  - `full_name` text
  - `role` text CHECK in ('buyer','vendor','admin'), default 'buyer'
  - `created_at` timestamptz

- **stores**: a vendor's storefront. One per vendor.
  - `id` uuid PK
  - `vendor_id` uuid FK -> profiles.id, UNIQUE (one store per vendor)
  - `name` text
  - `description` text
  - `logo_url` text (nullable)
  - `created_at` timestamptz

- **products**: items sold by a store.
  - `id` uuid PK
  - `store_id` uuid FK -> stores.id ON DELETE CASCADE
  - `name` text
  - `description` text
  - `price` numeric(12,2) — stored in USD base currency
  - `image_url` text (nullable)
  - `category` text
  - `stock` integer default 0
  - `created_at` timestamptz

- **orders**: a buyer's purchase.
  - `id` uuid PK
  - `buyer_id` uuid FK -> profiles.id, DEFAULT auth.uid()
  - `total` numeric(12,2) — in USD
  - `status` text CHECK in ('pending','paid','shipped','delivered','cancelled'), default 'paid'
  - `created_at` timestamptz

- **order_items**: line items linking an order to products.
  - `id` uuid PK
  - `order_id` uuid FK -> orders.id ON DELETE CASCADE
  - `product_id` uuid FK -> products.id
  - `product_name` text (denormalized snapshot at purchase time)
  - `quantity` integer
  - `unit_price` numeric(12,2) — in USD, snapshot at purchase time

- **reviews**: buyer-authored product reviews.
  - `id` uuid PK
  - `product_id` uuid FK -> products.id ON DELETE CASCADE
  - `buyer_id` uuid FK -> profiles.id, DEFAULT auth.uid()
  - `rating` integer CHECK 1..5
  - `comment` text
  - `created_at` timestamptz

## 2. Indexes

- profiles(role) — admin queries filter by role
- stores(vendor_id) — vendor looks up their store
- products(store_id), products(category) — storefront filtering
- orders(buyer_id), orders(created_at) — buyer history + analytics
- order_items(order_id), order_items(product_id) — joins
- reviews(product_id)

## 3. Security (RLS)

All tables have RLS enabled. Policies:

- profiles: a user can SELECT all profiles (need names of sellers/reviewers),
  INSERT/UPDATE only their own row. INSERT WITH CHECK prevents role escalation
  by restricting new roles to 'buyer' or 'vendor' (admin accounts are created
  server-side, never via the anon-key client).
- stores: SELECT public; INSERT/UPDATE/DELETE only by the owning vendor.
- products: SELECT public; INSERT/UPDATE/DELETE only by the store's owner.
- orders: SELECT by the buyer, by vendors who have a product in the order,
  or by admins. INSERT only by the buyer (DEFAULT auth.uid()).
- order_items: SELECT by the order's buyer, a vendor with a product in the
  order, or an admin. INSERT only by the order's buyer.
- reviews: SELECT public; INSERT only by the buyer; UPDATE/DELETE only own.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'buyer' CHECK (role IN ('buyer','vendor','admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  logo_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  price numeric(12,2) NOT NULL DEFAULT 0,
  image_url text,
  category text NOT NULL DEFAULT 'General',
  stock integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  total numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'paid' CHECK (status IN ('pending','paid','shipped','delivered','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id),
  product_name text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  unit_price numeric(12,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_stores_vendor ON stores(vendor_id);
CREATE INDEX IF NOT EXISTS idx_products_store ON products(store_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_orders_buyer ON orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);

-- Enable RLS on every table
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- profiles policies
DROP POLICY IF EXISTS "profiles_select_all" ON profiles;
CREATE POLICY "profiles_select_all"
ON profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own"
ON profiles FOR INSERT TO authenticated
WITH CHECK (auth.uid() = id AND role IN ('buyer','vendor'));

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own"
ON profiles FOR UPDATE TO authenticated
USING (auth.uid() = id) WITH CHECK (auth.uid() = id AND role IN ('buyer','vendor','admin'));

-- stores policies
DROP POLICY IF EXISTS "stores_select_all" ON stores;
CREATE POLICY "stores_select_all"
ON stores FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "stores_insert_own" ON stores;
CREATE POLICY "stores_insert_own"
ON stores FOR INSERT TO authenticated
WITH CHECK (vendor_id = auth.uid());

DROP POLICY IF EXISTS "stores_update_own" ON stores;
CREATE POLICY "stores_update_own"
ON stores FOR UPDATE TO authenticated
USING (vendor_id = auth.uid()) WITH CHECK (vendor_id = auth.uid());

DROP POLICY IF EXISTS "stores_delete_own" ON stores;
CREATE POLICY "stores_delete_own"
ON stores FOR DELETE TO authenticated USING (vendor_id = auth.uid());

-- products policies
DROP POLICY IF EXISTS "products_select_all" ON products;
CREATE POLICY "products_select_all"
ON products FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "products_insert_own" ON products;
CREATE POLICY "products_insert_own"
ON products FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = products.store_id AND stores.vendor_id = auth.uid())
);

DROP POLICY IF EXISTS "products_update_own" ON products;
CREATE POLICY "products_update_own"
ON products FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = products.store_id AND stores.vendor_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = products.store_id AND stores.vendor_id = auth.uid())
);

DROP POLICY IF EXISTS "products_delete_own" ON products;
CREATE POLICY "products_delete_own"
ON products FOR DELETE TO authenticated
USING (
  EXISTS (SELECT 1 FROM stores WHERE stores.id = products.store_id AND stores.vendor_id = auth.uid())
);

-- orders policies
DROP POLICY IF EXISTS "orders_select_visible" ON orders;
CREATE POLICY "orders_select_visible"
ON orders FOR SELECT TO authenticated USING (
  buyer_id = auth.uid()
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  OR EXISTS (
    SELECT 1 FROM order_items oi
    JOIN products pr ON oi.product_id = pr.id
    JOIN stores st ON pr.store_id = st.id
    WHERE oi.order_id = orders.id AND st.vendor_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "orders_insert_own" ON orders;
CREATE POLICY "orders_insert_own"
ON orders FOR INSERT TO authenticated
WITH CHECK (buyer_id = auth.uid());

DROP POLICY IF EXISTS "orders_update_admin_or_vendor" ON orders;
CREATE POLICY "orders_update_admin_or_vendor"
ON orders FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','vendor'))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin','vendor'))
);

-- order_items policies
DROP POLICY IF EXISTS "order_items_select_visible" ON order_items;
CREATE POLICY "order_items_select_visible"
ON order_items FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM orders o WHERE o.id = order_items.order_id AND o.buyer_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  OR EXISTS (
    SELECT 1 FROM products pr
    JOIN stores st ON pr.store_id = st.id
    WHERE pr.id = order_items.product_id AND st.vendor_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "order_items_insert_own" ON order_items;
CREATE POLICY "order_items_insert_own"
ON order_items FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM orders o WHERE o.id = order_items.order_id AND o.buyer_id = auth.uid())
);

-- reviews policies
DROP POLICY IF EXISTS "reviews_select_all" ON reviews;
CREATE POLICY "reviews_select_all"
ON reviews FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "reviews_insert_own" ON reviews;
CREATE POLICY "reviews_insert_own"
ON reviews FOR INSERT TO authenticated
WITH CHECK (buyer_id = auth.uid());

DROP POLICY IF EXISTS "reviews_update_own" ON reviews;
CREATE POLICY "reviews_update_own"
ON reviews FOR UPDATE TO authenticated
USING (buyer_id = auth.uid()) WITH CHECK (buyer_id = auth.uid());

DROP POLICY IF EXISTS "reviews_delete_own" ON reviews;
CREATE POLICY "reviews_delete_own"
ON reviews FOR DELETE TO authenticated USING (buyer_id = auth.uid());
