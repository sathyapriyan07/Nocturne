import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Session, User } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '@/src/lib/supabase';

interface AdminAuthContextValue {
  session: Session | null;
  user: User | null;
  isAdmin: boolean;
  adminCheckError: string | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshAdminCheck: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue>({
  session: null,
  user: null,
  isAdmin: false,
  adminCheckError: null,
  loading: true,
  signOut: async () => {},
  refreshAdminCheck: async () => {},
});

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckError, setAdminCheckError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const checkAdminMembership = useCallback(async (currentSession: Session | null) => {
    const supabase = getSupabaseClient();
    if (!supabase || !currentSession?.user) {
      setIsAdmin(false);
      setAdminCheckError(null);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', currentSession.user.id)
        .maybeSingle();

      if (!error && data) {
        setIsAdmin(true);
        setAdminCheckError(null);
        return;
      }

      // Fallback: check via security-definer is_admin() RPC
      const rpcRes = await supabase.rpc('is_admin');
      if (!rpcRes.error && rpcRes.data === true) {
        setIsAdmin(true);
        setAdminCheckError(null);
        return;
      }

      setIsAdmin(false);
      setAdminCheckError(error?.message || rpcRes.error?.message || null);
    } catch (err) {
      setIsAdmin(false);
      setAdminCheckError(err instanceof Error ? err.message : 'Unable to verify admin status.');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAdminCheck = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setSession(null);
      setIsAdmin(false);
      setAdminCheckError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await supabase.auth.getSession();
    setSession(data.session);
    await checkAdminMembership(data.session);
  }, [checkAdminMembership]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      checkAdminMembership(data.session);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setLoading(true);
      checkAdminMembership(nextSession);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [checkAdminMembership]);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setIsAdmin(false);
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        isAdmin,
        adminCheckError,
        loading,
        signOut,
        refreshAdminCheck,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}

export function AdminGuard({ children }: { children: ReactNode }) {
  const { session, isAdmin, loading } = useAdminAuth();
  const location = useLocation();
  const supabaseReady = isSupabaseConfigured();

  if (!supabaseReady) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-[var(--bg-elevated)]" />
        <div className="mt-6 h-48 w-full animate-pulse rounded-3xl bg-[var(--bg-elevated)]" />
      </div>
    );
  }

  if (!session || !isAdmin) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}
