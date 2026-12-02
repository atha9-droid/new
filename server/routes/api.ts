import crypto from 'node:crypto';
import express, { type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { store } from '../database/store.ts';
import { CATEGORIES } from '../database/catalogData.ts';
import { generateRecommendations } from '../services/recommendationEngine.ts';
import { validatePCBuild } from '../services/pcCompatibility.ts';
import { buildPriceComparison, isListingStale } from '../services/priceComparison.ts';
import {
  CPU_BENCHMARKS,
  DIGITAL_TOOLS_LIST,
  GAME_PROFILES,
  GPU_BENCHMARKS,
  calculateBottleneck,
  calculateFpsEstimate,
  calculatePsuWattage,
} from '../services/digitalTools.ts';
import { runRetailerSyncJob } from '../jobs/syncWorker.ts';
import {
  type AuthenticatedRequest,
  clearSessionCookie,
  optionalAuth,
  requireAdmin,
  requireAuth,
  revokeSessionToken,
  setSessionCookie,
  signSessionToken,
} from '../middleware/auth.ts';
import {
  adminClaimSchema,
  adminProductSchema,
  adminRetailerToggleSchema,
  adminSettingsUpdateSchema,
  compareRequestSchema,
  contactMessageSchema,
  loginSchema,
  pcBuildSaveSchema,
  pcBuildValidateSchema,
  profileUpdateSchema,
  recommendationRequestSchema,
  registerSchema,
  savedProductSchema,
} from '../validators/schemas.ts';
import type { ProductRecord, SavedPCBuild } from '../../shared/types.ts';

export const apiRouter = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again shortly.' },
});

const recommendationLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many recommendation requests. Please pause briefly.' },
});

const CATEGORY_ALIASES: Record<string, string[]> = {
  processors: ['intel-processors', 'amd-processors'],
  'graphics-cards': ['nvidia-graphics-cards', 'amd-graphics-cards'],
  ram: ['ddr4-ram', 'ddr5-ram'],
  ssd: ['nvme-ssds', 'sata-ssds'],
  monitors: ['gaming-monitors'],
  laptops: ['gaming-laptops', 'student-laptops', 'business-laptops', 'creator-laptops'],
};

function formatZodError(error: { issues: Array<{ message: string }> }): string {
  return error.issues[0]?.message || 'Please check the submitted fields and try again.';
}

// ==================== HEALTH ====================
apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'ZanFest API',
    timestamp: new Date().toISOString(),
    catalogCount: store.products.length,
    categoryCount: CATEGORIES.length,
    connectedRetailers: store.retailers.filter((r) => r.isConnected).length,
    totalRetailers: store.retailers.length,
  });
});

// ==================== PRODUCTS & CATALOGUE ====================
apiRouter.get('/products/categories', (_req: Request, res: Response) => {
  res.json({ categories: store.getCategoriesWithCounts() });
});

apiRouter.get('/products/brands', (_req: Request, res: Response) => {
  res.json({ brands: store.getBrandsWithCounts() });
});

apiRouter.get('/products/search', (req: Request, res: Response) => {
  const q = String(req.query.q ?? '').trim();
  if (q) store.recordSearch(q);
  const lower = q.toLowerCase();

  const matches = store.products
    .filter((p) => {
      if (!lower) return true;
      return (
        p.title.toLowerCase().includes(lower) ||
        p.brand.toLowerCase().includes(lower) ||
        p.category.toLowerCase().includes(lower) ||
        p.modelNumber.toLowerCase().includes(lower) ||
        p.variantLabel.toLowerCase().includes(lower) ||
        p.shortSummary.toLowerCase().includes(lower)
      );
    })
    .map((p) => ({
      ...p,
      lowestPriceInr: store.getLowestPrice(p),
    }));

  res.json({ query: q, total: matches.length, products: matches });
});

