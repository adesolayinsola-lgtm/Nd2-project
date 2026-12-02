/**
 * @file src/utils/cookie.ts
 * @description Cookie and persistent session credential storage for CanvrLab.
 * Ensures cross-device sign-in preservation and isolated per-user workspace caching.
 *
 * @author Otuyelu Adeyiyinsola Israel (Sholar) <@sholar>
 * Engineered with craftsmanship in Lagos, NG.
 * All rights reserved © CanvrLab.
 */

export function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^|;\\s*)(' + name + ')=([^;]*)'));
  return match ? decodeURIComponent(match[3]) : null;
}

export function setCookie(name: string, value: string, days = 30): void {
  if (typeof document === 'undefined') return;
  const expires = new Date();
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
  const isHttps = typeof window !== 'undefined' && window.location?.protocol === 'https:';
  const sameSiteAttr = isHttps ? 'SameSite=None;Secure' : 'SameSite=Lax';
  document.cookie = `${name}=${encodeURIComponent(value)};expires=${expires.toUTCString()};path=/;${sameSiteAttr}`;
}

export function deleteCookie(name: string): void {
  if (typeof document === 'undefined') return;
  const isHttps = typeof window !== 'undefined' && window.location?.protocol === 'https:';
  const sameSiteAttr = isHttps ? 'SameSite=None;Secure' : 'SameSite=Lax';
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;${sameSiteAttr}`;
}

export const SESSION_COOKIE_NAME = 'canvrlab_session';
export const LEGACY_SESSION_COOKIE = 'xivarlab_session';
export const USER_STORAGE_KEY = 'canvrlab_current_user';
export const PROJECTS_CACHE_PREFIX = 'canvrlab_projects_cache_';
const LEGACY_PROJECTS_CACHE_KEY = 'canvrlab_projects_cache';
const LEGACY_REGISTERED_USERS_KEY = 'canvrlab_registered_users';

let inMemorySessionToken: string | null = null;

export function getProjectsCacheKey(userId: string): string {
  const safeId = String(userId || '').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${PROJECTS_CACHE_PREFIX}${safeId}`;
}

export function clearAllProjectCaches(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(LEGACY_PROJECTS_CACHE_KEY);
    localStorage.removeItem(LEGACY_REGISTERED_USERS_KEY);
    const keysToDelete: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(PROJECTS_CACHE_PREFIX)) {
        keysToDelete.push(key);
      }
    }
    for (const key of keysToDelete) {
      localStorage.removeItem(key);
    }
  } catch {
    // Non-blocking storage cleanup
  }
}

export function getStoredSessionToken(): string | null {
  if (inMemorySessionToken && inMemorySessionToken.trim()) {
    return inMemorySessionToken.trim();
  }

  // 1. Check localStorage first (prioritized over potentially stale legacy cookies)
  if (typeof localStorage !== 'undefined') {
    const localVal = localStorage.getItem(SESSION_COOKIE_NAME) || localStorage.getItem(LEGACY_SESSION_COOKIE);
    if (localVal && localVal.trim()) {
      inMemorySessionToken = localVal.trim();
      return inMemorySessionToken;
    }
  }

  // 2. Check real browser cookie
  const cookieVal = getCookie(SESSION_COOKIE_NAME) || getCookie(LEGACY_SESSION_COOKIE);
  if (cookieVal && cookieVal.trim()) {
    inMemorySessionToken = cookieVal.trim();
    return inMemorySessionToken;
  }

  return null;
}

export function saveSessionToken(token: string): void {
  const cleanToken = (token || '').trim();
  if (!cleanToken) return;
  inMemorySessionToken = cleanToken;
  setCookie(SESSION_COOKIE_NAME, cleanToken, 30);
  setCookie(LEGACY_SESSION_COOKIE, cleanToken, 30);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(SESSION_COOKIE_NAME, cleanToken);
    localStorage.setItem(LEGACY_SESSION_COOKIE, cleanToken);
  }
}

export function clearSessionToken(): void {
  inMemorySessionToken = null;
  deleteCookie(SESSION_COOKIE_NAME);
  deleteCookie(LEGACY_SESSION_COOKIE);
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(SESSION_COOKIE_NAME);
    localStorage.removeItem(LEGACY_SESSION_COOKIE);
    localStorage.removeItem(USER_STORAGE_KEY);
  }
  clearAllProjectCaches();
}
