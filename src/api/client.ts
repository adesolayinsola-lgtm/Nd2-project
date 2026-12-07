/**
 * @file src/api/client.ts
 * @description Type-safe HTTP API client with automated authorization header
 * injection, cookie retention, safe JSON response parsing, and resilient handling.
 *
 * @author Otuyelu Adeyiyinsola Israel (Sholar) <@sholar>
 * Engineered with precision in Lagos, NG.
 * All rights reserved © CanvrLab.
 */

import { Project, Asset, Annotation, Comment, EscrowTransaction, ApprovalStage, ResolutionStatus, PinCategory, PinPriority } from '../server/types';
import {
  getStoredSessionToken,
  saveSessionToken,
  clearSessionToken,
  clearAllProjectCaches,
  USER_STORAGE_KEY,
} from '../utils/cookie';

let activeGuestToken: string | null = null;

export function setActiveGuestToken(token: string | null): void {
  activeGuestToken = token && token.trim() ? token.trim() : null;
}

export function getActiveGuestToken(): string | null {
  return activeGuestToken;
}

async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('User is offline: No internet connection detected.');
  }

  const token = getStoredSessionToken();
  const headers = new Headers(options.headers || {});

  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'XMLHttpRequest');
  }

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (activeGuestToken && !headers.has('X-Guest-Token')) {
    headers.set('X-Guest-Token', activeGuestToken);
  }

  try {
    return await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch (err: any) {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      throw new Error('User is offline: No internet connection detected.');
    }
    throw err;
  }
}

function extractErrorMessage(data: any): string {
  if (!data || typeof data !== 'object') return '';
  if (typeof data.error === 'string' && data.error.trim()) return data.error.trim();
  if (data.error && typeof data.error === 'object' && typeof data.error.message === 'string') {
    return data.error.message.trim();
  }
  if (typeof data.message === 'string' && data.message.trim()) return data.message.trim();
  if (typeof data.msg === 'string' && data.msg.trim()) return data.msg.trim();
  return '';
}

async function parseJsonSafe(res: Response, fallbackError = 'Request failed'): Promise<any> {
  const text = await res.text();
  if (!text) {
    if (!res.ok) {
      throw new Error(`${fallbackError} (HTTP ${res.status})`);
    }
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    const titleMatch = text.match(/<title>([^<]+)<\/title>/i);
    const hint = (titleMatch?.[1] || text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).trim().slice(0, 100);
    if (!res.ok) {
      throw new Error(
        `${fallbackError} (HTTP ${res.status}): ${hint || 'API returned an unexpected non-JSON response.'}`
      );
    }
    throw new Error(`${fallbackError}: Server returned an unexpected non-JSON response.`);
  }
}

