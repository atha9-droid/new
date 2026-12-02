import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { DEFAULT_SCORING_WEIGHTS, ENV } from '../config/env.ts';
import { createReferenceCatalog, CATEGORIES } from './catalogData.ts';
import { createInitialRetailers } from '../integrations/retailers.ts';
import {
  loadPersistedAuthState,
  savePersistedAuthState,
  type PersistedUserRecord,
} from './userDb.ts';
import type {
  AdminSettingsState,
  AuthUser,
  ProductListing,
  ProductRecord,
  RetailerRecord,
  SavedPCBuild,
  SyncLogEntry,
} from '../../shared/types.ts';

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

class ZanFestStore {
  public products: ProductRecord[];
  public retailers: RetailerRecord[];
  public syncLogs: SyncLogEntry[];
  public savedBuilds: SavedPCBuild[];
  public users: Map<string, PersistedUserRecord>;
  public savedByUser: Map<string, Set<string>>;
  public popularSearches: Map<string, number>;
  public contactMessages: ContactMessage[];
  public settings: AdminSettingsState;
  public claimedAdminHash: string | null = null;
  public claimedAdminEmail: string | null = null;

  constructor() {
    this.products = createReferenceCatalog();
    this.retailers = createInitialRetailers();
    this.syncLogs = [
      {
        id: 'sync-init-1',
        retailerSlug: 'amazon',
        retailerName: 'Amazon India',
        jobType: 'PRICE_SYNC',
        status: 'DISCONNECTED',
        itemsChecked: 0,
        itemsUpdated: 0,
        errorsCount: 0,
        message:
          'Amazon India catalog API credentials are not configured. Catalogue displays labeled reference data.',
        startedAt: new Date(Date.now() - 3600 * 1000).toISOString(),
        completedAt: new Date(Date.now() - 3598 * 1000).toISOString(),
      },
      {
        id: 'sync-init-2',
        retailerSlug: 'flipkart',
        retailerName: 'Flipkart',
        jobType: 'AVAILABILITY_CHECK',
        status: 'DISCONNECTED',
        itemsChecked: 0,
        itemsUpdated: 0,
        errorsCount: 0,
        message:
          'Flipkart catalog API credentials are not configured. No simulated live data generated.',
        startedAt: new Date(Date.now() - 1800 * 1000).toISOString(),
        completedAt: new Date(Date.now() - 1799 * 1000).toISOString(),
      },
    ];

    // Hydrate persisted users, wishlists, builds, and claimed admin hash
    const persisted = loadPersistedAuthState();
    this.users = new Map(persisted.users.map((u) => [u.id, u]));
    this.savedByUser = new Map(
      Object.entries(persisted.savedByUser).map(([uid, ids]) => [uid, new Set(ids)])
    );
    this.savedBuilds = persisted.savedBuilds;
    this.claimedAdminEmail = persisted.claimedAdminEmail;
    this.claimedAdminHash = persisted.claimedAdminHash;

    this.contactMessages = [];
    this.popularSearches = new Map([
      ['gaming laptop under 60000', 42],
      ['rtx 4060', 31],
      ['ryzen 5 7600', 27],
      ['macbook air m2', 19],
      ['1440p 144hz monitor', 16],
    ]);
    this.settings = {
      scoringWeights: { ...DEFAULT_SCORING_WEIGHTS },
      refreshTargets: {
        pricesHours: 3,
        availabilityMinutes: 45,
        specificationsHours: 24,
        urlCheckHours: 12,
      },
    };
  }

  private persistAuthState() {
    const savedObj: Record<string, string[]> = {};
    for (const [uid, set] of this.savedByUser.entries()) {
      savedObj[uid] = Array.from(set);
    }
    savePersistedAuthState({
      users: Array.from(this.users.values()),
      savedByUser: savedObj,
      savedBuilds: this.savedBuilds,
      claimedAdminEmail: this.claimedAdminEmail,
      claimedAdminHash: this.claimedAdminHash,
    });
  }

  public recordSearch(query: string) {
    const normalized = query.trim().toLowerCase();
    if (normalized.length < 2) return;
    this.popularSearches.set(normalized, (this.popularSearches.get(normalized) ?? 0) + 1);
  }

  public getProductById(id: string): ProductRecord | undefined {
    return this.products.find((p) => p.id === id || p.sku === id);
  }

  public getListingById(listingId: string): { product: ProductRecord; listing: ProductListing } | undefined {
    for (const product of this.products) {
      const listing = product.listings.find((l) => l.id === listingId);
      if (listing) return { product, listing };
    }
    return undefined;
  }

  public getLowestPrice(product: ProductRecord): number {
    const valid = product.listings.filter(
      (l) => l.availability === 'AVAILABLE' || l.availability === 'LIMITED'
    );
    const pool = valid.length > 0 ? valid : product.listings;
    if (pool.length === 0) return 0;
    return Math.min(...pool.map((l) => l.priceInr));
  }

  public getCategoriesWithCounts() {
    return CATEGORIES.map((cat) => ({
      ...cat,
      productCount: this.products.filter((p) => p.categorySlug === cat.slug).length,
    }));
  }

