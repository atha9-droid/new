import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { apiFetch, setAuthToken } from '../lib/api';
import type { AuthUser, ProductRecord } from '../../shared/types';

export interface ProductWithPrice extends ProductRecord {
  lowestPriceInr: number;
}

interface AppContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  firebaseEmail: string | null;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  searchModalOpen: boolean;
  setSearchModalOpen: (open: boolean) => void;
  savedIds: string[];
  toggleSaveProduct: (product: ProductWithPrice | ProductRecord) => Promise<void>;
  compareIds: string[];
  toggleCompareProduct: (productId: string) => void;
  clearCompare: () => void;
  loginWithCredentials: (email: string, password: string) => Promise<AuthUser>;
  registerAccount: (
    name: string,
    email: string,
    password: string,
    confirmPassword: string
  ) => Promise<AuthUser>;
  updateProfile: (name: string) => Promise<AuthUser>;
  refreshUser: () => Promise<void>;
  claimAdmin: (email: string, passcode: string) => Promise<AuthUser>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [firebaseEmail, setFirebaseEmail] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const syncServerSaved = useCallback(async () => {
    try {
      const data = await apiFetch<{ savedIds: string[] }>('/user/saved');
      setSavedIds(data.savedIds);
    } catch {
      // Guest session keeps in-memory saved list
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiFetch<{ authenticated: boolean; user: AuthUser | null }>('/auth/session');
      if (res.user) {
        setUser(res.user);
        await syncServerSaved();
      } else {
        setUser(null);
        setAuthToken(null);
      }
    } catch {
      setUser(null);
      setAuthToken(null);
    } finally {
      setAuthLoading(false);
    }
  }, [syncServerSaved]);

  // Hydrate persistent HTTP-only cookie session automatically on page load / refresh
  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser && fbUser.email) {
        setFirebaseEmail(fbUser.email);
        try {
          await setDoc(
            doc(db, 'users', fbUser.uid),
            {
              uid: fbUser.uid,
              email: fbUser.email,
              displayName: fbUser.displayName || fbUser.email.split('@')[0],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch {
          // Non-blocking sync
        }
      } else {
        setFirebaseEmail(null);
      }
    });
    return () => unsubscribe();
  }, []);

  const loginWithCredentials = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch<{ user: AuthUser; token?: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (res.token) setAuthToken(res.token);
      setUser(res.user);
      await syncServerSaved();
      return res.user;
    },
    [syncServerSaved]
  );

  const registerAccount = useCallback(
    async (name: string, email: string, password: string, confirmPassword: string) => {
      const res = await apiFetch<{ user: AuthUser; token?: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          confirmPassword,
        }),
      });
      if (res.token) setAuthToken(res.token);
      setUser(res.user);
      await syncServerSaved();
      return res.user;
    },
    [syncServerSaved]
  );

  const updateProfile = useCallback(async (name: string) => {
    const res = await apiFetch<{ user: AuthUser }>('/user/profile', {
      method: 'PUT',
      body: JSON.stringify({ name: name.trim() }),
    });
    setUser(res.user);
    return res.user;
  }, []);

  const claimAdmin = useCallback(async (email: string, passcode: string) => {
    const res = await apiFetch<{ user: AuthUser; token?: string }>('/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), passcode }),
    });
    if (res.token) setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const loginWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore if already expired
    }
    setAuthToken(null);
    setUser(null);
    setSavedIds([]);
    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
  }, []);

  const toggleSaveProduct = useCallback(
    async (product: ProductWithPrice | ProductRecord) => {
      const exists = savedIds.includes(product.id);
      if (exists) {
        setSavedIds((prev) => prev.filter((id) => id !== product.id));
        if (user) {
          await apiFetch(`/user/saved/${encodeURIComponent(product.id)}`, {
            method: 'DELETE',
          }).catch(() => {});
        }
      } else {
        setSavedIds((prev) => [...prev, product.id]);
        if (user) {
          await apiFetch('/user/saved', {
            method: 'POST',
            body: JSON.stringify({ productId: product.id }),
          }).catch(() => {});
        }
      }
    },
    [savedIds, user]
  );

  const toggleCompareProduct = useCallback((productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), productId];
      }
      return [...prev, productId];
    });
  }, []);

  const clearCompare = useCallback(() => setCompareIds([]), []);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        firebaseEmail,
        authModalOpen,
        setAuthModalOpen,
        searchModalOpen,
        setSearchModalOpen,
        savedIds,
        toggleSaveProduct,
        compareIds,
        toggleCompareProduct,
        clearCompare,
        loginWithCredentials,
        registerAccount,
        updateProfile,
        refreshUser,
        claimAdmin,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
