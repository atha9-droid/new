import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  RefreshCw,
  Save,
  Trash2,
  XCircle,
  Zap,
} from 'lucide-react';
import { apiFetch, formatInr } from '../lib/api';
import type { ProductWithPrice } from '../context/AppContext';
import type { PCBuildSlot, PCCompatibilityReport, SavedPCBuild } from '../../shared/types';

const SLOTS: Array<{ slot: PCBuildSlot; label: string; categorySlugs: string[]; required?: boolean }> = [
  { slot: 'cpu', label: 'Processor (CPU)', categorySlugs: ['intel-processors', 'amd-processors'], required: true },
  { slot: 'motherboard', label: 'Motherboard', categorySlugs: ['motherboards'], required: true },
  { slot: 'gpu', label: 'Graphics Card (GPU)', categorySlugs: ['nvidia-graphics-cards', 'amd-graphics-cards'] },
  { slot: 'ram', label: 'Memory (RAM)', categorySlugs: ['ddr4-ram', 'ddr5-ram'], required: true },
  { slot: 'ssd', label: 'SSD Storage', categorySlugs: ['nvme-ssds', 'sata-ssds'], required: true },
  { slot: 'hdd', label: 'Hard Drive (HDD)', categorySlugs: ['hdd'] },
  { slot: 'psu', label: 'Power Supply (PSU)', categorySlugs: ['power-supplies'], required: true },
  { slot: 'cabinet', label: 'PC Cabinet', categorySlugs: ['cabinets'], required: true },
  { slot: 'cooler', label: 'CPU Cooler', categorySlugs: ['cpu-coolers'] },
  { slot: 'monitor', label: 'Gaming Monitor', categorySlugs: ['gaming-monitors'] },
];

const PRESETS: Record<string, { name: string; components: Partial<Record<PCBuildSlot, string>> }> = {
  'am4-esports': {
    name: '1080p AM4 Value Esports Rig',
    components: {
      cpu: 'prod-cpu-ryzen-5-5600',
      motherboard: 'prod-mb-gigabyte-b550m-ds3h',
      gpu: 'prod-gpu-rx-7600-sapphire',
      ram: 'prod-ram-crucial-ddr4-16gb',
      ssd: 'prod-ssd-wd-sn770-1tb',
      psu: 'prod-psu-corsair-cx550',
      cabinet: 'prod-cab-antesports-compact-matx',
      cooler: 'prod-cooler-deepcool-ak400',
    },
  },
  'am5-1440p': {
    name: '1440p AM5 Balanced Creator & Gaming Rig',
    components: {
      cpu: 'prod-cpu-ryzen-5-7600',
      motherboard: 'prod-mb-msi-b650m-gaming-plus',
      gpu: 'prod-gpu-rtx-4070-super-gigabyte',
      ram: 'prod-ram-gskill-ddr5-32gb',
      ssd: 'prod-ssd-wd-sn770-1tb',
      psu: 'prod-psu-corsair-rm750e',
      cabinet: 'prod-cab-nzxt-h5-flow',
      cooler: 'prod-cooler-deepcool-ak400',
    },
  },
  'intel-creator': {
    name: 'Intel 14th Gen Editing & Stream Station',
    components: {
      cpu: 'prod-cpu-intel-i5-14400f',
      motherboard: 'prod-mb-msi-pro-b760m-a-wifi',
      gpu: 'prod-gpu-rtx-4060-zotac',
      ram: 'prod-ram-gskill-ddr5-32gb',
      ssd: 'prod-ssd-wd-sn770-1tb',
      psu: 'prod-psu-corsair-rm750e',
      cabinet: 'prod-cab-nzxt-h5-flow',
      cooler: 'prod-cooler-deepcool-ak400',
    },
  },
  'incompatible-demo': {
    name: 'Socket & Clearance Mismatch Check',
    components: {
      cpu: 'prod-cpu-ryzen-5-7600',
      motherboard: 'prod-mb-msi-pro-b760m-a-wifi',
      ram: 'prod-ram-crucial-ddr4-16gb',
      gpu: 'prod-gpu-rtx-4070-super-gigabyte',
      cabinet: 'prod-cab-antesports-compact-matx',
      psu: 'prod-psu-corsair-cx550',
    },
  },
};

