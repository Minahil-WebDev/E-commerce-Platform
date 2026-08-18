export type Role = 'buyer' | 'vendor' | 'admin';

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  created_at: string;
}

export interface Store {
  id: string;
  vendor_id: string;
  name: string;
  description: string;
  logo_url: string | null;
  created_at: string;
}

export interface Product {
  id: string;
  store_id: string;
  name: string;
  description: string;
  price: number;
  image_url: string | null;
  category: string;
  stock: number;
  created_at: string;
}

export interface Order {
  id: string;
  buyer_id: string;
  total: number;
  status: OrderStatus;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
}

export interface Review {
  id: string;
  product_id: string;
  buyer_id: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface ProductWithStore extends Product {
  stores?: Store;
}

export interface OrderWithItems extends Order {
  order_items?: OrderItem[];
}

export interface ProductWithStats extends ProductWithStore {
  review_avg?: number;
  review_count?: number;
}

export interface Currency {
  code: string;
  symbol: string;
  rate: number; // relative to USD
  label: string;
}

export const CURRENCIES: Currency[] = [
  { code: 'USD', symbol: '$', rate: 1, label: 'US Dollar' },
  { code: 'EUR', symbol: '€', rate: 0.92, label: 'Euro' },
  { code: 'GBP', symbol: '£', rate: 0.79, label: 'British Pound' },
  { code: 'PKR', symbol: 'Rs', rate: 278, label: 'Pakistani Rupee' },
  { code: 'INR', symbol: '₹', rate: 83, label: 'Indian Rupee' },
  { code: 'AED', symbol: 'AED', rate: 3.67, label: 'UAE Dirham' },
];

export const CATEGORIES = [
  'Electronics',
  'Audio',
  'Wearables',
  'Home & Kitchen',
  'Books',
  'Fashion',
  'Gaming',
  'Fitness',
  'Beauty',
  'Outdoor',
] as const;
