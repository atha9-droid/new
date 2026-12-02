import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createServer, type Server } from 'node:http';
import { CATEGORIES, createReferenceCatalog } from '../database/catalogData.ts';
import { DEFAULT_SCORING_WEIGHTS } from '../config/env.ts';
import { parseStructuredRequirements, rankCatalogProducts } from '../services/recommendationEngine.ts';
import { validatePCBuild } from '../services/pcCompatibility.ts';
import { areExactSameVariant, buildPriceComparison, isListingStale } from '../services/priceComparison.ts';
import {
  getRetailerCtaLabel,
  isAllowedRetailerUrl,
  sanitizeUniversalRetailerUrl,
  validateDirectRetailerListing,
} from '../services/retailerLinks.ts';
import { signSessionToken, verifySessionToken, revokeSessionToken } from '../middleware/auth.ts';
import { calculateBottleneck, calculateFpsEstimate, calculatePsuWattage } from '../services/digitalTools.ts';
import { apiRouter } from '../routes/api.ts';

const catalog = createReferenceCatalog();

test('1. Recommendation engine enforces strict ₹60,000 gaming laptop hard budget constraint', () => {
  const req = parseStructuredRequirements({
    query: 'I need a gaming laptop under ₹60,000 for college, Valorant, GTA V and programming',
  });
  assert.equal(req.maxBudgetInr, 60000);
  assert.equal(req.categorySlug, 'gaming-laptops');

  const ranked = rankCatalogProducts(catalog, req, DEFAULT_SCORING_WEIGHTS);
  assert.ok(ranked.items.length >= 2, 'Expected matching gaming laptops under ₹60,000');
  for (const item of ranked.items) {
    assert.ok(
      item.lowestAvailablePriceInr <= 60000,
      `Hard budget violated by ${item.product.title}: ₹${item.lowestAvailablePriceInr}`
    );
    assert.equal(item.product.categorySlug, 'gaming-laptops');
  }
});

test('2. Recommendation engine works across expanded 26 categories and legacy aliases', () => {
  const desktopReq = parseStructuredRequirements({ query: 'office desktop under ₹50,000' });
  const desktops = rankCatalogProducts(catalog, desktopReq, DEFAULT_SCORING_WEIGHTS);
  assert.ok(desktops.items.length >= 1);
  assert.ok(desktops.items.every((i) => i.lowestAvailablePriceInr <= 50000));

  const phoneReq = parseStructuredRequirements({ query: 'smartphone under ₹45,000' });
  const phones = rankCatalogProducts(catalog, phoneReq, DEFAULT_SCORING_WEIGHTS);
  assert.ok(phones.items.length >= 2);
  assert.ok(phones.items.every((i) => i.product.categorySlug === 'smartphones' && i.lowestAvailablePriceInr <= 45000));

  // Broad "graphics card" query must match both NVIDIA & AMD GPU categories
  const gpuReq = parseStructuredRequirements({ query: 'graphics card under ₹30,000' });
  const gpus = rankCatalogProducts(catalog, gpuReq, DEFAULT_SCORING_WEIGHTS);
  assert.ok(gpus.items.length >= 2);
  assert.ok(
    gpus.items.every(
      (i) =>
        (i.product.categorySlug === 'nvidia-graphics-cards' || i.product.categorySlug === 'amd-graphics-cards') &&
        i.lowestAvailablePriceInr <= 30000
    )
  );

  const speakerReq = parseStructuredRequirements({ query: 'desktop speakers under ₹5,000' });
  const speakers = rankCatalogProducts(catalog, speakerReq, DEFAULT_SCORING_WEIGHTS);
  assert.ok(speakers.items.length >= 1);
  assert.equal(speakers.items[0].product.categorySlug, 'speakers');
});

