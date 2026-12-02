import { Link } from 'react-router-dom';
import { ShieldCheck, Cpu, Scale, Sparkles, ArrowRight } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center border-b border-[#262635] pb-14">
        <div className="lg:col-span-7 space-y-6">
          <p className="text-[13px] uppercase tracking-[0.22em] text-[#A78BFA] font-semibold">
            About ZanFest
          </p>
          <h1 className="font-display text-[34px] sm:text-[48px] font-bold tracking-tight text-white leading-[1.1]">
            Discover. Compare. Build. Upgrade.
          </h1>
          <p className="text-base sm:text-[18px] text-[#CBD5E1] leading-relaxed max-w-2xl">
            ZanFest is an Indian technology discovery, hardware comparison, and PC engineering
            platform built to help students, gamers, creators, and professionals make every rupee
            count.
          </p>
          <p className="text-base text-[#9CA3AF] leading-relaxed max-w-2xl">
            Buying hardware in India often means navigating confusing model numbers, mismatched RAM
            or GPU variants, expired retailer listings, and sponsored hype. ZanFest combines
            natural-language AI requirement extraction with deterministic engineering rules and clean
            direct links to Amazon India and Flipkart so every recommendation stays grounded in real
            specifications and your exact budget ceiling.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              to="/recommender"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] text-white text-[15px] font-semibold hover:opacity-90 transition-opacity"
            >
              <Sparkles className="w-4 h-4" />
              Try AI Tech Recommender
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-[#262635] text-white text-[15px] font-semibold hover:border-[#3B82F6] transition-colors"
            >
              Contact the Team
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="border border-[#262635] bg-[#101016] rounded-2xl overflow-hidden">
            <img
              src="/src/assets/images/zanfest_editorial_craft_1796146359746.jpg"
              alt="Precision hardware architecture studio representing ZanFest engineering methodology"
              loading="lazy"
              className="w-full h-72 sm:h-80 object-cover"
            />
            <div className="p-5 border-t border-[#262635] text-sm text-[#9CA3AF]">
              ZanFest Editorial &amp; Hardware Verification Methodology — India (INR ₹)
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-7">
        {[
          {
            icon: Scale,
            title: 'Exact-Variant Comparison',
            body: 'We never merge an 8GB RAM laptop listing with a 16GB RAM model. Every comparison locks onto the exact model number and configuration SKU across Amazon India and Flipkart.',
          },
          {
            icon: Cpu,
            title: 'Engineering-First PC Builder',
            body: 'Every custom PC build validates CPU socket, motherboard chipset, DDR4/DDR5 generation, GPU chassis clearance, cooler height, and PSU wattage headroom across 26 hardware categories.',
          },
          {
            icon: ShieldCheck,
            title: 'Zero Fabricated Prices',
            body: 'Retailer APIs that are not yet authorized are clearly labeled Disconnected, and development reference listings are transparently disclosed with verification timestamps.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="bg-[#101016] border border-[#262635] rounded-2xl p-7 space-y-4"
            >
              <Icon className="w-6 h-6 text-[#A78BFA]" />
              <h2 className="font-display text-[22px] font-bold text-white leading-snug">
                {item.title}
              </h2>
              <p className="text-[15px] text-[#9CA3AF] leading-relaxed">{item.body}</p>
            </div>
          );
        })}
      </section>
    </div>
  );
}
