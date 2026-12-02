import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Bookmark, Check, GitCompareArrows, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { apiFetch, formatInr } from '../lib/api';
import { useApp } from '../context/AppContext';
import { ProductVisual } from '../components/ProductVisual';
import type { RecommendationResponse } from '../../shared/types';

const EXAMPLE_PROMPTS = [
  'I need a gaming laptop under ₹60,000 for college, Valorant, GTA V and programming.',
  'Best smartphone under ₹45,000 for mobile gaming and fast charging.',
  'Graphics card under ₹30,000 for 1080p gaming and Blender.',
  'Desktop speakers under ₹5,000 for music and gaming desk setup.',
];

const CATEGORY_OPTIONS = [
  { value: '', label: 'Auto-detect from prompt' },
  { value: 'gaming-laptops', label: 'Laptops — Gaming Laptops' },
  { value: 'student-laptops', label: 'Laptops — Student Laptops' },
  { value: 'business-laptops', label: 'Laptops — Business Laptops' },
  { value: 'creator-laptops', label: 'Laptops — Creator Laptops' },
  { value: 'desktop-computers', label: 'Computers — Desktop PCs' },
  { value: 'intel-processors', label: 'PC Components — Intel Processors' },
  { value: 'amd-processors', label: 'PC Components — AMD Processors' },
  { value: 'nvidia-graphics-cards', label: 'PC Components — NVIDIA Graphics Cards' },
  { value: 'amd-graphics-cards', label: 'PC Components — AMD Graphics Cards' },
  { value: 'motherboards', label: 'PC Components — Motherboards' },
  { value: 'ddr4-ram', label: 'PC Components — DDR4 RAM' },
  { value: 'ddr5-ram', label: 'PC Components — DDR5 RAM' },
  { value: 'nvme-ssds', label: 'PC Components — NVMe SSDs' },
  { value: 'sata-ssds', label: 'PC Components — SATA SSDs' },
  { value: 'hdd', label: 'PC Components — Hard Drives (HDD)' },
  { value: 'power-supplies', label: 'PC Components — Power Supplies (PSU)' },
  { value: 'cabinets', label: 'PC Components — PC Cabinets' },
  { value: 'cpu-coolers', label: 'PC Components — CPU Coolers' },
  { value: 'smartphones', label: 'Mobile — Smartphones' },
  { value: 'tablets', label: 'Mobile — Tablets' },
  { value: 'gaming-monitors', label: 'Accessories — Gaming Monitors' },
  { value: 'keyboards', label: 'Accessories — Keyboards' },
  { value: 'gaming-mice', label: 'Accessories — Gaming Mice' },
  { value: 'headphones', label: 'Accessories — Headphones' },
  { value: 'speakers', label: 'Accessories — Speakers' },
  { value: 'networking', label: 'Accessories — Networking & Wi-Fi' },
];

const COMPONENT_SLUGS = new Set([
  'intel-processors',
  'amd-processors',
  'nvidia-graphics-cards',
  'amd-graphics-cards',
  'motherboards',
  'ddr4-ram',
  'ddr5-ram',
  'nvme-ssds',
  'sata-ssds',
  'hdd',
  'power-supplies',
  'cabinets',
  'cpu-coolers',
]);

const PURPOSE_BY_CATEGORY: Record<string, string[]> = {
  laptop: ['Gaming', 'College', 'Programming', 'Video Editing', '3D Rendering', 'Office & Business'],
  mobile: ['Mobile Gaming', 'Photography & Video', 'Battery Endurance', 'Clean Android'],
  component: ['1080p Gaming', '1440p Gaming', 'Video Editing', 'Streaming', 'Compact Builds'],
  default: ['Gaming', 'College', 'Programming', 'Video Editing', 'Office & Business', 'Creative Design'],
};

