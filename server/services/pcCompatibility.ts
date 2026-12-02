import type {
  CompatibilityIssue,
  PCBuildSlot,
  PCCompatibilityReport,
  ProductRecord,
} from '../../shared/types.ts';

function getLowestPrice(product: ProductRecord): number {
  const valid = product.listings.filter(
    (l) => l.availability === 'AVAILABLE' || l.availability === 'LIMITED'
  );
  const pool = valid.length > 0 ? valid : product.listings;
  return pool.length > 0 ? Math.min(...pool.map((l) => l.priceInr)) : 0;
}

/**
 * Validates full PC component compatibility across socket, chipset, RAM generation,
 * GPU physical clearance, CPU cooler socket & height clearance, PSU wattage + power connectors,
 * motherboard form factor, and storage interfaces. Never silently approves an incompatible build.
 */
export function validatePCBuild(
  selectedIds: Partial<Record<PCBuildSlot, string>>,
  catalog: ProductRecord[]
): PCCompatibilityReport {
  const byId = new Map(catalog.map((p) => [p.id, p]));
  const picked: Partial<Record<PCBuildSlot, ProductRecord>> = {};

  let totalPriceInr = 0;
  let estimatedWattage = 55; // Base motherboard + fans + RAM overhead

  (Object.keys(selectedIds) as PCBuildSlot[]).forEach((slot) => {
    const id = selectedIds[slot];
    if (!id) return;
    const product = byId.get(id);
    if (!product) return;
    picked[slot] = product;
    totalPriceInr += getLowestPrice(product);
    if (product.specifications.tdpWatts) {
      estimatedWattage += product.specifications.tdpWatts;
    }
  });

  const issues: CompatibilityIssue[] = [];
  const checksPassed: string[] = [];
  const alternatives: PCCompatibilityReport['alternatives'] = {};

  const { cpu, gpu, motherboard, ram, ssd, hdd, psu, cabinet, cooler } = picked;

  // 1. CPU Socket vs Motherboard Socket & Chipset
  if (cpu && motherboard) {
    if (cpu.specifications.socket !== motherboard.specifications.socket) {
      issues.push({
        severity: 'ERROR',
        code: 'SOCKET_MISMATCH',
        title: 'CPU & Motherboard Socket Incompatible',
        message: `${cpu.title} uses socket ${cpu.specifications.socket}, which cannot install in ${motherboard.title} (${motherboard.specifications.socket} / ${motherboard.specifications.chipset}).`,
        slots: ['cpu', 'motherboard'],
      });
      alternatives.motherboard = catalog
        .filter(
          (p) =>
            p.categorySlug === 'motherboards' &&
            p.specifications.socket === cpu.specifications.socket
        )
        .map((p) => ({
          id: p.id,
          title: p.title,
          priceInr: getLowestPrice(p),
          reason: `Matches ${cpu.specifications.socket} socket`,
        }));
    } else {
      checksPassed.push(
        `CPU socket ${cpu.specifications.socket} matches ${motherboard.specifications.chipset} motherboard.`
      );
    }
  }

  // 2. RAM Generation vs Motherboard Supported Memory Type
  if (ram && motherboard) {
    if (ram.specifications.ramType !== motherboard.specifications.supportedRamType) {
      issues.push({
        severity: 'ERROR',
        code: 'RAM_TYPE_MISMATCH',
        title: 'Memory Generation Incompatible',
        message: `${ram.title} is ${ram.specifications.ramType}, while ${motherboard.title} exclusively supports ${motherboard.specifications.supportedRamType}.`,
        slots: ['ram', 'motherboard'],
      });
      alternatives.ram = catalog
        .filter(
          (p) =>
            (p.categorySlug === 'ddr4-ram' || p.categorySlug === 'ddr5-ram' || p.categorySlug === 'ram') &&
            p.specifications.ramType === motherboard.specifications.supportedRamType
        )
        .map((p) => ({
          id: p.id,
          title: p.title,
          priceInr: getLowestPrice(p),
          reason: `Compatible ${motherboard.specifications.supportedRamType} memory`,
        }));
    } else {
      checksPassed.push(
        `${ram.specifications.ramType} memory matches motherboard ${motherboard.specifications.supportedRamType} slots.`
      );
    }
  }

  // 3. RAM vs CPU Platform Check (when motherboard not yet picked)
  if (ram && cpu && !motherboard && cpu.specifications.socket === 'AM5' && ram.specifications.ramType !== 'DDR5') {
    issues.push({
      severity: 'ERROR',
      code: 'AM5_REQUIRES_DDR5',
      title: 'AM5 Platform Requires DDR5 RAM',
      message: `${cpu.title} (AM5) requires DDR5 memory; ${ram.title} is ${ram.specifications.ramType}.`,
      slots: ['cpu', 'ram'],
    });
  }

  // 4. GPU Physical Length vs Cabinet Clearance
  if (gpu && cabinet) {
    const gpuLen = gpu.specifications.gpuLengthMm ?? 0;
    const maxLen = cabinet.specifications.maxGpuLengthMm ?? 999;
    if (gpuLen > maxLen) {
      issues.push({
        severity: 'ERROR',
        code: 'GPU_CLEARANCE_EXCEEDED',
        title: 'GPU Exceeds Cabinet Length Clearance',
        message: `${gpu.title} measures ${gpuLen}mm, exceeding ${cabinet.title}'s maximum ${maxLen}mm GPU clearance by ${gpuLen - maxLen}mm.`,
        slots: ['gpu', 'cabinet'],
      });
      alternatives.cabinet = catalog
        .filter(
          (p) =>
            p.categorySlug === 'cabinets' &&
            (p.specifications.maxGpuLengthMm ?? 0) >= gpuLen
        )
        .map((p) => ({
          id: p.id,
          title: p.title,
          priceInr: getLowestPrice(p),
          reason: `Fits up to ${p.specifications.maxGpuLengthMm}mm GPUs`,
        }));
    } else if (gpuLen > 0) {
      checksPassed.push(
        `GPU length (${gpuLen}mm) fits inside cabinet clearance (${maxLen}mm max).`
      );
    }
  }

  // 5. Motherboard Form Factor vs Cabinet Support
  if (motherboard && cabinet) {
    const ff = motherboard.specifications.formFactor;
    const supported = cabinet.specifications.supportedFormFactors ?? [];
    if (ff && supported.length > 0 && !supported.includes(ff)) {
      issues.push({
        severity: 'ERROR',
        code: 'FORM_FACTOR_MISMATCH',
        title: 'Motherboard Form Factor Unsupported by Cabinet',
        message: `${motherboard.title} is ${ff}, which is not supported by ${cabinet.title} (supports ${supported.join(', ')}).`,
        slots: ['motherboard', 'cabinet'],
      });
    } else if (ff) {
      checksPassed.push(`Cabinet supports ${ff} motherboard mounting.`);
    }
  }

  // 6. CPU Cooler Socket & Height vs Cabinet Clearance
  if (cooler && cpu) {
    const sockets = cooler.specifications.supportedSockets ?? [];
    if (cpu.specifications.socket && !sockets.includes(cpu.specifications.socket)) {
      issues.push({
        severity: 'ERROR',
        code: 'COOLER_SOCKET_UNSUPPORTED',
        title: 'CPU Cooler Missing Socket Bracket',
        message: `${cooler.title} does not list mounting support for socket ${cpu.specifications.socket}.`,
        slots: ['cooler', 'cpu'],
      });
    } else if (cpu.specifications.socket) {
      checksPassed.push(`CPU cooler supports ${cpu.specifications.socket} mounting.`);
    }
  }

  if (cooler && cabinet) {
    const height = cooler.specifications.coolerHeightMm ?? 0;
    const maxHeight = cabinet.specifications.maxCoolerHeightMm ?? 999;
    if (height > maxHeight) {
      issues.push({
        severity: 'ERROR',
        code: 'COOLER_HEIGHT_EXCEEDED',
        title: 'CPU Cooler Too Tall for Cabinet',
        message: `${cooler.title} is ${height}mm tall, exceeding ${cabinet.title}'s ${maxHeight}mm cooler limit.`,
        slots: ['cooler', 'cabinet'],
      });
    } else if (height > 0) {
      checksPassed.push(`CPU cooler height (${height}mm) clears cabinet side panel (${maxHeight}mm max).`);
    }
  }

  // 7. PSU Wattage & Power Connectors
  const recommendedPsuWatts = Math.max(
    gpu?.specifications.recommendedPsuWatts ?? 450,
    Math.ceil((estimatedWattage * 1.35) / 50) * 50
  );

  if (psu) {
    const psuWattage = psu.specifications.wattage ?? 0;
    if (psuWattage < estimatedWattage * 1.15) {
      issues.push({
        severity: 'ERROR',
        code: 'PSU_UNDERPOWERED',
        title: 'Power Supply Wattage Insufficient',
        message: `Selected ${psuWattage}W PSU is too low for the estimated ${estimatedWattage}W peak load (recommended minimum ${recommendedPsuWatts}W).`,
        slots: ['psu', 'gpu', 'cpu'],
      });
      alternatives.psu = catalog
        .filter(
          (p) =>
            p.categorySlug === 'power-supplies' &&
            (p.specifications.wattage ?? 0) >= recommendedPsuWatts
        )
        .map((p) => ({
          id: p.id,
          title: p.title,
          priceInr: getLowestPrice(p),
          reason: `${p.specifications.wattage}W meets ${recommendedPsuWatts}W target`,
        }));
    } else if (psuWattage < recommendedPsuWatts) {
      issues.push({
        severity: 'WARNING',
        code: 'PSU_HEADROOM_TIGHT',
        title: 'Tight PSU Headroom',
        message: `${psuWattage}W will power this system (${estimatedWattage}W est.), but ${recommendedPsuWatts}W is recommended for transient spikes and future upgrades.`,
        slots: ['psu'],
      });
    } else {
      checksPassed.push(`PSU wattage (${psuWattage}W) comfortably covers ${estimatedWattage}W estimated load.`);
    }

    if (gpu?.specifications.powerConnector === '1x 12VHPWR') {
      const connectors = psu.specifications.psuConnectors ?? [];
      if (!connectors.includes('1x 12VHPWR')) {
        issues.push({
          severity: 'WARNING',
          code: 'PSU_MISSING_NATIVE_12VHPWR',
          title: 'PSU Lacks Native 12VHPWR Cable',
          message: `${gpu.title} uses a 12VHPWR connector. Your PSU lacks a native ATX 3.0 12VHPWR cable and will require the bundled dual 8-pin adapter.`,
          slots: ['psu', 'gpu'],
        });
      } else {
        checksPassed.push('PSU provides a native ATX 3.0 12VHPWR connector for the selected GPU.');
      }
    }
  }

  // 8. Storage Interface Checks
  if (ssd && motherboard) {
    if (ssd.specifications.storageInterface === 'M.2 NVMe' && (motherboard.specifications.m2Slots ?? 0) < 1) {
      issues.push({
        severity: 'ERROR',
        code: 'NO_M2_SLOTS',
        title: 'No M.2 NVMe Slot Available',
        message: `${motherboard.title} does not provide an M.2 NVMe slot for ${ssd.title}.`,
        slots: ['ssd', 'motherboard'],
      });
    } else {
      checksPassed.push(`Motherboard provides ${motherboard.specifications.m2Slots ?? 1} M.2 NVMe slot(s) for SSD.`);
    }
  }

  if (hdd && motherboard) {
    if ((motherboard.specifications.sataPorts ?? 0) < 1) {
      issues.push({
        severity: 'ERROR',
        code: 'NO_SATA_PORTS',
        title: 'No SATA Port Available',
        message: `${motherboard.title} has no available SATA ports for ${hdd.title}.`,
        slots: ['hdd', 'motherboard'],
      });
    } else {
      checksPassed.push(`Motherboard provides ${motherboard.specifications.sataPorts ?? 4} SATA ports for HDD storage.`);
    }
  }

  // 9. Missing Discrete GPU warning on F-series CPUs without iGPU
  if (cpu && !gpu && /14400f|12400f/i.test(cpu.title)) {
    issues.push({
      severity: 'WARNING',
      code: 'CPU_NO_IGPU',
      title: 'Discrete Graphics Card Required for Display Output',
      message: `${cpu.title} does not include integrated graphics. Add a discrete GPU to output video.`,
      slots: ['cpu', 'gpu'],
    });
  }

  const hasError = issues.some((i) => i.severity === 'ERROR');
  const hasWarning = issues.some((i) => i.severity === 'WARNING');

  return {
    status: hasError ? 'INCOMPATIBLE' : hasWarning ? 'WARNING' : 'COMPATIBLE',
    estimatedWattage,
    recommendedPsuWatts,
    totalPriceInr,
    issues,
    checksPassed,
    alternatives,
  };
}
