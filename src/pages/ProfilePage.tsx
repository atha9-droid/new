import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { User, Bookmark, Wrench, LogOut, Check, Trash2, Shield, ArrowRight } from 'lucide-react';
import { useApp, type ProductWithPrice } from '../context/AppContext';
import { apiFetch, formatInr } from '../lib/api';
import { ProductCard } from '../components/ProductCard';
import type { SavedPCBuild } from '../../shared/types';

export function ProfilePage() {
  const { user, authLoading, setAuthModalOpen, updateProfile, logout } = useApp();
  const queryClient = useQueryClient();

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const savedQuery = useQuery({
    queryKey: ['user-saved-products', user?.id],
    enabled: Boolean(user),
    queryFn: () => apiFetch<{ savedIds: string[]; products: ProductWithPrice[] }>('/user/saved'),
  });

  const buildsQuery = useQuery({
    queryKey: ['user-saved-builds', user?.id],
    enabled: Boolean(user),
    queryFn: () => apiFetch<{ builds: SavedPCBuild[] }>('/user/builds'),
  });

  const startEditName = () => {
    setNameInput(user?.name ?? '');
    setProfileMessage(null);
    setProfileError(null);
    setEditingName(true);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nameInput.trim().length < 2) {
      setProfileError('Name must be at least 2 characters.');
      return;
    }
    setSavingName(true);
    setProfileError(null);
    try {
      await updateProfile(nameInput.trim());
      setEditingName(false);
      setProfileMessage('Profile name updated.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSavingName(false);
    }
  };

  const handleDeleteBuild = async (buildId: string) => {
    try {
      await apiFetch(`/user/builds/${encodeURIComponent(buildId)}`, { method: 'DELETE' });
      await queryClient.invalidateQueries({ queryKey: ['user-saved-builds', user?.id] });
    } catch {
      // Non-blocking error
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <div className="h-12 w-64 bg-[#101016] border border-[#222230] rounded-xl animate-pulse" />
        <div className="h-56 bg-[#101016] border border-[#222230] rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-[#101016] border border-[#242433] rounded-2xl p-8 sm:p-12 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#161622] border border-[#2A2A3B] flex items-center justify-center text-[#A78BFA]">
            <User className="w-7 h-7" />
          </div>
          <h1 className="font-display text-[30px] sm:text-[40px] font-bold text-white leading-tight">
            Sign in to View Your Profile
          </h1>
          <p className="text-[16px] sm:text-[17px] text-[#9CA3AF] max-w-lg mx-auto">
            Access your saved products, custom PC builds, and account preferences across visits with persistent session security.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-2 px-7 py-3.5 text-[16px] font-semibold text-white rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] hover:opacity-95 transition-opacity"
            >
              Sign In or Register
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const savedProducts = savedQuery.data?.products ?? [];
  const savedBuilds = buildsQuery.data?.builds ?? [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-6 border-b border-[#222230]">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#A78BFA] uppercase tracking-wider">Account</p>
          <h1 className="font-display text-[32px] sm:text-[44px] font-bold text-white leading-tight">
            Your ZanFest Profile
          </h1>
          <p className="text-[16px] text-[#9CA3AF]">
            Manage your account information, saved hardware shortlist, and custom PC builds.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 text-[15px] font-semibold text-[#E5E7EB] bg-[#15151E] hover:bg-[#1E1E2C] border border-[#2C2C3E] rounded-xl transition-colors self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </header>

      {/* Account Details Card */}
      <section className="bg-[#101016] border border-[#242433] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#7C3AED]/30 to-[#3B82F6]/30 border border-[#7C3AED]/40 flex items-center justify-center text-xl font-bold font-display text-white shrink-0">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-white">{user.name}</h2>
              <p className="text-[15px] text-[#9CA3AF]">{user.email}</p>
            </div>
          </div>

          {!editingName && (
            <button
              type="button"
              onClick={startEditName}
              className="px-4 py-2.5 text-[15px] font-medium text-[#E5E7EB] bg-[#15151E] hover:bg-[#1E1E2C] border border-[#2A2A3B] rounded-xl transition-colors self-start sm:self-auto"
            >
              Edit Name
            </button>
          )}
        </div>

        {editingName && (
          <form onSubmit={handleSaveName} className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-[#1F1F2D]">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              minLength={2}
              required
              aria-label="Full Name"
              className="flex-1 px-4 py-2.5 text-[15px] bg-[#07070A] border border-[#2A2A3B] rounded-xl text-white"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={savingName}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-[15px] font-semibold text-white bg-[#7C3AED] hover:bg-[#6D28D9] rounded-xl disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                {savingName ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => setEditingName(false)}
                className="px-4 py-2.5 text-[15px] text-[#9CA3AF] hover:text-white bg-[#15151E] border border-[#2A2A3B] rounded-xl"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {profileMessage && (
          <p className="text-sm text-emerald-300 bg-emerald-950/40 border border-emerald-900 rounded-xl px-4 py-2.5">
            {profileMessage}
          </p>
        )}
        {profileError && (
          <p role="alert" className="text-sm text-rose-300 bg-rose-950/40 border border-rose-900 rounded-xl px-4 py-2.5">
            {profileError}
          </p>
        )}

        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-4 border-t border-[#1F1F2D]">
          <div>
            <dt className="text-sm text-[#9CA3AF]">Account Role</dt>
            <dd className="text-[16px] font-semibold text-white mt-1 flex items-center gap-2">
              {user.role === 'ADMIN' && <Shield className="w-4 h-4 text-[#A78BFA]" />}
              {user.role === 'ADMIN' ? 'Administrator' : 'Member'}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-[#9CA3AF]">Saved Products</dt>
            <dd className="text-[16px] font-semibold text-white mt-1 tabular-nums">
              {savedProducts.length}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-[#9CA3AF]">Saved PC Builds</dt>
            <dd className="text-[16px] font-semibold text-white mt-1 tabular-nums">
              {savedBuilds.length}
            </dd>
          </div>
        </dl>
      </section>

      {/* Saved Products Section */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Bookmark className="w-5 h-5 text-[#60A5FA]" />
            <h2 className="font-display text-[26px] sm:text-[32px] font-bold text-white">
              Saved Products
            </h2>
          </div>
          <Link to="/products" className="text-[15px] font-medium text-[#A78BFA] hover:text-white">
            Explore Catalogue →
          </Link>
        </div>

        {savedQuery.isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 bg-[#101016] border border-[#222230] rounded-xl animate-pulse" />
            ))}
          </div>
        ) : savedProducts.length === 0 ? (
          <div className="bg-[#101016] border border-[#242433] rounded-2xl p-8 text-center space-y-3">
            <p className="text-[16px] text-[#9CA3AF]">
              You haven&apos;t saved any products yet. Bookmark laptops, components, or accessories to track them here.
            </p>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-[15px] font-semibold text-white bg-[#1B1B28] hover:bg-[#252538] border border-[#2E2E42] rounded-xl"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {savedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Saved PC Builds Section */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Wrench className="w-5 h-5 text-[#A78BFA]" />
            <h2 className="font-display text-[26px] sm:text-[32px] font-bold text-white">
              Saved PC Builds
            </h2>
          </div>
          <Link to="/pc-builder" className="text-[15px] font-medium text-[#A78BFA] hover:text-white">
            Open PC Builder →
          </Link>
        </div>

        {buildsQuery.isLoading ? (
          <div className="h-36 bg-[#101016] border border-[#222230] rounded-2xl animate-pulse" />
        ) : savedBuilds.length === 0 ? (
          <div className="bg-[#101016] border border-[#242433] rounded-2xl p-8 text-center space-y-3">
            <p className="text-[16px] text-[#9CA3AF]">
              No saved custom PC configurations yet. Build and save a rig in the PC Builder to revisit it anytime.
            </p>
            <Link
              to="/pc-builder"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-[15px] font-semibold text-white bg-[#1B1B28] hover:bg-[#252538] border border-[#2E2E42] rounded-xl"
            >
              Start a Custom Build
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {savedBuilds.map((build) => (
              <div
                key={build.id}
                className="bg-[#101016] border border-[#242433] rounded-2xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-xl font-bold text-white">{build.name}</h3>
                    <span className="text-sm font-semibold text-[#60A5FA] tabular-nums shrink-0">
                      {formatInr(build.totalPriceInr)}
                    </span>
                  </div>
                  <p className="text-sm text-[#9CA3AF]">
                    {Object.values(build.components).filter(Boolean).length} components · Status:{' '}
                    <span
                      className={
                        build.compatibilityStatus === 'COMPATIBLE'
                          ? 'text-emerald-400'
                          : build.compatibilityStatus === 'WARNING'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                      }
                    >
                      {build.compatibilityStatus}
                    </span>
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#1F1F2D]">
                  <Link
                    to={`/pc-builder?buildId=${encodeURIComponent(build.id)}`}
                    className="text-[15px] font-semibold text-[#A78BFA] hover:text-white"
                  >
                    Open in PC Builder →
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleDeleteBuild(build.id)}
                    aria-label={`Delete build ${build.name}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm text-rose-300 hover:bg-rose-950/50 border border-rose-900/60 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
