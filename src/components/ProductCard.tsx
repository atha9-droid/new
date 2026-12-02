import { Link } from 'react-router-dom';
import { Bookmark, GitCompareArrows, ArrowUpRight } from 'lucide-react';
import { ProductVisual } from './ProductVisual';
import { formatInr, formatRelativeTime } from '../lib/api';
import { useApp, type ProductWithPrice } from '../context/AppContext';

interface ProductCardProps {
  product: ProductWithPrice;
}

export function ProductCard({ product }: ProductCardProps) {
  const { savedIds, toggleSaveProduct, compareIds, toggleCompareProduct } = useApp();
  const isSaved = savedIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);

  const primaryListing =
    product.listings.find((l) => l.availability === 'AVAILABLE' || l.availability === 'LIMITED') ??
    product.listings[0];

  const keySpecs = [
    product.specifications.cpu,
    product.specifications.gpu,
    product.specifications.ramGb ? `${product.specifications.ramGb}GB RAM` : undefined,
    product.specifications.storageGb ? `${product.specifications.storageGb}GB Storage` : undefined,
    product.specifications.socket ? `Socket ${product.specifications.socket}` : undefined,
    product.specifications.wattage
      ? `${product.specifications.wattage}W ${product.specifications.efficiencyRating || ''}`.trim()
      : undefined,
    product.specifications.resolution,
    product.specifications.connectivity,
  ]
    .filter(Boolean)
    .slice(0, 2);

  const availabilityLabel =
    primaryListing?.availability === 'AVAILABLE'
      ? 'Available'
      : primaryListing?.availability === 'LIMITED'
        ? 'Limited Stock'
        : primaryListing?.availability === 'OUT_OF_STOCK'
          ? 'Out of Stock'
          : primaryListing?.availability === 'LINK_ERROR'
            ? 'Unavailable'
            : 'Unknown';

  const availabilityColor =
    primaryListing?.availability === 'AVAILABLE'
      ? 'text-emerald-400'
      : primaryListing?.availability === 'LIMITED'
        ? 'text-amber-400'
        : 'text-rose-400';

  return (
    <article className="group flex flex-col bg-[#101016] border border-[#242433] rounded-2xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#3A3A52]">
      <Link to={`/products/${product.id}`} className="block aspect-[16/10] w-full overflow-hidden">
        <ProductVisual product={product} className="w-full h-full" />
      </Link>

      <div className="flex flex-col flex-1 p-6 gap-4">
        <div className="flex items-center justify-between gap-2 text-[13px] text-[#9CA3AF]">
          <span className="truncate font-medium">
            {product.brand} <span aria-hidden="true">·</span> {product.category}
          </span>
          <span className="shrink-0 tabular-nums text-[#8B93A7]">{product.modelNumber}</span>
        </div>

        <Link
          to={`/products/${product.id}`}
          className="font-display text-[19px] sm:text-[20px] font-bold text-[#F8FAFC] leading-snug line-clamp-2 hover:text-[#A78BFA] transition-colors"
        >
          {product.title}
        </Link>

        <ul className="space-y-1.5 text-[14px] text-[#A8B0C2]">
          {keySpecs.map((spec) => (
            <li key={String(spec)} className="truncate">
              {String(spec)}
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-4 border-t border-[#1F1F2C] space-y-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-[22px] font-bold text-white tabular-nums">
                {formatInr(product.lowestPriceInr)}
              </span>
              {primaryListing?.previousPriceInr &&
                primaryListing.previousPriceInr > product.lowestPriceInr && (
                  <span className="text-[14px] text-[#6B7280] line-through tabular-nums">
                    {formatInr(primaryListing.previousPriceInr)}
                  </span>
                )}
            </div>
            {primaryListing?.discountPercent && (
              <span className="text-[14px] font-semibold text-[#60A5FA] tabular-nums">
                -{primaryListing.discountPercent}%
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#9CA3AF]">
            <span>{primaryListing?.retailerName ?? 'Catalogue'}</span>
            <span aria-hidden="true">·</span>
            <span className={availabilityColor}>{availabilityLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {formatRelativeTime(primaryListing?.lastVerifiedAt ?? product.lastVerifiedAt)}
            </span>
          </div>

          <p className="text-[13px] text-[#7D8597]">
            {product.dataSource === 'DEVELOPMENT_REFERENCE'
              ? 'Reference pricing (live store API disconnected)'
              : 'Admin verified catalog record'}
          </p>

          <div className="flex items-center gap-2.5 pt-1">
            <Link
              to={`/products/${product.id}`}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-[15px] font-semibold text-white bg-[#1B1B28] hover:bg-[#252538] border border-[#2E2E42] rounded-xl transition-colors whitespace-nowrap"
            >
              View Product
              <ArrowUpRight className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={() => toggleCompareProduct(product.id)}
              aria-label={`${isCompared ? 'Remove from' : 'Add to'} comparison: ${product.title}`}
              aria-pressed={isCompared}
              className={`inline-flex items-center justify-center p-2.5 rounded-xl border transition-colors ${
                isCompared
                  ? 'bg-[#7C3AED]/20 border-[#7C3AED] text-[#C4B5FD]'
                  : 'bg-[#15151E] border-[#262635] text-[#9CA3AF] hover:text-white'
              }`}
              title="Compare prices"
            >
              <GitCompareArrows className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => void toggleSaveProduct(product)}
              aria-label={`${isSaved ? 'Remove from' : 'Save to'} wishlist: ${product.title}`}
              aria-pressed={isSaved}
              className={`inline-flex items-center justify-center p-2.5 rounded-xl border transition-colors ${
                isSaved
                  ? 'bg-[#3B82F6]/20 border-[#3B82F6] text-[#93C5FD]'
                  : 'bg-[#15151E] border-[#262635] text-[#9CA3AF] hover:text-white'
              }`}
              title="Save product"
            >
              <Bookmark className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
