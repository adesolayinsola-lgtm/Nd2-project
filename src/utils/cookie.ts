/**
 * @file src/utils/cookie.ts
 * @description Cookie and persistent session credential storage for CanvrLab.
 * Ensures cross-device sign-in preservation and dual-cookie fallback.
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
  document.cookie = `${name}=${encodeURIComponent(value)};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
}

export function deleteCookie(name: string): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;SameSite=Lax`;
}

export const SESSION_COOKIE_NAME = 'canvrlab_session';
export const LEGACY_SESSION_COOKIE = 'xivarlab_session';
export const USER_STORAGE_KEY = 'canvrlab_current_user';
export const PROJECTS_CACHE_KEY = 'canvrlab_projects_cache';

export function getStoredSessionToken(): string | null {
  // 1. Check real browser cookie (current or legacy)
  const cookieVal = getCookie(SESSION_COOKIE_NAME) || getCookie(LEGACY_SESSION_COOKIE);
  if (cookieVal && cookieVal.trim()) return cookieVal.trim();
  
  // 2. Check localStorage fallback
  if (typeof localStorage !== 'undefined') {
    const localVal = localStorage.getItem(SESSION_COOKIE_NAME) || localStorage.getItem(LEGACY_SESSION_COOKIE);
    if (localVal && localVal.trim()) return localVal.trim();
  }
  return null;
}

export function saveSessionToken(token: string): void {
  setCookie(SESSION_COOKIE_NAME, token, 30);
  setCookie(LEGACY_SESSION_COOKIE, token, 30);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(SESSION_COOKIE_NAME, token);
    localStorage.setItem(LEGACY_SESSION_COOKIE, token);
  }
}

export function clearSessionToken(): void {
  deleteCookie(SESSION_COOKIE_NAME);
  deleteCookie(LEGACY_SESSION_COOKIE);
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(SESSION_COOKIE_NAME);
    localStorage.removeItem(LEGACY_SESSION_COOKIE);
    localStorage.removeItem(USER_STORAGE_KEY);
  }
}
