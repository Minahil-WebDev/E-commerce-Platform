import { Link } from 'react-router-dom';
import { ShoppingBag, Mail, Twitter, Github, Linkedin } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-ink-950 text-ink-300 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center">
                <ShoppingBag className="text-white" size={20} />
              </div>
              <span className="font-display font-extrabold text-xl text-white">ShopHub</span>
            </Link>
            <p className="text-sm text-ink-400 max-w-xs">
              The multi-vendor marketplace where sellers build stores and buyers discover great products.
            </p>
          </div>

          <div>
            <h4 className="font-display font-bold text-white mb-3 text-sm uppercase tracking-wide">Marketplace</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/products" className="hover:text-white transition-colors">All Products</Link></li>
              <li><Link to="/products?category=Electronics" className="hover:text-white transition-colors">Electronics</Link></li>
              <li><Link to="/products?category=Home & Kitchen" className="hover:text-white transition-colors">Home & Kitchen</Link></li>
              <li><Link to="/products?category=Fashion" className="hover:text-white transition-colors">Fashion</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-bold text-white mb-3 text-sm uppercase tracking-wide">Sellers</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/signup?role=vendor" className="hover:text-white transition-colors">Start Selling</Link></li>
              <li><Link to="/vendor" className="hover:text-white transition-colors">Vendor Dashboard</Link></li>
              <li><Link to="/products" className="hover:text-white transition-colors">Browse Stores</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-bold text-white mb-3 text-sm uppercase tracking-wide">Connect</h4>
            <div className="flex gap-3 mb-4">
              {[Twitter, Github, Linkedin].map((Icon, i) => (
                <a key={i} href="#" className="w-9 h-9 rounded-lg bg-ink-800 flex items-center justify-center hover:bg-primary-600 transition-colors">
                  <Icon size={18} />
                </a>
              ))}
            </div>
            <a href="mailto:hello@shophub.example" className="inline-flex items-center gap-2 text-sm hover:text-white transition-colors">
              <Mail size={16} /> hello@shophub.example
            </a>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-ink-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-ink-500">© 2026 ShopHub. Built as a demo marketplace.</p>
          <div className="flex gap-4 text-xs text-ink-500">
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">Cookies</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
