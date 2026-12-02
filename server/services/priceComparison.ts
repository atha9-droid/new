import { STALE_THRESHOLD_MS } from '../config/env.ts';
import type { ProductListing, ProductRecord } from '../../shared/types.ts';
import { validateDirectRetailerListing } from './retailerLinks.ts';

export interface ComparedListingRow {
  listingId: string;
  retailerSlug: string;
  retailerName: string;
  priceInr: number;
  previousPriceInr?: number;
  discountPercent?: number;
  shippingCostInr: number;
  totalLandedInr: number;
  availability: ProductListing['availability'];
  lastVerifiedAt: string;
  isStale: boolean;
  dataSource: ProductListing['dataSource'];
  isListingActive: boolean;
  unavailableReason?: string;
  listingUrl: string | null;
  ctaLabel: string;
}

export interface ExactProductComparisonResult {
  product: {
    id: string;
    sku: string;
    brand: string;
    title: string;
    modelNumber: string;
    variantKey: string;
    variantLabel: string;
    category: string;
    imageUrl?: string | null;
    specifications: ProductRecord['specifications'];
    dataSource: ProductRecord['dataSource'];
  };
  lowestAvailablePriceInr: number | null;
  highestAvailablePriceInr: number | null;
  savingsSpreadInr: number;
  listings: ComparedListingRow[];
  relatedVariantsWarning?: {
    message: string;
    variants: Array<{
      id: string;
      title: string;
      modelNumber: string;
      variantLabel: string;
      lowestPriceInr: number;
    }>;
  };
}

export function isListingStale(lastVerifiedAt: string, nowMs: number = Date.now()): boolean {
  const verifiedMs = Date.parse(lastVerifiedAt);
  if (Number.isNaN(verifiedMs)) return true;
  return nowMs - verifiedMs > STALE_THRESHOLD_MS;
}

/**
 * Checks if two products represent the exact same hardware configuration.
 * Prevents comparing e.g. 8GB RAM and 16GB RAM variants as identical.
 */
export function areExactSameVariant(a: ProductRecord, b: ProductRecord): boolean {
  return (
    a.variantKey === b.variantKey &&
    a.modelNumber.toLowerCase() === b.modelNumber.toLowerCase() &&
    (a.specifications.ramGb ?? null) === (b.specifications.ramGb ?? null) &&
    (a.specifications.storageGb ?? null) === (b.specifications.storageGb ?? null)
  );
}

export function buildPriceComparison(
  product: ProductRecord,
  allProducts: ProductRecord[],
  nowMs: number = Date.now()
): ExactProductComparisonResult {
  // Only include supported universal retailers (Amazon India and Flipkart)
  const supportedListings = product.listings.filter(
    (l) => l.retailerSlug === 'amazon' || l.retailerSlug === 'flipkart'
  );

  const rows: ComparedListingRow[] = supportedListings.map((listing) => {
    const stale = isListingStale(listing.lastVerifiedAt, nowMs);
    const validation = validateDirectRetailerListing(listing);

    return {
      listingId: listing.id,
      retailerSlug: listing.retailerSlug,
      retailerName: listing.retailerName,
      priceInr: listing.priceInr,
      previousPriceInr: listing.previousPriceInr,
      discountPercent: listing.discountPercent,
      shippingCostInr: listing.shippingCostInr,
      totalLandedInr: listing.priceInr + listing.shippingCostInr,
      availability: listing.availability,
      lastVerifiedAt: listing.lastVerifiedAt,
      isStale: stale,
      dataSource: listing.dataSource,
      isListingActive: validation.allowed,
      unavailableReason: validation.allowed ? undefined : validation.reason,
      listingUrl: validation.targetUrl,
      ctaLabel: validation.ctaLabel,
    };
  });

  // Sort: AVAILABLE/LIMITED first by lowest total landed price, then OUT_OF_STOCK/UNKNOWN/LINK_ERROR
  const rankOrder: Record<ProductListing['availability'], number> = {
    AVAILABLE: 0,
    LIMITED: 1,
    UNKNOWN: 2,
    OUT_OF_STOCK: 3,
    LINK_ERROR: 4,
  };

  rows.sort((a, b) => {
    if (rankOrder[a.availability] !== rankOrder[b.availability]) {
      return rankOrder[a.availability] - rankOrder[b.availability];
    }
    return a.totalLandedInr - b.totalLandedInr;
  });

  const activePrices = rows
    .filter((r) => r.availability === 'AVAILABLE' || r.availability === 'LIMITED')
    .map((r) => r.totalLandedInr);

  const lowestAvailablePriceInr = activePrices.length > 0 ? Math.min(...activePrices) : null;
  const highestAvailablePriceInr = activePrices.length > 0 ? Math.max(...activePrices) : null;

  // Detect sibling configurations (e.g., same model line but different RAM/storage)
  const titlePrefix = product.title.split('(')[0].trim().toLowerCase();
  const siblingVariants = allProducts.filter(
    (other) =>
      other.id !== product.id &&
      other.brandSlug === product.brandSlug &&
      other.title.split('(')[0].trim().toLowerCase() === titlePrefix &&
      !areExactSameVariant(product, other)
  );

  const relatedVariantsWarning =
    siblingVariants.length > 0
      ? {
          message:
            'Different hardware configurations exist for this model family and are kept strictly separate so RAM/storage variants are never cross-compared as identical.',
          variants: siblingVariants.map((v) => ({
            id: v.id,
            title: v.title,
            modelNumber: v.modelNumber,
            variantLabel: v.variantLabel,
            lowestPriceInr: Math.min(...v.listings.map((l) => l.priceInr)),
          })),
        }
      : undefined;

  return {
    product: {
      id: product.id,
      sku: product.sku,
      brand: product.brand,
      title: product.title,
      modelNumber: product.modelNumber,
      variantKey: product.variantKey,
      variantLabel: product.variantLabel,
      category: product.category,
      imageUrl: product.imageUrl,
      specifications: product.specifications,
      dataSource: product.dataSource,
    },
    lowestAvailablePriceInr,
    highestAvailablePriceInr,
    savingsSpreadInr:
      lowestAvailablePriceInr !== null && highestAvailablePriceInr !== null
        ? highestAvailablePriceInr - lowestAvailablePriceInr
        : 0,
    listings: rows,
    relatedVariantsWarning,
  };
}