apiRouter.get('/products', (req: Request, res: Response) => {
  const category = String(req.query.category ?? '').trim();
  const brand = String(req.query.brand ?? '').trim().toLowerCase();
  const search = String(req.query.q ?? '').trim().toLowerCase();
  const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
  const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
  const minRam = req.query.minRam ? Number(req.query.minRam) : null;
  const trending = req.query.trending === 'true';
  const latest = req.query.latest === 'true';
  const sort = String(req.query.sort ?? 'featured');
  const page = Math.max(1, Number(req.query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 12)));

  if (search) store.recordSearch(search);

  let filtered = store.products.map((p) => ({
    ...p,
    lowestPriceInr: store.getLowestPrice(p),
  }));

  if (category && category !== 'all') {
    const aliasList = CATEGORY_ALIASES[category.toLowerCase()];
    filtered = filtered.filter((p) => {
      if (aliasList && aliasList.includes(p.categorySlug)) return true;
      return (
        p.categorySlug === category ||
        p.categoryGroup.toLowerCase() === category.toLowerCase()
      );
    });
  }
  if (brand && brand !== 'all') {
    filtered = filtered.filter((p) => p.brandSlug === brand || p.brand.toLowerCase() === brand);
  }
  if (search) {
    filtered = filtered.filter(
      (p) =>
        p.title.toLowerCase().includes(search) ||
        p.brand.toLowerCase().includes(search) ||
        p.modelNumber.toLowerCase().includes(search) ||
        p.category.toLowerCase().includes(search) ||
        p.variantLabel.toLowerCase().includes(search)
    );
  }
  if (minPrice !== null && !Number.isNaN(minPrice)) {
    filtered = filtered.filter((p) => p.lowestPriceInr >= minPrice);
  }
  if (maxPrice !== null && !Number.isNaN(maxPrice)) {
    filtered = filtered.filter((p) => p.lowestPriceInr <= maxPrice);
  }
  if (minRam !== null && !Number.isNaN(minRam)) {
    filtered = filtered.filter((p) => (p.specifications.ramGb ?? 0) >= minRam);
  }
  if (trending) {
    filtered = filtered.filter((p) => p.trending);
  }
  if (latest) {
    filtered = filtered.filter((p) => p.isLatest);
  }

  switch (sort) {
    case 'price_asc':
      filtered.sort((a, b) => a.lowestPriceInr - b.lowestPriceInr);
      break;
    case 'price_desc':
      filtered.sort((a, b) => b.lowestPriceInr - a.lowestPriceInr);
      break;
    case 'performance':
      filtered.sort((a, b) => b.performanceScore - a.performanceScore);
      break;
    case 'gaming':
      filtered.sort((a, b) => b.gamingScore - a.gamingScore);
      break;
    default:
      filtered.sort(
        (a, b) =>
          Number(Boolean(b.imageUrl)) - Number(Boolean(a.imageUrl)) ||
          Number(b.trending) - Number(a.trending) ||
          b.performanceScore - a.performanceScore
      );
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const items = filtered.slice(start, start + limit);

  res.json({
    page,
    limit,
    total,
    totalPages,
    dataSourceNotice:
      'Prices shown are labeled Development Reference Data with last-updated timestamps until official Amazon India and Flipkart catalog API credentials are configured.',
    products: items,
  });
});

apiRouter.get('/products/:id', (req: Request, res: Response) => {
  const product = store.getProductById(req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  const comparison = buildPriceComparison(product, store.products);
  res.json({
    product: {
      ...product,
      lowestPriceInr: store.getLowestPrice(product),
    },
    comparison,
  });
});

// ==================== AI TECH RECOMMENDER ====================
apiRouter.post('/recommendations', recommendationLimiter, async (req: Request, res: Response) => {
  const parsed = recommendationRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error), details: parsed.error.flatten() });
  }
  if (parsed.data.query) {
    store.recordSearch(parsed.data.query);
  }

  try {
    const result = await generateRecommendations(store.products, parsed.data, store.settings.scoringWeights);
    res.json(result);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate recommendations.',
    });
  }
});

// ==================== PC BUILDER ====================
apiRouter.post('/pc-builder/validate', (req: Request, res: Response) => {
  const parsed = pcBuildValidateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid PC component payload.', details: parsed.error.flatten() });
  }
  const report = validatePCBuild(parsed.data.components, store.products);
  res.json(report);
});

