import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  GitCompareArrows,
  Laptop,
  Monitor,
  Search,
  SlidersHorizontal,
  Smartphone,
  Wrench,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ProductCard } from '../components/ProductCard';
import type { ProductWithPrice } from '../context/AppContext';

const BUDGET_SHORTCUTS = [
  { label: 'Under ₹20,000', maxPrice: 20000 },
  { label: 'Under ₹30,000', maxPrice: 30000 },
  { label: 'Under ₹40,000', maxPrice: 40000 },
  { label: 'Under ₹50,000', maxPrice: 50000 },
  { label: 'Under ₹60,000', maxPrice: 60000 },
  { label: 'Under ₹80,000', maxPrice: 80000 },
  { label: 'Under ₹1,00,000', maxPrice: 100000 },
  { label: 'Above ₹1,00,000', minPrice: 100000 },
];

const POPULAR_PC_BUILDS = [
  {
    name: '1080p AM4 Value Esports Rig',
    targetBudget: '₹58,000 – ₹64,000',
    summary: 'Ryzen 5 5600 · Radeon RX 7600 8GB · 16GB DDR4 · 1TB Gen4 NVMe',
    preset: 'am4-esports',
  },
  {
    name: '1440p AM5 Balanced Creator & Gaming Rig',
    targetBudget: '₹1,08,000 – ₹1,18,000',
    summary: 'Ryzen 5 7600 · RTX 4070 SUPER 12GB · 32GB DDR5-6000 · RM750e ATX 3.0',
    preset: 'am5-1440p',
  },
  {
    name: 'Intel 14th Gen Editing & Stream Station',
    targetBudget: '₹86,000 – ₹94,000',
    summary: 'Core i5-14400F · RTX 4060 8GB · 32GB DDR5 · B760M Wi-Fi · NZXT H5 Flow',
    preset: 'intel-creator',
  },
];

const FAQS = [
  {
    q: 'How does the ZanFest AI Tech Recommender prevent hallucinated specs or prices?',
    a: 'ZanFest runs a hybrid pipeline. Natural-language parsing extracts your budget, games, and workflow constraints, while all product filtering, hard budget ceilings, availability verification, and weighted scoring execute deterministically against structured catalog records. The AI never invents prices, stock counts, or product URLs.',
  },
  {
    q: 'Are product prices currently live from Amazon India and Flipkart?',
    a: 'ZanFest includes server-side catalog adapters for Amazon India and Flipkart. Until official catalog API credentials are configured in server environment variables, reference records are transparently labeled so you always know whether pricing is live-synced or reference data. Store buttons always open Amazon India and Flipkart directly without tracking redirects.',
  },
  {
    q: 'Why does ZanFest keep 8GB and 16GB laptop variants separate during price comparison?',
    a: 'Matching an 8GB RAM SKU against a 16GB RAM SKU creates misleading price comparisons. ZanFest normalizes every product by exact model number and variant configuration key, flagging sibling variants clearly without ever merging them.',
  },
  {
    q: 'How does the Custom PC Builder check hardware compatibility?',
    a: 'The backend compatibility engine verifies CPU and motherboard sockets, chipset and DDR4/DDR5 RAM support, GPU physical length against cabinet clearance, CPU cooler socket and height clearance, PSU wattage headroom plus native 12VHPWR power connectors, and M.2/SATA storage ports.',
  },
];

const COMPONENT_SLUGS = [
  'intel-processors',
  'amd-processors',
  'nvidia-graphics-cards',
  'amd-graphics-cards',
  'motherboards',
  'ddr4-ram',
  'ddr5-ram',
  'nvme-ssds',
  'sata-ssds',
  'power-supplies',
];