export const api = {
  async getProjects(token?: string, query?: string, stage?: string): Promise<Project[]> {
    const params = new URLSearchParams();
    if (token) params.set('token', token);
    if (query) params.set('q', query);
    if (stage && stage !== 'all') params.set('stage', stage);

    const qs = params.toString();
    const res = await authFetch(qs ? `/api/projects?${qs}` : '/api/projects');
    const data = await parseJsonSafe(res, 'Failed to fetch projects');
    if (!res.ok) throw new Error(data.error || 'Failed to fetch projects');
    return data.projects || [];
  },

  async getProject(id: string): Promise<Project> {
    const res = await authFetch(`/api/projects/${encodeURIComponent(id)}`);
    const data = await parseJsonSafe(res, 'Failed to fetch project');
    if (!res.ok) throw new Error(data.error || 'Failed to fetch project');
    return data.project;
  },

  async getProjectByGuestToken(token: string): Promise<Project> {
    const res = await authFetch(`/api/review/${encodeURIComponent(token)}`);
    const data = await parseJsonSafe(res, 'Invalid or expired review link');
    if (!res.ok) throw new Error(data.error || 'Invalid or expired review link');
    return data.project;
  },

  async createProject(payload: any): Promise<Project> {
    const res = await authFetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await parseJsonSafe(res, 'Failed to create project');
    if (!res.ok) throw new Error(data.error || 'Failed to create project');
    return data.project;
  },

  async updateApprovalStage(id: string, stage: ApprovalStage): Promise<Project> {
    const res = await authFetch(`/api/projects/${encodeURIComponent(id)}/stage`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage }),
    });
    const data = await parseJsonSafe(res, 'Failed to update approval stage');
    if (!res.ok) throw new Error(data.error || 'Failed to update approval stage');
    return data.project;
  },

  async updateProject(
    id: string,
    payload: {
      client_name?: string;
      client_company?: string;
      client_email?: string;
      client_phone?: string;
      escrow_amount?: number;
    }
  ): Promise<Project> {
    const res = await authFetch(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await parseJsonSafe(res, 'Failed to update project details');
    if (!res.ok) throw new Error(data.error || 'Failed to update project details');
    return data.project;
  },

  async uploadAssetVersion(
    projectId: string,
    payload: { file_url: string; file_name: string; changelog: string; media_type?: string; metadata?: any }
  ): Promise<{ asset: Asset; project: Project }> {
    const res = await authFetch(`/api/projects/${encodeURIComponent(projectId)}/assets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await parseJsonSafe(res, 'Failed to upload asset version');
    if (!res.ok) throw new Error(data.error || 'Failed to upload asset version');
    return { asset: data.asset, project: data.project };
  },

  async setActiveAsset(projectId: string, assetId: string): Promise<Project> {
    const res = await authFetch(
      `/api/projects/${encodeURIComponent(projectId)}/assets/${encodeURIComponent(assetId)}/activate`,
      { method: 'POST' }
    );
    const data = await parseJsonSafe(res, 'Failed to set active asset');
    if (!res.ok) throw new Error(data.error || 'Failed to set active asset');
    return data.project;
  },

  async createAnnotation(
    projectId: string,
    assetId: string,
    payload: any
  ): Promise<{ annotation: Annotation; project: Project }> {
    const res = await authFetch(
      `/api/projects/${encodeURIComponent(projectId)}/assets/${encodeURIComponent(assetId)}/pins`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    const data = await parseJsonSafe(res, 'Failed to create pin');
    if (!res.ok) throw new Error(data.error || 'Failed to create pin');
    return { annotation: data.annotation, project: data.project };
  },

  async updateAnnotation(
    projectId: string,
    pinId: string,
    payload: {
      status?: ResolutionStatus;
      category?: PinCategory;
      priority?: PinPriority;
      comment?: string;
      resolved_by?: string;
      color?: string;
      markup_type?: any;
    }
  ): Promise<{ annotation: Annotation; project: Project }> {
    const res = await authFetch(
      `/api/projects/${encodeURIComponent(projectId)}/pins/${encodeURIComponent(pinId)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    const data = await parseJsonSafe(res, 'Failed to update pin');
    if (!res.ok) throw new Error(data.error || 'Failed to update pin');
    return { annotation: data.annotation, project: data.project };
  },

  async updateAnnotationStatus(
    projectId: string,
    pinId: string,
    status: ResolutionStatus,
    resolvedBy?: string
  ): Promise<{ annotation: Annotation; project: Project }> {
    const res = await authFetch(
      `/api/projects/${encodeURIComponent(projectId)}/pins/${encodeURIComponent(pinId)}/status`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, resolved_by: resolvedBy }),
      }
    );
    const data = await parseJsonSafe(res, 'Failed to update pin status');
    if (!res.ok) throw new Error(data.error || 'Failed to update pin status');
    return { annotation: data.annotation, project: data.project };
  },

  async editAnnotation(
    projectId: string,
    pinId: string,
    payload: any
  ): Promise<{ annotation: Annotation; project: Project }> {
    const res = await authFetch(
      `/api/projects/${encodeURIComponent(projectId)}/pins/${encodeURIComponent(pinId)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    const data = await parseJsonSafe(res, 'Failed to edit annotation');
    if (!res.ok) throw new Error(data.error || 'Failed to edit annotation');
    return { annotation: data.annotation, project: data.project };
  },

  async addComment(
    projectId: string,
    pinId: string,
    payload: { author_name: string; is_client: boolean; message: string }
  ): Promise<{ comment: Comment; project: Project }> {
    const res = await authFetch(
      `/api/projects/${encodeURIComponent(projectId)}/pins/${encodeURIComponent(pinId)}/comments`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    const data = await parseJsonSafe(res, 'Failed to add comment');
    if (!res.ok) throw new Error(data.error || 'Failed to add comment');
    return { comment: data.comment, project: data.project };
  },

  async deletePin(projectId: string, pinId: string): Promise<Project> {
    const res = await authFetch(
      `/api/projects/${encodeURIComponent(projectId)}/pins/${encodeURIComponent(pinId)}`,
      { method: 'DELETE' }
    );
    const data = await parseJsonSafe(res, 'Failed to delete pin');
    if (!res.ok) throw new Error(data.error || 'Failed to delete pin');
    return data.project;
  },

  async releaseEscrow(
    projectId: string,
    payload: { signature: string; notes?: string }
  ): Promise<{ project: Project; transaction: EscrowTransaction }> {
    const res = await authFetch(
      `/api/projects/${encodeURIComponent(projectId)}/escrow/release`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    const data = await parseJsonSafe(res, 'Failed to release escrow');
    if (!res.ok) throw new Error(data.error || 'Failed to release escrow');
    return { project: data.project, transaction: data.transaction };
  },

  async getWatermarkOverlay(projectId: string, assetId: string, reviewer?: string): Promise<{ overlaySvg: string; isWatermarked: boolean }> {
    const res = await authFetch(
      `/api/projects/${encodeURIComponent(projectId)}/assets/${encodeURIComponent(assetId)}/watermark-overlay?reviewer=${encodeURIComponent(reviewer || '')}`
    );
    const data = await parseJsonSafe(res, 'Failed to load watermark overlay');
    if (!res.ok) throw new Error(data.error || 'Failed to load watermark overlay');
    return data;
  },

  async requestSignedMasterDownload(
    projectId: string,
    assetId: string
  ): Promise<{ downloadUrl: string; expiresAt: string; masterVaultKey: string }> {
    const res = await authFetch(
      `/api/projects/${encodeURIComponent(projectId)}/assets/${encodeURIComponent(assetId)}/sign-download`,
      { method: 'POST' }
    );
    const data = await parseJsonSafe(res, 'Master deliverable download locked.');
    if (!res.ok) throw new Error(data.error || 'Master deliverable download locked.');
    return data;
  },

  async getAssetMasterDownload(
    projectId: string,
    assetId: string,
    token?: string
  ): Promise<{ download_url: string; filename: string }> {
    const res = await authFetch(
      `/api/projects/${encodeURIComponent(projectId)}/assets/${encodeURIComponent(assetId)}/sign-download`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      }
    );
    const data = await parseJsonSafe(res, 'Master deliverable download locked.');
    if (!res.ok) throw new Error(data.error || 'Master deliverable download locked.');
    return {
      download_url: data.downloadUrl,
      filename: `Master_Vector_Deliverable.svg`,
    };
  },

  async getUsers(): Promise<any[]> {
    const res = await authFetch('/api/users');
    const data = await parseJsonSafe(res, 'Failed to fetch users');
    return data.users || [];
  },

  async register(payload: {
    name: string;
    email: string;
    password?: string;
    role?: string;
    company?: string;
    avatar_url?: string;
    auth_provider?: string;
  }): Promise<{ user: any; token: string }> {
    const res = await authFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await parseJsonSafe(res, 'Registration failed');
    if (!res.ok) {
      const resolvedError = extractErrorMessage(data) || `Registration failed (HTTP ${res.status})`;
      const err = new Error(resolvedError);
      (err as any).status = res.status;
      (err as any).code = data.code || data.error?.code;
      throw err;
    }
    clearAllProjectCaches();
    setActiveGuestToken(null);
    if (data.token) {
      saveSessionToken(data.token);
    }
    if (data.user && typeof localStorage !== 'undefined') {
      localStorage.removeItem('canvrlab_logged_out');
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
    }
    return data;
  },

  async login(payload: { email: string; password?: string }): Promise<{ user: any; token: string }> {
    const res = await authFetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await parseJsonSafe(res, 'Login failed');
    if (!res.ok) {
      const resolvedError = extractErrorMessage(data) || `Login failed (HTTP ${res.status})`;
      const err = new Error(resolvedError);
      (err as any).status = res.status;
      (err as any).code = data.code || data.error?.code;
      (err as any).details = data.details;
      throw err;
    }
    clearAllProjectCaches();
    setActiveGuestToken(null);
    if (data.token) {
      saveSessionToken(data.token);
    }
    if (data.user && typeof localStorage !== 'undefined') {
      localStorage.removeItem('canvrlab_logged_out');
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
    }
    return data;
  },

  async loginWithGoogle(payload: {
    email?: string;
    name?: string;
    avatar_url?: string;
    role?: string;
    access_token?: string;
  }): Promise<{ user: any; token: string }> {
    const res = await authFetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await parseJsonSafe(res, 'SSO login failed');
    if (!res.ok) throw new Error(data.error || 'SSO login failed');
    clearAllProjectCaches();
    setActiveGuestToken(null);
    if (data.token) {
      saveSessionToken(data.token);
    }
    if (data.user && typeof localStorage !== 'undefined') {
      localStorage.removeItem('canvrlab_logged_out');
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
    }
    return data;
  },

  async updateUser(id: string, payload: any): Promise<any> {
    const res = await authFetch(`/api/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await parseJsonSafe(res, 'Update user failed');
    if (!res.ok) throw new Error(data.error || 'Update user failed');
    return data.user;
  },

  async forgotPassword(email: string): Promise<{ success: boolean; message: string }> {
    const res = await authFetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await parseJsonSafe(res, 'Password reset request failed');
    if (!res.ok) throw new Error(data.error || 'Password reset request failed');
    return {
      success: Boolean(data.success),
      message: data.message || 'Recovery instructions dispatched.',
    };
  },

  async fundEscrow(projectId: string, amount: number, txHash?: string): Promise<Project> {
    const res = await authFetch(`/api/projects/${encodeURIComponent(projectId)}/escrow/fund`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, txHash }),
    });
    const data = await parseJsonSafe(res, 'Failed to fund escrow');
    if (!res.ok) throw new Error(data.error || 'Failed to fund escrow');
    return data.project;
  },

  async disputeEscrow(projectId: string, reason?: string): Promise<Project> {
    const res = await authFetch(`/api/projects/${encodeURIComponent(projectId)}/escrow/dispute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    const data = await parseJsonSafe(res, 'Failed to dispute escrow');
    if (!res.ok) throw new Error(data.error || 'Failed to dispute escrow');
    return data.project;
  },

  async getEscrows(): Promise<{ escrows: any[]; totalLocked: number; totalReleased: number }> {
    const res = await authFetch('/api/escrows');
    const data = await parseJsonSafe(res, 'Failed to fetch escrows');
    if (!res.ok) throw new Error(data.error || 'Failed to fetch escrows');
    return {
      escrows: Array.isArray(data.escrows) ? data.escrows : [],
      totalLocked: Number(data.totalLocked || 0),
      totalReleased: Number(data.totalReleased || 0),
    };
  },

  async resetDemo(): Promise<Project[]> {
    const res = await authFetch('/api/reset-demo', { method: 'POST' });
    const data = await parseJsonSafe(res, 'Failed to load demo workspace');
    if (!res.ok) throw new Error(data.error || 'Failed to load demo workspace');
    return data.projects || [];
  },

  async getMe(): Promise<{ authenticated: boolean; user?: any }> {
    try {
      const res = await authFetch('/api/auth/me');
      if (!res.ok) return { authenticated: false };
      const data = await parseJsonSafe(res, 'Session check failed');
      if (data.authenticated && data.user && typeof localStorage !== 'undefined') {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
      }
      return data;
    } catch {
      return { authenticated: false };
    }
  },

  async logout(): Promise<void> {
    try {
      await authFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Non-blocking logout network failure
    } finally {
      setActiveGuestToken(null);
      clearSessionToken();
    }
  },

  async getAuditLogs(): Promise<any[]> {
    try {
      const res = await authFetch('/api/audit-logs');
      const data = await parseJsonSafe(res, 'Failed to fetch audit logs');
      return data.logs || [];
    } catch {
      return [];
    }
  },

  async getMetrics(): Promise<any> {
    try {
      const res = await authFetch('/api/metrics');
      const data = await parseJsonSafe(res, 'Failed to fetch metrics');
      return data.metrics || null;
    } catch {
      return null;
    }
  },

  async getBanks(): Promise<Array<{ name: string; code: string; slug: string }>> {
    try {
      const res = await authFetch('/api/banking/banks');
      const data = await parseJsonSafe(res, 'Failed to fetch banks');
      return data.banks || [];
    } catch {
      return [];
    }
  },

  async resolveBankAccount(accountNumber: string, bankCode: string): Promise<any> {
    const res = await authFetch('/api/banking/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account_number: accountNumber, bank_code: bankCode }),
    });
    const data = await parseJsonSafe(res, 'Failed to resolve account');
    if (!res.ok) throw new Error(data.error || 'Failed to resolve account');
    return data;
  },

  async getBankAccounts(userId?: string): Promise<any[]> {
    try {
      const url = userId ? `/api/banking/accounts?userId=${encodeURIComponent(userId)}` : '/api/banking/accounts';
      const res = await authFetch(url);
      const data = await parseJsonSafe(res, 'Failed to fetch bank accounts');
      return data.accounts || [];
    } catch {
      return [];
    }
  },

  async saveBankAccount(payload: {
    account_number: string;
    bank_code: string;
    bank_name: string;
    account_name: string;
    user_id?: string;
  }): Promise<any> {
    const res = await authFetch('/api/banking/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await parseJsonSafe(res, 'Failed to save bank account');
    if (!res.ok) throw new Error(data.error || 'Failed to save bank account');
    return data.account;
  },

  async trackAnalytics(eventName: string, metadata?: any, projectId?: string): Promise<void> {
    try {
      await authFetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_name: eventName, metadata, project_id: projectId }),
      });
    } catch {
      // Non-blocking telemetry
    }
  },
};
