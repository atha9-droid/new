import { ALLOWED_RETAILER_DOMAINS } from '../config/env.ts';
import type { ProductListing } from '../../shared/types.ts';

export interface DirectListingValidation {
  allowed: boolean;
  targetUrl: string | null;
  ctaLabel: string;
  reason?: string;
}

const TRACKING_PARAMS = ['tag', 'affid', 'affExtParam1', 'affExtParam2', 'ascsubtag', 'ref_'];

/**
 * Strips any accidental affiliate/tracking query parameters from a retailer URL
 * so all outbound product links remain strictly clean universal retailer URLs.
 */
export function sanitizeUniversalRetailerUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl);
  for (const param of TRACKING_PARAMS) {
    parsed.searchParams.delete(param);
  }
  return parsed.toString();
}

export function isAllowedRetailerUrl(retailerSlug: string, rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const allowedHosts = ALLOWED_RETAILER_DOMAINS[retailerSlug] ?? [];
    return allowedHosts.includes(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function getRetailerCtaLabel(retailerSlug: string, retailerName: string): string {
  if (retailerSlug === 'amazon') return 'View on Amazon';
  if (retailerSlug === 'flipkart') return 'View on Flipkart';
  return `View on ${retailerName}`;
}

/**
 * Validates a direct universal retailer listing URL for Amazon India or Flipkart.
 * Never adds affiliate tags or redirects through tracking endpoints.
 * Disables purchase/view buttons when a listing is unavailable or broken.
 */
export function validateDirectRetailerListing(listing: ProductListing): DirectListingValidation {
  const ctaLabel = getRetailerCtaLabel(listing.retailerSlug, listing.retailerName);

  if (listing.availability === 'LINK_ERROR') {
    return {
      allowed: false,
      targetUrl: null,
      ctaLabel,
      reason: 'This retailer listing is currently unavailable due to a broken URL.',
    };
  }

  if (listing.availability === 'OUT_OF_STOCK') {
    return {
      allowed: false,
      targetUrl: null,
      ctaLabel,
      reason: 'Currently out of stock at this retailer.',
    };
  }

  if (listing.availability === 'UNKNOWN') {
    return {
      allowed: false,
      targetUrl: null,
      ctaLabel,
      reason: 'Retailer availability could not be verified.',
    };
  }

  if (!listing.listingUrl || !isAllowedRetailerUrl(listing.retailerSlug, listing.listingUrl)) {
    return {
      allowed: false,
      targetUrl: null,
      ctaLabel,
      reason: 'Retailer listing URL is missing or outside allowed Amazon India / Flipkart domains.',
    };
  }

  return {
    allowed: true,
    targetUrl: sanitizeUniversalRetailerUrl(listing.listingUrl),
    ctaLabel,
  };
}