apiRouter.post('/pc-builder', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  const parsed = pcBuildSaveSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error), details: parsed.error.flatten() });
  }
  const report = validatePCBuild(parsed.data.components, store.products);
  const build: SavedPCBuild = {
    id: `bld-${crypto.randomUUID().slice(0, 10)}`,
    name: parsed.data.name,
    ownerId: req.user?.id ?? null,
    components: parsed.data.components,
    totalPriceInr: report.totalPriceInr,
    estimatedWattage: report.estimatedWattage,
    compatibilityStatus: report.status,
    compatibilityReport: report,
    createdAt: new Date().toISOString(),
  };
  store.addSavedBuild(build);
  res.status(201).json({ build });
});

apiRouter.get('/pc-builder/:id', (req: Request, res: Response) => {
  const found = store.savedBuilds.find((b) => b.id === req.params.id);
  if (!found) {
    return res.status(404).json({ error: 'PC build not found.' });
  }
  res.json({ build: found });
});

// ==================== PRICE COMPARISON & HISTORY ====================
apiRouter.post('/compare', (req: Request, res: Response) => {
  const parsed = compareRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid comparison request.', details: parsed.error.flatten() });
  }

  if (parsed.data.productId) {
    const product = store.getProductById(parsed.data.productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found for comparison.' });
    }
    return res.json({
      mode: 'EXACT_PRODUCT',
      comparison: buildPriceComparison(product, store.products),
    });
  }

  if (parsed.data.productIds && parsed.data.productIds.length > 0) {
    const comparisons = parsed.data.productIds
      .map((id) => store.getProductById(id))
      .filter((p): p is ProductRecord => Boolean(p))
      .map((p) => buildPriceComparison(p, store.products));
    return res.json({ mode: 'SIDE_BY_SIDE', comparisons });
  }

  const q = (parsed.data.query ?? '').trim().toLowerCase();
  if (q) store.recordSearch(q);
  const matches = store.products
    .filter(
      (p) =>
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.modelNumber.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
    )
    .slice(0, 6)
    .map((p) => buildPriceComparison(p, store.products));

  res.json({ mode: 'SEARCH_RESULTS', query: parsed.data.query ?? '', comparisons: matches });
});

apiRouter.get('/prices/:productId', (req: Request, res: Response) => {
  const product = store.getProductById(req.params.productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  const comparison = buildPriceComparison(product, store.products);
  res.json(comparison);
});

apiRouter.get('/prices/history/:id', (req: Request, res: Response) => {
  const product = store.getProductById(req.params.id);
  if (product) {
    const history = product.listings.flatMap((l) =>
      l.priceHistory.map((pt) => ({
        ...pt,
        retailerName: l.retailerName,
        listingId: l.id,
      }))
    );
    return res.json({
      productId: product.id,
      title: product.title,
      dataSource: product.dataSource,
      history,
    });
  }
  const byListing = store.getListingById(req.params.id);
  if (byListing) {
    return res.json({
      productId: byListing.product.id,
      listingId: byListing.listing.id,
      retailerName: byListing.listing.retailerName,
      dataSource: byListing.listing.dataSource,
      history: byListing.listing.priceHistory,
    });
  }
  return res.status(404).json({ error: 'Price history not found.' });
});

apiRouter.get('/retailers', (_req: Request, res: Response) => {
  res.json({
    retailers: store.retailers,
  });
});

// ==================== DIGITAL TOOLS ====================
apiRouter.get('/tools', (_req: Request, res: Response) => {
  res.json({
    tools: DIGITAL_TOOLS_LIST,
    benchmarks: {
      cpus: CPU_BENCHMARKS,
      gpus: GPU_BENCHMARKS,
      games: GAME_PROFILES,
    },
  });
});

apiRouter.post('/tools/:toolId/calculate', (req: Request, res: Response) => {
  const { toolId } = req.params;
  if (toolId === 'fps-estimator') {
    const { cpuId, gpuId, gameId, resolution } = req.body ?? {};
    const validRes = resolution === '1440p' || resolution === '4k' ? resolution : '1080p';
    return res.json(calculateFpsEstimate(String(cpuId ?? ''), String(gpuId ?? ''), String(gameId ?? ''), validRes));
  }
  if (toolId === 'bottleneck-estimator') {
    const { cpuId, gpuId, resolution } = req.body ?? {};
    const validRes = resolution === '1440p' || resolution === '4k' ? resolution : '1080p';
    return res.json(calculateBottleneck(String(cpuId ?? ''), String(gpuId ?? ''), validRes));
  }
  if (toolId === 'psu-calculator') {
    const cpuTdp = Number(req.body?.cpuTdp ?? 65);
    const gpuTdp = Number(req.body?.gpuTdp ?? 150);
    const storageCount = Number(req.body?.storageCount ?? 2);
    const fansCount = Number(req.body?.fansCount ?? 4);
    return res.json(calculatePsuWattage(cpuTdp, gpuTdp, storageCount, fansCount));
  }
  return res.status(404).json({ error: 'Unknown calculator endpoint.' });
});

// ==================== AUTHENTICATION (HTTP-ONLY COOKIES + BEARER) ====================
apiRouter.post('/auth/register', authLimiter, async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error), details: parsed.error.flatten() });
  }
  try {
    const user = await store.registerUser(parsed.data.name, parsed.data.email, parsed.data.password);
    const token = signSessionToken(user);
    setSessionCookie(req, res, token);
    res.status(201).json({ user, token });
  } catch (error) {
    res.status(409).json({ error: error instanceof Error ? error.message : 'Registration failed.' });
  }
});