test('3. Catalog covers all 26 required categories with unique individual product photos and Amazon/Flipkart-only links', () => {
  assert.equal(CATEGORIES.length, 26, 'Expected exactly 26 ZanFest technology categories');
  for (const cat of CATEGORIES) {
    const count = catalog.filter((p) => p.categorySlug === cat.slug).length;
    assert.ok(count >= 1, `Category "${cat.slug}" must have at least 1 genuine product`);
  }

  // Never reuse the same imageUrl across two different products
  const seenImages = new Map<string, string>();
  for (const product of catalog) {
    if (product.imageUrl) {
      const existing = seenImages.get(product.imageUrl);
      assert.equal(
        existing,
        undefined,
        `Duplicate imageUrl detected on ${product.id} (already used by ${existing})`
      );
      seenImages.set(product.imageUrl, product.id);
    }

    // All listings must strictly be Amazon India or Flipkart with zero affiliate tags
    for (const listing of product.listings) {
      assert.ok(
        listing.retailerSlug === 'amazon' || listing.retailerSlug === 'flipkart',
        `Unsupported retailer ${listing.retailerSlug} on ${product.id}`
      );
      assert.ok(!listing.listingUrl.includes('tag='), `Affiliate tag found in ${listing.listingUrl}`);
      assert.ok(!listing.listingUrl.includes('affid='), `Affiliate param found in ${listing.listingUrl}`);
    }
  }
});

test('4. Exact product variant matching never merges 8GB RAM and 16GB RAM variants as identical', () => {
  const loq16 = catalog.find((p) => p.id === 'prod-lenovo-loq-15iax9-16gb')!;
  const loq8 = catalog.find((p) => p.id === 'prod-lenovo-loq-15iax9-8gb')!;
  assert.equal(areExactSameVariant(loq16, loq8), false);

  const comp = buildPriceComparison(loq16, catalog);
  assert.ok(comp.relatedVariantsWarning, 'Expected explicit warning distinguishing 8GB sibling variant');
  assert.ok(comp.relatedVariantsWarning!.variants.some((v) => v.id === loq8.id));
  assert.equal(comp.lowestAvailablePriceInr, 57990);
});

test('5. Price comparison flags stale timestamps and disables LINK_ERROR / OUT_OF_STOCK buttons', () => {
  const tuf = catalog.find((p) => p.id === 'prod-asus-tuf-a15-rtx2050')!;
  const comp = buildPriceComparison(tuf, catalog);
  const brokenRow = comp.listings.find((l) => l.availability === 'LINK_ERROR');
  assert.ok(brokenRow, 'Expected LINK_ERROR listing for broken link detection test');
  assert.equal(brokenRow!.isListingActive, false);
  assert.equal(brokenRow!.listingUrl, null);
  assert.equal(brokenRow!.isStale, true);

  const staleDate = new Date(Date.now() - 10 * 3600 * 1000).toISOString();
  const freshDate = new Date(Date.now() - 1 * 3600 * 1000).toISOString();
  assert.equal(isListingStale(staleDate), true);
  assert.equal(isListingStale(freshDate), false);
});

test('6. PC Compatibility Engine catches mismatches across split CPU/GPU/RAM/SSD categories', () => {
  const badReport = validatePCBuild(
    {
      cpu: 'prod-cpu-ryzen-5-7600',
      motherboard: 'prod-mb-msi-pro-b760m-a-wifi',
      ram: 'prod-ram-crucial-ddr4-16gb',
      gpu: 'prod-gpu-rtx-4070-super-gigabyte',
      cabinet: 'prod-cab-antesports-compact-matx',
      cooler: 'prod-cooler-noctua-nhd15',
      psu: 'prod-psu-corsair-cx550',
    },
    catalog
  );
  assert.equal(badReport.status, 'INCOMPATIBLE');
  const codes = badReport.issues.map((i) => i.code);
  assert.ok(codes.includes('SOCKET_MISMATCH'));
  assert.ok(codes.includes('RAM_TYPE_MISMATCH'));
  assert.ok(codes.includes('GPU_CLEARANCE_EXCEEDED'));
  assert.ok(codes.includes('COOLER_HEIGHT_EXCEEDED'));
  assert.ok(badReport.alternatives.motherboard && badReport.alternatives.motherboard.length > 0);
  assert.ok(badReport.alternatives.ram && badReport.alternatives.ram.length > 0);

  const goodReport = validatePCBuild(
    {
      cpu: 'prod-cpu-ryzen-5-7600',
      motherboard: 'prod-mb-msi-b650m-gaming-plus',
      ram: 'prod-ram-gskill-ddr5-32gb',
      gpu: 'prod-gpu-rtx-4070-super-gigabyte',
      ssd: 'prod-ssd-wd-sn770-1tb',
      psu: 'prod-psu-corsair-rm750e',
      cabinet: 'prod-cab-nzxt-h5-flow',
      cooler: 'prod-cooler-deepcool-ak400',
    },
    catalog
  );
  assert.equal(goodReport.status, 'COMPATIBLE');
  assert.equal(goodReport.issues.length, 0);
  assert.ok(goodReport.checksPassed.length >= 6);
});