export function RecommenderPage() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const { savedIds, toggleSaveProduct, compareIds, toggleCompareProduct } = useApp();

  const [query, setQuery] = useState(
    initialQuery || 'I need a gaming laptop under ₹60,000 for college, Valorant, GTA V and programming.'
  );
  const [budgetInr, setBudgetInr] = useState<string>('');
  const [categorySlug, setCategorySlug] = useState<string>('');
  const [selectedPurposes, setSelectedPurposes] = useState<string[]>([]);
  const [preferredBrands, setPreferredBrands] = useState<string>('');
  const [performancePriority, setPerformancePriority] = useState<
    'balanced' | 'gaming' | 'productivity' | 'portability' | 'value'
  >('balanced');
  const [gamesOrApps, setGamesOrApps] = useState<string>('');
  const [minRamGb, setMinRamGb] = useState<string>('');
  const [otherRequirements, setOtherRequirements] = useState<string>('');
  const [showAdvanced, setShowAdvanced] = useState<boolean>(true);

  const [result, setResult] = useState<RecommendationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const purposeOptions = categorySlug.includes('laptop')
    ? PURPOSE_BY_CATEGORY.laptop
    : categorySlug === 'smartphones' || categorySlug === 'tablets'
      ? PURPOSE_BY_CATEGORY.mobile
      : COMPONENT_SLUGS.has(categorySlug)
        ? PURPOSE_BY_CATEGORY.component
        : PURPOSE_BY_CATEGORY.default;

  const runRecommender = async (overrideQuery?: string, overrideBudget?: number | null) => {
    const activeQuery = overrideQuery ?? query;
    const activeBudget =
      overrideBudget !== undefined
        ? overrideBudget
        : budgetInr.trim()
          ? Number(budgetInr)
          : null;

    if (!activeQuery.trim() && !activeBudget && !categorySlug) {
      setError('Please describe your requirements or select a budget/category.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<RecommendationResponse>('/recommendations', {
        method: 'POST',
        body: JSON.stringify({
          query: activeQuery,
          budgetInr: activeBudget && !Number.isNaN(activeBudget) ? activeBudget : null,
          categorySlug: categorySlug || null,
          purpose: selectedPurposes,
          preferredBrands: preferredBrands
            .split(',')
            .map((b) => b.trim())
            .filter(Boolean),
          performancePriority,
          gamesOrApps: gamesOrApps
            .split(',')
            .map((g) => g.trim())
            .filter(Boolean),
          minRamGb: minRamGb ? Number(minRamGb) : null,
          otherRequirements,
          useAi: true,
        }),
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate recommendations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      void runRecommender(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const togglePurpose = (p: string) => {
    setSelectedPurposes((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  const resetFilters = () => {
    setQuery('');
    setBudgetInr('');
    setCategorySlug('');
    setSelectedPurposes([]);
    setPreferredBrands('');
    setPerformancePriority('balanced');
    setGamesOrApps('');
    setMinRamGb('');
    setOtherRequirements('');
    setResult(null);
    setError(null);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="space-y-4 max-w-3xl">
        <p className="text-[13px] font-semibold tracking-[0.18em] text-[#A78BFA]">
          ZANFEST AI TECH RECOMMENDER
        </p>
        <h1 className="font-display text-[32px] sm:text-[44px] font-extrabold text-white leading-[1.12] [text-wrap:balance]">
          Intelligent Technology Recommendations — Locked to Your Budget.
        </h1>
        <p className="text-base sm:text-[17px] text-[#9CA3AF] leading-relaxed">
          Describe what you need in natural language or tune structured hardware preferences across
          all 26 categories. Hard constraints like maximum budget and stock availability are
          strictly enforced before ranking.
        </p>
      </div>

      {/* Input Panel */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runRecommender();
        }}
        className="bg-[#101016] border border-[#242434] rounded-2xl p-6 sm:p-9 space-y-7"
      >
        <div className="space-y-3">
          <label htmlFor="nl-query" className="block text-base font-semibold text-white">
            Describe your tech requirement naturally
          </label>
          <textarea
            id="nl-query"
            rows={3}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Example: "I need a gaming laptop under ₹60,000 for college, Valorant, GTA V and programming."'
            className="w-full px-4 py-3.5 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white placeholder-[#6B7280] focus:border-[#7C3AED] focus:outline-none"
          />
          <div className="flex flex-wrap gap-2.5 pt-1">
            {EXAMPLE_PROMPTS.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => {
                  setQuery(example);
                  setBudgetInr('');
                  setCategorySlug('');
                }}
                className="text-[13px] text-[#CBD5E1] hover:text-white bg-[#0A0A10] border border-[#222232] hover:border-[#7C3AED]/60 rounded-xl px-3.5 py-2 text-left transition-colors cursor-pointer"
              >
                {example}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#1E1E2B]">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#D1D5DB] hover:text-white cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#A78BFA]" />
            {showAdvanced ? 'Hide optional structured preferences' : 'Refine with optional structured preferences'}
          </button>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-sm text-[#9CA3AF] hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>

        {showAdvanced && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 pt-1">
            <div className="space-y-2">
              <label htmlFor="rec-budget" className="block text-sm font-medium text-[#D1D5DB]">
                Max Budget (INR ₹)
              </label>
              <input
                id="rec-budget"
                type="number"
                min={1000}
                max={5000000}
                step={1000}
                value={budgetInr}
                onChange={(e) => setBudgetInr(e.target.value)}
                placeholder="e.g. 60000"
                className="w-full px-4 py-3 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white tabular-nums focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="rec-category" className="block text-sm font-medium text-[#D1D5DB]">
                Product Category
              </label>
              <select
                id="rec-category"
                value={categorySlug}
                onChange={(e) => {
                  setCategorySlug(e.target.value);
                  setSelectedPurposes([]);
                }}
                className="w-full px-4 py-3 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white focus:border-[#7C3AED] focus:outline-none"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label htmlFor="rec-priority" className="block text-sm font-medium text-[#D1D5DB]">
                Performance Priority
              </label>
              <select
                id="rec-priority"
                value={performancePriority}
                onChange={(e) =>
                  setPerformancePriority(
                    e.target.value as 'balanced' | 'gaming' | 'productivity' | 'portability' | 'value'
                  )
                }
                className="w-full px-4 py-3 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white focus:border-[#7C3AED] focus:outline-none"
              >
                <option value="balanced">Balanced</option>
                <option value="gaming">Gaming &amp; FPS</option>
                <option value="productivity">Coding &amp; Video Editing</option>
                <option value="portability">Battery &amp; Portability</option>
                <option value="value">Maximum Value per Rupee</option>
              </select>
            </div>

            <div className="space-y-2">
              <label htmlFor="rec-ram" className="block text-sm font-medium text-[#D1D5DB]">
                Minimum RAM
              </label>
              <select
                id="rec-ram"
                value={minRamGb}
                onChange={(e) => setMinRamGb(e.target.value)}
                className="w-full px-4 py-3 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white focus:border-[#7C3AED] focus:outline-none"
              >
                <option value="">Any RAM</option>
                <option value="8">8 GB+</option>
                <option value="16">16 GB+</option>
                <option value="32">32 GB+</option>
              </select>
            </div>

            <div className="space-y-2 md:col-span-2">
              <label htmlFor="rec-brands" className="block text-sm font-medium text-[#D1D5DB]">
                Preferred Brands (comma-separated)
              </label>
              <input
                id="rec-brands"
                type="text"
                value={preferredBrands}
                onChange={(e) => setPreferredBrands(e.target.value)}
                placeholder="e.g. Lenovo, ASUS, Acer, Apple, AMD"
                className="w-full px-4 py-3 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label htmlFor="rec-apps" className="block text-sm font-medium text-[#D1D5DB]">
                Games or Applications (comma-separated)
              </label>
              <input
                id="rec-apps"
                type="text"
                value={gamesOrApps}
                onChange={(e) => setGamesOrApps(e.target.value)}
                placeholder="e.g. Valorant, GTA V, Premiere Pro, VS Code, Blender"
                className="w-full px-4 py-3 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white focus:border-[#7C3AED] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2 lg:col-span-4 space-y-2.5">
              <span className="block text-sm font-medium text-[#D1D5DB]">
                Intended Purpose (click to toggle)
              </span>
              <div className="flex flex-wrap gap-2.5">
                {purposeOptions.map((purpose) => {
                  const active = selectedPurposes.includes(purpose);
                  return (
                    <button
                      key={purpose}
                      type="button"
                      onClick={() => togglePurpose(purpose)}
                      aria-pressed={active}
                      className={`px-4 py-2 text-sm font-semibold rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                          : 'bg-[#07070A] border-[#262635] text-[#CBD5E1] hover:text-white'
                      }`}
                    >
                      {purpose}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="text-sm text-rose-300 bg-rose-950/40 border border-rose-900 rounded-xl px-4 py-3">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-7 py-3.5 text-[15px] font-semibold text-white rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] hover:opacity-95 transition-opacity disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Analyzing Hardware & Constraints...' : 'Find Best Recommendations'}
            <ArrowRight className="w-4 h-4" />
          </button>
          <p className="text-sm text-[#9CA3AF]">
            Scoring weights never override your maximum budget cap.
          </p>
        </div>
      </form>

      {/* Results Area */}
      {loading && (
        <div className="space-y-5">
          <div className="h-28 bg-[#101016] border border-[#222230] rounded-2xl animate-pulse" />
          <div className="h-72 bg-[#101016] border border-[#222230] rounded-2xl animate-pulse" />
        </div>
      )}

      {result && !loading && (
        <div className="space-y-8">
          {/* Parsed Requirements Summary Bar */}
          <div className="bg-[#101016] border border-[#242434] rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                  Structured Constraints Extracted
                </h2>
                <p className="text-sm text-[#9CA3AF] mt-1">
                  Evaluated {result.totalCandidatesEvaluated} catalogue products · Filtered out{' '}
                  {result.filteredOutByHardConstraints} by hard constraints · Engine:{' '}
                  <span className="text-white font-semibold">
                    {result.aiStatus === 'GEMINI_VERIFIED'
                      ? 'Gemini AI + Rule Engine'
                      : result.aiStatus === 'STRUCTURED_RULE_ENGINE'
                        ? 'ZanFest Rule Engine'
                        : 'Deterministic Rule Engine'}
                  </span>
                </p>
              </div>
              {/* Quick Budget Modifiers */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-[#9CA3AF]">Adjust budget:</span>
                {[45000, 60000, 80000, 120000].map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => {
                      setBudgetInr(String(cap));
                      void runRecommender(query, cap);
                    }}
                    className={`px-3.5 py-2 text-sm font-semibold rounded-xl border tabular-nums transition-colors cursor-pointer ${
                      result.requirements.maxBudgetInr === cap
                        ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                        : 'bg-[#07070A] border-[#262635] text-[#D1D5DB] hover:text-white'
                    }`}
                  >
                    ≤ {formatInr(cap)}
                  </button>
                ))}
              </div>
            </div>

            {result.aiNotice && (
              <p className="text-sm text-amber-300 bg-amber-950/30 border border-amber-900/60 rounded-xl px-4 py-3">
                {result.aiNotice}
              </p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-4 border-t border-[#1E1E2B]">
              <div>
                <span className="text-[13px] text-[#9CA3AF] block">Maximum Budget</span>
                <span className="text-white font-bold tabular-nums text-base">
                  {result.requirements.maxBudgetInr
                    ? formatInr(result.requirements.maxBudgetInr)
                    : 'No cap set'}
                </span>
              </div>
              <div>
                <span className="text-[13px] text-[#9CA3AF] block">Target Category</span>
                <span className="text-white font-semibold text-base">
                  {result.requirements.categorySlug || result.requirements.categoryGroup || 'All Categories'}
                </span>
              </div>
              <div>
                <span className="text-[13px] text-[#9CA3AF] block">Priority</span>
                <span className="text-white font-semibold capitalize text-base">
                  {result.requirements.performancePriority}
                </span>
              </div>
              <div>
                <span className="text-[13px] text-[#9CA3AF] block">Workloads / Games</span>
                <span className="text-white font-semibold text-base">
                  {[...result.requirements.usages, ...result.requirements.gamesOrApps].join(', ') || 'General Use'}
                </span>
              </div>
            </div>
          </div>

          {/* Empty State */}
          {result.recommendations.length === 0 ? (
            <div className="bg-[#101016] border border-[#242434] rounded-2xl p-12 text-center space-y-4">
              <h3 className="font-display text-2xl font-bold text-white">
                No exact products matched all hard constraints
              </h3>
              <p className="text-base text-[#9CA3AF] max-w-lg mx-auto leading-relaxed">
                Because ZanFest never overrides your maximum budget ceiling, try raising the INR cap
                slightly or broadening the category filter above.
              </p>
            </div>
          ) : (
            <div className="space-y-7">
              {result.recommendations.map((rec, index) => {
                const isSaved = savedIds.includes(rec.product.id);
                const isCompared = compareIds.includes(rec.product.id);
                return (
                  <article
                    key={rec.product.id}
                    className="bg-[#101016] border border-[#242434] rounded-2xl overflow-hidden"
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-12">
                      <div className="lg:col-span-4 bg-[#0B0B11] flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#1F1F2E]">
                        <div className="aspect-[16/10] w-full">
                          <ProductVisual product={rec.product} className="w-full h-full" />
                        </div>
                        <div className="p-6 space-y-4">
                          <div className="flex items-baseline justify-between">
                            <span className="text-sm text-[#9CA3AF]">
                              Rank #{index + 1} · Match Score
                            </span>
                            <span className="font-display text-2xl font-extrabold text-[#A78BFA] tabular-nums">
                              {rec.suitabilityScore}/100
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13px] text-[#9CA3AF] tabular-nums">
                            <div className="flex justify-between">
                              <span>Budget ({result.weightsUsed.budget}%)</span>
                              <span className="text-white font-semibold">{rec.scoreBreakdown.budget}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Perf ({result.weightsUsed.performance}%)</span>
                              <span className="text-white font-semibold">{rec.scoreBreakdown.performance}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Specs ({result.weightsUsed.specifications}%)</span>
                              <span className="text-white font-semibold">{rec.scoreBreakdown.specifications}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Stock ({result.weightsUsed.availability}%)</span>
                              <span className="text-white font-semibold">{rec.scoreBreakdown.availability}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Value ({result.weightsUsed.priceToPerformance}%)</span>
                              <span className="text-white font-semibold">{rec.scoreBreakdown.priceToPerformance}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Prefs ({result.weightsUsed.userPreferences}%)</span>
                              <span className="text-white font-semibold">{rec.scoreBreakdown.userPreferences}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-8 p-6 sm:p-8 space-y-6">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="space-y-1.5">
                            <p className="text-[13px] text-[#9CA3AF]">
                              {rec.product.brand} · {rec.product.modelNumber} · {rec.product.variantLabel}
                            </p>
                            <Link
                              to={`/products/${rec.product.id}`}
                              className="font-display text-[20px] sm:text-[23px] font-bold text-white hover:text-[#A78BFA] transition-colors block leading-snug"
                            >
                              {rec.product.title}
                            </Link>
                          </div>
                          <div className="sm:text-right shrink-0">
                            <p className="font-display text-2xl sm:text-[26px] font-extrabold text-white tabular-nums">
                              {formatInr(rec.lowestAvailablePriceInr)}
                            </p>
                            <p className="text-sm text-emerald-400">
                              {rec.bestListing.retailerName} · {rec.bestListing.availability.replaceAll('_', ' ')}
                            </p>
                            <p className="text-[13px] text-[#9CA3AF]">Reference Price</p>
                          </div>
                        </div>

                        <p className="text-sm font-semibold text-[#60A5FA]">
                          {rec.performanceSuitability}
                        </p>

                        {rec.aiExplanation && (
                          <div className="p-5 bg-[#0A0A12] border border-[#242438] rounded-xl text-[15px] text-[#E5E7EB] leading-relaxed">
                            <span className="block text-[13px] font-semibold text-[#A78BFA] mb-1.5">
                              Grounded Analysis
                            </span>
                            {rec.aiExplanation}
                          </div>
                        )}

                        <div className="space-y-2">
                          <h3 className="text-sm font-semibold text-white">Why ZanFest Recommends This</h3>
                          <ul className="space-y-1.5 text-[15px] text-[#D1D5DB]">
                            {rec.reasons.map((r) => (
                              <li key={r} className="flex items-start gap-2.5">
                                <Check className="w-4 h-4 text-[#A78BFA] shrink-0 mt-1" />
                                <span>{r}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-[#1E1E2B] text-sm">
                          <div className="space-y-1.5">
                            <h4 className="font-semibold text-emerald-400">Advantages</h4>
                            <ul className="space-y-1 text-[#CBD5E1]">
                              {rec.pros.map((p) => (
                                <li key={p}>• {p}</li>
                              ))}
                            </ul>
                          </div>
                          <div className="space-y-1.5">
                            <h4 className="font-semibold text-amber-400">Trade-offs</h4>
                            <ul className="space-y-1 text-[#CBD5E1]">
                              {rec.cons.map((c) => (
                                <li key={c}>• {c}</li>
                              ))}
                            </ul>
                          </div>
                          <div className="space-y-1.5">
                            <h4 className="font-semibold text-[#60A5FA]">Upgrade Options</h4>
                            <ul className="space-y-1 text-[#CBD5E1]">
                              {rec.upgradeOptions.map((u) => (
                                <li key={u}>• {u}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#1E1E2B]">
                          <Link
                            to={`/products/${rec.product.id}`}
                            className="px-5 py-3 text-[15px] font-semibold text-white rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] hover:opacity-95"
                          >
                            Inspect Full Specs &amp; Retailers
                          </Link>
                          <Link
                            to={`/compare?productId=${rec.product.id}`}
                            className="inline-flex items-center gap-2 px-5 py-3 text-[15px] font-semibold text-white bg-[#171724] hover:bg-[#212132] border border-[#2B2B3F] rounded-xl"
                          >
                            <GitCompareArrows className="w-4 h-4" />
                            Compare Retailer Prices
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              void toggleSaveProduct({
                                ...rec.product,
                                lowestPriceInr: rec.lowestAvailablePriceInr,
                              })
                            }
                            className={`inline-flex items-center gap-2 px-4 py-3 text-[15px] font-semibold rounded-xl border cursor-pointer ${
                              isSaved
                                ? 'bg-[#3B82F6]/20 border-[#3B82F6] text-[#93C5FD]'
                                : 'bg-[#12121B] border-[#262635] text-[#D1D5DB] hover:text-white'
                            }`}
                          >
                            <Bookmark className="w-4 h-4" />
                            {isSaved ? 'Saved' : 'Save'}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCompareProduct(rec.product.id)}
                            className={`px-4 py-3 text-[15px] font-semibold rounded-xl border cursor-pointer ${
                              isCompared
                                ? 'bg-[#7C3AED]/20 border-[#7C3AED] text-[#C4B5FD]'
                                : 'bg-[#12121B] border-[#262635] text-[#D1D5DB] hover:text-white'
                            }`}
                          >
                            {isCompared ? 'In Compare Tray' : 'Add to Compare'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