export function PCBuilderPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const presetParam = searchParams.get('preset');
  const buildIdParam = searchParams.get('build') || searchParams.get('buildId');

  const [buildName, setBuildName] = useState('My Custom ZanFest Rig');
  const [targetBudget, setTargetBudget] = useState<number>(100000);
  const [selected, setSelected] = useState<Partial<Record<PCBuildSlot, string>>>(
    PRESETS['am5-1440p'].components
  );
  const [report, setReport] = useState<PCCompatibilityReport | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedBuild, setSavedBuild] = useState<SavedPCBuild | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: catalogData } = useQuery({
    queryKey: ['pc-builder-catalog'],
    queryFn: () => apiFetch<{ products: ProductWithPrice[] }>('/products?limit=100'),
  });

  const allProducts = catalogData?.products ?? [];

  const productsByCategory = useMemo(() => {
    const map: Record<string, ProductWithPrice[]> = {};
    for (const p of allProducts) {
      if (!map[p.categorySlug]) map[p.categorySlug] = [];
      map[p.categorySlug].push(p);
    }
    return map;
  }, [allProducts]);

  useEffect(() => {
    if (presetParam && PRESETS[presetParam]) {
      setBuildName(PRESETS[presetParam].name);
      setSelected(PRESETS[presetParam].components);
    } else if (buildIdParam) {
      apiFetch<{ build: SavedPCBuild }>(`/pc-builder/${encodeURIComponent(buildIdParam)}`)
        .then((res) => {
          setBuildName(res.build.name);
          setSelected(res.build.components);
          setSavedBuild(res.build);
        })
        .catch(() => {});
    }
  }, [presetParam, buildIdParam]);

  useEffect(() => {
    let active = true;
    apiFetch<PCCompatibilityReport>('/pc-builder/validate', {
      method: 'POST',
      body: JSON.stringify({ components: selected }),
    })
      .then((res) => {
        if (active) setReport(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Validation failed');
      });
    return () => {
      active = false;
    };
  }, [selected]);

  const setSlotComponent = (slot: PCBuildSlot, productId: string) => {
    setSelected((prev) => {
      const next = { ...prev };
      if (!productId) {
        delete next[slot];
      } else {
        next[slot] = productId;
      }
      return next;
    });
    setSavedBuild(null);
  };

  const handleSaveBuild = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch<{ build: SavedPCBuild }>('/pc-builder', {
        method: 'POST',
        body: JSON.stringify({ name: buildName.trim() || 'Custom PC Build', components: selected }),
      });
      setSavedBuild(res.build);
      setSearchParams({ build: res.build.id });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save build.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyShareLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2500);
    } catch {
      setCopiedNotice(false);
    }
  };

  const totalCost = report?.totalPriceInr ?? 0;
  const remainingBudget = targetBudget - totalCost;

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      {/* Studio Header Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-[#242434] bg-[#101016]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-5">
            <p className="text-sm font-semibold tracking-[0.14em] text-[#A78BFA] uppercase">
              ZanFest Custom PC Builder
            </p>
            <h1 className="font-display text-[30px] sm:text-[42px] font-extrabold text-white leading-tight [text-wrap:balance]">
              Configure Your Custom PC with Real-Time Compatibility Validation.
            </h1>
            <p className="text-[16px] text-[#9CA3AF] leading-relaxed max-w-2xl">
              Every component choice is verified against CPU sockets, DDR4/DDR5 memory support, GPU length clearance, cooler height, PSU wattage headroom, native 12VHPWR power delivery, and storage interfaces.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              {Object.entries(PRESETS).map(([key, preset]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setBuildName(preset.name);
                    setSelected(preset.components);
                    setSavedBuild(null);
                  }}
                  className="px-4 py-2.5 text-[14px] font-medium text-[#D1D5DB] hover:text-white bg-[#0A0A10] hover:bg-[#191926] border border-[#262636] rounded-xl transition-colors"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>
          <div className="lg:col-span-5 min-h-[220px] border-t lg:border-t-0 lg:border-l border-[#222232]">
            <img
              src="/src/assets/images/zanfest_pc_builder_studio_1796146356697.jpg"
              alt="Precision copper heatpipes and dark aluminum fins macro hardware studio shot"
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Main Builder Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 bg-[#101016] border border-[#242434] rounded-2xl p-6">
            <div className="flex-1 space-y-1.5">
              <label htmlFor="pc-build-name" className="block text-[14px] font-medium text-[#D1D5DB]">
                Build Title
              </label>
              <input
                id="pc-build-name"
                type="text"
                value={buildName}
                onChange={(e) => setBuildName(e.target.value)}
                className="w-full px-4 py-2.5 text-[15px] font-semibold bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white"
              />
            </div>
            <div className="sm:w-52 space-y-1.5">
              <label htmlFor="pc-target-budget" className="block text-[14px] font-medium text-[#D1D5DB]">
                Target Budget (₹)
              </label>
              <input
                id="pc-target-budget"
                type="number"
                step={5000}
                min={25000}
                max={1000000}
                value={targetBudget}
                onChange={(e) => setTargetBudget(Number(e.target.value) || 0)}
                className="w-full px-4 py-2.5 text-[15px] font-semibold bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white tabular-nums"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setSelected({});
                setSavedBuild(null);
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[14px] font-semibold text-[#D1D5DB] hover:text-white bg-[#0A0A10] border border-[#262635] rounded-xl"
            >
              <RefreshCw className="w-4 h-4" />
              Clear All
            </button>
          </div>

          <div className="bg-[#101016] border border-[#242434] rounded-2xl divide-y divide-[#1D1D2B]">
            {SLOTS.map(({ slot, label, categorySlugs, required }) => {
              const options = categorySlugs.flatMap((slug) => productsByCategory[slug] ?? []);
              const pickedId = selected[slot] ?? '';
              const pickedProduct = options.find((p) => p.id === pickedId);
              const slotHasIssue = report?.issues.some((i) => i.slots.includes(slot));
              const slotAlternatives = report?.alternatives[slot];

              return (
                <div key={slot} className="p-5 sm:p-6 space-y-3">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
                    <div className="md:w-48 shrink-0">
                      <label htmlFor={`slot-${slot}`} className="text-[15px] font-semibold text-white block">
                        {label}
                      </label>
                      <span className="text-[13px] text-[#9CA3AF]">
                        {required ? 'Core Component' : 'Optional Slot'}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0 flex items-center gap-2.5">
                      <select
                        id={`slot-${slot}`}
                        value={pickedId}
                        onChange={(e) => setSlotComponent(slot, e.target.value)}
                        className={`flex-1 min-w-0 w-full truncate px-3.5 py-3 text-[15px] bg-[#07070A] border rounded-xl text-white ${
                          slotHasIssue ? 'border-rose-500/80' : 'border-[#2A2A3B]'
                        }`}
                      >
                        <option value="">— Select {label} —</option>
                        {options.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.title} ({formatInr(opt.lowestPriceInr)})
                          </option>
                        ))}
                      </select>

                      {pickedId && (
                        <button
                          type="button"
                          onClick={() => setSlotComponent(slot, '')}
                          aria-label={`Remove ${label}`}
                          className="shrink-0 p-3 text-[#9CA3AF] hover:text-rose-400 bg-[#0A0A10] border border-[#262635] rounded-xl"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="md:w-28 text-right shrink-0">
                      <span className="text-[16px] font-bold text-white tabular-nums whitespace-nowrap">
                        {pickedProduct ? formatInr(pickedProduct.lowestPriceInr) : '₹0'}
                      </span>
                    </div>
                  </div>

                  {pickedProduct && (
                    <p className="text-[13px] text-[#9CA3AF] md:pl-48">
                      {pickedProduct.variantLabel} · Model: {pickedProduct.modelNumber}
                    </p>
                  )}

                  {slotAlternatives && slotAlternatives.length > 0 && (
                    <div className="md:pl-48 flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-[13px] text-amber-300 font-medium">Compatible swap:</span>
                      {slotAlternatives.map((alt) => (
                        <button
                          key={alt.id}
                          type="button"
                          onClick={() => setSlotComponent(slot, alt.id)}
                          className="px-3.5 py-2 text-[13px] font-semibold text-white bg-[#1B1730] hover:bg-[#271F45] border border-[#7C3AED]/60 rounded-xl transition-colors"
                        >
                          Switch to {alt.title.split(' ').slice(0, 4).join(' ')} ({formatInr(alt.priceInr)})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Sticky Compatibility & Budget Panel */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <div className="bg-[#101016] border border-[#242434] rounded-2xl p-6 space-y-6">
            <div
              data-testid="compatibility-status"
              className={`p-4 rounded-xl border ${
                report?.status === 'INCOMPATIBLE'
                  ? 'bg-rose-950/35 border-rose-800 text-rose-200'
                  : report?.status === 'WARNING'
                    ? 'bg-amber-950/35 border-amber-800 text-amber-200'
                    : 'bg-emerald-950/30 border-emerald-800/70 text-emerald-200'
              }`}
            >
              <div className="flex items-center gap-3">
                {report?.status === 'INCOMPATIBLE' ? (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                ) : report?.status === 'WARNING' ? (
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                )}
                <div>
                  <p className="text-[15px] font-bold">
                    {report?.status === 'INCOMPATIBLE'
                      ? 'Incompatible Build Detected'
                      : report?.status === 'WARNING'
                        ? 'Compatible with Advisories'
                        : 'All Selected Parts Compatible'}
                  </p>
                  <p className="text-[13px] opacity-90">
                    {report?.issues.length ?? 0} issue(s) · {report?.checksPassed.length ?? 0} check(s) passed
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-3 border-t border-[#1E1E2B]">
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <p className="text-[13px] text-[#9CA3AF]">Estimated Total</p>
                  <p className="text-2xl font-bold text-white tabular-nums mt-0.5 whitespace-nowrap">
                    {formatInr(totalCost)}
                  </p>
                </div>
                <p
                  className={`text-[14px] font-semibold tabular-nums text-right ${
                    remainingBudget >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {remainingBudget >= 0
                    ? `${formatInr(remainingBudget)} under budget`
                    : `${formatInr(Math.abs(remainingBudget))} over budget`}
                </p>
              </div>
              <div className="flex items-baseline justify-between gap-3 pt-4 border-t border-[#1A1A26]">
                <div>
                  <p className="text-[13px] text-[#9CA3AF] inline-flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-[#60A5FA]" /> Estimated Power Load
                  </p>
                  <p className="text-xl font-bold text-white tabular-nums mt-0.5">
                    {report?.estimatedWattage ?? 0}W
                  </p>
                </div>
                <p className="text-[14px] text-[#9CA3AF] tabular-nums text-right">
                  Rec. PSU: <span className="text-white font-semibold">{report?.recommendedPsuWatts ?? 450}W+</span>
                </p>
              </div>
            </div>

            {report && report.issues.length > 0 && (
              <div className="space-y-3 pt-3 border-t border-[#1E1E2B]">
                <h3 className="font-display text-base font-bold text-white">Compatibility Alerts</h3>
                <ul className="space-y-2.5">
                  {report.issues.map((issue) => (
                    <li
                      key={`${issue.code}-${issue.title}`}
                      className={`p-3.5 rounded-xl border text-[14px] space-y-1 ${
                        issue.severity === 'ERROR'
                          ? 'bg-rose-950/25 border-rose-900/70 text-rose-200'
                          : 'bg-amber-950/25 border-amber-900/70 text-amber-200'
                      }`}
                    >
                      <p className="font-semibold">
                        [{issue.severity}] {issue.title}
                      </p>
                      <p className="opacity-90 leading-relaxed">{issue.message}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {report && report.checksPassed.length > 0 && (
              <div className="space-y-2.5 pt-3 border-t border-[#1E1E2B]">
                <h3 className="font-display text-base font-bold text-white">Verified Checks</h3>
                <ul className="space-y-2 text-[14px] text-[#A8B0C2]">
                  {report.checksPassed.map((chk) => (
                    <li key={chk} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{chk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {error && (
              <p role="alert" className="text-[14px] text-rose-300">
                {error}
              </p>
            )}

            <div className="space-y-3 pt-3 border-t border-[#1E1E2B]">
              <button
                type="button"
                onClick={() => void handleSaveBuild()}
                disabled={saving || Object.keys(selected).length === 0}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-[15px] font-semibold text-white rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] hover:opacity-95 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving Build...' : 'Save Build'}
              </button>

              {savedBuild && (
                <div className="p-4 bg-[#0A0A12] border border-[#2A2A40] rounded-xl space-y-2.5 text-[14px]">
                  <p className="text-emerald-400 font-semibold">
                    Saved as {savedBuild.id} ({savedBuild.compatibilityStatus})
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleCopyShareLink()}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 text-[14px] font-semibold text-white bg-[#171724] hover:bg-[#222234] rounded-xl"
                  >
                    <Copy className="w-4 h-4" />
                    {copiedNotice ? 'Shareable Build Link Copied' : 'Copy Shareable Build URL'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
