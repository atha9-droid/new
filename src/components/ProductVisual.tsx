import { useState } from 'react';
import { Cpu, Monitor, Smartphone, Laptop, HardDrive, Headphones, Speaker, Router, Keyboard, Mouse } from 'lucide-react';
import type { ProductRecord } from '../../shared/types';

interface ProductVisualProps {
  product: Pick<
    ProductRecord,
    'sku' | 'brand' | 'categorySlug' | 'modelNumber' | 'variantLabel' | 'imageUrl' | 'imageSource'
  > & { title?: string };
  className?: string;
}

function getCategoryIcon(slug: string) {
  if (slug.includes('laptop')) return Laptop;
  if (slug.includes('processor') || slug === 'motherboards' || slug.includes('ram')) return Cpu;
  if (slug.includes('monitor')) return Monitor;
  if (slug === 'smartphones' || slug === 'tablets') return Smartphone;
  if (slug.includes('ssd') || slug === 'hdd') return HardDrive;
  if (slug === 'headphones') return Headphones;
  if (slug === 'speakers') return Speaker;
  if (slug === 'networking') return Router;
  if (slug === 'keyboards') return Keyboard;
  if (slug === 'gaming-mice') return Mouse;
  return Cpu;
}

/**
 * Displays the genuine, individual official manufacturer/Wikimedia product photograph when available.
 * If an official product photo is not yet attached or fails to load, displays a clean, honest
 * per-SKU fallback card (never reusing another product's photo or AI-generated placeholder imagery).
 */
export function ProductVisual({ product, className = '' }: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const hasGenuineImage = Boolean(product.imageUrl && !imgFailed);

  if (hasGenuineImage) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-b from-[#171723] to-[#0E0E15] border-b border-[#222230] flex items-center justify-center p-5 ${className}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-xl bg-white/[0.03] border border-white/[0.04]"
        />
        <img
          src={product.imageUrl!}
          alt={product.title || `${product.brand} ${product.modelNumber}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="relative z-10 max-h-full max-w-full w-auto h-auto object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const Icon = getCategoryIcon(product.categorySlug);

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#14141F] via-[#0E0E16] to-[#121220] border-b border-[#222230] flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
      aria-label={`Official photo unavailable for ${product.brand} ${product.modelNumber}`}
    >
      <div className="w-12 h-12 rounded-xl bg-[#1A1A28] border border-[#2C2C40] flex items-center justify-center text-[#A78BFA] mb-3">
        <Icon className="w-6 h-6" />
      </div>
      <p className="font-display text-sm font-bold text-[#F3F4F6] tracking-wide uppercase">
        {product.brand}
      </p>
      <p className="text-[13px] text-[#9CA3AF] mt-0.5 tabular-nums">{product.modelNumber}</p>
      <p className="text-[12px] text-[#6B7280] mt-2">Official product photo pending</p>
    </div>
  );
}