apiRouter.post('/auth/login', authLimiter, async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error), details: parsed.error.flatten() });
  }
  const user = await store.authenticateUser(parsed.data.email, parsed.data.password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const token = signSessionToken(user);
  setSessionCookie(req, res, token);
  res.json({ user, token });
});

apiRouter.post('/auth/logout', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  if (req.authToken) {
    revokeSessionToken(req.authToken);
  }
  clearSessionCookie(req, res);
  res.json({ ok: true, message: 'Signed out successfully.' });
});

apiRouter.get('/auth/session', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    return res.json({ authenticated: false, user: null });
  }
  const freshUser = store.getUserById(req.user.id) ?? req.user;
  res.json({ authenticated: true, user: freshUser });
});

apiRouter.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const freshUser = store.getUserById(req.user!.id) ?? req.user!;
  res.json({ user: freshUser });
});

// First-run Admin claim bootstrap
apiRouter.get('/admin/bootstrap-status', (_req: Request, res: Response) => {
  res.json({
    claimAvailable: store.isAdminClaimRequired(),
  });
});

apiRouter.post('/admin/claim', authLimiter, async (req: Request, res: Response) => {
  if (!store.isAdminClaimRequired()) {
    return res.status(403).json({ error: 'Administrator credentials are already configured.' });
  }
  const parsed = adminClaimSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error), details: parsed.error.flatten() });
  }
  try {
    const admin = await store.claimAdminAccount(parsed.data.email, parsed.data.passcode);
    const token = signSessionToken(admin);
    setSessionCookie(req, res, token);
    res.status(201).json({ user: admin, token });
  } catch (error) {
    res.status(409).json({ error: error instanceof Error ? error.message : 'Unable to claim admin access.' });
  }
});

// ==================== USER ACCOUNT, PROFILE, SAVED PRODUCTS & BUILDS ====================
apiRouter.get('/user/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const freshUser = store.getUserById(req.user!.id) ?? req.user!;
  const savedIds = store.getSavedProductIds(freshUser.id);
  const savedProducts = savedIds
    .map((id) => store.getProductById(id))
    .filter((p): p is ProductRecord => Boolean(p))
    .map((p) => ({ ...p, lowestPriceInr: store.getLowestPrice(p) }));
  const savedBuilds = store.getBuildsForUser(freshUser.id);

  res.json({
    user: freshUser,
    savedIds,
    savedProducts,
    savedBuilds,
  });
});

apiRouter.put('/user/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error) });
  }
  const updated = store.updateUserProfile(req.user!.id, parsed.data.name);
  if (!updated) {
    return res.status(404).json({ error: 'Account profile could not be updated for this user type.' });
  }
  const refreshedToken = signSessionToken(updated);
  setSessionCookie(req, res, refreshedToken);
  res.json({ user: updated, token: refreshedToken });
});

apiRouter.get('/user/builds', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ builds: store.getBuildsForUser(req.user!.id) });
});

apiRouter.delete('/user/builds/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const ok = store.deleteBuildForUser(req.user!.id, req.params.id);
  if (!ok) {
    return res.status(404).json({ error: 'Saved PC build not found.' });
  }
  res.json({ deletedId: req.params.id });
});