export function HomePage() {
  const navigate = useNavigate();
  const [smartQuery, setSmartQuery] = useState('');
  const [aiPrompt, setAiPrompt] = useState(
    'I need a gaming laptop under ₹60,000 for college, Valorant, GTA V and programming.'
  );
  const [laptopBudgetTab, setLaptopBudgetTab] = useState<number>(60000);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { data: catalogData, isLoading } = useQuery({
    queryKey: ['home-catalog'],
    queryFn: () => apiFetch<{ products: ProductWithPrice[] }>('/products?limit=100'),
  });

  const allProducts = catalogData?.products ?? [];
  const trendingProducts = allProducts.filter((p) => p.trending).slice(0, 6);
  const latestProducts = allProducts.filter((p) => p.isLatest).slice(0, 3);
  const laptopsByBudget = allProducts
    .filter(
      (p) =>
        p.categoryGroup === 'LAPTOPS' &&
        (laptopBudgetTab === 100001
          ? p.lowestPriceInr >= 100000
          : p.lowestPriceInr <= laptopBudgetTab)
    )
    .slice(0, 3);
  const gamingComponents = allProducts
    .filter((p) => COMPONENT_SLUGS.includes(p.categorySlug))
    .slice(0, 6);

  const handleSmartSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!smartQuery.trim()) {
      navigate('/products');
      return;
    }
    navigate(`/products?q=${encodeURIComponent(smartQuery.trim())}`);
  };

  const handleQuickAiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/recommender?q=${encodeURIComponent(aiPrompt.trim())}`);
  };

  return (
    <div className="space-y-24 pb-16">
      {/* 1. HERO SECTION */}
      <section className="relative border-b border-[#1D1D29] bg-[#07070A]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-sm font-semibold tracking-[0.16em] text-[#A78BFA] uppercase">
                ZanFest India · Discover. Compare. Build. Upgrade.
              </p>

              <h1 className="font-display text-[36px] sm:text-[48px] lg:text-[58px] font-extrabold tracking-tight text-white leading-[1.08] [text-wrap:balance]">
                Find the Right Tech. Make Every Rupee Count.
              </h1>

              <p className="text-[16px] sm:text-[18px] text-[#A8B0C2] leading-relaxed max-w-xl">
                Smart technology recommendations, custom PC builds, and transparent Amazon India &amp; Flipkart price comparisons — all in one place.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/recommender"
                  className="inline-flex items-center gap-2 px-7 py-3.5 text-[16px] font-semibold text-white rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] hover:opacity-95 transition-opacity whitespace-nowrap"
                >
                  Explore AI Recommender
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/pc-builder"
                  className="inline-flex items-center gap-2 px-7 py-3.5 text-[16px] font-semibold text-white bg-[#13131C] hover:bg-[#1C1C29] border border-[#2B2B3E] rounded-xl transition-colors whitespace-nowrap"
                >
                  Build Your PC
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-6 pt-7 border-t border-[#1D1D29]">
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">26</p>
                  <p className="text-[14px] text-[#9CA3AF] mt-1">Tech Categories</p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">12</p>
                  <p className="text-[14px] text-[#9CA3AF] mt-1">Engineering Tools</p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">100%</p>
                  <p className="text-[14px] text-[#9CA3AF] mt-1">Exact-Variant Match</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full rounded-2xl overflow-hidden border border-[#242434] bg-[#0D0D14] min-h-[300px] lg:min-h-[460px]">
                <img
                  src="/src/assets/images/zanfest_hero_visual_1796146356458.jpg"
                  alt="ZanFest precision dark hardware monolith architectural visual"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07070A]/85 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[14px] text-[#A78BFA] font-semibold">Precision Discovery</p>
                    <p className="text-[15px] text-white font-medium mt-1">
                      Hard-constraint budget filtering · Compatibility validation · INR pricing
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SMART SEARCH & BUDGET SHORTCUTS */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-[#101016] border border-[#242434] rounded-2xl p-6 sm:p-9 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-[26px] sm:text-[32px] font-bold text-white leading-tight">
                Smart Search &amp; Budget Shortcuts
              </h2>
              <p className="text-[16px] text-[#9CA3AF] mt-1.5">
                Jump straight to Indian-market hardware by model number, specification, or rupee ceiling.
              </p>
            </div>
            <Link to="/products" className="text-[15px] font-semibold text-[#60A5FA] hover:text-white whitespace-nowrap">
              Browse Full Catalogue →
            </Link>
          </div>

          <form onSubmit={handleSmartSearch} className="flex flex-col sm:flex-row gap-3.5">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-[#9CA3AF] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label="Search technology products"
                value={smartQuery}
                onChange={(e) => setSmartQuery(e.target.value)}
                placeholder="Search e.g. Lenovo LOQ, RTX 4060, Ryzen 5 7600, 144Hz IPS monitor..."
                className="w-full pl-12 pr-4 py-3.5 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white placeholder-[#6B7280] focus:border-[#7C3AED]"
              />
            </div>
            <button
              type="submit"
              className="px-7 py-3.5 text-[15px] font-semibold text-white bg-[#1D1D2C] hover:bg-[#26263A] border border-[#32324A] rounded-xl transition-colors whitespace-nowrap"
            >
              Search Catalogue
            </button>
          </form>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            {BUDGET_SHORTCUTS.map((b) => (
              <button
                key={b.label}
                type="button"
                onClick={() =>
                  navigate(
                    b.maxPrice
                      ? `/products?maxPrice=${b.maxPrice}`
                      : `/products?minPrice=${b.minPrice}`
                  )
                }
                className="px-3 py-2.5 text-[14px] font-medium text-[#D1D5DB] hover:text-white bg-[#0A0A10] hover:bg-[#171724] border border-[#222232] hover:border-[#7C3AED]/60 rounded-xl transition-colors tabular-nums text-center whitespace-nowrap"
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. AI TECH RECOMMENDER SPOTLIGHT */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-[#101016] border border-[#242434] rounded-2xl overflow-hidden">
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center space-y-5">
            <p className="text-sm font-semibold tracking-[0.14em] text-[#60A5FA] uppercase">
              Hybrid AI + Rule Engine
            </p>
            <h2 className="font-display text-[26px] sm:text-[34px] font-bold text-white leading-tight [text-wrap:balance]">
              Describe your workload in plain English. Get ranked, budget-locked picks.
            </h2>
            <p className="text-[16px] text-[#A8B0C2] leading-relaxed">
              ZanFest extracts your budget ceiling, games, and software needs, filters strictly against structured hardware records, and calculates transparent 6-factor suitability scores without ever exceeding your maximum rupee budget.
            </p>

            <form onSubmit={handleQuickAiSubmit} className="space-y-4 pt-1">
              <label htmlFor="home-ai-prompt" className="block text-[14px] font-medium text-[#E5E7EB]">
                Try a real requirement prompt:
              </label>
              <textarea
                id="home-ai-prompt"
                rows={2}
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                className="w-full px-4 py-3.5 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white placeholder-[#6B7280] focus:border-[#7C3AED]"
              />
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-[15px] font-semibold text-white rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] hover:opacity-95 transition-opacity"
                >
                  Run AI Recommendation
                  <ArrowRight className="w-4 h-4" />
                </button>
                <span className="text-[13px] text-[#9CA3AF]">
                  Weights: 25% Budget · 30% Perf · 15% Specs · 15% Stock · 10% Value · 5% Prefs
                </span>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5 min-h-[260px] bg-[#0B0B11] border-t lg:border-t-0 lg:border-l border-[#222232]">
            <img
              src="/src/assets/images/zanfest_ai_engine_visual_1796146357407.jpg"
              alt="Obsidian prism refracting violet and cobalt light representing ZanFest AI analysis"
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 4. BROWSE CATEGORIES */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-[26px] sm:text-[34px] font-bold text-white">Browse Categories</h2>
            <p className="text-[16px] text-[#9CA3AF] mt-1.5">
              Explore structured hardware specifications across 26 categories of laptops, PC components, mobile, and peripherals.
            </p>
          </div>
          <Link to="/products" className="text-[15px] font-semibold text-[#60A5FA] hover:text-white whitespace-nowrap">
            All 26 Categories →
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'Gaming Laptops', slug: 'gaming-laptops', icon: Laptop, sub: 'RTX 2050 – 4060' },
            { label: 'Processors', slug: 'processors', icon: Cpu, sub: 'Intel & AMD Ryzen' },
            { label: 'Graphics Cards', slug: 'graphics-cards', icon: SlidersHorizontal, sub: 'RTX & Radeon RX' },
            { label: 'Smartphones', slug: 'smartphones', icon: Smartphone, sub: 'Android & iPhone' },
            { label: 'Gaming Monitors', slug: 'gaming-monitors', icon: Monitor, sub: '144Hz IPS & QHD' },
            { label: 'Desktop PCs', slug: 'desktop-computers', icon: Wrench, sub: 'Gaming & Office' },
          ].map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.slug}
                to={`/products?category=${cat.slug}`}
                className="group p-6 bg-[#101016] border border-[#242434] hover:border-[#7C3AED]/60 rounded-2xl transition-colors space-y-3.5"
              >
                <Icon className="w-6 h-6 text-[#A78BFA] group-hover:text-white transition-colors" />
                <div>
                  <p className="font-display text-[17px] font-bold text-white">{cat.label}</p>
                  <p className="text-[14px] text-[#9CA3AF] mt-1">{cat.sub}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 5. TRENDING PRODUCTS */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-[26px] sm:text-[34px] font-bold text-white">Trending Products</h2>
            <p className="text-[16px] text-[#9CA3AF] mt-1.5">
              High-value configurations popular among Indian students, developers, creators, and gamers.
            </p>
          </div>
          <Link to="/products?sort=performance" className="text-[15px] font-semibold text-[#60A5FA] hover:text-white">
            View All →
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-[430px] bg-[#101016] border border-[#222230] rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {trendingProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 6. BEST LAPTOPS BY BUDGET */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-[26px] sm:text-[34px] font-bold text-white">Best Laptops by Budget</h2>
            <p className="text-[16px] text-[#9CA3AF] mt-1.5">
              Filter notebooks strictly under your target Indian Rupee ceiling.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#101016] border border-[#222232] rounded-xl">
            {[
              { label: 'Under ₹45k', val: 45000 },
              { label: 'Under ₹60k', val: 60000 },
              { label: 'Under ₹80k', val: 80000 },
              { label: 'Above ₹1L', val: 100001 },
            ].map((tab) => (
              <button
                key={tab.val}
                type="button"
                onClick={() => setLaptopBudgetTab(tab.val)}
                className={`px-4 py-2 text-[14px] font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  laptopBudgetTab === tab.val
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-[#A8B0C2] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {laptopsByBudget.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 7. BEST GAMING COMPONENTS */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-[26px] sm:text-[34px] font-bold text-white">Best Gaming Components</h2>
            <p className="text-[16px] text-[#9CA3AF] mt-1.5">
              Intel &amp; AMD CPUs, RTX &amp; Radeon GPUs, motherboards, DDR5 kits, NVMe drives, and ATX 3.0 PSUs verified for PC Builder compatibility.
            </p>
          </div>
          <Link to="/products?category=components" className="text-[15px] font-semibold text-[#60A5FA] hover:text-white">
            Explore Components →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {gamingComponents.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 8. POPULAR PC BUILDS */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-[26px] sm:text-[34px] font-bold text-white">Popular PC Builds</h2>
            <p className="text-[16px] text-[#9CA3AF] mt-1.5">
              Launch a balanced Indian-market preset straight into the compatibility-checked PC Builder.
            </p>
          </div>
          <Link to="/pc-builder" className="text-[15px] font-semibold text-[#60A5FA] hover:text-white">
            Open Custom PC Builder →
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
          {POPULAR_PC_BUILDS.map((build) => (
            <div
              key={build.preset}
              className="p-7 bg-[#101016] border border-[#242434] rounded-2xl flex flex-col justify-between gap-6"
            >
              <div className="space-y-2.5">
                <p className="text-[14px] font-semibold text-[#A78BFA] tabular-nums">{build.targetBudget}</p>
                <h3 className="font-display text-[21px] font-bold text-white leading-snug">{build.name}</h3>
                <p className="text-[15px] text-[#9CA3AF] leading-relaxed">{build.summary}</p>
              </div>
              <Link
                to={`/pc-builder?preset=${build.preset}`}
                className="inline-flex items-center gap-2 text-[15px] font-semibold text-white hover:text-[#A78BFA] transition-colors"
              >
                Load in PC Builder
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* 9. COMPARE PRICES + 10. LATEST + 11. DIGITAL TOOLS */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
          <div className="p-8 sm:p-9 bg-[#101016] border border-[#242434] rounded-2xl flex flex-col justify-between gap-6">
            <div className="space-y-3.5">
              <GitCompareArrows className="w-7 h-7 text-[#60A5FA]" />
              <h2 className="font-display text-[26px] sm:text-[30px] font-bold text-white">Exact-Model Price Comparison</h2>
              <p className="text-[16px] text-[#A8B0C2] leading-relaxed">
                Compare matching hardware configurations across Amazon India and Flipkart — with stale-timestamp alerts, broken listing detection, direct store links, and strict separation of 8GB vs 16GB RAM SKUs.
              </p>
            </div>
            <Link
              to="/compare"
              className="inline-flex items-center gap-2 px-6 py-3.5 text-[15px] font-semibold text-white bg-[#1B1B28] hover:bg-[#252538] border border-[#2E2E42] rounded-xl w-fit transition-colors"
            >
              Compare Retailer Prices
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="p-8 sm:p-9 bg-[#101016] border border-[#242434] rounded-2xl flex flex-col justify-between gap-6">
            <div className="space-y-3.5">
              <Wrench className="w-7 h-7 text-[#A78BFA]" />
              <h2 className="font-display text-[26px] sm:text-[30px] font-bold text-white">12 Engineering &amp; Buying Tools</h2>
              <p className="text-[16px] text-[#A8B0C2] leading-relaxed">
                Run our FPS Estimator, Bottleneck Estimator, PSU Calculator, Storage &amp; RAM Planners, Monitor PPI Calculator, CPU/GPU Benchmarks, Game Requirements Checker, Upgrade Planner, and Price Drop Tracker.
              </p>
            </div>
            <Link
              to="/tools"
              className="inline-flex items-center gap-2 px-6 py-3.5 text-[15px] font-semibold text-white bg-[#1B1B28] hover:bg-[#252538] border border-[#2E2E42] rounded-xl w-fit transition-colors"
            >
              Launch Digital Tools
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* 10. LATEST TECHNOLOGY PRODUCTS */}
        <div className="space-y-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-[26px] sm:text-[34px] font-bold text-white">Latest Technology Products</h2>
              <p className="text-[16px] text-[#9CA3AF] mt-1.5">
                Recently catalogued releases across creator OLED laptops, RTX 40-series gaming systems, AM5 components, and flagship smartphones.
              </p>
            </div>
            <Link to="/products?latest=true" className="text-[15px] font-semibold text-[#60A5FA] hover:text-white">
              View Latest →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {latestProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 12. WHY CHOOSE ZANFEST */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-[#101016] border border-[#242434] rounded-2xl overflow-hidden">
          <div className="lg:col-span-5 min-h-[260px]">
            <img
              src="/src/assets/images/zanfest_editorial_craft_1796146359746.jpg"
              alt="Precision brushed gunmetal hardware detail representing ZanFest engineering standards"
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-8 sm:p-11 space-y-6 flex flex-col justify-center">
            <h2 className="font-display text-[26px] sm:text-[34px] font-bold text-white">Why Choose ZanFest?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-7">
              <div className="space-y-2">
                <h3 className="font-display text-[18px] font-bold text-white">01. Hard Budget Discipline</h3>
                <p className="text-[15px] text-[#9CA3AF] leading-relaxed">
                  Scoring weights never override your maximum Indian Rupee cap or hardware compatibility rules.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-[18px] font-bold text-white">02. Direct Store Links</h3>
                <p className="text-[15px] text-[#9CA3AF] leading-relaxed">
                  Product links open Amazon India and Flipkart directly without tracking redirects, and unavailable items are clearly marked.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-[18px] font-bold text-white">03. Variant-Safe Comparisons</h3>
                <p className="text-[15px] text-[#9CA3AF] leading-relaxed">
                  Exact model numbers and RAM/storage configurations prevent deceptive cross-variant price comparisons.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-[18px] font-bold text-white">04. Measured vs Estimated Clarity</h3>
                <p className="text-[15px] text-[#9CA3AF] leading-relaxed">
                  Every digital tool explicitly distinguishes benchmark reference data from algorithmic estimates.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 13. FREQUENTLY ASKED QUESTIONS */}
      <section className="max-w-[980px] mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        <div className="text-center space-y-2.5">
          <h2 className="font-display text-[26px] sm:text-[34px] font-bold text-white">Frequently Asked Questions</h2>
          <p className="text-[16px] text-[#9CA3AF]">
            How ZanFest handles recommendations, pricing transparency, direct retailer links, and PC compatibility.
          </p>
        </div>

        <div className="divide-y divide-[#1E1E2B] border-y border-[#1E1E2B]">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="py-5">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 text-left py-1 text-[16px] sm:text-[18px] font-semibold text-white hover:text-[#A78BFA] transition-colors"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 text-[#9CA3AF] transition-transform ${
                      isOpen ? 'rotate-180 text-white' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pt-3.5 pr-8 text-[15px] sm:text-[16px] text-[#A8B0C2] leading-relaxed">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
