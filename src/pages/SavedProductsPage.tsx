import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bookmark, GitCompareArrows, Sparkles, ArrowRight, UserCheck, User } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useApp, type ProductWithPrice } from '../context/AppContext';
import { ProductCard } from '../components/ProductCard';

export function SavedProductsPage() {
  const { user, savedIds, setAuthModalOpen, compareIds } = useApp();

  const { data, isLoading } = useQuery({
    queryKey: ['saved-products-catalog', user?.id, savedIds.join(',')],
    queryFn: async () => {
      if (user) {
        return apiFetch<{ savedIds: string[]; products: ProductWithPrice[] }>('/user/saved');
      }
      if (savedIds.length === 0) {
        return { savedIds: [], products: [] as ProductWithPrice[] };
      }
      const catalog = await apiFetch<{ products: ProductWithPrice[] }>('/products?limit=100');
      return {
        savedIds,
        products: catalog.products.filter((p) => savedIds.includes(p.id)),
      };
    },
  });

  const savedProducts = data?.products ?? [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#262635] pb-8">
        <div className="space-y-3">
          <p className="text-[13px] uppercase tracking-[0.2em] text-[#A78BFA] font-semibold">
            Personal Shortlist
          </p>
          <h1 className="font-display text-[32px] sm:text-[44px] font-bold tracking-tight text-white leading-tight">
            Saved Products
          </h1>
          <p className="text-base text-[#9CA3AF] max-w-2xl leading-relaxed">
            Track laptops, PC components, smartphones, and monitors you are evaluating. Compare
            saved configurations side by side before buying.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {compareIds.length > 0 && (
            <Link
              to="/compare"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#15151E] border border-[#3B82F6] text-white text-[15px] font-semibold hover:bg-[#1E1E2B] transition-colors whitespace-nowrap"
            >
              <GitCompareArrows className="w-4 h-4 text-[#60A5FA]" />
              Compare Selected ({compareIds.length})
            </Link>
          )}
          {user ? (
            <Link
              to="/profile"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#262635] text-[15px] text-[#CBD5E1] hover:text-white hover:border-[#7C3AED] transition-colors whitespace-nowrap"
            >
              <User className="w-4 h-4 text-[#A78BFA]" />
              View Profile &amp; Builds
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#262635] text-[15px] text-[#CBD5E1] hover:text-white hover:border-[#7C3AED] transition-colors cursor-pointer whitespace-nowrap"
            >
              <UserCheck className="w-4 h-4 text-[#A78BFA]" />
              Sign In to Sync Shortlist
            </button>
          )}
        </div>
      </div>

      {!user && savedProducts.length > 0 && (
        <div className="bg-[#101016] border border-[#262635] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-[#CBD5E1]">
          <span>
            Guest shortlist active for this session. Sign in to save your shortlisted tech across
            sessions and devices.
          </span>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="text-[#60A5FA] font-semibold hover:underline cursor-pointer shrink-0"
          >
            Sign In / Register
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-96 bg-[#101016] border border-[#262635] rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : savedProducts.length === 0 ? (
        <div className="bg-[#101016] border border-[#262635] rounded-2xl p-12 text-center space-y-6">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#15151E] border border-[#262635] flex items-center justify-center text-[#A78BFA]">
            <Bookmark className="w-7 h-7" />
          </div>
          <div className="space-y-2.5 max-w-md mx-auto">
            <h2 className="font-display text-2xl font-bold text-white">Your shortlist is empty</h2>
            <p className="text-[15px] text-[#9CA3AF] leading-relaxed">
              Save any product while browsing the catalogue or reviewing AI recommendations to keep
              track of specs, prices, and stock changes.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/recommender"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] text-white text-[15px] font-semibold hover:opacity-90 transition-opacity"
            >
              <Sparkles className="w-4 h-4" />
              Explore AI Recommender
            </Link>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-[#262635] text-[15px] font-semibold text-white hover:border-[#3B82F6] transition-colors"
            >
              Browse Products
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
