import { GoogleGenAI, Type } from '@google/genai';
import { ENV } from '../config/env.ts';
import type {
  ParsedRequirements,
  ProductListing,
  ProductRecord,
  RecommendationResponse,
  RecommendedProductItem,
  ScoringWeights,
} from '../../shared/types.ts';

export interface RecommendationInput {
  query?: string;
  budgetInr?: number | null;
  categorySlug?: string | null;
  purpose?: string[];
  preferredBrands?: string[];
  performancePriority?: 'balanced' | 'gaming' | 'productivity' | 'portability' | 'value';
  gamesOrApps?: string[];
  minRamGb?: number | null;
  minStorageGb?: number | null;
  otherRequirements?: string;
  useAi?: boolean;
}

function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY || ENV.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Deterministic rule-based parser for Indian currency budgets and hardware intent.
 * Used for structured form inputs or deterministic unit testing without LLM calls.
 */
export function parseStructuredRequirements(input: RecommendationInput): ParsedRequirements {
  const raw = `${input.query ?? ''} ${input.otherRequirements ?? ''}`.trim();
  const lower = raw.toLowerCase();

  let maxBudgetInr = input.budgetInr ?? null;
  if (!maxBudgetInr && raw) {
    // Parse ₹60,000 / 60000 / 60k / 1.2 lakh / 1,00,000
    const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|l\b)/i);
    const kMatch = lower.match(/(?:₹|rs\.?|inr|under|below|budget|have|around)?\s*(\d{2,3})\s*k\b/i);
    const numMatch = lower.match(/(?:₹|rs\.?|inr|under|below|max|budget|have)\s*([0-9,]{4,10})/i);

    if (lakhMatch) {
      maxBudgetInr = Math.round(parseFloat(lakhMatch[1]) * 100000);
    } else if (kMatch) {
      maxBudgetInr = parseInt(kMatch[1], 10) * 1000;
    } else if (numMatch) {
      const cleaned = parseInt(numMatch[1].replace(/,/g, ''), 10);
      if (cleaned >= 1000 && cleaned <= 5000000) {
        maxBudgetInr = cleaned;
      }
    }
  }

  let categorySlug = input.categorySlug ?? null;
  let categoryGroup: string | null = null;
  if (!categorySlug && raw) {
    if (/(gaming\s+laptop|valorant|gta\s*v|cyberpunk|rtx).*laptop|laptop.*(gaming|valorant|gta)/i.test(lower)) {
      categorySlug = 'gaming-laptops';
      categoryGroup = 'LAPTOPS';
    } else if (/creator\s+laptop|oled\s+laptop|video\s+editing\s+laptop|macbook\s+pro/i.test(lower)) {
      categorySlug = 'creator-laptops';
      categoryGroup = 'LAPTOPS';
    } else if (/student\s+laptop|college\s+laptop/i.test(lower)) {
      categorySlug = /valorant|gta|gaming|editing|blender|3d/i.test(lower)
        ? 'gaming-laptops'
        : 'student-laptops';
      categoryGroup = 'LAPTOPS';
    } else if (/macbook|business\s+laptop|thinkpad|ultrabook/i.test(lower)) {
      categorySlug = 'business-laptops';
      categoryGroup = 'LAPTOPS';
    } else if (/laptop|notebook/i.test(lower)) {
      categoryGroup = 'LAPTOPS';
    } else if (/speaker|bookshelf/i.test(lower)) {
      categorySlug = 'speakers';
      categoryGroup = 'ACCESSORIES';
    } else if (/desktop|prebuilt\s+pc|office\s+pc|gaming\s+pc/i.test(lower)) {
      categorySlug = 'desktop-computers';
      categoryGroup = 'COMPUTERS';
    } else if (/nvidia|rtx\s*\d{4}|geforce/i.test(lower)) {
      categorySlug = 'nvidia-graphics-cards';
      categoryGroup = 'COMPONENTS';
    } else if (/radeon|rx\s*\d{4}/i.test(lower)) {
      categorySlug = 'amd-graphics-cards';
      categoryGroup = 'COMPONENTS';
    } else if (/gpu|graphics\s+card/i.test(lower)) {
      categorySlug = 'graphics-cards';
      categoryGroup = 'COMPONENTS';
    } else if (/intel\s+(?:core|i[3579])|core\s+i[3579]/i.test(lower)) {
      categorySlug = 'intel-processors';
      categoryGroup = 'COMPONENTS';
    } else if (/ryzen|amd\s+cpu|amd\s+processor/i.test(lower)) {
      categorySlug = 'amd-processors';
      categoryGroup = 'COMPONENTS';
    } else if (/cpu|processor/i.test(lower)) {
      categorySlug = 'processors';
      categoryGroup = 'COMPONENTS';
    } else if (/ddr5/i.test(lower)) {
      categorySlug = 'ddr5-ram';
      categoryGroup = 'COMPONENTS';
    } else if (/ddr4/i.test(lower)) {
      categorySlug = 'ddr4-ram';
      categoryGroup = 'COMPONENTS';
    } else if (/nvme/i.test(lower)) {
      categorySlug = 'nvme-ssds';
      categoryGroup = 'COMPONENTS';
    } else if (/sata\s+ssd/i.test(lower)) {
      categorySlug = 'sata-ssds';
      categoryGroup = 'COMPONENTS';
    } else if (/ssd/i.test(lower)) {
      categorySlug = 'ssd';
      categoryGroup = 'COMPONENTS';
    } else if (/smartphone|phone|iphone|android\s+phone|mobile/i.test(lower)) {
      categorySlug = 'smartphones';
      categoryGroup = 'MOBILE';
    } else if (/tablet|ipad/i.test(lower)) {
      categorySlug = 'tablets';
      categoryGroup = 'TABLETS';
    } else if (/monitor|display|144hz|1440p/i.test(lower)) {
      categorySlug = 'gaming-monitors';
      categoryGroup = 'ACCESSORIES';
    } else if (/keyboard/i.test(lower)) {
      categorySlug = 'keyboards';
      categoryGroup = 'ACCESSORIES';
    } else if (/mouse|mice/i.test(lower)) {
      categorySlug = 'gaming-mice';
      categoryGroup = 'ACCESSORIES';
    } else if (/speaker|bookshelf/i.test(lower)) {
      categorySlug = 'speakers';
      categoryGroup = 'ACCESSORIES';
    } else if (/headphone|headset/i.test(lower)) {
      categorySlug = 'headphones';
      categoryGroup = 'ACCESSORIES';
    } else if (/router|wi-?fi|networking/i.test(lower)) {
      categorySlug = 'networking';
      categoryGroup = 'ACCESSORIES';
    }
  }

  const usages = new Set<string>(input.purpose ?? []);
  const usageKeywords: Array<[RegExp, string]> = [
    [/gaming|esports|fps/i, 'Gaming'],
    [/college|student|study|classes/i, 'College'],
    [/programming|coding|developer|software/i, 'Programming'],
    [/video\s*edit|premiere|davinci/i, 'Video Editing'],
    [/blender|3d|render/i, '3D Rendering'],
    [/office|work|business|excel/i, 'Office & Business'],
    [/design|figma|photoshop/i, 'Creative Design'],
    [/streaming|obs/i, 'Streaming'],
  ];
  for (const [regex, label] of usageKeywords) {
    if (regex.test(lower)) usages.add(label);
  }

  const gamesOrApps = new Set<string>(input.gamesOrApps ?? []);
  const appKeywords: Array<[RegExp, string]> = [
    [/valorant/i, 'Valorant'],
    [/gta\s*(?:v|5)/i, 'GTA V'],
    [/cyberpunk/i, 'Cyberpunk 2077'],
    [/cs2|counter.?strike/i, 'Counter-Strike 2'],
    [/bgmi/i, 'BGMI'],
    [/premiere/i, 'Premiere Pro'],
    [/davinci/i, 'DaVinci Resolve'],
    [/blender/i, 'Blender'],
    [/vs\s*code|programming|coding/i, 'VS Code & Compilers'],
  ];
  for (const [regex, label] of appKeywords) {
    if (regex.test(lower)) gamesOrApps.add(label);
  }

  let performancePriority = input.performancePriority ?? 'balanced';
  if (performancePriority === 'balanced') {
    if (usages.has('Gaming') || gamesOrApps.has('Valorant') || gamesOrApps.has('GTA V')) {
      performancePriority = 'gaming';
    } else if (usages.has('Video Editing') || usages.has('Programming')) {
      performancePriority = 'productivity';
    } else if (/lightweight|battery|travel|portable/i.test(lower)) {
      performancePriority = 'portability';
    }
  }

  let minRamGb = input.minRamGb ?? null;
  const ramMatch = lower.match(/(\d{1,2})\s*gb\s*ram/i);
  if (!minRamGb && ramMatch) {
    minRamGb = parseInt(ramMatch[1], 10);
  }

  return {
    maxBudgetInr,
    minBudgetInr: null,
    categorySlug,
    categoryGroup,
    usages: Array.from(usages),
    gamesOrApps: Array.from(gamesOrApps),
    preferredBrands: (input.preferredBrands ?? []).map((b) => b.trim()).filter(Boolean),
    performancePriority,
    minRamGb,
    minStorageGb: input.minStorageGb ?? null,
    additionalNotes: input.otherRequirements ?? '',
  };
}

