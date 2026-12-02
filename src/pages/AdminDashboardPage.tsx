import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  AlertTriangle,
  Link2Off,
  Sliders,
  BarChart3,
  Store,
  Package,
  Lock,
  Activity,
} from 'lucide-react';
import { apiFetch, formatInr, formatRelativeTime } from '../lib/api';
import { useApp, type ProductWithPrice } from '../context/AppContext';
import type {
  AdminSettingsState,
  ProductListing,
  RetailerRecord,
  ScoringWeights,
  SyncLogEntry,
} from '../../shared/types';

type AdminTab = 'overview' | 'products' | 'sync' | 'settings' | 'analytics';

interface DashboardPayload {
  overview: {
    totalProducts: number;
    totalCategories: number;
    totalBrands: number;
    totalListings: number;
    connectedRetailers: number;
    totalRetailers: number;
    brokenLinksCount: number;
    staleListingsCount: number;
    outOfStockCount: number;
    savedBuildsCount: number;
    registeredUsersCount: number;
  };
  retailers: RetailerRecord[];
  brokenLinks: Array<ProductListing & { productTitle: string; modelNumber: string }>;
  staleListings: Array<ProductListing & { productTitle: string; modelNumber: string }>;
  recentSyncLogs: SyncLogEntry[];
  settings: AdminSettingsState;
}

interface AnalyticsPayload {
  popularSearches: Array<{ query: string; count: number }>;
  categoryDistribution: Array<{ slug: string; name: string; productCount: number }>;
  usersCount: number;
  buildsCount: number;
}

