import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { getSupabaseClient, isSupabaseConfigured, setSupabaseLocalConfig } from '@/src/lib/supabase';
import { useAdminAuth } from './AdminAuthContext';
import { Seo } from '@/src/components/ui/Seo';

export function AdminLoginPage() {
  const { session, user, isAdmin, adminCheckError, loading, signOut, refreshAdminCheck } = useAdminAuth();
  const location = useLocation();
  const [supabaseReady, setSupabaseReady] = useState(isSupabaseConfigured);
  const [copiedSql, setCopiedSql] = useState(false);

  // Supabase initial setup state if env vars are absent
  const [sbUrl, setSbUrl] = useState('');
  const [sbKey, setSbKey] = useState('');
  const [sbError, setSbError] = useState<string | null>(null);

  // Auth login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/admin';

  if (supabaseReady && !loading && session && isAdmin) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleConnectSupabase = async (e: FormEvent) => {
    e.preventDefault();
    setSbError(null);
    try {
      setSupabaseLocalConfig(sbUrl, sbKey);
      setSupabaseReady(true);
      await refreshAdminCheck();
    } catch (err) {
      setSbError(err instanceof Error ? err.message : 'Invalid Supabase configuration.');
    }
  };

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      await refreshAdminCheck();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const adminGrantSql = `insert into public.admins (user_id)\nvalues ('${user?.id}')\non conflict (user_id) do nothing;`;

  return (
    <>
      <Seo title="Admin Login" description="Sign in to manage the Reel movie catalog." />

      <div className="mx-auto max-w-md px-4 py-14 sm:px-6 sm:py-20">
        {!supabaseReady ? (
          <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-elevated)] sm:p-8">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-subtle)] text-[var(--accent)]">
              <KeyRound className="h-5 w-5" />
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Connect Supabase
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Set <code className="font-mono text-xs">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono text-xs">VITE_SUPABASE_ANON_KEY</code> in <code className="font-mono text-xs">.env</code>, or save them locally for preview below.
            </p>

            <form onSubmit={handleConnectSupabase} className="mt-6 space-y-4">
              <div>
                <label htmlFor="sb-url" className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Supabase Project URL
                </label>
                <input
                  id="sb-url"
                  type="url"
                  required
                  placeholder="https://your-project.supabase.co"
                  value={sbUrl}
                  onChange={(e) => setSbUrl(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label htmlFor="sb-key" className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Supabase Anon Public Key
                </label>
                <input
                  id="sb-key"
                  type="text"
                  required
                  placeholder="eyJhbGciOi..."
                  value={sbKey}
                  onChange={(e) => setSbKey(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)]"
                />
              </div>

              {sbError && <p className="text-xs font-medium text-red-500">{sbError}</p>}

              <button
                type="submit"
                className="min-h-[46px] w-full rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                Save &amp; Continue
              </button>
            </form>
          </div>
        ) : session && !isAdmin && !loading ? (
          <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-elevated)] sm:p-8">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Admin access required
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Signed in as <span className="font-medium text-[var(--text-primary)]">{user?.email}</span>, which is not listed in the{' '}
              <code className="font-mono text-xs">admins</code> table.
            </p>
            {adminCheckError && (
              <p className="mt-3 rounded-xl bg-red-500/10 px-3 py-2 text-xs font-medium text-red-500">
                Supabase check error: {adminCheckError}
              </p>
            )}
            <div className="mt-4 rounded-2xl bg-[var(--bg-elevated)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Run this in your Supabase SQL Editor:
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(adminGrantSql);
                    setCopiedSql(true);
                    setTimeout(() => setCopiedSql(false), 2000);
                  }}
                  className="text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  {copiedSql ? 'Copied' : 'Copy SQL'}
                </button>
              </div>
              <pre className="mt-2 whitespace-pre-wrap break-all font-mono text-xs text-[var(--text-primary)]">
                {adminGrantSql}
              </pre>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => refreshAdminCheck()}
                className="min-h-[44px] flex-1 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
              >
                Re-check access
              </button>
              <button
                type="button"
                onClick={() => signOut()}
                className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-sm font-medium text-[var(--text-primary)]"
              >
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-elevated)] sm:p-8">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-subtle)] text-[var(--accent)]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Admin Sign In
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Sign in with your Supabase administrator account to import and curate films.
            </p>

            <form onSubmit={handleSignIn} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)]"
                />
              </div>

              {authError && <p className="text-xs font-medium text-red-500">{authError}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[46px] w-full rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {submitting ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          </div>
        )}
      </div>
    </>
  );
}
