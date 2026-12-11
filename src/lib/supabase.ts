import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const LS_SUPABASE_URL = 'reel:supabase:url';
const LS_SUPABASE_ANON_KEY = 'reel:supabase:anon_key';

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getSupabaseConfig(): { url: string; anonKey: string; source: 'env' | 'local' | 'none' } {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

  if (envUrl && envKey && isValidHttpUrl(envUrl)) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
  }

  try {
    const localUrl = localStorage.getItem(LS_SUPABASE_URL)?.trim() || '';
    const localKey = localStorage.getItem(LS_SUPABASE_ANON_KEY)?.trim() || '';
    if (localUrl && localKey && isValidHttpUrl(localUrl)) {
      return { url: localUrl, anonKey: localKey, source: 'local' };
    }
  } catch {
    // localStorage unavailable
  }

  return { url: '', anonKey: '', source: 'none' };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig().source !== 'none';
}

export function setSupabaseLocalConfig(url: string, anonKey: string): void {
  const trimmedUrl = url.trim().replace(/\/+$/, '');
  const trimmedKey = anonKey.trim();
  if (!isValidHttpUrl(trimmedUrl)) {
    throw new Error('Please enter a valid https:// Supabase Project URL.');
  }
  if (!trimmedKey) {
    throw new Error('Please enter a valid Supabase anon public key.');
  }
  localStorage.setItem(LS_SUPABASE_URL, trimmedUrl);
  localStorage.setItem(LS_SUPABASE_ANON_KEY, trimmedKey);
  cachedClient = null;
  cachedSignature = '';
}

export function clearSupabaseLocalConfig(): void {
  localStorage.removeItem(LS_SUPABASE_URL);
  localStorage.removeItem(LS_SUPABASE_ANON_KEY);
  cachedClient = null;
  cachedSignature = '';
}

export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey, source } = getSupabaseConfig();
  if (source === 'none') {
    return null;
  }
  const sig = `${url}::${anonKey}`;
  if (cachedClient && cachedSignature === sig) {
    return cachedClient;
  }
  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  cachedSignature = sig;
  return cachedClient;
}