export function AdminDashboardPage() {
  const { user, loginWithCredentials, claimAdmin } = useApp();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [authEmail, setAuthEmail] = useState('admin@zanfest.in');
  const [authPasscode, setAuthPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Add Product form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProduct, setNewProduct] = useState({
    title: '',
    brand: '',
    categorySlug: 'gaming-laptops',
    modelNumber: '',
    variantLabel: '',
    shortSummary: '',
    manufacturerUrl: 'https://www.asus.com/in/',
    imageUrl: '',
    priceInr: 64990,
    performanceScore: 78,
    gamingScore: 76,
    productivityScore: 74,
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editTitle, setEditTitle] = useState<string>('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Settings local draft
  const [draftWeights, setDraftWeights] = useState<ScoringWeights | null>(null);

  const bootstrapQuery = useQuery({
    queryKey: ['admin-bootstrap-status'],
    queryFn: () => apiFetch<{ claimAvailable: boolean }>('/admin/bootstrap-status'),
    enabled: !user || user.role !== 'ADMIN',
  });

  const dashboardQuery = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => apiFetch<DashboardPayload>('/admin/dashboard'),
    enabled: user?.role === 'ADMIN',
  });

  const productsQuery = useQuery({
    queryKey: ['admin-products-list'],
    queryFn: () => apiFetch<{ products: ProductWithPrice[] }>('/products?limit=100'),
    enabled: user?.role === 'ADMIN' && activeTab === 'products',
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories-admin'],
    queryFn: () =>
      apiFetch<{ categories: Array<{ slug: string; name: string; group: string; productCount: number }> }>(
        '/products/categories'
      ),
    enabled: user?.role === 'ADMIN',
  });

  const syncLogsQuery = useQuery({
    queryKey: ['admin-sync-logs'],
    queryFn: () => apiFetch<{ logs: SyncLogEntry[] }>('/admin/sync-logs'),
    enabled: user?.role === 'ADMIN' && activeTab === 'sync',
  });

  const analyticsQuery = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () => apiFetch<AnalyticsPayload>('/admin/analytics'),
    enabled: user?.role === 'ADMIN' && activeTab === 'analytics',
  });

  const healthQuery = useQuery({
    queryKey: ['api-health'],
    queryFn: () =>
      apiFetch<{
        status: string;
        service: string;
        timestamp: string;
        catalogCount: number;
        connectedRetailers: number;
        totalRetailers: number;
      }>('/health'),
    enabled: user?.role === 'ADMIN',
  });

  // Sync settings draft when loaded
  React.useEffect(() => {
    if (dashboardQuery.data?.settings && !draftWeights) {
      setDraftWeights(dashboardQuery.data.settings.scoringWeights);
    }
  }, [dashboardQuery.data, draftWeights]);

  const toggleRetailerMutation = useMutation({
    mutationFn: ({ slug, isEnabled }: { slug: string; isEnabled: boolean }) =>
      apiFetch(`/admin/retailers/${encodeURIComponent(slug)}`, {
        method: 'PUT',
        body: JSON.stringify({ isEnabled }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setStatusBanner('Retailer activation updated.');
    },
  });

  const runSyncMutation = useMutation({
    mutationFn: (jobType: string) =>
      apiFetch<{ ok: boolean; notice: string }>('/admin/sync', {
        method: 'POST',
        body: JSON.stringify({ jobType }),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['admin-sync-logs'] });
      setStatusBanner(res.notice);
    },
  });

  const addProductMutation = useMutation({
    mutationFn: () =>
      apiFetch('/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          ...newProduct,
          priceInr: Number(newProduct.priceInr),
          performanceScore: Number(newProduct.performanceScore),
          gamingScore: Number(newProduct.gamingScore),
          productivityScore: Number(newProduct.productivityScore),
          specifications: {},
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setShowAddForm(false);
      setNewProduct({
        title: '',
        brand: '',
        categorySlug: 'gaming-laptops',
        modelNumber: '',
        variantLabel: '',
        shortSummary: '',
        manufacturerUrl: 'https://www.asus.com/in/',
        imageUrl: '',
        priceInr: 64990,
        performanceScore: 78,
        gamingScore: 76,
        productivityScore: 74,
      });
      setStatusBanner('New catalog product added and verified.');
    },
    onError: (err: Error) => {
      setStatusBanner(`Could not add product: ${err.message}`);
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: ({ id, title, priceInr }: { id: string; title: string; priceInr: number }) =>
      apiFetch(`/admin/products/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify({ title, priceInr }),
      }),
    onSuccess: () => {
      setEditingId(null);
      queryClient.invalidateQueries({ queryKey: ['admin-products-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setStatusBanner('Product record updated.');
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setStatusBanner('Product removed from catalogue.');
    },
  });

  const saveSettingsMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ settings: AdminSettingsState }>('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          scoringWeights: draftWeights ?? undefined,
        }),
      }),
    onSuccess: (res) => {
      setDraftWeights(res.settings.scoringWeights);
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setStatusBanner('AI recommendation scoring weights saved.');
    },
    onError: (err: Error) => {
      setStatusBanner(`Failed to save settings: ${err.message}`);
    },
  });

  async function handleAdminAuth(e: React.FormEvent, mode: 'login' | 'claim') {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      if (mode === 'claim') {
        await claimAdmin(authEmail.trim(), authPasscode);
      } else {
        const loggedIn = await loginWithCredentials(authEmail.trim(), authPasscode);
        if (loggedIn.role !== 'ADMIN') {
          setAuthError('This account does not have Administrator privileges.');
        }
      }
      setAuthPasscode('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  // ==================== RBAC GATE ====================
  if (!user || user.role !== 'ADMIN') {
    const claimAvailable = bootstrapQuery.data?.claimAvailable ?? false;

    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 space-y-6">
        <div className="bg-[#101016] border border-[#262635] p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#15151E] border border-[#262635] flex items-center justify-center text-[#7C3AED]">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[13px] uppercase tracking-[0.2em] text-[#A78BFA] font-semibold">
                Restricted Operations
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                ZanFest Admin Dashboard
              </h1>
            </div>
          </div>

          {user && user.role !== 'ADMIN' && (
            <div className="bg-[#2A1215] border border-[#EF4444]/40 rounded-xl p-4 flex items-start gap-3 text-sm text-[#FCA5A5]">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Administrator role required</p>
                <p className="text-sm mt-1">
                  You are signed in as {user.email} (Standard User). Sign in with an administrator
                  account to manage catalogue listings, retailer feeds, and AI scoring weights.
                </p>
              </div>
            </div>
          )}

          {claimAvailable ? (
            <div className="space-y-4">
              <div className="bg-[#15151E] border border-[#3B82F6]/40 p-4 text-xs text-[#CBD5E1] leading-relaxed">
                <span className="font-semibold text-white">First-Run Admin Setup:</span> No
                administrator passcode is configured yet. Create your initial admin credentials
                below (or set <code className="text-[#3B82F6]">ADMIN_PASSCODE</code> in server
                environment secrets). This bootstrap locks permanently once claimed.
              </div>
              <form onSubmit={(e) => handleAdminAuth(e, 'claim')} className="space-y-4">
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">Admin Email</label>
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#07070A] border border-[#262635] text-white text-sm focus:outline-none focus:border-[#7C3AED]"
                    placeholder="admin@zanfest.in"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1.5">
                    Create Admin Passcode (min 8 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={authPasscode}
                    onChange={(e) => setAuthPasscode(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#07070A] border border-[#262635] text-white text-sm focus:outline-none focus:border-[#7C3AED]"
                    placeholder="Enter strong passcode"
                  />
                </div>
                {authError && <p className="text-xs text-[#EF4444]">{authError}</p>}
                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] text-white text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
                >
                  {authSubmitting ? 'Initializing Admin...' : 'Initialize & Enter Admin Dashboard'}
                </button>
              </form>
            </div>
          ) : (
            <form onSubmit={(e) => handleAdminAuth(e, 'login')} className="space-y-4">
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1.5">Admin Email</label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#07070A] border border-[#262635] text-white text-sm focus:outline-none focus:border-[#7C3AED]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1.5">Admin Password</label>
                <input
                  type="password"
                  required
                  value={authPasscode}
                  onChange={(e) => setAuthPasscode(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#07070A] border border-[#262635] text-white text-sm focus:outline-none focus:border-[#7C3AED]"
                />
              </div>
              {authError && <p className="text-xs text-[#EF4444]">{authError}</p>}
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3 bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] text-white text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
              >
                {authSubmitting ? 'Verifying...' : 'Sign In as Administrator'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const overview = dashboardQuery.data?.overview;
  const retailers = dashboardQuery.data?.retailers ?? [];
  const brokenLinks = dashboardQuery.data?.brokenLinks ?? [];
  const staleListings = dashboardQuery.data?.staleListings ?? [];
  const weightSum = draftWeights
    ? draftWeights.budget +
      draftWeights.performance +
      draftWeights.specifications +
      draftWeights.availability +
      draftWeights.priceToPerformance +
      draftWeights.userPreferences
    : 100;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#262635] pb-6">
        <div className="space-y-2">
          <p className="text-[13px] uppercase tracking-[0.2em] text-[#A78BFA] font-semibold">
            Operations Control Center
          </p>
          <h1 className="font-display text-[32px] sm:text-[42px] font-bold text-white tracking-tight leading-tight">
            Admin Dashboard
          </h1>
          <p className="text-sm text-[#9CA3AF]">
            Signed in as {user.email} • RBAC Verified Session
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => runSyncMutation.mutate('PRICE_SYNC')}
            disabled={runSyncMutation.isPending}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#15151E] border border-[#262635] text-white text-sm font-semibold hover:border-[#3B82F6] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${runSyncMutation.isPending ? 'animate-spin' : ''}`} />
            Run Price Sync
          </button>
          <button
            type="button"
            onClick={() => runSyncMutation.mutate('URL_VERIFICATION')}
            disabled={runSyncMutation.isPending}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#15151E] border border-[#262635] text-white text-sm font-semibold hover:border-[#7C3AED] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4 text-[#A78BFA]" />
            Verify Listing URLs
          </button>
        </div>
      </div>

      {statusBanner && (
        <div className="bg-[#15151E] border border-[#3B82F6]/40 rounded-xl px-5 py-3.5 flex items-center justify-between gap-4 text-sm text-[#E2E8F0]">
          <span>{statusBanner}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-[#9CA3AF] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#262635] pb-4">
        {(
          [
            { id: 'overview', label: 'Overview & Retailers', icon: Store },
            { id: 'products', label: 'Catalogue CRUD', icon: Package },
            { id: 'sync', label: 'Links & Sync Logs', icon: Link2Off },
            { id: 'settings', label: 'AI Scoring Weights', icon: Sliders },
            { id: 'analytics', label: 'Analytics & Health', icon: BarChart3 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#15151E] border-[#7C3AED] text-white'
                  : 'border-transparent text-[#9CA3AF] hover:text-white hover:bg-[#101016]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ==================== OVERVIEW TAB ==================== */}
      {activeTab === 'overview' && overview && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Catalogue Products', value: overview.totalProducts, sub: `${overview.totalCategories} categories • ${overview.totalBrands} brands` },
              { label: 'Tracked Listings', value: overview.totalListings, sub: `${overview.outOfStockCount} out of stock` },
              { label: 'Retailer Feeds', value: `${overview.connectedRetailers} / ${overview.totalRetailers}`, sub: 'Connected official APIs' },
              { label: 'Link & Freshness Alerts', value: overview.brokenLinksCount + overview.staleListingsCount, sub: `${overview.brokenLinksCount} broken • ${overview.staleListingsCount} stale` },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-[#101016] border border-[#262635] p-5 space-y-2">
                <p className="text-xs text-[#9CA3AF]">{kpi.label}</p>
                <p className="text-2xl font-bold text-white tabular-nums">{kpi.value}</p>
                <p className="text-[11px] text-[#9CA3AF]">{kpi.sub}</p>
              </div>
            ))}
          </div>

          {/* Retailers Table */}
          <div className="bg-[#101016] border border-[#262635]">
            <div className="px-5 py-4 border-b border-[#262635] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-white">Retailer API Integrations</h2>
                <p className="text-xs text-[#9CA3AF]">
                  Unconfigured official feeds remain honestly marked DISCONNECTED. Zero fabricated live pulls.
                </p>
              </div>
              <span className="text-xs text-[#9CA3AF] tabular-nums">
                {overview.connectedRetailers} active credentials
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#262635] text-[#9CA3AF] bg-[#15151E]">
                    <th className="py-3 px-4 font-semibold">Retailer</th>
                    <th className="py-3 px-4 font-semibold">Official Integration</th>
                    <th className="py-3 px-4 font-semibold">Allowed Domain</th>
                    <th className="py-3 px-4 font-semibold">API Status</th>
                    <th className="py-3 px-4 font-semibold">Enabled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262635]">
                  {retailers.map((r) => (
                    <tr key={r.id} className="hover:bg-[#15151E]/60">
                      <td className="py-3.5 px-4 font-semibold text-white">{r.name}</td>
                      <td className="py-3.5 px-4 text-[#CBD5E1]">
                        <div>{r.apiProvider}</div>
                        <div className="text-[11px] text-[#9CA3AF] mt-0.5">{r.apiDocsNote}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#9CA3AF]">{r.allowedDomain}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 text-[11px] font-semibold border ${
                            r.isConnected
                              ? 'border-[#10B981]/50 text-[#10B981] bg-[#10B981]/10'
                              : 'border-[#F59E0B]/40 text-[#F59E0B] bg-[#F59E0B]/10'
                          }`}
                        >
                          {r.isConnected ? 'CONNECTED' : 'DISCONNECTED'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            toggleRetailerMutation.mutate({
                              slug: r.slug,
                              isEnabled: !r.isEnabled,
                            })
                          }
                          className={`px-3 py-1 text-[11px] font-semibold border cursor-pointer transition-colors ${
                            r.isEnabled
                              ? 'border-[#3B82F6] text-white bg-[#3B82F6]/20'
                              : 'border-[#262635] text-[#9CA3AF] bg-[#07070A]'
                          }`}
                        >
                          {r.isEnabled ? 'Enabled' : 'Disabled'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PRODUCTS CRUD TAB ==================== */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">Product Catalogue Management</h2>
              <p className="text-xs text-[#9CA3AF]">
                Add verified SKUs, adjust reference pricing, or retire discontinued variants.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] text-white text-xs font-semibold hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {showAddForm ? 'Close Add Form' : 'Add Product'}
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addProductMutation.mutate();
              }}
              className="bg-[#101016] border border-[#7C3AED]/50 p-6 grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              <div className="md:col-span-2">
                <label className="block text-xs text-[#9CA3AF] mb-1">Product Title</label>
                <input
                  required
                  value={newProduct.title}
                  onChange={(e) => setNewProduct({ ...newProduct, title: e.target.value })}
                  placeholder="ASUS TUF Gaming A15 FA506NC (Ryzen 5 / RTX 3050 / 16GB)"
                  className="w-full px-3 py-2 bg-[#07070A] border border-[#262635] text-white text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Brand</label>
                <input
                  required
                  value={newProduct.brand}
                  onChange={(e) => setNewProduct({ ...newProduct, brand: e.target.value })}
                  placeholder="ASUS"
                  className="w-full px-3 py-2 bg-[#07070A] border border-[#262635] text-white text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Category</label>
                <select
                  value={newProduct.categorySlug}
                  onChange={(e) => setNewProduct({ ...newProduct, categorySlug: e.target.value })}
                  className="w-full px-3 py-2 bg-[#07070A] border border-[#262635] text-white text-xs"
                >
                  {(categoriesQuery.data?.categories ?? []).map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name} ({c.group})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Exact Model Number</label>
                <input
                  required
                  value={newProduct.modelNumber}
                  onChange={(e) => setNewProduct({ ...newProduct, modelNumber: e.target.value })}
                  placeholder="FA506NC-HN083W"
                  className="w-full px-3 py-2 bg-[#07070A] border border-[#262635] text-white text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Variant Label</label>
                <input
                  required
                  value={newProduct.variantLabel}
                  onChange={(e) => setNewProduct({ ...newProduct, variantLabel: e.target.value })}
                  placeholder="16GB RAM / 512GB SSD / RTX 3050"
                  className="w-full px-3 py-2 bg-[#07070A] border border-[#262635] text-white text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Price (INR ₹)</label>
                <input
                  type="number"
                  required
                  min={100}
                  value={newProduct.priceInr}
                  onChange={(e) => setNewProduct({ ...newProduct, priceInr: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-[#07070A] border border-[#262635] text-white text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-sm text-[#D1D5DB] mb-1.5">
                  Official Product Photo URL (Optional)
                </label>
                <input
                  type="url"
                  value={newProduct.imageUrl}
                  onChange={(e) => setNewProduct({ ...newProduct, imageUrl: e.target.value })}
                  placeholder="https://manufacturer-cdn.example/product.png"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#07070A] border border-[#262635] text-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Manufacturer URL</label>
                <input
                  type="url"
                  required
                  value={newProduct.manufacturerUrl}
                  onChange={(e) => setNewProduct({ ...newProduct, manufacturerUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-[#07070A] border border-[#262635] text-white text-xs"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs text-[#9CA3AF] mb-1">Short Summary</label>
                <input
                  required
                  value={newProduct.shortSummary}
                  onChange={(e) => setNewProduct({ ...newProduct, shortSummary: e.target.value })}
                  placeholder="Concise, accurate hardware overview for Indian buyers."
                  className="w-full px-3 py-2 bg-[#07070A] border border-[#262635] text-white text-xs"
                />
              </div>
              <div className="md:col-span-3 flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 border border-[#262635] text-xs text-[#9CA3AF] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addProductMutation.isPending}
                  className="px-5 py-2 bg-[#7C3AED] text-white text-xs font-semibold hover:bg-[#6D28D9] cursor-pointer"
                >
                  {addProductMutation.isPending ? 'Saving...' : 'Save Product to Catalogue'}
                </button>
              </div>
            </form>
          )}

          <div className="bg-[#101016] border border-[#262635] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#262635] text-[#9CA3AF] bg-[#15151E]">
                  <th className="py-3 px-4 font-semibold">Product & Model</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Source</th>
                  <th className="py-3 px-4 font-semibold">Lowest Price</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#262635]">
                {(productsQuery.data?.products ?? []).map((p) => {
                  const isEditing = editingId === p.id;
                  return (
                    <tr key={p.id} className="hover:bg-[#15151E]/60">
                      <td className="py-3 px-4">
                        {isEditing ? (
                          <input
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="w-full px-2 py-1 bg-[#07070A] border border-[#3B82F6] text-white text-xs"
                          />
                        ) : (
                          <div>
                            <div className="font-semibold text-white">{p.title}</div>
                            <div className="text-[11px] text-[#9CA3AF] font-mono">
                              {p.modelNumber} • {p.variantLabel}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#CBD5E1]">{p.category}</td>
                      <td className="py-3 px-4 text-[11px] text-[#9CA3AF]">{p.dataSource}</td>
                      <td className="py-3 px-4 font-semibold text-white tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            value={editPrice}
                            onChange={(e) => setEditPrice(Number(e.target.value))}
                            className="w-28 px-2 py-1 bg-[#07070A] border border-[#3B82F6] text-white text-xs tabular-nums"
                          />
                        ) : (
                          formatInr(p.lowestPriceInr)
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                updateProductMutation.mutate({
                                  id: p.id,
                                  title: editTitle,
                                  priceInr: editPrice,
                                })
                              }
                              className="p-1.5 text-[#10B981] hover:bg-[#15151E] cursor-pointer"
                              aria-label="Save changes"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="p-1.5 text-[#9CA3AF] hover:text-white cursor-pointer"
                              aria-label="Cancel edit"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(p.id);
                                setEditTitle(p.title);
                                setEditPrice(p.lowestPriceInr);
                              }}
                              className="p-1.5 text-[#9CA3AF] hover:text-[#3B82F6] cursor-pointer"
                              aria-label="Edit product"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProductMutation.mutate(p.id)}
                              className="p-1.5 text-[#9CA3AF] hover:text-[#EF4444] cursor-pointer"
                              aria-label="Delete product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== LINKS & SYNC LOGS TAB ==================== */}
      {activeTab === 'sync' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#101016] border border-[#262635] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Link2Off className="w-4 h-4 text-[#EF4444]" />
                  Broken Links ({brokenLinks.length})
                </h2>
                <span className="text-[11px] text-[#9CA3AF]">Auto-disabled in Buy CTA</span>
              </div>
              {brokenLinks.length === 0 ? (
                <p className="text-xs text-[#9CA3AF]">No broken links detected.</p>
              ) : (
                <div className="space-y-3">
                  {brokenLinks.map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#15151E] border border-[#EF4444]/30 p-3 text-xs space-y-1"
                    >
                      <div className="font-semibold text-white">{item.productTitle}</div>
                      <div className="text-[#9CA3AF]">
                        {item.retailerName} • Model {item.modelNumber} • Status: LINK_ERROR
                      </div>
                      <div className="font-mono text-[11px] text-[#FCA5A5] truncate">
                        {item.listingUrl}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#101016] border border-[#262635] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
                  Stale Listings &gt;6h ({staleListings.length})
                </h2>
                <span className="text-[11px] text-[#9CA3AF]">Flagged in Compare UI</span>
              </div>
              {staleListings.length === 0 ? (
                <p className="text-xs text-[#9CA3AF]">All listings verified within 6 hours.</p>
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {staleListings.slice(0, 10).map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#15151E] border border-[#F59E0B]/30 p-3 text-xs flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate">{item.productTitle}</div>
                        <div className="text-[#9CA3AF]">
                          {item.retailerName} • {formatInr(item.priceInr)}
                        </div>
                      </div>
                      <span className="text-[11px] text-[#F59E0B] shrink-0">
                        {formatRelativeTime(item.lastVerifiedAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#101016] border border-[#262635]">
            <div className="px-5 py-4 border-b border-[#262635] flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-white">Background Worker Sync Logs</h2>
              <div className="flex items-center gap-2">
                {(['PRICE_SYNC', 'AVAILABILITY_CHECK', 'URL_VERIFICATION'] as const).map((jt) => (
                  <button
                    key={jt}
                    type="button"
                    onClick={() => runSyncMutation.mutate(jt)}
                    className="px-3 py-1.5 border border-[#262635] bg-[#15151E] text-[11px] text-white hover:border-[#7C3AED] cursor-pointer"
                  >
                    Trigger {jt.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#262635] text-[#9CA3AF] bg-[#15151E]">
                    <th className="py-3 px-4 font-semibold">Retailer</th>
                    <th className="py-3 px-4 font-semibold">Job</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Details</th>
                    <th className="py-3 px-4 font-semibold">Completed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262635]">
                  {(syncLogsQuery.data?.logs ?? dashboardQuery.data?.recentSyncLogs ?? []).map((log) => (
                    <tr key={log.id}>
                      <td className="py-3 px-4 font-semibold text-white">{log.retailerName}</td>
                      <td className="py-3 px-4 text-[#CBD5E1] font-mono text-[11px]">{log.jobType}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 text-[11px] border border-[#262635] text-[#F59E0B] bg-[#15151E]">
                          {log.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#9CA3AF]">{log.message}</td>
                      <td className="py-3 px-4 text-[#9CA3AF] whitespace-nowrap">
                        {formatRelativeTime(log.completedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== AI SCORING WEIGHTS TAB ==================== */}
      {activeTab === 'settings' && draftWeights && (
        <div className="max-w-3xl">
          <div className="bg-[#101016] border border-[#262635] rounded-2xl p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  AI Recommendation Scoring Weights
                </h2>
                <p className="text-sm text-[#9CA3AF] mt-1">
                  Deterministic rule weights applied after hard budget and category filtering.
                </p>
              </div>
              <span
                className={`text-sm font-bold tabular-nums px-3 py-1.5 rounded-lg border ${
                  weightSum === 100
                    ? 'border-[#10B981]/50 text-[#10B981]'
                    : 'border-[#EF4444]/50 text-[#EF4444]'
                }`}
              >
                Total: {weightSum}%
              </span>
            </div>

            <div className="space-y-4">
              {(
                [
                  { key: 'budget', label: 'Budget Fit' },
                  { key: 'performance', label: 'Performance Fit' },
                  { key: 'specifications', label: 'Specifications Match' },
                  { key: 'availability', label: 'Availability & Freshness' },
                  { key: 'priceToPerformance', label: 'Price-to-Performance Value' },
                  { key: 'userPreferences', label: 'User Preferences / Brands' },
                ] as const
              ).map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4">
                  <label className="text-sm text-[#CBD5E1] w-56">{item.label}</label>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    value={draftWeights[item.key]}
                    onChange={(e) =>
                      setDraftWeights({
                        ...draftWeights,
                        [item.key]: Number(e.target.value),
                      })
                    }
                    className="flex-1 accent-[#7C3AED]"
                  />
                  <span className="text-sm font-bold text-white tabular-nums w-12 text-right">
                    {draftWeights[item.key]}%
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                disabled={weightSum !== 100 || saveSettingsMutation.isPending}
                onClick={() => saveSettingsMutation.mutate()}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] text-white text-[15px] font-semibold hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                {saveSettingsMutation.isPending ? 'Saving...' : 'Save AI Scoring Weights'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ANALYTICS & HEALTH TAB ==================== */}
      {activeTab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#101016] border border-[#262635] p-6 space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#10B981]" />
              Backend API Health
            </h2>
            {healthQuery.data ? (
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="bg-[#15151E] border border-[#262635] p-3">
                  <p className="text-[#9CA3AF]">Service</p>
                  <p className="text-white font-semibold mt-1">{healthQuery.data.service}</p>
                </div>
                <div className="bg-[#15151E] border border-[#262635] p-3">
                  <p className="text-[#9CA3AF]">Status</p>
                  <p className="text-[#10B981] font-semibold mt-1 uppercase">{healthQuery.data.status}</p>
                </div>
                <div className="bg-[#15151E] border border-[#262635] p-3">
                  <p className="text-[#9CA3AF]">Registered Users</p>
                  <p className="text-white font-semibold mt-1 tabular-nums">
                    {analyticsQuery.data?.usersCount ?? overview?.registeredUsersCount ?? 0}
                  </p>
                </div>
                <div className="bg-[#15151E] border border-[#262635] p-3">
                  <p className="text-[#9CA3AF]">Saved PC Builds</p>
                  <p className="text-white font-semibold mt-1 tabular-nums">
                    {analyticsQuery.data?.buildsCount ?? overview?.savedBuildsCount ?? 0}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#9CA3AF]">Checking API health...</p>
            )}
          </div>

          <div className="bg-[#101016] border border-[#262635] p-6 space-y-4">
            <h2 className="text-sm font-bold text-white">Popular Searches</h2>
            <div className="space-y-2">
              {(analyticsQuery.data?.popularSearches ?? []).map((item) => (
                <div
                  key={item.query}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-[#262635] last:border-none"
                >
                  <span className="text-[#CBD5E1] truncate pr-4">{item.query}</span>
                  <span className="font-bold text-white tabular-nums">{item.count}</span>
                </div>
              ))}
              {(analyticsQuery.data?.popularSearches ?? []).length === 0 && (
                <p className="text-xs text-[#9CA3AF]">No search queries recorded yet.</p>
              )}
            </div>
          </div>

          <div className="bg-[#101016] border border-[#262635] rounded-2xl p-6 space-y-4 lg:col-span-2">
            <h2 className="font-display text-lg font-bold text-white">
              26-Category Catalogue Coverage
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {(analyticsQuery.data?.categoryDistribution ?? []).map((cat) => (
                <div
                  key={cat.slug}
                  className="flex items-center justify-between bg-[#15151E] border border-[#262635] rounded-xl px-4 py-3 text-sm"
                >
                  <span className="text-[#CBD5E1] truncate pr-2">{cat.name}</span>
                  <span className="font-bold text-white tabular-nums">{cat.productCount}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
