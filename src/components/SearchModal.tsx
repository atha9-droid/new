import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { useApp, type ProductWithPrice } from '../context/AppContext';
import { apiFetch, formatInr } from '../lib/api';

export function SearchModal() {
  const { searchModalOpen, setSearchModalOpen } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ProductWithPrice[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!searchModalOpen) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiFetch<{ products: ProductWithPrice[] }>(
          `/products/search?q=${encodeURIComponent(query)}`
        );
        if (active) setResults(res.products.slice(0, 6));
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, searchModalOpen]);

  if (!searchModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchModalOpen(false);
    navigate(`/products?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 backdrop-blur-sm p-4 pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="Search ZanFest catalogue"
    >
      <div className="w-full max-w-2xl bg-[#101016] border border-[#262635] rounded-2xl overflow-hidden">
        <form onSubmit={handleSubmit} className="flex items-center gap-3 px-5 py-4 border-b border-[#222230]">
          <Search className="w-5 h-5 text-[#9CA3AF] shrink-0" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search laptops, GPUs, CPUs, model numbers (e.g. RTX 4060, LOQ 15, Ryzen 5 7600)..."
            className="flex-1 bg-transparent text-[15px] text-white placeholder-[#6B7280] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchModalOpen(false)}
            aria-label="Close search"
            className="p-2 text-[#9CA3AF] hover:text-white rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </form>

        <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto">
          {loading ? (
            <p className="text-sm text-[#9CA3AF] py-5 text-center">Searching catalogue...</p>
          ) : results.length === 0 ? (
            <p className="text-sm text-[#9CA3AF] py-5 text-center">
              No exact models matched. Try searching by category or ask the AI Recommender.
            </p>
          ) : (
            <ul className="divide-y divide-[#1D1D29]">
              {results.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchModalOpen(false);
                      navigate(`/products/${item.id}`);
                    }}
                    className="w-full flex items-center justify-between gap-4 py-3.5 px-3 text-left hover:bg-[#171722] rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-display text-base font-semibold text-white truncate">
                        {item.title}
                      </p>
                      <p className="text-[13px] text-[#9CA3AF] truncate">
                        {item.brand} · {item.category} · {item.modelNumber}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-base font-bold text-white tabular-nums">
                        {formatInr(item.lowestPriceInr)}
                      </p>
                      <p className="text-[13px] text-[#9CA3AF]">Reference</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-3 border-t border-[#1F1F2C] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setSearchModalOpen(false);
                navigate(`/recommender${query ? `?q=${encodeURIComponent(query)}` : ''}`);
              }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A78BFA] hover:text-white transition-colors cursor-pointer"
            >
              Ask AI Tech Recommender instead
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="text-sm text-[#9CA3AF] hover:text-white cursor-pointer"
            >
              View all catalogue results
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