test('7. Universal retailer link validation strips tracking params, blocks foreign domains, and labels Amazon/Flipkart cleanly', () => {
  assert.equal(getRetailerCtaLabel('amazon', 'Amazon India'), 'View on Amazon');
  assert.equal(getRetailerCtaLabel('flipkart', 'Flipkart'), 'View on Flipkart');
  assert.equal(isAllowedRetailerUrl('amazon', 'https://www.amazon.in/s?k=Lenovo+LOQ'), true);
  assert.equal(isAllowedRetailerUrl('flipkart', 'https://www.flipkart.com/search?q=Lenovo+LOQ'), true);
  assert.equal(isAllowedRetailerUrl('amazon', 'https://evil-phishing.example/dp/B0CZ123456'), false);

  const cleaned = sanitizeUniversalRetailerUrl(
    'https://www.amazon.in/s?k=RTX+4060&tag=some-affiliate-21&affid=xyz'
  );
  assert.ok(!cleaned.includes('tag='));
  assert.ok(!cleaned.includes('affid='));

  const validAmazon = validateDirectRetailerListing(catalog[0].listings[0]);
  assert.equal(validAmazon.allowed, true);
  assert.equal(validAmazon.ctaLabel, 'View on Amazon');
  assert.ok(validAmazon.targetUrl?.startsWith('https://www.amazon.in/'));

  const oosListing = { ...catalog[0].listings[0], availability: 'OUT_OF_STOCK' as const };
  assert.equal(validateDirectRetailerListing(oosListing).allowed, false);
});

test('8. Authorization tokens reject tampering and enforce revocation', () => {
  const token = signSessionToken({
    id: 'usr-1',
    email: 'buyer@zanfest.in',
    name: 'Aarav',
    role: 'USER',
  });
  const verified = verifySessionToken(token);
  assert.equal(verified?.role, 'USER');
  assert.equal(verified?.email, 'buyer@zanfest.in');

  const tampered = `${token.slice(0, -4)}AAAA`;
  assert.equal(verifySessionToken(tampered), null);

  revokeSessionToken(token);
  assert.equal(verifySessionToken(token), null);
});

test('9. Digital tools calculators return honest dataType tags and sensible engineering numbers', () => {
  const fps = calculateFpsEstimate('ryzen-5-7600', 'rtx-4060', 'valorant', '1080p');
  assert.equal(fps.dataType, 'ALGORITHMIC_ESTIMATE');
  assert.ok(fps.averageFps > 200);

  const bn = calculateBottleneck('ryzen-5-7600', 'rtx-4060', '1080p');
  assert.equal(bn.dataType, 'ALGORITHMIC_ESTIMATE');
  assert.ok(bn.bottleneckPercent >= 0 && bn.bottleneckPercent <= 45);

  const psu = calculatePsuWattage(65, 220, 2, 4);
  assert.ok(psu.recommendedWatts >= 500);
});