apiRouter.get('/user/saved', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const ids = store.getSavedProductIds(req.user!.id);
  const products = ids
    .map((id) => store.getProductById(id))
    .filter((p): p is ProductRecord => Boolean(p))
    .map((p) => ({ ...p, lowestPriceInr: store.getLowestPrice(p) }));
  res.json({ savedIds: ids, products });
});

apiRouter.post('/user/saved', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const parsed = savedProductSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Valid productId is required.' });
  }
  const ok = store.saveProductForUser(req.user!.id, parsed.data.productId);
  if (!ok) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  res.status(201).json({ savedIds: store.getSavedProductIds(req.user!.id) });
});

apiRouter.delete('/user/saved/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  store.removeSavedProductForUser(req.user!.id, req.params.id);
  res.json({ savedIds: store.getSavedProductIds(req.user!.id) });
});

// ==================== CONTACT ====================
apiRouter.post('/contact', (req: Request, res: Response) => {
  const parsed = contactMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error), details: parsed.error.flatten() });
  }
  const created = store.addContactMessage(parsed.data);
  res.status(201).json({ ok: true, id: created.id, message: 'Message received by the ZanFest team.' });
});

// ==================== ADMIN ROUTES (STRICT RBAC) ====================
apiRouter.get('/admin/dashboard', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const allListings = store.products.flatMap((p) =>
    p.listings.map((l) => ({ ...l, productTitle: p.title, modelNumber: p.modelNumber }))
  );
  const brokenLinks = allListings.filter((l) => l.availability === 'LINK_ERROR');
  const staleListings = allListings.filter((l) => isListingStale(l.lastVerifiedAt));
  const outOfStock = allListings.filter((l) => l.availability === 'OUT_OF_STOCK');

  res.json({
    overview: {
      totalProducts: store.products.length,
      totalCategories: CATEGORIES.length,
      totalBrands: store.getBrandsWithCounts().length,
      totalListings: allListings.length,
      connectedRetailers: store.retailers.filter((r) => r.isConnected).length,
      totalRetailers: store.retailers.length,
      brokenLinksCount: brokenLinks.length,
      staleListingsCount: staleListings.length,
      outOfStockCount: outOfStock.length,
      savedBuildsCount: store.savedBuilds.length,
      registeredUsersCount: store.users.size,
    },
    retailers: store.retailers,
    brokenLinks,
    staleListings,
    recentSyncLogs: store.syncLogs.slice(0, 10),
    settings: store.settings,
  });
});

apiRouter.post('/admin/products', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const parsed = adminProductSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error), details: parsed.error.flatten() });
  }
  const cat = CATEGORIES.find((c) => c.slug === parsed.data.categorySlug);
  if (!cat) {
    return res.status(400).json({ error: 'Unknown categorySlug.' });
  }
  const id = `prod-adm-${crypto.randomUUID().slice(0, 8)}`;
  const sku = `ZF-ADM-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const brandSlug = parsed.data.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const nowIso = new Date().toISOString();
  const searchQuery = encodeURIComponent(`${parsed.data.brand} ${parsed.data.modelNumber}`);

  const newProduct: ProductRecord = {
    id,
    sku,
    brand: parsed.data.brand,
    brandSlug,
    category: cat.name,
    categorySlug: cat.slug,
    categoryGroup: cat.group,
    title: parsed.data.title,
    modelNumber: parsed.data.modelNumber,
    variantKey: `${brandSlug}-${parsed.data.modelNumber.toLowerCase()}-${id}`,
    variantLabel: parsed.data.variantLabel,
    shortSummary: parsed.data.shortSummary,
    imageUrl: parsed.data.imageUrl || undefined,
    imageSource: parsed.data.imageUrl ? 'Admin Verified Image' : undefined,
    specifications: parsed.data.specifications as ProductRecord['specifications'],
    manufacturerUrl: parsed.data.manufacturerUrl,
    dataSource: 'ADMIN_VERIFIED',
    isLiveVerified: false,
    performanceScore: parsed.data.performanceScore,
    gamingScore: parsed.data.gamingScore,
    productivityScore: parsed.data.productivityScore,
    portabilityScore: 60,
    trending: false,
    isLatest: true,
    pros: ['Verified catalog entry added via ZanFest Admin'],
    cons: ['Connect official Amazon India or Flipkart catalog API for automated price updates'],
    upgradeOptions: ['Check manufacturer technical datasheet'],
    bestFor: [cat.name],
    lastVerifiedAt: nowIso,
    listings: [
      {
        id: `lst-${crypto.randomUUID().slice(0, 8)}`,
        productId: id,
        retailerId: 'ret-amazon',
        retailerSlug: 'amazon',
        retailerName: 'Amazon India',
        externalProductId: parsed.data.modelNumber,
        priceInr: parsed.data.priceInr,
        shippingCostInr: 0,
        availability: 'AVAILABLE',
        listingUrl: `https://www.amazon.in/s?k=${searchQuery}`,
        isUrlVerified: true,
        lastVerifiedAt: nowIso,
        dataSource: 'ADMIN_VERIFIED',
        priceHistory: [
          {
            date: nowIso.slice(0, 10),
            priceInr: parsed.data.priceInr,
            retailerSlug: 'amazon',
            availability: 'AVAILABLE',
          },
        ],
      },
    ],
  };

  store.products.unshift(newProduct);
  res.status(201).json({ product: newProduct });
});

