import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import type { PublicUser, SiteFeatures } from '../types/platform';

interface AuthContextValue {
  user: PublicUser | null;
  /** True until the site knows whether someone is logged in. */
  loading: boolean;
  features: SiteFeatures;
  setUser: (user: PublicUser | null) => void;
  logout: () => Promise<void>;
  reloadFeatures: () => Promise<void>;
}

const noFeatures: SiteFeatures = {
  paymentsEnabled: false,
  paymentMode: null,
  googleClientId: '',
  emailEnabled: false,
  passOnSale: false,
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [features, setFeatures] = useState<SiteFeatures>(noFeatures);

  const reloadFeatures = useCallback(async () => {
    setFeatures(await api.get<SiteFeatures>('/config'));
  }, []);

  useEffect(() => {
    // The public pages keep working even when the account service cannot be reached.
    api
      .get<{ user: PublicUser | null }>('/auth/me')
      .then((result) => setUser(result.user))
      .catch(() => undefined)
      .finally(() => setLoading(false));
    reloadFeatures().catch(() => undefined);
  }, [reloadFeatures]);

  const logout = useCallback(async () => {
    await api.post('/auth/logout');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, features, setUser, logout, reloadFeatures }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
