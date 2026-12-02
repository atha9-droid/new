export interface BenchmarkHardwareItem {
  id: string;
  name: string;
  type: 'CPU' | 'GPU';
  singleCoreIndex: number; // Cinebench-normalized index (0-100)
  multiCoreIndex: number;
  gamingIndex: number;
  tdpWatts: number;
  vramGb?: number;
  approxPriceInr: number;
  dataType: 'MEASURED_BENCHMARK' | 'ALGORITHMIC_ESTIMATE';
  sourceNote: string;
}

export const CPU_BENCHMARKS: BenchmarkHardwareItem[] = [
  { id: 'ryzen-5-5600', name: 'AMD Ryzen 5 5600', type: 'CPU', singleCoreIndex: 74, multiCoreIndex: 62, gamingIndex: 76, tdpWatts: 65, approxPriceInr: 11490, dataType: 'MEASURED_BENCHMARK', sourceNote: 'Cinebench R23 & 1080p aggregate reference' },
  { id: 'core-i5-12450hx', name: 'Intel Core i5-12450HX (Laptop)', type: 'CPU', singleCoreIndex: 75, multiCoreIndex: 66, gamingIndex: 74, tdpWatts: 55, approxPriceInr: 57990, dataType: 'MEASURED_BENCHMARK', sourceNote: 'Mobile H/HX Cinebench reference' },
  { id: 'core-i5-13420h', name: 'Intel Core i5-13420H (Laptop)', type: 'CPU', singleCoreIndex: 78, multiCoreIndex: 68, gamingIndex: 77, tdpWatts: 45, approxPriceInr: 59490, dataType: 'MEASURED_BENCHMARK', sourceNote: 'Mobile H-series Cinebench reference' },
  { id: 'core-i5-14400f', name: 'Intel Core i5-14400F', type: 'CPU', singleCoreIndex: 84, multiCoreIndex: 79, gamingIndex: 85, tdpWatts: 65, approxPriceInr: 17990, dataType: 'MEASURED_BENCHMARK', sourceNote: 'Cinebench R23 & multi-game average' },
  { id: 'ryzen-5-7600', name: 'AMD Ryzen 5 7600', type: 'CPU', singleCoreIndex: 88, multiCoreIndex: 76, gamingIndex: 90, tdpWatts: 65, approxPriceInr: 18490, dataType: 'MEASURED_BENCHMARK', sourceNote: 'Cinebench R23 & 1080p gaming aggregate' },
  { id: 'ryzen-7-7800x3d', name: 'AMD Ryzen 7 7800X3D', type: 'CPU', singleCoreIndex: 87, multiCoreIndex: 86, gamingIndex: 100, tdpWatts: 120, approxPriceInr: 38990, dataType: 'MEASURED_BENCHMARK', sourceNote: '3D V-Cache gaming reference benchmark' },
];

export const GPU_BENCHMARKS: BenchmarkHardwareItem[] = [
  { id: 'rtx-2050-laptop', name: 'NVIDIA RTX 2050 4GB (Laptop 65W)', type: 'GPU', singleCoreIndex: 42, multiCoreIndex: 42, gamingIndex: 42, tdpWatts: 65, vramGb: 4, approxPriceInr: 57990, dataType: 'MEASURED_BENCHMARK', sourceNote: '1080p Medium/High mobile raster reference' },
  { id: 'rtx-3050-6gb-laptop', name: 'NVIDIA RTX 3050 6GB (Laptop 75W)', type: 'GPU', singleCoreIndex: 55, multiCoreIndex: 55, gamingIndex: 55, tdpWatts: 75, vramGb: 6, approxPriceInr: 59490, dataType: 'MEASURED_BENCHMARK', sourceNote: '1080p mobile GPU raster reference' },
  { id: 'rtx-4050-laptop', name: 'NVIDIA RTX 4050 6GB (Laptop 75W)', type: 'GPU', singleCoreIndex: 67, multiCoreIndex: 67, gamingIndex: 67, tdpWatts: 75, vramGb: 6, approxPriceInr: 74990, dataType: 'MEASURED_BENCHMARK', sourceNote: 'Ada Lovelace mobile raster reference' },
  { id: 'rx-7600', name: 'AMD Radeon RX 7600 8GB', type: 'GPU', singleCoreIndex: 74, multiCoreIndex: 74, gamingIndex: 74, tdpWatts: 165, vramGb: 8, approxPriceInr: 23990, dataType: 'MEASURED_BENCHMARK', sourceNote: '1080p Ultra desktop aggregate' },
  { id: 'rtx-4060', name: 'NVIDIA GeForce RTX 4060 8GB', type: 'GPU', singleCoreIndex: 78, multiCoreIndex: 78, gamingIndex: 78, tdpWatts: 115, vramGb: 8, approxPriceInr: 28490, dataType: 'MEASURED_BENCHMARK', sourceNote: '1080p/1440p desktop aggregate' },
  { id: 'rtx-4070-super', name: 'NVIDIA GeForce RTX 4070 SUPER 12GB', type: 'GPU', singleCoreIndex: 96, multiCoreIndex: 96, gamingIndex: 96, tdpWatts: 220, vramGb: 12, approxPriceInr: 59990, dataType: 'MEASURED_BENCHMARK', sourceNote: '1440p Ultra desktop aggregate' },
];

