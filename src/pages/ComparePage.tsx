import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ExternalLink, Search } from 'lucide-react';
import { apiFetch, formatInr, formatRelativeTime } from '../lib/api';
import type { ExactProductComparisonResult } from '../../server/services/priceComparison';

interface CompareApiResponse {
  mode: string;
  comparison?: ExactProductComparisonResult;
  comparisons?: ExactProductComparisonResult[];
}

export function ComparePage() {
  const [searchParams] = useSearchParams();
  const productIdParam = searchParams.get('productId');
  const idsParam = searchParams.get('ids');

  const [query, setQuery] = useState('Lenovo LOQ');
  const [results, setResults] = useState<ExactProductComparisonResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runComparison = async (payload: { productId?: string; productIds?: string[]; query?: string }) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<CompareApiResponse>('/compare', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (res.comparison) {
        setResults([res.comparison]);
      } else {
        setResults(res.comparisons ?? []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run price comparison.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (productIdParam) {
      void runComparison({ productId: productIdParam });
    } else if (idsParam) {
      const ids = idsParam.split(',').filter(Boolean);
      void runComparison({ productIds: ids });
    } else {
      void runComparison({ query: 'Lenovo LOQ' });
    }
  }, [productIdParam, idsParam]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runComparison({ query });
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <div className="space-y-3 max-w-3xl">
        <p className="text-sm font-semibold tracking-[0.14em] text-[#60A5FA] uppercase">
          ZanFest Price Comparison
        </p>
        <h1 className="font-display text-[32px] sm:text-[44px] font-extrabold text-white leading-tight">
          Compare Exact Models Across Amazon India &amp; Flipkart.
        </h1>
        <p className="text-[16px] sm:text-[17px] text-[#9CA3AF] leading-relaxed">
          Search any laptop, smartphone, graphics card, or processor to compare listings sorted by lowest landed cost. Different RAM or storage variants are kept strictly separate.
        </p>
      </div>

      {/* Search Bar */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#101016] border border-[#242434] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row gap-3.5"
      >
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-[#9CA3AF] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Search exact product to compare across retailers"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search e.g. Lenovo LOQ, Acer Nitro V, ASUS TUF, iPhone 15, RTX 4060..."
            className="w-full pl-12 pr-4 py-3.5 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white placeholder-[#6B7280]"
          />
        </div>
        <button
          type="submit"
          className="px-7 py-3.5 text-[15px] font-semibold text-white rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] hover:opacity-95 whitespace-nowrap"
        >
          Compare Prices
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2.5 text-[14px]">
        <span className="text-[#9CA3AF]">Quick comparisons:</span>
        {['Lenovo LOQ', 'Acer Nitro V', 'ASUS TUF', 'iPhone 15', 'MacBook Air M2', 'RTX 4060'].map(
          (term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setQuery(term);
                void runComparison({ query: term });
              }}
              className="px-3.5 py-2 bg-[#101016] hover:bg-[#191926] border border-[#242434] rounded-xl text-[#D1D5DB] hover:text-white transition-colors"
            >
              {term}
            </button>
          )
        )}
      </div>

      {error && (
        <div role="alert" className="p-4 text-[15px] text-rose-200 bg-rose-950/35 border border-rose-900 rounded-xl">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-64 bg-[#101016] border border-[#222230] rounded-2xl animate-pulse" />
      ) : results.length === 0 ? (
        <div className="p-10 bg-[#101016] border border-[#242434] rounded-2xl text-center space-y-3">
          <h2 className="font-display text-2xl font-bold text-white">No matching products found</h2>
          <p className="text-[15px] text-[#9CA3AF]">
            Try searching by brand or model number (e.g. 83GS003UIN, ANV15-51, RTX 4060).
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {results.map((comp) => (
            <section
              key={comp.product.id}
              className="bg-[#101016] border border-[#242434] rounded-2xl overflow-hidden"
            >
              <div className="p-6 sm:p-7 border-b border-[#1E1E2B] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="text-[14px] text-[#A78BFA] font-medium">
                    {comp.product.brand} · Model {comp.product.modelNumber} · {comp.product.variantLabel}
                  </p>
                  <Link
                    to={`/products/${comp.product.id}`}
                    className="font-display text-[22px] sm:text-[24px] font-bold text-white hover:text-[#A78BFA] transition-colors block leading-snug"
                  >
                    {comp.product.title}
                  </Link>
                </div>

                <div className="md:text-right shrink-0">
                  <p className="text-[13px] text-[#9CA3AF]">Best Reference Offer</p>
                  <p className="text-2xl sm:text-3xl font-bold text-white tabular-nums mt-0.5">
                    {comp.lowestAvailablePriceInr ? formatInr(comp.lowestAvailablePriceInr) : 'Unavailable'}
                  </p>
                  {comp.savingsSpreadInr > 0 && (
                    <p className="text-[14px] text-emerald-400 tabular-nums mt-0.5">
                      Save up to {formatInr(comp.savingsSpreadInr)} across retailers
                    </p>
                  )}
                </div>
              </div>

              {comp.relatedVariantsWarning && (
                <div className="px-6 py-4 bg-amber-950/20 border-b border-[#1E1E2B] flex flex-wrap items-center justify-between gap-3 text-[14px] text-amber-200">
                  <span className="inline-flex items-center gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    {comp.relatedVariantsWarning.message}
                  </span>
                  <div className="flex flex-wrap gap-3">
                    {comp.relatedVariantsWarning.variants.map((v) => (
                      <Link
                        key={v.id}
                        to={`/compare?productId=${v.id}`}
                        className="underline font-medium text-white hover:text-[#A78BFA]"
                      >
                        Compare {v.variantLabel}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-6 overflow-x-auto">
                <table className="w-full text-left border-collapse text-[15px]">
                  <thead>
                    <tr className="border-b border-[#222230] text-[14px] text-[#9CA3AF]">
                      <th className="py-3.5 pr-4 font-semibold">Retailer</th>
                      <th className="py-3.5 pr-4 font-semibold">Price</th>
                      <th className="py-3.5 pr-4 font-semibold">Availability</th>
                      <th className="py-3.5 pr-4 font-semibold">Shipping</th>
                      <th className="py-3.5 pr-4 font-semibold">Last Updated</th>
                      <th className="py-3.5 text-right font-semibold">Store Link</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1C1C28]">
                    {comp.listings.map((row) => (
                      <tr key={row.listingId}>
                        <td className="py-4 pr-4 font-semibold text-white">
                          {row.retailerName}
                          <span className="block text-[13px] text-[#7D8597] font-normal">
                            {row.dataSource === 'DEVELOPMENT_REFERENCE'
                              ? 'Reference Pricing'
                              : 'Verified Feed'}
                          </span>
                        </td>
                        <td className="py-4 pr-4 font-bold text-white tabular-nums">
                          {formatInr(row.priceInr)}
                          {row.previousPriceInr && row.previousPriceInr > row.priceInr && (
                            <span className="block text-[13px] text-[#6B7280] line-through font-normal">
                              {formatInr(row.previousPriceInr)}
                            </span>
                          )}
                        </td>
                        <td className="py-4 pr-4">
                          <span
                            className={
                              row.availability === 'AVAILABLE'
                                ? 'text-emerald-400 font-semibold'
                                : row.availability === 'LIMITED'
                                  ? 'text-amber-400 font-semibold'
                                  : 'text-rose-400 font-semibold'
                            }
                          >
                            {row.availability === 'OUT_OF_STOCK'
                              ? 'Out of Stock'
                              : row.availability === 'LINK_ERROR'
                                ? 'Unavailable'
                                : row.availability === 'LIMITED'
                                  ? 'Limited Stock'
                                  : row.availability === 'AVAILABLE'
                                    ? 'Available'
                                    : 'Unknown'}
                          </span>
                        </td>
                        <td className="py-4 pr-4 text-[#A8B0C2] tabular-nums">
                          {row.shippingCostInr === 0 ? 'Standard' : formatInr(row.shippingCostInr)}
                        </td>
                        <td className="py-4 pr-4 text-[#A8B0C2] tabular-nums">
                          {formatRelativeTime(row.lastVerifiedAt)}
                          {row.isStale && (
                            <span className="block text-[13px] text-amber-400">Stale (&gt;6h)</span>
                          )}
                        </td>
                        <td className="py-4 text-right">
                          {row.isListingActive && row.listingUrl ? (
                            <a
                              href={row.listingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[14px] font-semibold bg-[#181826] hover:bg-[#232338] border border-[#2F2F48] text-white whitespace-nowrap transition-colors"
                            >
                              {row.ctaLabel}
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <span
                              title={row.unavailableReason}
                              className="inline-flex items-center px-3.5 py-2 rounded-xl text-[14px] font-medium text-rose-300 bg-rose-950/35 border border-rose-900/60 whitespace-nowrap"
                            >
                              Unavailable
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}

      <p className="text-[14px] text-[#9CA3AF]">
        All retailer links open Amazon India or Flipkart directly with zero tracking redirects. Pricing is shown for reference until live retailer catalog API credentials are connected.
      </p>
    </div>
  );
}