apiRouter.put('/admin/products/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const existing = store.getProductById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  const parsed = adminProductSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid update payload.', details: parsed.error.flatten() });
  }
  if (parsed.data.title) existing.title = parsed.data.title;
  if (parsed.data.brand) existing.brand = parsed.data.brand;
  if (parsed.data.modelNumber) existing.modelNumber = parsed.data.modelNumber;
  if (parsed.data.variantLabel) existing.variantLabel = parsed.data.variantLabel;
  if (parsed.data.shortSummary) existing.shortSummary = parsed.data.shortSummary;
  if (parsed.data.manufacturerUrl) existing.manufacturerUrl = parsed.data.manufacturerUrl;
  if (parsed.data.imageUrl !== undefined) existing.imageUrl = parsed.data.imageUrl || undefined;
  if (parsed.data.priceInr !== undefined && existing.listings[0]) {
    existing.listings[0].priceInr = parsed.data.priceInr;
  }
  existing.lastVerifiedAt = new Date().toISOString();
  res.json({ product: existing });
});

apiRouter.delete('/admin/products/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const idx = store.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  const [removed] = store.products.splice(idx, 1);
  res.json({ deletedId: removed.id });
});

apiRouter.put('/admin/retailers/:slug', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const retailer = store.retailers.find((r) => r.slug === req.params.slug);
  if (!retailer) {
    return res.status(404).json({ error: 'Retailer not found.' });
  }
  const parsed = adminRetailerToggleSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid retailer update payload.' });
  }
  retailer.isEnabled = parsed.data.isEnabled;
  res.json({ retailer });
});

apiRouter.post('/admin/sync', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const jobType = req.body?.jobType ?? 'PRICE_SYNC';
  const logs = await runRetailerSyncJob(jobType);
  res.json({
    ok: true,
    logs,
    notice:
      'Sync executed across enabled retailer adapters. Disconnected integrations remain honestly marked DISCONNECTED until official catalog API credentials are configured.',
  });
});

apiRouter.get('/admin/sync-logs', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ logs: store.syncLogs });
});

apiRouter.get('/admin/analytics', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const popularSearches = Array.from(store.popularSearches.entries())
    .map(([query, count]) => ({ query, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  res.json({
    popularSearches,
    categoryDistribution: store.getCategoriesWithCounts().filter((c) => c.productCount > 0),
    usersCount: store.users.size,
    buildsCount: store.savedBuilds.length,
  });
});

apiRouter.get('/admin/settings', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ settings: store.settings });
});

apiRouter.put('/admin/settings', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const parsed = adminSettingsUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid settings update.', details: parsed.error.flatten() });
  }
  if (parsed.data.scoringWeights) {
    store.settings.scoringWeights = parsed.data.scoringWeights;
  }
  if (parsed.data.refreshTargets) {
    store.settings.refreshTargets = parsed.data.refreshTargets;
  }
  res.json({ settings: store.settings });
});
