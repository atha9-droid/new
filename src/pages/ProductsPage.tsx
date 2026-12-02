import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { GitCompareArrows, RotateCcw, Search, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ProductCard } from '../components/ProductCard';
import { useApp, type ProductWithPrice } from '../context/AppContext';

interface ProductsResponse {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  dataSourceNotice: string;
  products: ProductWithPrice[];
}

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { compareIds, clearCompare } = useApp();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [brand, setBrand] = useState(searchParams.get('brand') || 'all');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [minRam, setMinRam] = useState(searchParams.get('minRam') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));

  useEffect(() => {
    setQ(searchParams.get('q') || '');
    setCategory(searchParams.get('category') || 'all');
    setBrand(searchParams.get('brand') || 'all');
    setMinPrice(searchParams.get('minPrice') || '');
    setMaxPrice(searchParams.get('maxPrice') || '');
    setMinRam(searchParams.get('minRam') || '');
    setSort(searchParams.get('sort') || 'featured');
    setPage(Number(searchParams.get('page') || 1));
  }, [searchParams]);

  const queryString = new URLSearchParams({
    ...(q.trim() ? { q: q.trim() } : {}),
    ...(category !== 'all' ? { category } : {}),
    ...(brand !== 'all' ? { brand } : {}),
    ...(minPrice ? { minPrice } : {}),
    ...(maxPrice ? { maxPrice } : {}),
    ...(minRam ? { minRam } : {}),
    ...(searchParams.get('latest') === 'true' ? { latest: 'true' } : {}),
    sort,
    page: String(page),
    limit: '12',
  }).toString();

  const { data, isLoading, error } = useQuery({
    queryKey: ['products-catalogue', queryString],
    queryFn: () => apiFetch<ProductsResponse>(`/products?${queryString}`),
  });

  const { data: catData } = useQuery({
    queryKey: ['categories-meta'],
    queryFn: () =>
      apiFetch<{ categories: Array<{ slug: string; name: string; productCount: number }> }>(
        '/products/categories'
      ),
  });

  const { data: brandData } = useQuery({
    queryKey: ['brands-meta'],
    queryFn: () =>
      apiFetch<{ brands: Array<{ slug: string; name: string; productCount: number }> }>(
        '/products/brands'
      ),
  });

  const resetAll = () => {
    setQ('');
    setCategory('all');
    setBrand('all');
    setMinPrice('');
    setMaxPrice('');
    setMinRam('');
    setSort('featured');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-9">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="space-y-2.5">
          <p className="text-sm font-semibold tracking-[0.14em] text-[#A78BFA] uppercase">
            ZanFest Catalogue · India (INR ₹)
          </p>
          <h1 className="font-display text-[32px] sm:text-[44px] font-extrabold text-white leading-tight">
            Technology Product Catalogue
          </h1>
          <p className="text-[16px] sm:text-[17px] text-[#9CA3AF] max-w-2xl">
            Normalized by exact model numbers and hardware variants across 26 technology categories for Amazon India and Flipkart.
          </p>
        </div>

        {compareIds.length > 0 && (
          <div className="flex items-center gap-3 bg-[#141422] border border-[#7C3AED]/60 rounded-xl px-4 py-3 self-start md:self-auto">
            <GitCompareArrows className="w-4 h-4 text-[#A78BFA]" />
            <span className="text-[14px] font-semibold text-white tabular-nums">
              {compareIds.length} selected
            </span>
            <Link
              to={`/compare?ids=${compareIds.join(',')}`}
              className="px-3.5 py-2 text-[14px] font-semibold text-white bg-[#7C3AED] hover:bg-[#6D28D9] rounded-lg"
            >
              Compare Now
            </Link>
            <button
              type="button"
              onClick={clearCompare}
              aria-label="Clear compare list"
              className="p-1 text-[#9CA3AF] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Honest Data Source Notice */}
      {data?.dataSourceNotice && (
        <div className="px-5 py-4 text-[14px] text-[#D1D5DB] bg-[#101016] border border-[#242434] rounded-xl leading-relaxed">
          {data.dataSourceNotice}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-[#101016] border border-[#242434] rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3.5">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Filter products by keyword or model number"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search model, brand, GPU, CPU..."
              className="w-full pl-11 pr-4 py-3 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white placeholder-[#6B7280]"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="px-3.5 py-3 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white"
          >
            <option value="all">All 26 Categories</option>
            <option value="components">All PC Components</option>
            {(catData?.categories ?? []).map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name} ({c.productCount})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by brand"
            value={brand}
            onChange={(e) => {
              setBrand(e.target.value);
              setPage(1);
            }}
            className="px-3.5 py-3 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white"
          >
            <option value="all">All Brands</option>
            {(brandData?.brands ?? []).map((b) => (
              <option key={b.slug} value={b.slug}>
                {b.name} ({b.productCount})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by minimum RAM"
            value={minRam}
            onChange={(e) => {
              setMinRam(e.target.value);
              setPage(1);
            }}
            className="px-3.5 py-3 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white"
          >
            <option value="">Any RAM</option>
            <option value="8">8GB+ RAM</option>
            <option value="16">16GB+ RAM</option>
            <option value="32">32GB+ RAM</option>
          </select>

          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3.5 py-3 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="performance">Highest Performance</option>
            <option value="gaming">Best Gaming Score</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#1D1D2B]">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[14px] text-[#9CA3AF]">Budget Range (₹):</span>
            <input
              type="number"
              aria-label="Minimum price in INR"
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Min ₹"
              className="w-32 px-3.5 py-2 text-[14px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white tabular-nums"
            />
            <span className="text-[14px] text-[#6B7280]">to</span>
            <input
              type="number"
              aria-label="Maximum price in INR"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Max ₹"
              className="w-32 px-3.5 py-2 text-[14px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white tabular-nums"
            />
            {[30000, 50000, 60000, 80000, 100000].map((cap) => (
              <button
                key={cap}
                type="button"
                onClick={() => {
                  setMinPrice('');
                  setMaxPrice(String(cap));
                  setPage(1);
                }}
                className={`px-3 py-2 text-[14px] font-medium rounded-xl border tabular-nums transition-colors ${
                  maxPrice === String(cap)
                    ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                    : 'bg-[#07070A] border-[#262635] text-[#A8B0C2] hover:text-white'
                }`}
              >
                ≤ ₹{(cap / 1000).toFixed(0)}k
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <span className="text-[14px] text-[#9CA3AF] tabular-nums">
              {data ? `${data.total} product(s)` : 'Loading...'}
            </span>
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#D1D5DB] hover:text-white"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-[430px] bg-[#101016] border border-[#222230] rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="p-8 bg-rose-950/30 border border-rose-900 rounded-2xl text-center space-y-2">
          <p className="text-[16px] font-bold text-rose-200">Unable to load catalogue</p>
          <p className="text-[15px] text-rose-300">
            {error instanceof Error ? error.message : 'Please try again.'}
          </p>
        </div>
      ) : !data || data.products.length === 0 ? (
        <div className="p-12 bg-[#101016] border border-[#242434] rounded-2xl text-center space-y-4">
          <h2 className="font-display text-2xl font-bold text-white">No products match your current filters</h2>
          <p className="text-[16px] text-[#9CA3AF]">
            Try clearing a brand or budget constraint, or describe your requirements in the AI Recommender.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="px-6 py-3 text-[15px] font-semibold text-white bg-[#7C3AED] hover:bg-[#6D28D9] rounded-xl"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {data.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {/* Pagination */}
          {data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-6">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-5 py-2.5 text-[15px] font-semibold text-white bg-[#12121B] hover:bg-[#1B1B2A] border border-[#262635] rounded-xl disabled:opacity-40 transition-colors"
              >
                Previous
              </button>
              <span className="px-4 text-[15px] text-[#9CA3AF] tabular-nums">
                Page {data.page} of {data.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                className="px-5 py-2.5 text-[15px] font-semibold text-white bg-[#12121B] hover:bg-[#1B1B2A] border border-[#262635] rounded-xl disabled:opacity-40 transition-colors"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
