import { createClient } from '@supabase/supabase-js';

export const supabaseUrl = (
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  ''
).trim();

export const supabaseKey = (
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  ''
).trim();

export const supabaseSecret = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_KEY ||
  ''
).trim();

const clientAuthKey = supabaseKey || supabaseSecret;

// Safely initialize client only when credentials are provided
export const supabase = (supabaseUrl && clientAuthKey)
  ? createClient(supabaseUrl, clientAuthKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : (null as any);

export const supabaseAdmin = (supabaseUrl && supabaseSecret)
  ? createClient(supabaseUrl, supabaseSecret, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;

export async function checkServerSupabaseHealth(): Promise<{
  configured: boolean;
  authHealthy: boolean;
  usersCount: number | null;
  error: string | null;
}> {
  if (!supabaseUrl || (!supabaseKey && !supabaseSecret)) {
    return { configured: false, authHealthy: false, usersCount: null, error: null };
  }

  if (supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1 });
      if (!error && data) {
        return {
          configured: true,
          authHealthy: true,
          usersCount: typeof (data as any).total === 'number' ? (data as any).total : data.users.length,
          error: null,
        };
      }
      return {
        configured: true,
        authHealthy: false,
        usersCount: null,
        error: error?.message || 'Supabase admin auth check returned an error',
      };
    } catch (err: any) {
      return {
        configured: true,
        authHealthy: false,
        usersCount: null,
        error: err?.message || 'Supabase admin request failed',
      };
    }
  }

  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/health`, {
      headers: supabaseKey ? { apikey: supabaseKey } : undefined,
    });
    return {
      configured: true,
      authHealthy: res.ok,
      usersCount: null,
      error: res.ok ? null : `Supabase auth health returned HTTP ${res.status}`,
    };
  } catch (err: any) {
    return {
      configured: true,
      authHealthy: false,
      usersCount: null,
      error: err?.message || 'Supabase auth health request failed',
    };
  }
}
