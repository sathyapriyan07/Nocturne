import { useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, ShieldAlert, XCircle } from 'lucide-react';
import { clearTmdbToken, getTmdbToken, setTmdbToken, testTmdbConnection } from '@/src/lib/tmdb';
import { clearSupabaseLocalConfig, getSupabaseConfig } from '@/src/lib/supabase';
import { SUPPORTED_REGIONS, useRegion } from '@/src/hooks/useRegion';
import { Seo } from '@/src/components/ui/Seo';

export function AdminSettingsPage() {
  const [token, setToken] = useState(getTmdbToken);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const { region, setRegion } = useRegion();
  const sbConfig = getSupabaseConfig();

  const handleSaveAndTest = async (e: FormEvent) => {
    e.preventDefault();
    setSavedNotice(null);
    setErrorNotice(null);
    setTesting(true);
    try {
      const { mode } = await testTmdbConnection(token);
      setTmdbToken(token);
      setSavedNotice(`Verified & saved (${mode === 'v3' ? 'TMDB v3 API Key' : 'TMDB v4 Bearer Token'}).`);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to verify TMDB key.');
    } finally {
      setTesting(false);
    }
  };

  const handleClearToken = () => {
    clearTmdbToken();
    setToken('');
    setErrorNotice(null);
    setSavedNotice('TMDB API key removed from browser storage.');
    setTimeout(() => setSavedNotice(null), 3500);
  };

  return (
    <>
      <Seo title="Admin Settings" />

      <div className="max-w-2xl space-y-6">
        <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-subtle)] text-[var(--accent)]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                TMDB API Key / Read Access Token
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Requests go directly from your browser to TMDB with no Supabase Edge Functions. Your TMDB API key
                is stored <strong>only in this browser&apos;s localStorage</strong>—never bundled in build variables
                and never sent to Supabase.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveAndTest} className="mt-5 space-y-4">
            <div>
              <label htmlFor="tmdb-token" className="block text-xs font-semibold text-[var(--text-secondary)]">
                TMDB API Key (v3) or Read Access Token (v4)
              </label>
              <div className="relative mt-1.5">
                <input
                  id="tmdb-token"
                  type={showKey ? 'text' : 'password'}
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste your 32-char TMDB API Key or v4 Bearer token…"
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] pl-3.5 pr-11 text-sm font-mono text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  aria-label={showKey ? 'Hide key' : 'Show key'}
                  className="absolute right-1.5 top-1/2 flex min-h-[36px] min-w-[36px] -translate-y-1/2 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={testing}
                className="min-h-[44px] rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {testing ? 'Verifying…' : 'Verify & Save Key'}
              </button>
              {token && (
                <button
                  type="button"
                  onClick={handleClearToken}
                  className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] px-4 text-sm font-medium text-[var(--text-secondary)] hover:text-red-500"
                >
                  Clear Key
                </button>
              )}
              {savedNotice && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{savedNotice}</span>
                </span>
              )}
              {errorNotice && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-500">
                  <XCircle className="h-4 w-4" />
                  <span>{errorNotice}</span>
                </span>
              )}
            </div>
          </form>
        </section>

        <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)]">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Default Watch Region
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Sets your preferred country for Where-to-Watch provider listings across the app.
          </p>
          <select
            aria-label="Default Watch Region"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="mt-4 min-h-[44px] w-full max-w-xs rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)]"
          >
            {SUPPORTED_REGIONS.map((r) => (
              <option key={r.code} value={r.code}>
                {r.label} ({r.code})
              </option>
            ))}
          </select>
        </section>

        <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--text-secondary)]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Supabase Connection
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Source: <span className="font-semibold text-[var(--text-primary)]">{sbConfig.source}</span> ·{' '}
                <span className="font-mono">{sbConfig.url || 'Not configured'}</span>
              </p>
              {sbConfig.source === 'local' && (
                <button
                  type="button"
                  onClick={() => {
                    clearSupabaseLocalConfig();
                    window.location.href = '/admin/login';
                  }}
                  className="mt-4 min-h-[40px] rounded-xl border border-red-500/30 px-4 text-xs font-medium text-red-500 hover:bg-red-500/10"
                >
                  Disconnect Local Override
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