function getBestAvailableListing(product: ProductRecord): ProductListing | null {
  const valid = product.listings.filter(
    (l) => l.availability === 'AVAILABLE' || l.availability === 'LIMITED'
  );
  if (valid.length === 0) return null;
  return valid.sort((a, b) => a.priceInr - b.priceInr)[0];
}

function normalizeWeights(weights: ScoringWeights): ScoringWeights {
  const sum =
    weights.budget +
    weights.performance +
    weights.specifications +
    weights.availability +
    weights.priceToPerformance +
    weights.userPreferences;
  if (sum <= 0) {
    return {
      budget: 0.25,
      performance: 0.3,
      specifications: 0.15,
      availability: 0.15,
      priceToPerformance: 0.1,
      userPreferences: 0.05,
    };
  }
  return {
    budget: weights.budget / sum,
    performance: weights.performance / sum,
    specifications: weights.specifications / sum,
    availability: weights.availability / sum,
    priceToPerformance: weights.priceToPerformance / sum,
    userPreferences: weights.userPreferences / sum,
  };
}

const CATEGORY_MATCH_ALIASES: Record<string, string[]> = {
  processors: ['intel-processors', 'amd-processors'],
  'graphics-cards': ['nvidia-graphics-cards', 'amd-graphics-cards'],
  ram: ['ddr4-ram', 'ddr5-ram'],
  ssd: ['nvme-ssds', 'sata-ssds'],
  monitors: ['gaming-monitors'],
  laptops: ['gaming-laptops', 'student-laptops', 'business-laptops', 'creator-laptops'],
};

