import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Bookmark, Menu, Search, ShieldCheck, User, X, LogOut } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AuthModal } from './AuthModal';
import { SearchModal } from './SearchModal';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'AI Recommender', to: '/recommender' },
  { label: 'PC Builder', to: '/pc-builder' },
  { label: 'Compare Prices', to: '/compare' },
  { label: 'Products', to: '/products' },
  { label: 'Digital Tools', to: '/tools' },
  { label: 'About', to: '/about' },
];

export function ZanFestWordmark() {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="14" fill="#13131C" stroke="#2C2C40" strokeWidth="2" />
        <path
          d="M16 20H48L24 44H48"
          stroke="url(#zanfest-mark-grad)"
          strokeWidth="6"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <defs>
          <linearGradient id="zanfest-mark-grad" x1="16" y1="20" x2="48" y2="44" gradientUnits="userSpaceOnUse">
            <stop stopColor="#8B5CF6" />
            <stop offset="1" stopColor="#3B82F6" />
          </linearGradient>
        </defs>
      </svg>
      <span className="font-display text-[15px] sm:text-xl font-extrabold tracking-[0.08em] sm:tracking-[0.14em] text-white">
        ZANFEST
      </span>
    </span>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    user,
    firebaseEmail,
    setAuthModalOpen,
    setSearchModalOpen,
    savedIds,
    logout,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const signedInIdentity = user?.name || firebaseEmail;

  return (
    <div className="min-h-screen flex flex-col bg-[#07070A] text-[#F8FAFC]">
      <header className="sticky top-0 z-40 bg-[#07070A]/92 backdrop-blur-md border-b border-[#1E1E2B]">
        <div className="max-w-[1380px] mx-auto px-3 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-2 sm:gap-4">
          <Link to="/" aria-label="ZanFest Home" className="shrink-0">
            <ZanFestWordmark />
          </Link>

          <nav aria-label="Main navigation" className="hidden xl:flex items-center gap-5">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-[15px] font-medium whitespace-nowrap shrink-0 transition-colors pb-1 border-b-2 ${
                    isActive
                      ? 'text-white border-[#7C3AED]'
                      : 'text-[#A8B0C2] border-transparent hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              aria-label="Open product search"
              className="inline-flex items-center gap-2 px-2.5 sm:px-3.5 py-2 text-[14px] font-medium text-[#E5E7EB] bg-[#12121A] hover:bg-[#1A1A26] border border-[#242434] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4" />
              <span className="hidden sm:inline">Search</span>
            </button>

            <Link
              to="/saved"
              aria-label={`Saved products (${savedIds.length})`}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-[14px] font-medium text-[#E5E7EB] bg-[#12121A] hover:bg-[#1A1A26] border border-[#242434] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <Bookmark className="w-4 h-4" />
              <span className="tabular-nums">{savedIds.length}</span>
            </Link>

            {signedInIdentity ? (
              <div className="hidden sm:flex items-center gap-2">
                {user?.role === 'ADMIN' && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[14px] font-semibold text-white bg-[#1D1730] border border-[#7C3AED]/60 rounded-xl whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#A78BFA]" />
                    Admin
                  </Link>
                )}
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-[14px] font-medium text-white bg-[#151521] hover:bg-[#1D1D2C] border border-[#2A2A3D] rounded-xl whitespace-nowrap shrink-0"
                  title="View your profile"
                >
                  <User className="w-4 h-4 text-[#A78BFA]" />
                  <span className="max-w-[110px] truncate">{signedInIdentity}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  aria-label="Sign out"
                  title="Sign out"
                  className="p-2 text-[#9CA3AF] hover:text-white bg-[#12121A] hover:bg-[#1A1A26] border border-[#242434] rounded-xl transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-[14px] font-semibold text-white bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] hover:opacity-95 rounded-xl transition-opacity whitespace-nowrap shrink-0"
              >
                <User className="w-4 h-4" />
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="xl:hidden p-2.5 text-[#D1D5DB] hover:text-white bg-[#12121A] border border-[#242434] rounded-xl"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Responsive Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-[#1E1E2B] bg-[#0B0B10] px-4 py-5 space-y-4">
            <nav aria-label="Mobile navigation" className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `px-4 py-3 text-[15px] font-medium rounded-xl border ${
                      isActive
                        ? 'bg-[#171724] text-white border-[#7C3AED]'
                        : 'bg-[#101016] text-[#A8B0C2] border-[#1F1F2E]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              {signedInIdentity && (
                <NavLink
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `px-4 py-3 text-[15px] font-medium rounded-xl border ${
                      isActive
                        ? 'bg-[#171724] text-white border-[#7C3AED]'
                        : 'bg-[#101016] text-[#A8B0C2] border-[#1F1F2E]'
                    }`
                  }
                >
                  My Profile
                </NavLink>
              )}
              <NavLink
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="px-4 py-3 text-[15px] font-medium rounded-xl border bg-[#101016] text-[#A78BFA] border-[#1F1F2E]"
              >
                Admin Dashboard
              </NavLink>
            </nav>

            <div className="pt-3 border-t border-[#1E1E2B] flex items-center justify-between gap-3">
              {signedInIdentity ? (
                <button
                  type="button"
                  onClick={() => {
                    void logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-3 text-[15px] font-semibold text-[#E5E7EB] bg-[#15151E] border border-[#2A2A3B] rounded-xl"
                >
                  Sign Out ({signedInIdentity})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthModalOpen(true);
                  }}
                  className="w-full py-3 text-[15px] font-semibold text-white rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6]"
                >
                  Sign In / Register
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#1E1E2B] bg-[#09090D] mt-24">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
            <div className="space-y-4 md:col-span-1">
              <ZanFestWordmark />
              <p className="text-[15px] text-[#E5E7EB] font-medium">Discover. Compare. Build. Upgrade.</p>
              <p className="text-[14px] text-[#9CA3AF] leading-relaxed">
                Your ultimate destination for smarter technology choices in India. Built around transparent specifications, exact variant comparisons, and engineering tools.
              </p>
            </div>

            <div className="space-y-3.5">
              <h3 className="font-display text-sm font-bold text-white tracking-wider uppercase">Platform</h3>
              <ul className="space-y-2.5 text-[15px] text-[#9CA3AF]">
                <li><Link to="/recommender" className="hover:text-white transition-colors">AI Tech Recommender</Link></li>
                <li><Link to="/pc-builder" className="hover:text-white transition-colors">Custom PC Builder</Link></li>
                <li><Link to="/compare" className="hover:text-white transition-colors">Price Comparison Engine</Link></li>
                <li><Link to="/products" className="hover:text-white transition-colors">Product Catalogue</Link></li>
                <li><Link to="/tools" className="hover:text-white transition-colors">Digital Tools Suite</Link></li>
              </ul>
            </div>

            <div className="space-y-3.5">
              <h3 className="font-display text-sm font-bold text-white tracking-wider uppercase">Account & Governance</h3>
              <ul className="space-y-2.5 text-[15px] text-[#9CA3AF]">
                <li><Link to="/profile" className="hover:text-white transition-colors">My Profile</Link></li>
                <li><Link to="/saved" className="hover:text-white transition-colors">Saved Products</Link></li>
                <li><Link to="/admin" className="hover:text-white transition-colors">Admin Dashboard</Link></li>
                <li><Link to="/about" className="hover:text-white transition-colors">About ZanFest</Link></li>
                <li><Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
              </ul>
            </div>

            <div className="space-y-3.5">
              <h3 className="font-display text-sm font-bold text-white tracking-wider uppercase">Legal</h3>
              <ul className="space-y-2.5 text-[15px] text-[#9CA3AF]">
                <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-white transition-colors">Terms and Conditions</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-[#1D1D28] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[14px] text-[#9CA3AF]">
            <p>
              Independent product discovery for Amazon India and Flipkart listings. All prices shown in INR (₹).
            </p>
            <p className="shrink-0">
              © {new Date().getFullYear()} ZanFest India.
            </p>
          </div>
        </div>
      </footer>

      <AuthModal />
      <SearchModal />
    </div>
  );
}