  public getBrandsWithCounts() {
    const map = new Map<string, { name: string; slug: string; productCount: number }>();
    for (const product of this.products) {
      const existing = map.get(product.brandSlug);
      if (existing) {
        existing.productCount += 1;
      } else {
        map.set(product.brandSlug, {
          name: product.brand,
          slug: product.brandSlug,
          productCount: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.productCount - a.productCount);
  }

  public getUserById(userId: string): AuthUser | null {
    if (userId === 'adm-env-root' && ENV.ADMIN_PASSCODE) {
      return {
        id: 'adm-env-root',
        email: (this.claimedAdminEmail || ENV.BOOTSTRAPPED_ADMIN_EMAIL).toLowerCase(),
        name: 'ZanFest Administrator',
        role: 'ADMIN',
      };
    }
    if (userId === 'adm-claimed-root' && this.claimedAdminEmail) {
      return {
        id: 'adm-claimed-root',
        email: this.claimedAdminEmail,
        name: 'ZanFest Administrator',
        role: 'ADMIN',
      };
    }
    const found = this.users.get(userId);
    if (!found) return null;
    return {
      id: found.id,
      email: found.email,
      name: found.name,
      role: found.role,
      createdAt: found.createdAt,
    };
  }

  public async registerUser(name: string, email: string, password: string): Promise<AuthUser> {
    const normalizedEmail = email.trim().toLowerCase();
    for (const u of this.users.values()) {
      if (u.email === normalizedEmail) {
        throw new Error('An account with this email already exists.');
      }
    }
    const id = `usr-${crypto.randomUUID().slice(0, 12)}`;
    const passwordHash = await bcrypt.hash(password, 10);
    const now = new Date().toISOString();
    const user: PersistedUserRecord = {
      id,
      email: normalizedEmail,
      name: name.trim(),
      passwordHash,
      role: 'USER',
      createdAt: now,
      updatedAt: now,
    };
    this.users.set(id, user);
    this.persistAuthState();
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      createdAt: user.createdAt,
    };
  }

  public updateUserProfile(userId: string, name: string): AuthUser | null {
    const existing = this.users.get(userId);
    if (!existing) return null;
    existing.name = name.trim();
    existing.updatedAt = new Date().toISOString();
    this.persistAuthState();
    return {
      id: existing.id,
      email: existing.email,
      name: existing.name,
      role: existing.role,
      createdAt: existing.createdAt,
    };
  }

  public async authenticateUser(email: string, password: string): Promise<AuthUser | null> {
    const normalizedEmail = email.trim().toLowerCase();

    // Check configured ADMIN_PASSCODE override first if email matches bootstrapped admin or claimed admin
    if (ENV.ADMIN_PASSCODE) {
      const targetEmail = (this.claimedAdminEmail || ENV.BOOTSTRAPPED_ADMIN_EMAIL).toLowerCase();
      if (normalizedEmail === targetEmail && password === ENV.ADMIN_PASSCODE) {
        return {
          id: 'adm-env-root',
          email: normalizedEmail,
          name: 'ZanFest Administrator',
          role: 'ADMIN',
        };
      }
    }

    // Check first-run claimed admin credential
    if (this.claimedAdminHash && this.claimedAdminEmail === normalizedEmail) {
      const ok = await bcrypt.compare(password, this.claimedAdminHash);
      if (ok) {
        return {
          id: 'adm-claimed-root',
          email: normalizedEmail,
          name: 'ZanFest Administrator',
          role: 'ADMIN',
        };
      }
    }

    for (const u of this.users.values()) {
      if (u.email === normalizedEmail) {
        const match = await bcrypt.compare(password, u.passwordHash);
        if (match) {
          return {
            id: u.id,
            email: u.email,
            name: u.name,
            role: u.role,
            createdAt: u.createdAt,
          };
        }
        return null;
      }
    }
    return null;
  }

  public isAdminClaimRequired(): boolean {
    return !ENV.ADMIN_PASSCODE && !this.claimedAdminHash;
  }

  public async claimAdminAccount(email: string, passcode: string): Promise<AuthUser> {
    if (!this.isAdminClaimRequired()) {
      throw new Error('Admin access has already been configured.');
    }
    const normalizedEmail = email.trim().toLowerCase();
    this.claimedAdminEmail = normalizedEmail;
    this.claimedAdminHash = await bcrypt.hash(passcode, 10);
    this.persistAuthState();
    return {
      id: 'adm-claimed-root',
      email: normalizedEmail,
      name: 'ZanFest Administrator',
      role: 'ADMIN',
    };
  }

  public getSavedProductIds(userId: string): string[] {
    return Array.from(this.savedByUser.get(userId) ?? []);
  }

  public saveProductForUser(userId: string, productId: string): boolean {
    const exists = this.getProductById(productId);
    if (!exists) return false;
    if (!this.savedByUser.has(userId)) {
      this.savedByUser.set(userId, new Set());
    }
    this.savedByUser.get(userId)!.add(exists.id);
    this.persistAuthState();
    return true;
  }

  public removeSavedProductForUser(userId: string, productId: string): boolean {
    const set = this.savedByUser.get(userId);
    if (!set) return false;
    const removed = set.delete(productId);
    if (removed) this.persistAuthState();
    return removed;
  }

  public addSavedBuild(build: SavedPCBuild) {
    this.savedBuilds.unshift(build);
    this.persistAuthState();
  }

  public getBuildsForUser(userId: string): SavedPCBuild[] {
    return this.savedBuilds.filter((b) => b.ownerId === userId);
  }

  public deleteBuildForUser(userId: string, buildId: string): boolean {
    const idx = this.savedBuilds.findIndex((b) => b.id === buildId && b.ownerId === userId);
    if (idx === -1) return false;
    this.savedBuilds.splice(idx, 1);
    this.persistAuthState();
    return true;
  }

  public addContactMessage(msg: Omit<ContactMessage, 'id' | 'createdAt'>) {
    const created: ContactMessage = {
      ...msg,
      id: `msg-${crypto.randomUUID().slice(0, 10)}`,
      createdAt: new Date().toISOString(),
    };
    this.contactMessages.unshift(created);
    return created;
  }
}

export const store = new ZanFestStore();