test('10. Full Auth, HTTP-only Cookie Session, Profile & Saved Products API lifecycle (all 10 scenarios)', async () => {
  const app = express();
  app.use(express.json());
  app.use('/api', apiRouter);

  const server: Server = await new Promise((resolve) => {
    const s = createServer(app);
    s.listen(0, '127.0.0.1', () => resolve(s));
  });

  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const baseUrl = `http://127.0.0.1:${port}/api`;
  const testEmail = `zanfest.test.${Date.now()}@example.com`;
  const password = 'StrongPassword123';

  try {
    // Scenario 1: Protected route blocked when logged out
    const unauthProfile = await fetch(`${baseUrl}/user/profile`);
    assert.equal(unauthProfile.status, 401);

    // Scenario 2: Invalid email rejected
    const badEmailRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        name: 'Bad Email',
        email: 'not-an-email',
        password,
        confirmPassword: password,
      }),
    });
    assert.equal(badEmailRes.status, 400);

    // Scenario 3: Mismatched confirmPassword rejected
    const mismatchRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        name: 'Aarav Sharma',
        email: testEmail,
        password,
        confirmPassword: 'DifferentPassword123',
      }),
    });
    assert.equal(mismatchRes.status, 400);

    // Scenario 4: Valid registration creates user and sets HttpOnly cookie
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        name: 'Aarav Sharma',
        email: testEmail,
        password,
        confirmPassword: password,
      }),
    });
    assert.equal(regRes.status, 201);
    const setCookieHeader = regRes.headers.get('set-cookie') ?? '';
    assert.ok(setCookieHeader.includes('zanfest_session='), 'Expected zanfest_session cookie');
    assert.ok(setCookieHeader.toLowerCase().includes('httponly'), 'Cookie must be HttpOnly');
    const regCookie = setCookieHeader.split(';')[0];

    // Scenario 5: Duplicate email registration returns 409
    const dupRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({
        name: 'Duplicate User',
        email: testEmail,
        password,
        confirmPassword: password,
      }),
    });
    assert.equal(dupRes.status, 409);

    // Scenario 6: Login with wrong password returns 401
    const wrongPwRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ email: testEmail, password: 'WrongPassword999' }),
    });
    assert.equal(wrongPwRes.status, 401);

    // Scenario 7: Login with valid credentials sets fresh HttpOnly cookie
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ email: testEmail, password }),
    });
    assert.equal(loginRes.status, 200);
    const loginCookie = (loginRes.headers.get('set-cookie') ?? '').split(';')[0];
    assert.ok(loginCookie.startsWith('zanfest_session='));

    // Scenario 8: Session persists across requests via HttpOnly cookie (/auth/me & /user/profile)
    const meRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Cookie: loginCookie },
    });
    assert.equal(meRes.status, 200);
    const meData = (await meRes.json()) as { user: { email: string; name: string } };
    assert.equal(meData.user.email, testEmail);
    assert.equal(meData.user.name, 'Aarav Sharma');

    // Update profile name via cookie + CSRF header
    const updateRes = await fetch(`${baseUrl}/user/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: loginCookie,
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({ name: 'Aarav S. Tech' }),
    });
    assert.equal(updateRes.status, 200);
    const updatedProfile = (await updateRes.json()) as { user: { name: string } };
    assert.equal(updatedProfile.user.name, 'Aarav S. Tech');

    // Scenario 9: Saved products add, list, and delete work while signed in
    const saveRes = await fetch(`${baseUrl}/user/saved`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: loginCookie,
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({ productId: catalog[0].id }),
    });
    assert.equal(saveRes.status, 201);
    const savedListRes = await fetch(`${baseUrl}/user/saved`, {
      headers: { Cookie: loginCookie },
    });
    const savedList = (await savedListRes.json()) as { savedIds: string[] };
    assert.ok(savedList.savedIds.includes(catalog[0].id));

    const delSaveRes = await fetch(`${baseUrl}/user/saved/${catalog[0].id}`, {
      method: 'DELETE',
      headers: { Cookie: loginCookie, 'X-Requested-With': 'XMLHttpRequest' },
    });
    assert.equal(delSaveRes.status, 200);

    // Scenario 10: Logout clears cookie and revokes session token
    const logoutRes = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: { Cookie: loginCookie, 'X-Requested-With': 'XMLHttpRequest' },
    });
    assert.equal(logoutRes.status, 200);
    const clearedCookie = logoutRes.headers.get('set-cookie') ?? '';
    assert.ok(clearedCookie.includes('Max-Age=0'));

    const afterLogoutMe = await fetch(`${baseUrl}/auth/me`, {
      headers: { Cookie: loginCookie },
    });
    assert.equal(afterLogoutMe.status, 401);

    // Also revoke the earlier registration cookie so test leaves no active session
    await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: { Cookie: regCookie, 'X-Requested-With': 'XMLHttpRequest' },
    });
  } finally {
    server.close();
  }
});
