import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Live production Supabase project credentials (with environment fallback)
export const SUPABASE_DEFAULT_URL = 'https://bhbzhawmhroydgalcwjx.supabase.co';
export const SUPABASE_DEFAULT_PUBLISHABLE_KEY = 'sb_publishable_ANTtuauX_YO66XR5AGPV8A_sIhAeE2f';

const supabaseUrl =
  (typeof import.meta !== 'undefined' &&
    (import.meta.env?.VITE_SUPABASE_URL || (import.meta.env as any)?.SUPABASE_URL)) ||
  SUPABASE_DEFAULT_URL;

const supabaseAnonKey =
  (typeof import.meta !== 'undefined' &&
    (import.meta.env?.VITE_SUPABASE_ANON_KEY ||
      import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY ||
      (import.meta.env as any)?.SUPABASE_PUBLISHABLE_KEY)) ||
  SUPABASE_DEFAULT_PUBLISHABLE_KEY;

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export interface SupabaseHealthStatus {
  connected: boolean;
  online: boolean;
  url: string;
  latencyMs?: number;
  error?: string;
}

export async function checkSupabaseHealth(): Promise<SupabaseHealthStatus> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      connected: false,
      online: false,
      url: supabaseUrl,
      error: 'User is offline (no network interface detected)',
    };
  }

  const start = Date.now();
  try {
    const { error } = await supabase.auth.getSession();
    const latency = Date.now() - start;
    if (error) {
      return {
        connected: false,
        online: true,
        url: supabaseUrl,
        latencyMs: latency,
        error: error.message,
      };
    }
    return {
      connected: true,
      online: true,
      url: supabaseUrl,
      latencyMs: latency,
    };
  } catch (err: any) {
    return {
      connected: false,
      online: typeof navigator !== 'undefined' ? navigator.onLine : false,
      url: supabaseUrl,
      error: err?.message || 'Network request failed',
    };
  }
}