function matchesRequestedCategory(productSlug: string, requestedSlug: string): boolean {
  if (productSlug === requestedSlug) return true;
  const aliases = CATEGORY_MATCH_ALIASES[requestedSlug];
  return aliases ? aliases.includes(productSlug) : false;
}

/**
 * Pure deterministic product filtering and weighted ranking engine.
 * Hard constraints (max budget, category, availability) are NEVER overridden by scores.
 */
export function rankCatalogProducts(
  catalog: ProductRecord[],
  req: ParsedRequirements,
  weights: ScoringWeights
): {
  totalCandidatesEvaluated: number;
  filteredOutByHardConstraints: number;
  items: RecommendedProductItem[];
} {
  const norm = normalizeWeights(weights);
  let filteredOut = 0;
  const scored: RecommendedProductItem[] = [];

  for (const product of catalog) {
    // Hard constraint 1: Category / Category group match (with split-category aliases)
    if (req.categorySlug && !matchesRequestedCategory(product.categorySlug, req.categorySlug)) {
      filteredOut += 1;
      continue;
    }
    if (!req.categorySlug && req.categoryGroup && product.categoryGroup !== req.categoryGroup) {
      filteredOut += 1;
      continue;
    }

    // Hard constraint 2: Must have at least one non-broken, in-stock or limited listing
    const bestListing = getBestAvailableListing(product);
    if (!bestListing) {
      filteredOut += 1;
      continue;
    }

    // Hard constraint 3: Maximum budget MUST NEVER be exceeded
    if (req.maxBudgetInr !== null && bestListing.priceInr > req.maxBudgetInr) {
      filteredOut += 1;
      continue;
    }

    // Hard constraint 4: Explicit minimum RAM / Storage
    if (req.minRamGb !== null && (product.specifications.ramGb ?? 0) < req.minRamGb) {
      filteredOut += 1;
      continue;
    }
    if (req.minStorageGb !== null && (product.specifications.storageGb ?? 0) < req.minStorageGb) {
      filteredOut += 1;
      continue;
    }

    // Scoring Component 1: Budget suitability (25% default)
    let budgetScore = 82;
    if (req.maxBudgetInr !== null && req.maxBudgetInr > 0) {
      const ratio = bestListing.priceInr / req.maxBudgetInr;
      // Sweet spot: using 75%-99% of budget maximizes hardware quality without exceeding cap
      if (ratio >= 0.78 && ratio <= 1.0) {
        budgetScore = 96 - Math.round(Math.abs(0.92 - ratio) * 40);
      } else if (ratio >= 0.55) {
        budgetScore = 84;
      } else {
        budgetScore = 70;
      }
    }

    // Scoring Component 2: Performance suitability (30% default)
    let perfScore = product.performanceScore;
    if (req.performancePriority === 'gaming') {
      perfScore = Math.round(product.gamingScore * 0.7 + product.performanceScore * 0.3);
    } else if (req.performancePriority === 'productivity') {
      perfScore = Math.round(product.productivityScore * 0.7 + product.performanceScore * 0.3);
    } else if (req.performancePriority === 'portability') {
      perfScore = Math.round(product.portabilityScore * 0.65 + product.productivityScore * 0.35);
    }

    // Scoring Component 3: Specifications match (15% default)
    let specsScore = 72;
    if ((product.specifications.ramGb ?? 0) >= 16) specsScore += 14;
    if ((product.specifications.storageGb ?? 0) >= 512) specsScore += 8;
    if ((product.specifications.refreshRateHz ?? 0) >= 120) specsScore += 6;
    specsScore = Math.min(100, specsScore);

    // Scoring Component 4: Availability score (15% default)
    const availabilityScore = bestListing.availability === 'AVAILABLE' ? 100 : 72;

    // Scoring Component 5: Price-to-performance ratio (10% default)
    const priceInTenThousands = Math.max(1, bestListing.priceInr / 10000);
    const rawValue = (perfScore / Math.sqrt(priceInTenThousands)) * 2.2;
    const priceToPerfScore = Math.min(100, Math.max(40, Math.round(rawValue)));

    // Scoring Component 6: User preferences (5% default)
    let prefScore = 70;
    if (req.preferredBrands.length > 0) {
      const brandMatch = req.preferredBrands.some(
        (b) => b.toLowerCase() === product.brand.toLowerCase() || b.toLowerCase() === product.brandSlug
      );
      prefScore = brandMatch ? 100 : 45;
    } else if (req.usages.length > 0) {
      const overlap = req.usages.filter((u) =>
        product.bestFor.some((bf) => bf.toLowerCase().includes(u.toLowerCase()))
      ).length;
      prefScore = Math.min(100, 65 + overlap * 15);
    }

    const weightedTotal = Math.round(
      budgetScore * norm.budget +
        perfScore * norm.performance +
        specsScore * norm.specifications +
        availabilityScore * norm.availability +
        priceToPerfScore * norm.priceToPerformance +
        prefScore * norm.userPreferences
    );

    const reasons: string[] = [];
    if (req.maxBudgetInr !== null) {
      const savings = req.maxBudgetInr - bestListing.priceInr;
      reasons.push(
        savings > 0
          ? `Fits strictly within your ₹${req.maxBudgetInr.toLocaleString('en-IN')} ceiling (saves ₹${savings.toLocaleString('en-IN')} on ${bestListing.retailerName} reference pricing).`
          : `Hits your ₹${req.maxBudgetInr.toLocaleString('en-IN')} maximum budget cap.`
      );
    }
    if (req.gamesOrApps.length > 0) {
      reasons.push(
        `Configured for ${req.gamesOrApps.slice(0, 3).join(', ')} with ${product.specifications.gpu || product.specifications.cpu || product.variantLabel}.`
      );
    }
    if (product.specifications.ramGb) {
      reasons.push(
        `${product.specifications.ramGb}GB ${product.specifications.ramType || 'RAM'} and ${product.specifications.storageGb ? `${product.specifications.storageGb}GB storage` : 'fast architecture'} handle multi-tab and IDE workloads.`
      );
    }

    const performanceSuitability =
      perfScore >= 88
        ? 'High Headroom — Excellent for demanding workloads and smooth high-FPS play'
        : perfScore >= 76
          ? 'Strong Match — Smooth 1080p esports, coding, and college editing performance'
          : 'Everyday Ready — Balanced for study, productivity, and light gaming';

    scored.push({
      product,
      lowestAvailablePriceInr: bestListing.priceInr,
      bestListing,
      suitabilityScore: weightedTotal,
      scoreBreakdown: {
        budget: budgetScore,
        performance: perfScore,
        specifications: specsScore,
        availability: availabilityScore,
        priceToPerformance: priceToPerfScore,
        userPreferences: prefScore,
      },
      performanceSuitability,
      reasons,
      pros: product.pros,
      cons: product.cons,
      upgradeOptions: product.upgradeOptions,
    });
  }

  scored.sort((a, b) => b.suitabilityScore - a.suitabilityScore);

  return {
    totalCandidatesEvaluated: catalog.length,
    filteredOutByHardConstraints: filteredOut,
    items: scored.slice(0, 6),
  };
}

