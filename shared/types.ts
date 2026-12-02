export type AvailabilityStatus =
  | 'AVAILABLE'
  | 'LIMITED'
  | 'OUT_OF_STOCK'
  | 'UNKNOWN'
  | 'LINK_ERROR';

export type DataSourceType = 'DEVELOPMENT_REFERENCE' | 'AUTHORIZED_FEED' | 'ADMIN_VERIFIED';

export interface ScoringWeights {
  budget: number; // Default 25
  performance: number; // Default 30
  specifications: number; // Default 15
  availability: number; // Default 15
  priceToPerformance: number; // Default 10
  userPreferences: number; // Default 5
}

export interface RetailerRecord {
  id: string;
  slug: string;
  name: string;
  allowedDomain: string;
  apiProvider: string;
  apiDocsNote: string;
  isEnabled: boolean;
  isConnected: boolean;
  lastVerifiedAt: string | null;
}

export interface PriceHistoryPoint {
  date: string;
  priceInr: number;
  retailerSlug: string;
  availability: AvailabilityStatus;
}

export interface ProductListing {
  id: string;
  productId: string;
  retailerId: string;
  retailerSlug: string;
  retailerName: string;
  externalProductId: string;
  priceInr: number;
  previousPriceInr?: number;
  discountPercent?: number;
  shippingCostInr: number;
  availability: AvailabilityStatus;
  listingUrl: string;
  isUrlVerified: boolean;
  lastVerifiedAt: string;
  dataSource: DataSourceType;
  priceHistory: PriceHistoryPoint[];
}

export interface ProductSpecs {
  cpu?: string;
  gpu?: string;
  ramGb?: number;
  ramType?: 'DDR4' | 'DDR5' | 'LPDDR5' | 'LPDDR5X' | 'Unified';
  storageGb?: number;
  storageType?: string;
  display?: string;
  refreshRateHz?: number;
  batteryWh?: number;
  weightKg?: number;
  os?: string;
  // PC Component Compatibility Specs
  socket?: 'AM5' | 'AM4' | 'LGA1700' | 'LGA1851';
  chipset?: string;
  supportedRamType?: 'DDR4' | 'DDR5';
  maxRamSpeedMhz?: number;
  formFactor?: 'ATX' | 'Micro-ATX' | 'Mini-ITX';
  supportedFormFactors?: Array<'ATX' | 'Micro-ATX' | 'Mini-ITX'>;
  tdpWatts?: number;
  recommendedPsuWatts?: number;
  wattage?: number;
  efficiencyRating?: string;
  gpuLengthMm?: number;
  maxGpuLengthMm?: number;
  coolerHeightMm?: number;
  maxCoolerHeightMm?: number;
  supportedSockets?: Array<'AM5' | 'AM4' | 'LGA1700' | 'LGA1851'>;
  m2Slots?: number;
  sataPorts?: number;
  storageInterface?: 'M.2 NVMe' | 'SATA';
  powerConnector?: string;
  psuConnectors?: string[];
  // Mobile / Accessory Specs
  chipsetMobile?: string;
  camera?: string;
  panelType?: string;
  resolution?: string;
  dpi?: number;
  switchType?: string;
  connectivity?: string;
  [key: string]: unknown;
}

export interface ProductRecord {
  id: string;
  sku: string;
  brand: string;
  brandSlug: string;
  category: string;
  categorySlug: string;
  categoryGroup: 'COMPUTERS' | 'LAPTOPS' | 'MOBILE' | 'TABLETS' | 'COMPONENTS' | 'ACCESSORIES';
  title: string;
  modelNumber: string;
  variantKey: string;
  variantLabel: string;
  shortSummary: string;
  imageUrl?: string | null;
  imageSource?: string;
  specifications: ProductSpecs;
  manufacturerUrl: string;
  dataSource: DataSourceType;
  isLiveVerified: boolean;
  performanceScore: number; // 0-100
  gamingScore: number; // 0-100
  productivityScore: number; // 0-100
  portabilityScore: number; // 0-100
  trending: boolean;
  isLatest: boolean;
  pros: string[];
  cons: string[];
  upgradeOptions: string[];
  bestFor: string[];
  lastVerifiedAt: string;
  listings: ProductListing[];
}

export interface ParsedRequirements {
  maxBudgetInr: number | null;
  minBudgetInr: number | null;
  categorySlug: string | null;
  categoryGroup: string | null;
  usages: string[];
  gamesOrApps: string[];
  preferredBrands: string[];
  performancePriority: 'balanced' | 'gaming' | 'productivity' | 'portability' | 'value';
  minRamGb: number | null;
  minStorageGb: number | null;
  additionalNotes: string;
}

export interface RecommendedProductItem {
  product: ProductRecord;
  lowestAvailablePriceInr: number;
  bestListing: ProductListing;
  suitabilityScore: number;
  scoreBreakdown: {
    budget: number;
    performance: number;
    specifications: number;
    availability: number;
    priceToPerformance: number;
    userPreferences: number;
  };
  performanceSuitability: string;
  reasons: string[];
  pros: string[];
  cons: string[];
  upgradeOptions: string[];
  aiExplanation?: string;
}

export interface RecommendationResponse {
  requirements: ParsedRequirements;
  weightsUsed: ScoringWeights;
  aiStatus: 'GEMINI_VERIFIED' | 'STRUCTURED_RULE_ENGINE' | 'AI_UNAVAILABLE';
  aiNotice?: string;
  totalCandidatesEvaluated: number;
  filteredOutByHardConstraints: number;
  recommendations: RecommendedProductItem[];
}

export type PCBuildSlot =
  | 'cpu'
  | 'gpu'
  | 'motherboard'
  | 'ram'
  | 'ssd'
  | 'hdd'
  | 'psu'
  | 'cabinet'
  | 'cooler'
  | 'monitor';

export interface CompatibilityIssue {
  severity: 'ERROR' | 'WARNING';
  code: string;
  title: string;
  message: string;
  slots: PCBuildSlot[];
}

export interface PCCompatibilityReport {
  status: 'COMPATIBLE' | 'WARNING' | 'INCOMPATIBLE';
  estimatedWattage: number;
  recommendedPsuWatts: number;
  totalPriceInr: number;
  issues: CompatibilityIssue[];
  checksPassed: string[];
  alternatives: Partial<Record<PCBuildSlot, Array<{ id: string; title: string; priceInr: number; reason: string }>>>;
}

export interface SavedPCBuild {
  id: string;
  name: string;
  ownerId: string | null;
  components: Partial<Record<PCBuildSlot, string>>;
  totalPriceInr: number;
  estimatedWattage: number;
  compatibilityStatus: 'COMPATIBLE' | 'WARNING' | 'INCOMPATIBLE';
  compatibilityReport: PCCompatibilityReport;
  createdAt: string;
}

export interface SyncLogEntry {
  id: string;
  retailerSlug: string;
  retailerName: string;
  jobType: 'PRICE_SYNC' | 'AVAILABILITY_CHECK' | 'SPEC_REFRESH' | 'URL_VERIFICATION';
  status: 'SUCCESS' | 'PARTIAL' | 'DISCONNECTED' | 'FAILED';
  itemsChecked: number;
  itemsUpdated: number;
  errorsCount: number;
  message: string;
  startedAt: string;
  completedAt: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'USER' | 'ADMIN';
  createdAt?: string;
}

export interface AdminSettingsState {
  scoringWeights: ScoringWeights;
  refreshTargets: {
    pricesHours: number;
    availabilityMinutes: number;
    specificationsHours: number;
    urlCheckHours: number;
  };
}
