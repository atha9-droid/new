import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch, formatInr } from '../lib/api';
import type { BenchmarkHardwareItem, DigitalToolDescriptor, GameRequirementProfile } from '../../server/services/digitalTools';
import type { ProductWithPrice } from '../context/AppContext';

interface ToolsApiResponse {
  tools: DigitalToolDescriptor[];
  benchmarks: {
    cpus: BenchmarkHardwareItem[];
    gpus: BenchmarkHardwareItem[];
    games: GameRequirementProfile[];
  };
}

export function DigitalToolsPage() {
  const [activeTool, setActiveTool] = useState<string>('fps-estimator');

  const { data: toolsData } = useQuery({
    queryKey: ['digital-tools-meta'],
    queryFn: () => apiFetch<ToolsApiResponse>('/tools'),
  });

  const { data: productsData } = useQuery({
    queryKey: ['tools-price-tracker'],
    queryFn: () => apiFetch<{ products: ProductWithPrice[] }>('/products?limit=100'),
  });

  const cpus = toolsData?.benchmarks.cpus ?? [];
  const gpus = toolsData?.benchmarks.gpus ?? [];
  const games = toolsData?.benchmarks.games ?? [];
  const tools = toolsData?.tools ?? [];

  // Shared calculator states
  const [cpuId, setCpuId] = useState('ryzen-5-7600');
  const [cpuIdB, setCpuIdB] = useState('core-i5-14400f');
  const [gpuId, setGpuId] = useState('rtx-4060');
  const [gpuIdB, setGpuIdB] = useState('rtx-4070-super');
  const [gameId, setGameId] = useState('valorant');
  const [resolution, setResolution] = useState<'1080p' | '1440p' | '4k'>('1080p');

  const [fpsResult, setFpsResult] = useState<{
    averageFps: number;
    onePercentLowFps: number;
    verdict: string;
    dataType: string;
    benchmarkSource: string;
  } | null>(null);

  const [bnResult, setBnResult] = useState<{
    bottleneckPercent: number;
    limitingFactor: string;
    explanation: string;
    dataType: string;
  } | null>(null);

  // PSU Calculator state
  const [psuCpuTdp, setPsuCpuTdp] = useState(65);
  const [psuGpuTdp, setPsuGpuTdp] = useState(220);
  const [psuDrives, setPsuDrives] = useState(2);
  const [psuFans, setPsuFans] = useState(4);
  const [psuResult, setPsuResult] = useState<{
    estimatedPeakWatts: number;
    recommendedWatts: number;
    efficiencyRecommendation: string;
    dataType: string;
  } | null>(null);

  // Storage Calculator state
  const [aaaGamesCount, setAaaGamesCount] = useState(6);
  const [esportsGamesCount, setEsportsGamesCount] = useState(4);
  const [videoHours4k, setVideoHours4k] = useState(3);

  // RAM Calculator state
  const [ramWorkload, setRamWorkload] = useState<'college' | 'gaming' | 'editing' | 'dev-docker'>('gaming');
  const [browserTabs, setBrowserTabs] = useState(20);

  // Monitor Calculator state
  const [monInches, setMonInches] = useState(27);
  const [monRes, setMonRes] = useState<'1080p' | '1440p' | '4k'>('1440p');

  // Laptop vs PC Budget state
  const [compareBudget, setCompareBudget] = useState(80000);

  // Game Requirements state
  const [userRamGb, setUserRamGb] = useState(16);

  // PC Upgrade Planner state
  const [upgradeBudget, setUpgradeBudget] = useState(25000);
  const [currentRam, setCurrentRam] = useState(8);
  const [hasSsd, setHasSsd] = useState(true);

  // Price Drop Tracker state
  const [trackedProductId, setTrackedProductId] = useState('prod-lenovo-loq-15iax9-16gb');
  const [targetDropPercent, setTargetDropPercent] = useState(10);

  const runFps = async () => {
    const res = await apiFetch<NonNullable<typeof fpsResult>>('/tools/fps-estimator/calculate', {
      method: 'POST',
      body: JSON.stringify({ cpuId, gpuId, gameId, resolution }),
    });
    setFpsResult(res);
  };

  const runBottleneck = async () => {
    const res = await apiFetch<NonNullable<typeof bnResult>>('/tools/bottleneck-estimator/calculate', {
      method: 'POST',
      body: JSON.stringify({ cpuId, gpuId, resolution }),
    });
    setBnResult(res);
  };

  const runPsu = async () => {
    const res = await apiFetch<NonNullable<typeof psuResult>>('/tools/psu-calculator/calculate', {
      method: 'POST',
      body: JSON.stringify({
        cpuTdp: psuCpuTdp,
        gpuTdp: psuGpuTdp,
        storageCount: psuDrives,
        fansCount: psuFans,
      }),
    });
    setPsuResult(res);
  };

  const storageCalc = useMemo(() => {
    const osAndApps = 120;
    const gamesGb = aaaGamesCount * 110 + esportsGamesCount * 42;
    const mediaGb = videoHours4k * 45;
    const rawTotal = osAndApps + gamesGb + mediaGb;
    const withHeadroom = Math.ceil((rawTotal * 1.25) / 100) * 100;
    const tier = withHeadroom <= 512 ? '512GB NVMe SSD' : withHeadroom <= 1024 ? '1TB PCIe Gen4 NVMe SSD' : withHeadroom <= 2048 ? '2TB NVMe SSD (or 1TB NVMe + 2TB HDD)' : '2TB NVMe + 4TB Archive HDD';
    return { rawTotal, withHeadroom, tier };
  }, [aaaGamesCount, esportsGamesCount, videoHours4k]);

  const ramCalc = useMemo(() => {
    const base =
      ramWorkload === 'college' ? 8 : ramWorkload === 'gaming' ? 14 : ramWorkload === 'editing' ? 24 : 26;
    const tabsGb = Math.round((browserTabs * 0.14) * 10) / 10;
    const totalNeeded = Math.round((base + tabsGb) * 10) / 10;
    const rec = totalNeeded <= 14 ? '16GB Dual-Channel' : totalNeeded <= 28 ? '32GB Dual-Channel (2x16GB)' : '64GB Dual-Channel (2x32GB)';
    return { totalNeeded, rec };
  }, [ramWorkload, browserTabs]);

  const monitorCalc = useMemo(() => {
    const dims = monRes === '1080p' ? [1920, 1080] : monRes === '1440p' ? [2560, 1440] : [3840, 2160];
    const ppi = Math.round(Math.hypot(dims[0], dims[1]) / monInches);
    const minDistanceCm = Math.round(monInches * 2.54 * 1.15);
    const verdict =
      ppi >= 105
        ? 'Crisp Retina-like text clarity for coding and gaming'
        : ppi >= 90
          ? 'Balanced sharpness for desktop viewing distance'
          : 'Visible pixel grid at close range — consider 1440p at this size';
    return { ppi, minDistanceCm, verdict };
  }, [monInches, monRes]);

  const cpuA = cpus.find((c) => c.id === cpuId) ?? cpus[0];
  const cpuB = cpus.find((c) => c.id === cpuIdB) ?? cpus[1];
  const gpuA = gpus.find((g) => g.id === gpuId) ?? gpus[0];
  const gpuB = gpus.find((g) => g.id === gpuIdB) ?? gpus[1];
  const activeGame = games.find((g) => g.id === gameId) ?? games[0];
  const trackedProduct =
    (productsData?.products ?? []).find((p) => p.id === trackedProductId) ??
    productsData?.products?.[0];

  const upgradeRecommendation = useMemo(() => {
    if (!hasSsd) {
      return {
        priority: '1. Install a 1TB PCIe Gen4 NVMe SSD (~₹6,190)',
        impact: 'Transforms OS boot, app launches, and game loading immediately.',
      };
    }
    if (currentRam < 16) {
      return {
        priority: '1. Upgrade to 16GB / 32GB Dual-Channel RAM (~₹3,290 – ₹10,290)',
        impact: 'Eliminates stuttering in modern titles, Chrome multitasking, and IDE compilation.',
      };
    }
    if (upgradeBudget >= 24000) {
      return {
        priority: '1. Discrete GPU Upgrade (RX 7600 ~₹23,990 or RTX 4060 ~₹28,490)',
        impact: 'Delivers the largest 1080p/1440p frame-rate uplift per rupee spent.',
      };
    }
    return {
      priority: '1. Processor + Tower Air Cooler Upgrade (Ryzen 5 5600 / 7600 + AK400)',
      impact: 'Boosts 1% low FPS in CPU-heavy esports like Valorant and CS2.',
    };
  }, [hasSsd, currentRam, upgradeBudget]);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="space-y-4 max-w-3xl">
        <p className="text-[13px] font-semibold tracking-[0.18em] text-[#A78BFA]">
          ZANFEST ENGINEERING &amp; BUYING SUITE
        </p>
        <h1 className="font-display text-[32px] sm:text-[44px] font-extrabold text-white leading-tight">
          12 Digital Technology Tools
        </h1>
        <p className="text-base sm:text-[17px] text-[#9CA3AF] leading-relaxed">
          Every calculator transparently labels whether outputs derive from measured benchmark
          reference datasets or algorithmic engineering estimates.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Navigation Sidebar for all 12 tools */}
        <aside className="lg:col-span-4 bg-[#101016] border border-[#242434] rounded-2xl p-3.5 space-y-1.5">
          {tools.map((tool, index) => {
            const isActive = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveTool(tool.id)}
                className={`w-full text-left px-4 py-3.5 rounded-xl transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                  isActive
                    ? 'bg-[#1B1730] border border-[#7C3AED]/70 text-white'
                    : 'text-[#CBD5E1] hover:text-white hover:bg-[#151520] border border-transparent'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {String(index + 1).padStart(2, '0')}. {tool.name}
                  </p>
                  <p className="text-[13px] text-[#9CA3AF] truncate mt-0.5">{tool.category}</p>
                </div>
                <span className="text-[12px] shrink-0 text-[#60A5FA] font-semibold mt-0.5">
                  {tool.dataBasis === 'MEASURED_BENCHMARK'
                    ? 'Benchmark'
                    : tool.dataBasis === 'HYBRID'
                      ? 'Hybrid'
                      : 'Estimate'}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Right Interactive Tool Workspace */}
        <div className="lg:col-span-8 bg-[#101016] border border-[#242434] rounded-2xl p-6 sm:p-9 space-y-6 text-sm sm:text-[15px]">
          {/* 1. FPS ESTIMATOR */}
          {activeTool === 'fps-estimator' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl sm:text-[28px] font-bold text-white">
                  01. FPS Estimator
                </h2>
                <p className="text-sm text-[#9CA3AF] mt-1.5">
                  Combines measured CPU &amp; GPU raster indices with resolution scaling (Algorithmic Estimate).
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 text-sm">
                  <span className="text-[#D1D5DB] block">Processor (CPU)</span>
                  <select value={cpuId} onChange={(e) => setCpuId(e.target.value)} className="w-full px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                    {cpus.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="text-[#D1D5DB] block">Graphics Card (GPU)</span>
                  <select value={gpuId} onChange={(e) => setGpuId(e.target.value)} className="w-full px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                    {gpus.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="text-[#D1D5DB] block">Game Title</span>
                  <select value={gameId} onChange={(e) => setGameId(e.target.value)} className="w-full px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                    {games.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="text-[#D1D5DB] block">Resolution</span>
                  <select value={resolution} onChange={(e) => setResolution(e.target.value as '1080p' | '1440p' | '4k')} className="w-full px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                    <option value="1080p">1080p (FHD)</option>
                    <option value="1440p">1440p (QHD)</option>
                    <option value="4k">2160p (4K UHD)</option>
                  </select>
                </label>
              </div>
              <button type="button" onClick={() => void runFps()} className="px-6 py-3 text-[15px] font-semibold text-white rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] hover:opacity-95 cursor-pointer">
                Calculate Estimated FPS
              </button>
              {fpsResult && (
                <div className="p-5 bg-[#0A0A10] border border-[#242438] rounded-xl space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-[#9CA3AF]">Estimated Average FPS</p>
                      <p className="text-3xl font-extrabold text-white tabular-nums">{fpsResult.averageFps} FPS</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#9CA3AF]">Estimated 1% Low</p>
                      <p className="text-3xl font-extrabold text-[#A78BFA] tabular-nums">{fpsResult.onePercentLowFps} FPS</p>
                    </div>
                  </div>
                  <p className="text-xs text-emerald-400 font-semibold">{fpsResult.verdict}</p>
                  <p className="text-[11px] text-[#6B7280]">
                    Data Basis: {fpsResult.dataType} · Reference basis: {fpsResult.benchmarkSource}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 2. BOTTLENECK ESTIMATOR */}
          {activeTool === 'bottleneck-estimator' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl sm:text-[28px] font-bold text-white">02. Bottleneck Estimator</h2>
                <p className="text-xs text-[#9CA3AF] mt-1">
                  Estimates CPU vs GPU pairing balance at your chosen display resolution (Algorithmic Estimate).
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="space-y-1.5 text-xs">
                  <span className="text-[#D1D5DB] block">CPU</span>
                  <select value={cpuId} onChange={(e) => setCpuId(e.target.value)} className="w-full px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                    {cpus.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="text-[#D1D5DB] block">GPU</span>
                  <select value={gpuId} onChange={(e) => setGpuId(e.target.value)} className="w-full px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                    {gpus.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="text-[#D1D5DB] block">Resolution</span>
                  <select value={resolution} onChange={(e) => setResolution(e.target.value as '1080p' | '1440p' | '4k')} className="w-full px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                    <option value="1080p">1080p</option>
                    <option value="1440p">1440p</option>
                    <option value="4k">4K</option>
                  </select>
                </label>
              </div>
              <button type="button" onClick={() => void runBottleneck()} className="px-5 py-3 text-xs font-bold text-white rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6]">
                Analyze System Balance
              </button>
              {bnResult && (
                <div className="p-5 bg-[#0A0A10] border border-[#242438] rounded-xl space-y-2">
                  <p className="text-3xl font-extrabold text-white tabular-nums">
                    {bnResult.bottleneckPercent}% · {bnResult.limitingFactor.replace('_', ' ')}
                  </p>
                  <p className="text-sm text-[#D1D5DB]">{bnResult.explanation}</p>
                  <p className="text-[11px] text-[#6B7280]">Data Basis: {bnResult.dataType}</p>
                </div>
              )}
            </div>
          )}

          {/* 3. PSU CALCULATOR */}
          {activeTool === 'psu-calculator' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white">03. PSU Wattage Calculator</h2>
                <p className="text-xs text-[#9CA3AF] mt-1">
                  Computes peak load wattage plus 40% transient spike headroom (Algorithmic Estimate).
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">CPU TDP (W)</span>
                  <input type="number" value={psuCpuTdp} onChange={(e) => setPsuCpuTdp(Number(e.target.value))} className="w-full px-3 py-2 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">GPU TDP (W)</span>
                  <input type="number" value={psuGpuTdp} onChange={(e) => setPsuGpuTdp(Number(e.target.value))} className="w-full px-3 py-2 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">Storage Drives</span>
                  <input type="number" value={psuDrives} onChange={(e) => setPsuDrives(Number(e.target.value))} className="w-full px-3 py-2 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">Case Fans / AIO</span>
                  <input type="number" value={psuFans} onChange={(e) => setPsuFans(Number(e.target.value))} className="w-full px-3 py-2 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white tabular-nums" />
                </label>
              </div>
              <button type="button" onClick={() => void runPsu()} className="px-5 py-3 text-xs font-bold text-white rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6]">
                Calculate PSU Requirement
              </button>
              {psuResult && (
                <div className="p-5 bg-[#0A0A10] border border-[#242438] rounded-xl grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-[#9CA3AF]">Peak Load</p>
                    <p className="text-2xl font-bold text-white tabular-nums">{psuResult.estimatedPeakWatts}W</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9CA3AF]">Recommended PSU</p>
                    <p className="text-2xl font-bold text-[#A78BFA] tabular-nums">{psuResult.recommendedWatts}W</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9CA3AF]">Rating Tier</p>
                    <p className="text-sm font-bold text-emerald-400 mt-1">{psuResult.efficiencyRecommendation}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4. STORAGE CALCULATOR */}
          {activeTool === 'storage-calculator' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white">04. Storage Capacity Calculator</h2>
                <p className="text-xs text-[#9CA3AF] mt-1">
                  Algorithmic Estimate with 25% SSD wear-leveling headroom included.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">AAA Games (~110GB each)</span>
                  <input type="number" min={0} max={50} value={aaaGamesCount} onChange={(e) => setAaaGamesCount(Number(e.target.value))} className="w-full px-3 py-2 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">Esports Titles (~42GB each)</span>
                  <input type="number" min={0} max={30} value={esportsGamesCount} onChange={(e) => setEsportsGamesCount(Number(e.target.value))} className="w-full px-3 py-2 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">4K Video Footage (Hours)</span>
                  <input type="number" min={0} max={100} value={videoHours4k} onChange={(e) => setVideoHours4k(Number(e.target.value))} className="w-full px-3 py-2 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white tabular-nums" />
                </label>
              </div>
              <div className="p-5 bg-[#0A0A10] border border-[#242438] rounded-xl space-y-2">
                <p className="text-xs text-[#9CA3AF]">Raw Usage: <span className="text-white font-bold tabular-nums">{storageCalc.rawTotal} GB</span> · Recommended with 25% SSD Headroom: <span className="text-white font-bold tabular-nums">{storageCalc.withHeadroom} GB</span></p>
                <p className="text-xl font-bold text-[#A78BFA]">{storageCalc.tier}</p>
              </div>
            </div>
          )}

          {/* 5. RAM CALCULATOR */}
          {activeTool === 'ram-calculator' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white">05. RAM Sizing Calculator</h2>
                <p className="text-xs text-[#9CA3AF] mt-1">Algorithmic Estimate based on OS, active apps, and browser footprint.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">Primary Workload</span>
                  <select value={ramWorkload} onChange={(e) => setRamWorkload(e.target.value as typeof ramWorkload)} className="w-full px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                    <option value="college">College Study & Office</option>
                    <option value="gaming">Modern 1080p/1440p Gaming + Discord</option>
                    <option value="editing">4K Video Editing & After Effects</option>
                    <option value="dev-docker">Full-Stack Dev + Docker + Local LLMs</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">Typical Open Browser Tabs ({browserTabs})</span>
                  <input type="range" min={5} max={80} value={browserTabs} onChange={(e) => setBrowserTabs(Number(e.target.value))} className="w-full mt-2 accent-[#7C3AED]" />
                </label>
              </div>
              <div className="p-5 bg-[#0A0A10] border border-[#242438] rounded-xl space-y-1">
                <p className="text-xs text-[#9CA3AF]">Estimated Peak Footprint: <span className="text-white font-bold tabular-nums">{ramCalc.totalNeeded} GB</span></p>
                <p className="text-xl font-bold text-[#60A5FA]">Recommended Kit: {ramCalc.rec}</p>
              </div>
            </div>
          )}

          {/* 6. MONITOR CALCULATOR */}
          {activeTool === 'monitor-calculator' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white">06. Monitor PPI & Distance Calculator</h2>
                <p className="text-xs text-[#9CA3AF] mt-1">Exact optical pixel-density calculation.</p>
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">Screen Size (Inches)</span>
                  <select value={monInches} onChange={(e) => setMonInches(Number(e.target.value))} className="w-full px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                    {[24, 27, 32, 34].map((s) => <option key={s} value={s}>{s}-inch</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">Resolution</span>
                  <select value={monRes} onChange={(e) => setMonRes(e.target.value as '1080p' | '1440p' | '4k')} className="w-full px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                    <option value="1080p">1920 × 1080 (FHD)</option>
                    <option value="1440p">2560 × 1440 (QHD)</option>
                    <option value="4k">3840 × 2160 (4K)</option>
                  </select>
                </label>
              </div>
              <div className="p-5 bg-[#0A0A10] border border-[#242438] rounded-xl grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-[#9CA3AF]">Pixel Density</p>
                  <p className="text-3xl font-extrabold text-white tabular-nums">{monitorCalc.ppi} PPI</p>
                </div>
                <div>
                  <p className="text-xs text-[#9CA3AF]">Ideal Viewing Distance</p>
                  <p className="text-3xl font-extrabold text-[#A78BFA] tabular-nums">{monitorCalc.minDistanceCm} cm</p>
                </div>
                <p className="col-span-2 text-xs text-emerald-400">{monitorCalc.verdict}</p>
              </div>
            </div>
          )}

          {/* 7. CPU COMPARISON */}
          {activeTool === 'cpu-comparison' && cpuA && cpuB && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white">07. CPU Benchmark Comparison</h2>
                <p className="text-xs text-[#9CA3AF] mt-1">Data Basis: MEASURED_BENCHMARK reference indices.</p>
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <select aria-label="First CPU" value={cpuId} onChange={(e) => setCpuId(e.target.value)} className="px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                  {cpus.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select aria-label="Second CPU" value={cpuIdB} onChange={(e) => setCpuIdB(e.target.value)} className="px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                  {cpus.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <table className="w-full text-sm sm:text-[15px] border-collapse">
                <thead>
                  <tr className="border-b border-[#222230] text-[#9CA3AF]">
                    <th className="py-2 text-left">Metric</th>
                    <th className="py-2 text-right text-white">{cpuA.name}</th>
                    <th className="py-2 text-right text-white">{cpuB.name}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1C1C28] tabular-nums">
                  <tr><td className="py-3 text-[#9CA3AF]">Single-Core Index</td><td className="py-3 text-right font-bold">{cpuA.singleCoreIndex}/100</td><td className="py-3 text-right font-bold">{cpuB.singleCoreIndex}/100</td></tr>
                  <tr><td className="py-3 text-[#9CA3AF]">Multi-Core Index</td><td className="py-3 text-right font-bold">{cpuA.multiCoreIndex}/100</td><td className="py-3 text-right font-bold">{cpuB.multiCoreIndex}/100</td></tr>
                  <tr><td className="py-3 text-[#9CA3AF]">Gaming Index</td><td className="py-3 text-right font-bold text-[#A78BFA]">{cpuA.gamingIndex}/100</td><td className="py-3 text-right font-bold text-[#60A5FA]">{cpuB.gamingIndex}/100</td></tr>
                  <tr><td className="py-3 text-[#9CA3AF]">Rated TDP</td><td className="py-3 text-right">{cpuA.tdpWatts}W</td><td className="py-3 text-right">{cpuB.tdpWatts}W</td></tr>
                  <tr><td className="py-3 text-[#9CA3AF]">Reference Price (INR)</td><td className="py-3 text-right">{formatInr(cpuA.approxPriceInr)}</td><td className="py-3 text-right">{formatInr(cpuB.approxPriceInr)}</td></tr>
                </tbody>
              </table>
            </div>
          )}

          {/* 8. GPU COMPARISON */}
          {activeTool === 'gpu-comparison' && gpuA && gpuB && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white">08. GPU Benchmark Comparison</h2>
                <p className="text-xs text-[#9CA3AF] mt-1">Data Basis: MEASURED_BENCHMARK raster reference indices.</p>
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <select aria-label="First GPU" value={gpuId} onChange={(e) => setGpuId(e.target.value)} className="px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                  {gpus.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
                <select aria-label="Second GPU" value={gpuIdB} onChange={(e) => setGpuIdB(e.target.value)} className="px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                  {gpus.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#222230] text-[#9CA3AF]">
                    <th className="py-2 text-left">Metric</th>
                    <th className="py-2 text-right text-white">{gpuA.name}</th>
                    <th className="py-2 text-right text-white">{gpuB.name}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1C1C28] tabular-nums">
                  <tr><td className="py-3 text-[#9CA3AF]">Gaming Raster Index</td><td className="py-3 text-right font-bold text-[#A78BFA]">{gpuA.gamingIndex}/100</td><td className="py-3 text-right font-bold text-[#60A5FA]">{gpuB.gamingIndex}/100</td></tr>
                  <tr><td className="py-3 text-[#9CA3AF]">VRAM Capacity</td><td className="py-3 text-right">{gpuA.vramGb ?? 8} GB</td><td className="py-3 text-right">{gpuB.vramGb ?? 8} GB</td></tr>
                  <tr><td className="py-3 text-[#9CA3AF]">TDP Power Draw</td><td className="py-3 text-right">{gpuA.tdpWatts}W</td><td className="py-3 text-right">{gpuB.tdpWatts}W</td></tr>
                  <tr><td className="py-3 text-[#9CA3AF]">Reference Price (INR)</td><td className="py-3 text-right">{formatInr(gpuA.approxPriceInr)}</td><td className="py-3 text-right">{formatInr(gpuB.approxPriceInr)}</td></tr>
                </tbody>
              </table>
            </div>
          )}

          {/* 9. LAPTOP VS PC COMPARISON */}
          {activeTool === 'laptop-vs-pc' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white">09. Laptop vs Custom PC Comparison</h2>
                <p className="text-xs text-[#9CA3AF] mt-1">
                  Compare raw GPU performance, thermals, and portability at the same Indian Rupee budget (Algorithmic Estimate).
                </p>
              </div>
              <label className="block space-y-2 text-xs">
                <span className="text-[#D1D5DB] font-semibold">Your Total Budget: {formatInr(compareBudget)}</span>
                <input type="range" min={50000} max={180000} step={5000} value={compareBudget} onChange={(e) => setCompareBudget(Number(e.target.value))} className="w-full accent-[#7C3AED]" />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-5 bg-[#0A0A10] border border-[#242438] rounded-xl space-y-2">
                  <h3 className="text-base font-bold text-white">Gaming Laptop ({formatInr(compareBudget)})</h3>
                  <p className="text-[#9CA3AF]">• Includes 144Hz display, keyboard, battery, Wi-Fi out of the box.</p>
                  <p className="text-[#9CA3AF]">• Typical GPU tier: {compareBudget < 65000 ? 'RTX 2050 / RTX 3050 Mobile' : compareBudget < 100000 ? 'RTX 4050 Mobile' : 'RTX 4060 Mobile'}.</p>
                  <p className="text-emerald-400">Best if you commute to college, hostel, or travel frequently.</p>
                </div>
                <div className="p-5 bg-[#0A0A10] border border-[#242438] rounded-xl space-y-2">
                  <h3 className="text-base font-bold text-white">Custom Desktop PC ({formatInr(compareBudget)})</h3>
                  <p className="text-[#9CA3AF]">• ~35–48% higher sustained GPU performance at the same tower cost (budget ₹12k–₹20k if monitor is needed).</p>
                  <p className="text-[#9CA3AF]">• Full component upgradeability (CPU, GPU, PSU, RAM, cooling).</p>
                  <p className="text-[#60A5FA]">Best if you play & edit primarily at a fixed home desk.</p>
                </div>
              </div>
            </div>
          )}

          {/* 10. GAME REQUIREMENTS CHECKER */}
          {activeTool === 'game-requirements' && activeGame && cpuA && gpuA && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white">10. Game System Requirements Checker</h2>
                <p className="text-xs text-[#9CA3AF] mt-1">Verifies your hardware against published Minimum & Recommended profiles.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <select value={gameId} onChange={(e) => setGameId(e.target.value)} className="px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                  {games.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.genre})</option>)}
                </select>
                <select value={userRamGb} onChange={(e) => setUserRamGb(Number(e.target.value))} className="px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                  {[8, 12, 16, 32].map((r) => <option key={r} value={r}>{r} GB System RAM</option>)}
                </select>
                <select value={cpuId} onChange={(e) => setCpuId(e.target.value)} className="px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                  {cpus.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select value={gpuId} onChange={(e) => setGpuId(e.target.value)} className="px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                  {gpus.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
              {(() => {
                const meetsMin = cpuA.gamingIndex >= activeGame.minCpuIndex && gpuA.gamingIndex >= activeGame.minGpuIndex && userRamGb >= activeGame.minRamGb;
                const meetsRec = cpuA.gamingIndex >= activeGame.recCpuIndex && gpuA.gamingIndex >= activeGame.recGpuIndex && userRamGb >= activeGame.recRamGb;
                return (
                  <div className="p-5 bg-[#0A0A10] border border-[#242438] rounded-xl space-y-2 text-xs">
                    <p className={`text-base font-bold ${meetsRec ? 'text-emerald-400' : meetsMin ? 'text-amber-300' : 'text-rose-400'}`}>
                      {meetsRec ? `Exceeds Recommended Specs for ${activeGame.name}` : meetsMin ? `Meets Minimum Specs for ${activeGame.name}` : `Below Minimum Requirements for ${activeGame.name}`}
                    </p>
                    <p className="text-[#9CA3AF]">
                      Disk Space Needed: {activeGame.storageGb} GB · Recommended RAM: {activeGame.recRamGb} GB
                    </p>
                  </div>
                );
              })()}
            </div>
          )}

          {/* 11. PC UPGRADE PLANNER */}
          {activeTool === 'upgrade-planner' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white">11. PC Upgrade Planner</h2>
                <p className="text-xs text-[#9CA3AF] mt-1">Pinpoints the highest-impact upgrade for your current PC & INR budget.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">Upgrade Budget (₹)</span>
                  <input type="number" step={2000} value={upgradeBudget} onChange={(e) => setUpgradeBudget(Number(e.target.value))} className="w-full px-3 py-2 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">Current RAM (GB)</span>
                  <select value={currentRam} onChange={(e) => setCurrentRam(Number(e.target.value))} className="w-full px-3 py-2 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                    <option value={8}>8 GB</option>
                    <option value={16}>16 GB</option>
                    <option value={32}>32 GB</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">Primary OS Drive</span>
                  <select value={hasSsd ? 'ssd' : 'hdd'} onChange={(e) => setHasSsd(e.target.value === 'ssd')} className="w-full px-3 py-2 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                    <option value="ssd">NVMe / SATA SSD</option>
                    <option value="hdd">Mechanical HDD Only</option>
                  </select>
                </label>
              </div>
              <div className="p-5 bg-[#0A0A10] border border-[#242438] rounded-xl space-y-2">
                <p className="text-base font-bold text-[#A78BFA]">{upgradeRecommendation.priority}</p>
                <p className="text-xs text-[#D1D5DB]">{upgradeRecommendation.impact}</p>
              </div>
            </div>
          )}

          {/* 12. PRICE DROP TRACKER */}
          {activeTool === 'price-drop-tracker' && trackedProduct && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white">12. Price Drop Tracker</h2>
                <p className="text-xs text-[#9CA3AF] mt-1">
                  Inspect 30-day reference pricing trends and compute target alert thresholds (Development Reference Data).
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">Select Tracked Product</span>
                  <select value={trackedProductId} onChange={(e) => setTrackedProductId(e.target.value)} className="w-full px-3 py-2.5 bg-[#07070A] border border-[#2A2A3B] rounded-lg text-white">
                    {(productsData?.products ?? []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({formatInr(p.lowestPriceInr)})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[#D1D5DB] block">Target Drop Alert ({targetDropPercent}%)</span>
                  <input type="range" min={3} max={25} value={targetDropPercent} onChange={(e) => setTargetDropPercent(Number(e.target.value))} className="w-full mt-2 accent-[#7C3AED]" />
                </label>
              </div>
              <div className="p-5 bg-[#0A0A10] border border-[#242438] rounded-xl space-y-4">
                <div className="flex flex-wrap justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#9CA3AF]">Current Reference Low</p>
                    <p className="text-2xl font-extrabold text-white tabular-nums">{formatInr(trackedProduct.lowestPriceInr)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9CA3AF]">Your Target Alert Threshold (-{targetDropPercent}%)</p>
                    <p className="text-2xl font-extrabold text-emerald-400 tabular-nums">
                      {formatInr(Math.round(trackedProduct.lowestPriceInr * (1 - targetDropPercent / 100)))}
                    </p>
                  </div>
                </div>
                {trackedProduct.listings[0]?.priceHistory && (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                    {trackedProduct.listings[0].priceHistory.map((pt) => (
                      <div key={pt.date} className="p-2.5 bg-[#101018] border border-[#1E1E2B] rounded-lg">
                        <p className="text-[10px] text-[#9CA3AF] tabular-nums">{pt.date.slice(5)}</p>
                        <p className="text-xs font-bold text-white tabular-nums">{formatInr(pt.priceInr)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
