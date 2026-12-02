import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  ExternalLink,
  GitCompareArrows,
} from 'lucide-react';
import { apiFetch, formatInr, formatRelativeTime } from '../lib/api';
import { ProductVisual } from '../components/ProductVisual';
import { useApp, type ProductWithPrice } from '../context/AppContext';
import type { ExactProductComparisonResult } from '../../server/services/priceComparison';

interface ProductDetailResponse {
  product: ProductWithPrice;
  comparison: ExactProductComparisonResult;
}

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { savedIds, toggleSaveProduct, compareIds, toggleCompareProduct } = useApp();

  const { data, isLoading, error } = useQuery({
    queryKey: ['product-detail', id],
    queryFn: () => apiFetch<ProductDetailResponse>(`/products/${encodeURIComponent(id || '')}`),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-96 bg-[#101016] border border-[#222230] rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-white">Product Not Found</h1>
        <p className="text-[16px] text-[#9CA3AF]">
          {error instanceof Error ? error.message : 'This product identifier does not exist.'}
        </p>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 px-5 py-3 text-[15px] font-semibold text-white bg-[#7C3AED] rounded-xl"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Catalogue
        </Link>
      </div>
    );
  }

  const { product, comparison } = data;
  const isSaved = savedIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);

  const specEntries = Object.entries(product.specifications).filter(
    ([, val]) => val !== undefined && val !== null && val !== ''
  );

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="flex flex-wrap items-center gap-2 text-[14px] text-[#9CA3AF]">
        <Link to="/products" className="hover:text-white inline-flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" />
          Products
        </Link>
        <span aria-hidden="true">/</span>
        <Link to={`/products?category=${product.categorySlug}`} className="hover:text-white">
          {product.category}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-white truncate">{product.modelNumber}</span>
      </div>

      {/* Product Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-3.5 lg:sticky lg:top-24">
          <div className="rounded-2xl overflow-hidden border border-[#242434] bg-[#0D0D14] aspect-[16/11]">
            <ProductVisual product={product} className="w-full h-full" />
          </div>
          <p className="text-[13px] text-[#9CA3AF] leading-relaxed">
            {product.imageUrl
              ? `Official product photograph for ${product.brand} ${product.modelNumber}${product.imageSource ? ` · Source: ${product.imageSource}` : ''}.`
              : `SKU ${product.sku} (${product.modelNumber}). Official product photograph will appear automatically once synced from manufacturer media.`}
          </p>
        </div>

        <div className="lg:col-span-7 space-y-7">
          <div className="bg-[#101016] border border-[#242434] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-2.5">
              <p className="text-[14px] text-[#A78BFA] font-medium">
                {product.brand} · Model {product.modelNumber} · {product.category}
              </p>
              <h1 className="font-display text-[28px] sm:text-[36px] font-extrabold text-white leading-tight">
                {product.title}
              </h1>
              <p className="text-[16px] text-[#A8B0C2] leading-relaxed">{product.shortSummary}</p>
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-4 pt-5 border-t border-[#1E1E2B]">
              <div>
                <p className="text-[14px] text-[#9CA3AF]">Lowest Available Reference Price</p>
                <p className="text-3xl sm:text-4xl font-bold text-white tabular-nums mt-1">
                  {comparison.lowestAvailablePriceInr
                    ? formatInr(comparison.lowestAvailablePriceInr)
                    : formatInr(product.lowestPriceInr)}
                </p>
                <p className="text-[14px] text-[#9CA3AF] mt-1.5">
                  Exact variant: {product.variantLabel}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => void toggleSaveProduct(product)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-[15px] font-semibold rounded-xl border transition-colors ${
                    isSaved
                      ? 'bg-[#3B82F6]/20 border-[#3B82F6] text-[#93C5FD]'
                      : 'bg-[#15151E] border-[#2B2B3F] text-white hover:bg-[#1E1E2E]'
                  }`}
                >
                  <Bookmark className="w-4 h-4" />
                  {isSaved ? 'Saved' : 'Save Product'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleCompareProduct(product.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-[15px] font-semibold rounded-xl border transition-colors ${
                    isCompared
                      ? 'bg-[#7C3AED]/20 border-[#7C3AED] text-[#C4B5FD]'
                      : 'bg-[#15151E] border-[#2B2B3F] text-white hover:bg-[#1E1E2E]'
                  }`}
                >
                  <GitCompareArrows className="w-4 h-4" />
                  {isCompared ? 'Added to Compare' : 'Compare'}
                </button>
              </div>
            </div>

            {/* Performance Indices */}
            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-[#1E1E2B] text-center">
              <div className="p-4 bg-[#0A0A10] border border-[#1E1E2B] rounded-xl">
                <p className="text-[13px] text-[#9CA3AF]">Overall Index</p>
                <p className="text-2xl font-bold text-white tabular-nums mt-1">
                  {product.performanceScore}/100
                </p>
              </div>
              <div className="p-4 bg-[#0A0A10] border border-[#1E1E2B] rounded-xl">
                <p className="text-[13px] text-[#9CA3AF]">Gaming Score</p>
                <p className="text-2xl font-bold text-[#A78BFA] tabular-nums mt-1">
                  {product.gamingScore}/100
                </p>
              </div>
              <div className="p-4 bg-[#0A0A10] border border-[#1E1E2B] rounded-xl">
                <p className="text-[13px] text-[#9CA3AF]">Productivity</p>
                <p className="text-2xl font-bold text-[#60A5FA] tabular-nums mt-1">
                  {product.productivityScore}/100
                </p>
              </div>
            </div>

            {/* Sibling Variant Warning */}
            {comparison.relatedVariantsWarning && (
              <div className="p-5 bg-amber-950/25 border border-amber-900/60 rounded-xl space-y-3">
                <div className="flex items-start gap-2.5 text-[14px] text-amber-200">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-1 text-amber-400" />
                  <p>{comparison.relatedVariantsWarning.message}</p>
                </div>
                <div className="flex flex-wrap gap-2.5 pl-6">
                  {comparison.relatedVariantsWarning.variants.map((v) => (
                    <Link
                      key={v.id}
                      to={`/products/${v.id}`}
                      className="text-[14px] font-semibold text-white bg-[#171724] hover:bg-[#232336] border border-[#2F2F45] rounded-xl px-3.5 py-2"
                    >
                      View {v.variantLabel} ({formatInr(v.lowestPriceInr)})
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Retailer Comparison Table */}
          <div className="bg-[#101016] border border-[#242434] rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold text-white">Retailer Price Comparison</h2>
              <span className="text-[14px] text-[#9CA3AF]">
                Sorted by lowest landed cost · Model {product.modelNumber}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[15px]">
                <thead>
                  <tr className="border-b border-[#222230] text-[14px] text-[#9CA3AF]">
                    <th className="py-3.5 pr-4 font-semibold">Retailer</th>
                    <th className="py-3.5 pr-4 font-semibold">Price</th>
                    <th className="py-3.5 pr-4 font-semibold">Availability</th>
                    <th className="py-3.5 pr-4 font-semibold">Shipping</th>
                    <th className="py-3.5 pr-4 font-semibold">Updated</th>
                    <th className="py-3.5 text-right font-semibold">Store Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1C1C28]">
                  {comparison.listings.map((row) => (
                    <tr key={row.listingId}>
                      <td className="py-4 pr-4 font-semibold text-white">{row.retailerName}</td>
                      <td className="py-4 pr-4 font-bold text-white tabular-nums">
                        {formatInr(row.priceInr)}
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
                        {row.isStale && <span className="text-amber-400 ml-1">(Stale)</span>}
                      </td>
                      <td className="py-4 text-right">
                        {row.isListingActive && row.listingUrl ? (
                          <a
                            href={row.listingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[14px] font-semibold bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] hover:opacity-95 text-white whitespace-nowrap transition-opacity"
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

            <div className="pt-4 border-t border-[#1E1E2B] flex flex-wrap items-center justify-between gap-3 text-[14px] text-[#9CA3AF]">
              <p>Direct universal links to Amazon India and Flipkart with zero tracking redirects.</p>
              <a
                href={product.manufacturerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#60A5FA] hover:text-white inline-flex items-center gap-1.5 font-medium"
              >
                Official Manufacturer Page
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Verified Technical Specifications */}
          <div className="bg-[#101016] border border-[#242434] rounded-2xl p-6 sm:p-7 space-y-5">
            <h2 className="font-display text-2xl font-bold text-white">Technical Specifications</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3.5 text-[15px]">
              {specEntries.map(([key, value]) => (
                <div key={key} className="flex justify-between gap-4 py-2.5 border-b border-[#1C1C28]">
                  <dt className="text-[#9CA3AF] capitalize">
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </dt>
                  <dd className="text-white font-semibold text-right">
                    {Array.isArray(value) ? value.join(', ') : String(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-[15px]">
            <div className="p-6 bg-[#101016] border border-[#242434] rounded-2xl space-y-3">
              <h3 className="font-display text-lg font-bold text-emerald-400">Strengths</h3>
              <ul className="space-y-2 text-[#D1D5DB] leading-relaxed">
                {product.pros.map((p) => (
                  <li key={p}>• {p}</li>
                ))}
              </ul>
            </div>
            <div className="p-6 bg-[#101016] border border-[#242434] rounded-2xl space-y-3">
              <h3 className="font-display text-lg font-bold text-amber-400">Limitations</h3>
              <ul className="space-y-2 text-[#D1D5DB] leading-relaxed">
                {product.cons.map((c) => (
                  <li key={c}>• {c}</li>
                ))}
              </ul>
            </div>
            <div className="p-6 bg-[#101016] border border-[#242434] rounded-2xl space-y-3">
              <h3 className="font-display text-lg font-bold text-[#60A5FA]">Upgrade Paths</h3>
              <ul className="space-y-2 text-[#D1D5DB] leading-relaxed">
                {product.upgradeOptions.map((u) => (
                  <li key={u}>• {u}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* 30-Day Reference Price History */}
          {product.listings[0]?.priceHistory && (
            <div className="bg-[#101016] border border-[#242434] rounded-2xl p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-bold text-white">30-Day Reference Price Trend</h2>
                <span className="text-[14px] text-[#9CA3AF]">{product.listings[0].retailerName}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 text-center">
                {product.listings[0].priceHistory.map((pt) => (
                  <div
                    key={pt.date}
                    className="p-3.5 bg-[#0A0A10] border border-[#1E1E2B] rounded-xl space-y-1"
                  >
                    <p className="text-[13px] text-[#9CA3AF] tabular-nums">{pt.date.slice(5)}</p>
                    <p className="text-[15px] font-bold text-white tabular-nums">
                      {formatInr(pt.priceInr)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