export interface GameRequirementProfile {
  id: string;
  name: string;
  genre: string;
  minCpuIndex: number;
  minGpuIndex: number;
  minRamGb: number;
  storageGb: number;
  recCpuIndex: number;
  recGpuIndex: number;
  recRamGb: number;
  baseFpsAtIndex80_1080p: number;
  cpuWeight: number;
}

export const GAME_PROFILES: GameRequirementProfile[] = [
  { id: 'valorant', name: 'Valorant', genre: 'Competitive FPS', minCpuIndex: 30, minGpuIndex: 25, minRamGb: 8, storageGb: 40, recCpuIndex: 60, recGpuIndex: 40, recRamGb: 16, baseFpsAtIndex80_1080p: 310, cpuWeight: 0.72 },
  { id: 'gta-v', name: 'GTA V (Enhanced / Online)', genre: 'Open World', minCpuIndex: 40, minGpuIndex: 35, minRamGb: 8, storageGb: 115, recCpuIndex: 65, recGpuIndex: 55, recRamGb: 16, baseFpsAtIndex80_1080p: 138, cpuWeight: 0.35 },
  { id: 'cs2', name: 'Counter-Strike 2', genre: 'Competitive FPS', minCpuIndex: 45, minGpuIndex: 35, minRamGb: 8, storageGb: 45, recCpuIndex: 72, recGpuIndex: 58, recRamGb: 16, baseFpsAtIndex80_1080p: 245, cpuWeight: 0.62 },
  { id: 'cyberpunk-2077', name: 'Cyberpunk 2077 (High)', genre: 'AAA RPG', minCpuIndex: 55, minGpuIndex: 50, minRamGb: 12, storageGb: 75, recCpuIndex: 75, recGpuIndex: 76, recRamGb: 16, baseFpsAtIndex80_1080p: 92, cpuWeight: 0.25 },
  { id: 'rdr2', name: 'Red Dead Redemption 2', genre: 'AAA Action', minCpuIndex: 50, minGpuIndex: 45, minRamGb: 12, storageGb: 150, recCpuIndex: 72, recGpuIndex: 70, recRamGb: 16, baseFpsAtIndex80_1080p: 98, cpuWeight: 0.28 },
  { id: 'elden-ring', name: 'Elden Ring', genre: 'Action RPG', minCpuIndex: 48, minGpuIndex: 45, minRamGb: 12, storageGb: 60, recCpuIndex: 68, recGpuIndex: 65, recRamGb: 16, baseFpsAtIndex80_1080p: 60, cpuWeight: 0.3 },
];

export interface DigitalToolDescriptor {
  id: string;
  name: string;
  category: string;
  summary: string;
  dataBasis: 'MEASURED_BENCHMARK' | 'ALGORITHMIC_ESTIMATE' | 'HYBRID';
}

export const DIGITAL_TOOLS_LIST: DigitalToolDescriptor[] = [
  { id: 'fps-estimator', name: 'FPS Estimator', category: 'Gaming Performance', summary: 'Estimate 1080p, 1440p, and 4K frame rates from CPU + GPU benchmark indices.', dataBasis: 'HYBRID' },
  { id: 'bottleneck-estimator', name: 'Bottleneck Estimator', category: 'System Balance', summary: 'Check CPU vs GPU balance across esports and AAA resolutions.', dataBasis: 'ALGORITHMIC_ESTIMATE' },
  { id: 'psu-calculator', name: 'PSU Calculator', category: 'Power & Thermals', summary: 'Calculate real peak load wattage and safe 80+ PSU headroom.', dataBasis: 'ALGORITHMIC_ESTIMATE' },
  { id: 'storage-calculator', name: 'Storage Calculator', category: 'Capacity Planning', summary: 'Plan OS, AAA game library, and 4K video editing NVMe + HDD capacity.', dataBasis: 'ALGORITHMIC_ESTIMATE' },
  { id: 'ram-calculator', name: 'RAM Calculator', category: 'Memory Sizing', summary: 'Determine whether 16GB, 32GB, or 64GB fits your IDE, gaming, and editing workflow.', dataBasis: 'ALGORITHMIC_ESTIMATE' },
  { id: 'monitor-calculator', name: 'Monitor Calculator', category: 'Display Optics', summary: 'Compute PPI sharpness, optimal viewing distance, and GPU refresh-rate pairing.', dataBasis: 'ALGORITHMIC_ESTIMATE' },
  { id: 'cpu-comparison', name: 'CPU Comparison', category: 'Benchmarks', summary: 'Compare single-core, multi-core, gaming index, TDP, and INR value side-by-side.', dataBasis: 'MEASURED_BENCHMARK' },
  { id: 'gpu-comparison', name: 'GPU Comparison', category: 'Benchmarks', summary: 'Compare VRAM, raster performance index, TDP, and price-per-performance.', dataBasis: 'MEASURED_BENCHMARK' },
  { id: 'laptop-vs-pc', name: 'Laptop vs PC Comparison', category: 'Buying Strategy', summary: 'Compare performance, upgradeability, and total cost at the same Indian Rupee budget.', dataBasis: 'ALGORITHMIC_ESTIMATE' },
  { id: 'game-requirements', name: 'Game System Requirements Checker', category: 'Compatibility', summary: 'Verify Minimum and Recommended eligibility across popular PC titles.', dataBasis: 'MEASURED_BENCHMARK' },
  { id: 'upgrade-planner', name: 'PC Upgrade Planner', category: 'Optimization', summary: 'Identify the single highest-impact upgrade for your current rig and INR budget.', dataBasis: 'ALGORITHMIC_ESTIMATE' },
  { id: 'price-drop-tracker', name: 'Price Drop Tracker', category: 'Market Intelligence', summary: 'Inspect 30-day reference price spreads and compute target buy-alert thresholds.', dataBasis: 'HYBRID' },
];

