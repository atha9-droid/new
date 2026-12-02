import { ENV } from '../config/env.ts';
import type { RetailerRecord } from '../../shared/types.ts';

export interface RetailerAdapterResult {
  retailerSlug: string;
  connected: boolean;
  provider: string;
  itemsChecked: number;
  itemsUpdated: number;
  message: string;
}

export interface RetailerIntegrationAdapter {
  slug: string;
  name: string;
  providerName: string;
  isConfigured(): boolean;
  syncCatalog(): Promise<RetailerAdapterResult>;
}

/**
 * Amazon India Official Product Catalog API Adapter (non-affiliate).
 * Never simulates live responses when credentials are absent.
 */
export const amazonCatalogAdapter: RetailerIntegrationAdapter = {
  slug: 'amazon',
  name: 'Amazon India',
  providerName: 'Amazon India Catalog API',
  isConfigured() {
    return Boolean(ENV.AMAZON_CATALOG_API_KEY && ENV.AMAZON_CATALOG_API_SECRET);
  },
  async syncCatalog() {
    if (!this.isConfigured()) {
      return {
        retailerSlug: this.slug,
        connected: false,
        provider: this.providerName,
        itemsChecked: 0,
        itemsUpdated: 0,
        message:
          'Amazon India catalog API credentials (AMAZON_CATALOG_API_KEY / AMAZON_CATALOG_API_SECRET) are not configured. Integration remains DISCONNECTED.',
      };
    }
    return {
      retailerSlug: this.slug,
      connected: true,
      provider: this.providerName,
      itemsChecked: 0,
      itemsUpdated: 0,
      message: 'Amazon India catalog API adapter ready for authorized product feed sync.',
    };
  },
};

/**
 * Flipkart Official Partner Product Catalog Adapter (non-affiliate).
 */
export const flipkartCatalogAdapter: RetailerIntegrationAdapter = {
  slug: 'flipkart',
  name: 'Flipkart',
  providerName: 'Flipkart Partner Catalog API',
  isConfigured() {
    return Boolean(ENV.FLIPKART_PARTNER_API_ID && ENV.FLIPKART_PARTNER_API_TOKEN);
  },
  async syncCatalog() {
    if (!this.isConfigured()) {
      return {
        retailerSlug: this.slug,
        connected: false,
        provider: this.providerName,
        itemsChecked: 0,
        itemsUpdated: 0,
        message:
          'Flipkart catalog API credentials (FLIPKART_PARTNER_API_ID / FLIPKART_PARTNER_API_TOKEN) are not configured. Integration remains DISCONNECTED.',
      };
    }
    return {
      retailerSlug: this.slug,
      connected: true,
      provider: this.providerName,
      itemsChecked: 0,
      itemsUpdated: 0,
      message: 'Flipkart catalog API adapter ready for authorized feed refresh.',
    };
  },
};

export const ALL_RETAILER_ADAPTERS: RetailerIntegrationAdapter[] = [
  amazonCatalogAdapter,
  flipkartCatalogAdapter,
];

export function createInitialRetailers(): RetailerRecord[] {
  return [
    {
      id: 'ret-amazon',
      slug: 'amazon',
      name: 'Amazon India',
      allowedDomain: 'www.amazon.in',
      apiProvider: 'Amazon India Official Catalog API',
      apiDocsNote: 'Configure AMAZON_CATALOG_API_KEY and AMAZON_CATALOG_API_SECRET on server for live feeds.',
      isEnabled: true,
      isConnected: amazonCatalogAdapter.isConfigured(),
      lastVerifiedAt: null,
    },
    {
      id: 'ret-flipkart',
      slug: 'flipkart',
      name: 'Flipkart',
      allowedDomain: 'www.flipkart.com',
      apiProvider: 'Flipkart Official Partner Catalog API',
      apiDocsNote: 'Configure FLIPKART_PARTNER_API_ID and FLIPKART_PARTNER_API_TOKEN on server for live feeds.',
      isEnabled: true,
      isConnected: flipkartCatalogAdapter.isConfigured(),
      lastVerifiedAt: null,
    },
  ];
}
