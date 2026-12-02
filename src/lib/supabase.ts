import { createClient, SupabaseClient } from '@supabase/supabase-js';

const env =
  typeof import.meta !== 'undefined' && import.meta.env
    ? (import.meta.env as Record<string, any>)
    : {};

const supabaseUrl: string = (
  env.VITE_SUPABASE_URL ||
  env.NEXT_PUBLIC_SUPABASE_URL ||
  env.SUPABASE_URL ||
  ''
).trim();

const supabaseAnonKey: string = (
  env.VITE_SUPABASE_ANON_KEY ||
  env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  env.SUPABASE_PUBLISHABLE_KEY ||
  env.SUPABASE_ANON_KEY ||
  ''
).trim();

export const isSupabaseClientConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseClientConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export interface SupabaseHealthStatus {
  connected: boolean;
  configured: boolean;
  online: boolean;
  url: string;
  latencyMs?: number;
  error?: string;
}

export async function checkSupabaseHealth(): Promise<SupabaseHealthStatus> {
  if (!supabase) {
    return {
      connected: false,
      configured: false,
      online: typeof navigator !== 'undefined' ? navigator.onLine : true,
      url: supabaseUrl,
      error: 'Supabase browser client not configured (awaiting Vercel Supabase integration).',
    };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      connected: false,
      configured: true,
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
        configured: true,
        online: true,
        url: supabaseUrl,
        latencyMs: latency,
        error: error.message,
      };
    }
    return {
      connected: true,
      configured: true,
      online: true,
      url: supabaseUrl,
      latencyMs: latency,
    };
  } catch (err: any) {
    return {
      connected: false,
      configured: true,
      online: typeof navigator !== 'undefined' ? navigator.onLine : false,
      url: supabaseUrl,
      error: err?.message || 'Network request failed',
    };
  }
}