export function calculateFpsEstimate(cpuId: string, gpuId: string, gameId: string, resolution: '1080p' | '1440p' | '4k') {
  const cpu = CPU_BENCHMARKS.find((c) => c.id === cpuId) ?? CPU_BENCHMARKS[4];
  const gpu = GPU_BENCHMARKS.find((g) => g.id === gpuId) ?? GPU_BENCHMARKS[4];
  const game = GAME_PROFILES.find((g) => g.id === gameId) ?? GAME_PROFILES[0];

  const resScale = resolution === '1080p' ? 1.0 : resolution === '1440p' ? 0.72 : 0.44;
  const effectiveIndex = cpu.gamingIndex * game.cpuWeight + gpu.gamingIndex * (1 - game.cpuWeight);
  const rawFps = Math.round((game.baseFpsAtIndex80_1080p * (effectiveIndex / 80)) * resScale);
  const cappedFps = game.id === 'elden-ring' ? Math.min(60, rawFps) : Math.max(20, rawFps);
  const onePercentLow = Math.round(cappedFps * 0.72);

  return {
    dataType: 'ALGORITHMIC_ESTIMATE' as const,
    benchmarkSource: `${cpu.sourceNote} + ${gpu.sourceNote}`,
    averageFps: cappedFps,
    onePercentLowFps: onePercentLow,
    resolution,
    game: game.name,
    verdict:
      cappedFps >= 144
        ? 'Competitive High-Refresh Ready (144Hz+)'
        : cappedFps >= 60
          ? 'Smooth 60+ FPS Playable Experience'
          : 'Reduce quality preset or enable DLSS / FSR for 60 FPS',
  };
}

export function calculateBottleneck(cpuId: string, gpuId: string, resolution: '1080p' | '1440p' | '4k') {
  const cpu = CPU_BENCHMARKS.find((c) => c.id === cpuId) ?? CPU_BENCHMARKS[4];
  const gpu = GPU_BENCHMARKS.find((g) => g.id === gpuId) ?? GPU_BENCHMARKS[4];

  const gpuLoadFactor = resolution === '1080p' ? 1.0 : resolution === '1440p' ? 1.18 : 1.38;
  const adjustedCpu = cpu.gamingIndex * gpuLoadFactor;
  const diff = gpu.gamingIndex - adjustedCpu;
  const percent = Math.min(45, Math.max(0, Math.round(Math.abs(diff) * 0.65)));

  let limitingFactor: 'BALANCED' | 'CPU_LIMITED' | 'GPU_LIMITED' = 'BALANCED';
  if (percent > 10) {
    limitingFactor = diff > 0 ? 'CPU_LIMITED' : 'GPU_LIMITED';
  }

  return {
    dataType: 'ALGORITHMIC_ESTIMATE' as const,
    bottleneckPercent: percent,
    limitingFactor,
    cpuName: cpu.name,
    gpuName: gpu.name,
    resolution,
    explanation:
      limitingFactor === 'BALANCED'
        ? `Well-balanced pairing (${percent}% variance at ${resolution}). Neither component significantly holds back the other.`
        : limitingFactor === 'CPU_LIMITED'
          ? `Estimated ${percent}% CPU bottleneck at ${resolution}. Stepping up to 1440p or a faster CPU improves frame pacing.`
          : `Estimated ${percent}% GPU-bound workload at ${resolution}, which is normal and desirable for visual-heavy AAA gaming.`,
  };
}

export function calculatePsuWattage(cpuTdp: number, gpuTdp: number, storageCount: number, fansCount: number) {
  const baseSystem = 60 + storageCount * 8 + fansCount * 4;
  const estimatedPeakWatts = Math.round(cpuTdp + gpuTdp + baseSystem);
  const recommendedWatts = Math.max(450, Math.ceil((estimatedPeakWatts * 1.4) / 50) * 50);
  return {
    dataType: 'ALGORITHMIC_ESTIMATE' as const,
    estimatedPeakWatts,
    recommendedWatts,
    efficiencyRecommendation: recommendedWatts >= 750 ? '80+ Gold ATX 3.0' : '80+ Bronze / Gold',
  };
}