/**
 * Full Hybrid AI + Rule-Based Recommendation Pipeline.
 * 1. Parses natural language using Gemini (`gemini-4-hydrogen`) when requested & key configured.
 * 2. Applies deterministic hard-constraint filtering & configurable scoring over real catalog records.
 * 3. Generates grounded per-product explanations using ONLY verified catalog specs & prices.
 */
export async function generateRecommendations(
  catalog: ProductRecord[],
  input: RecommendationInput,
  weights: ScoringWeights
): Promise<RecommendationResponse> {
  let requirements = parseStructuredRequirements(input);
  let aiStatus: RecommendationResponse['aiStatus'] = 'STRUCTURED_RULE_ENGINE';
  let aiNotice: string | undefined;

  const hasNaturalLanguage = Boolean(input.query && input.query.trim().length > 3);
  const ai = input.useAi !== false && hasNaturalLanguage ? getGeminiClient() : null;

  if (input.useAi !== false && hasNaturalLanguage && !ai) {
    aiStatus = 'AI_UNAVAILABLE';
    aiNotice =
      'Gemini AI key is not active on the server; recommendations were computed using ZanFest deterministic constraint parsing and scoring.';
  }

  if (ai && hasNaturalLanguage) {
    try {
      const extractResp = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Extract structured Indian tech shopping requirements from this user prompt: "${input.query}".
Available category slugs: gaming-laptops, student-laptops, business-laptops, creator-laptops, desktop-computers, intel-processors, amd-processors, nvidia-graphics-cards, amd-graphics-cards, motherboards, ddr4-ram, ddr5-ram, nvme-ssds, sata-ssds, hdd, power-supplies, cabinets, cpu-coolers, smartphones, tablets, gaming-monitors, keyboards, gaming-mice, headphones, speakers, networking.
Return null for fields not stated. Never invent a budget if none is mentioned.`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                maxBudgetInr: { type: Type.INTEGER, nullable: true },
                categorySlug: { type: Type.STRING, nullable: true },
                usages: { type: Type.ARRAY, items: { type: Type.STRING } },
                gamesOrApps: { type: Type.ARRAY, items: { type: Type.STRING } },
                preferredBrands: { type: Type.ARRAY, items: { type: Type.STRING } },
                performancePriority: { type: Type.STRING },
                minRamGb: { type: Type.INTEGER, nullable: true },
              },
            },
          },
        }),
        5500,
        'Gemini requirement extraction'
      );

      const parsedJson = JSON.parse((extractResp.text ?? '{}').trim());
      requirements = {
        ...requirements,
        maxBudgetInr: input.budgetInr ?? parsedJson.maxBudgetInr ?? requirements.maxBudgetInr,
        categorySlug: input.categorySlug ?? parsedJson.categorySlug ?? requirements.categorySlug,
        usages:
          Array.isArray(parsedJson.usages) && parsedJson.usages.length > 0
            ? Array.from(new Set([...requirements.usages, ...parsedJson.usages]))
            : requirements.usages,
        gamesOrApps:
          Array.isArray(parsedJson.gamesOrApps) && parsedJson.gamesOrApps.length > 0
            ? Array.from(new Set([...requirements.gamesOrApps, ...parsedJson.gamesOrApps]))
            : requirements.gamesOrApps,
        preferredBrands:
          Array.isArray(parsedJson.preferredBrands) && parsedJson.preferredBrands.length > 0
            ? Array.from(new Set([...requirements.preferredBrands, ...parsedJson.preferredBrands]))
            : requirements.preferredBrands,
        minRamGb: input.minRamGb ?? parsedJson.minRamGb ?? requirements.minRamGb,
      };
      aiStatus = 'GEMINI_VERIFIED';
    } catch (error) {
      aiStatus = 'AI_UNAVAILABLE';
      const rawMsg = error instanceof Error ? error.message : '';
      const friendlyReason =
        rawMsg.includes('503') || rawMsg.toLowerCase().includes('high demand') || rawMsg.includes('UNAVAILABLE')
          ? 'Gemini AI is temporarily experiencing high demand'
          : rawMsg.toLowerCase().includes('timed out')
            ? 'Gemini AI took too long to respond'
            : 'Gemini AI natural-language parsing is temporarily unavailable';
      aiNotice = `${friendlyReason}. Displayed results were ranked using ZanFest deterministic constraint matching and scoring.`;
    }
  }

  // Deterministic hard-constraint filter and weighted ranking
  const ranked = rankCatalogProducts(catalog, requirements, weights);

  // Grounded AI explanation pass using ONLY verified catalog product data
  if (ai && aiStatus === 'GEMINI_VERIFIED' && ranked.items.length > 0) {
    try {
      const groundedFacts = ranked.items.slice(0, 4).map((item) => ({
        id: item.product.id,
        title: item.product.title,
        priceInr: item.lowestAvailablePriceInr,
        retailer: item.bestListing.retailerName,
        availability: item.bestListing.availability,
        specs: item.product.specifications,
      }));

      const explainResp = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `User request: "${input.query}".
Write a crisp 2-sentence engineering explanation for EACH product strictly referencing ONLY the provided specifications and prices. Never invent prices, stock, or URLs.
Products: ${JSON.stringify(groundedFacts)}`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
              },
            },
          },
        }),
        5500,
        'Gemini explanation synthesis'
      );

      const explanations = JSON.parse((explainResp.text ?? '[]').trim()) as Array<{
        id: string;
        explanation: string;
      }>;
      const map = new Map(explanations.map((e) => [e.id, e.explanation]));
      for (const item of ranked.items) {
        const exp = map.get(item.product.id);
        if (exp) item.aiExplanation = exp;
      }
    } catch {
      // Keep deterministic reasons intact; never fabricate AI output
    }
  }

  return {
    requirements,
    weightsUsed: weights,
    aiStatus,
    aiNotice,
    totalCandidatesEvaluated: ranked.totalCandidatesEvaluated,
    filteredOutByHardConstraints: ranked.filteredOutByHardConstraints,
    recommendations: ranked.items,
  };
}
