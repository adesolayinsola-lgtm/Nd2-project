/**
 * @file src/server/app.ts
 * @description Express API Application for CanvrLab.
 * Shared across local Node/Vite development (`server.ts`) and Vercel Serverless (`/api`).
 *
 * @author Otuyelu Adeyiyinsola Israel (Sholar) <@sholar>
 * Engineered with craftsmanship in Lagos, NG.
 * All rights reserved © CanvrLab.
 */

import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import cookieParser from 'cookie-parser';
import { sqlService } from './sqlService';
import { getDatabaseDiagnostics, isPostgresConfigured } from './sql';
import { INITIAL_DATA } from './db';
import { NIGERIAN_BANKS, resolveNigerianBankAccount } from './banks';
import {
  generateMasterDownloadToken,
  verifyMasterDownloadToken,
  signSessionToken,
  verifySignedSessionToken,
} from './hmac';
import { generateWatermarkedSvgOverlay } from './watermark';
import { supabase, supabaseAdmin, checkServerSupabaseHealth } from './supabase';

function resolveRootDir(): string {
  const candidates: string[] = [process.cwd()];
  try {
    if (typeof import.meta !== 'undefined' && import.meta.url) {
      const moduleDir = path.dirname(fileURLToPath(import.meta.url));
      candidates.push(moduleDir, path.resolve(moduleDir, '..', '..'));
    }
  } catch {
    // Fallback for CJS / bundled runtimes
  }
  for (const dir of candidates) {
    if (fs.existsSync(path.resolve(dir, 'package.json')) || fs.existsSync(path.resolve(dir, 'dist'))) {
      return dir;
    }
  }
  return process.cwd();
}

const ROOT_DIR = resolveRootDir();
const IS_VERCEL = Boolean(process.env.VERCEL);

export interface OnlineUserSnapshot {
  id: string;
  name: string;
  role: string;
  email?: string;
  avatar?: string;
  projectId?: string;
  connectedAt: string;
}

type RealtimeBroadcaster = (payload: any) => void;
type OnlineUsersProvider = () => OnlineUserSnapshot[];

let realtimeBroadcaster: RealtimeBroadcaster = () => {};
let onlineUsersProvider: OnlineUsersProvider = () => [];

export function setRealtimeBroadcaster(fn: RealtimeBroadcaster) {
  realtimeBroadcaster = fn;
}

export function setOnlineUsersProvider(fn: OnlineUsersProvider) {
  onlineUsersProvider = fn;
}

export function broadcastRealtimeEvent(payload: any) {
  realtimeBroadcaster(payload);
}

export const app = express();
app.set('trust proxy', 1);

// ==============================================================================
// APPLICATION SECURITY HEADERS & DEFENSIVE HYGIENE
// ==============================================================================
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // Content-Security-Policy with frame-ancestors support for AI Studio iFrame
  res.setHeader('Content-Security-Policy', "frame-ancestors 'self' *;");
  next();
});

// ==============================================================================
// SLIDING-WINDOW IN-MEMORY RATE LIMITER
// ==============================================================================
interface RateLimitRecord {
  count: number;
  resetTime: number;
}
const rateLimitMap = new Map<string, RateLimitRecord>();

function getClientIp(req: express.Request): string {
  try {
    const fwd = req.headers['x-forwarded-for'];
    if (typeof fwd === 'string' && fwd.trim()) {
      return fwd.split(',')[0].trim();
    }
    if (Array.isArray(fwd) && fwd[0]) {
      return String(fwd[0]).split(',')[0].trim();
    }
    return req.socket?.remoteAddress || (req as any).ip || '127.0.0.1';
  } catch {
    return '127.0.0.1';
  }
}

function createRateLimiter(options: { windowMs: number; max: number; message: string }) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const rawIp = getClientIp(req);
    const now = Date.now();
    const key = `${req.baseUrl || ''}${req.path}:${rawIp}`;
    const record = rateLimitMap.get(key);

    if (!record || now > record.resetTime) {
      rateLimitMap.set(key, { count: 1, resetTime: now + options.windowMs });
      return next();
    }

    if (record.count >= options.max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((record.resetTime - now) / 1000));
      res.setHeader('Retry-After', retryAfterSeconds.toString());
      return res.status(429).json({
        success: false,
        error: options.message || 'Too many requests. Please try again later.',
      });
    }

    record.count += 1;
    next();
  };
}

const authRateLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 20,
  message: 'Too many authentication attempts. Please try again after 5 minutes.',
});

const sensitiveRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: 'Too many requests on sensitive transaction endpoint. Please wait a moment.',
});

// ==============================================================================
// CRYPTOGRAPHIC SALTED PASSWORD HASHING (OWASP A02 & A07 HARDENING)
// ==============================================================================
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derivedKey}`;
}

function verifyPassword(password: string, storedHash?: string): boolean {
  if (!storedHash || !password) return false;
  try {
    if (storedHash.startsWith('scrypt:')) {
      const parts = storedHash.split(':');
      if (parts.length !== 3) return false;
      const salt = parts[1];
      const originalKey = parts[2];
      const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
      const a = Buffer.from(derivedKey, 'utf8');
      const b = Buffer.from(originalKey, 'utf8');
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    }
    if (storedHash.startsWith('hash_')) {
      const decoded = Buffer.from(storedHash.replace('hash_', ''), 'base64').toString('utf8');
      const a = Buffer.from(decoded, 'utf8');
      const b = Buffer.from(password, 'utf8');
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    }
    if (
      storedHash === 'hashed_password_xivarlab' ||
      storedHash === 'hashed_password_canvrlab' ||
      storedHash === 'hashed_secret_designer'
    ) {
      return password === 'canvrlab_demo_2026';
    }
  } catch {
    return false;
  }
  return false;
}

function sanitizeInput(val: any): string {
  if (typeof val !== 'string') return '';
  return val
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim();
}

function sanitizeUser(user: any) {
  if (!user) return null;
  const { password_hash: _ignored, ...safeUser } = user;
  return safeUser;
}

function getCookieConfig(req: express.Request) {
  let socketEncrypted = false;
  try {
    socketEncrypted = Boolean((req.socket as any)?.encrypted || (req as any).connection?.encrypted);
  } catch {
    socketEncrypted = false;
  }
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  const origin = String(req.headers.origin || '').toLowerCase();
  const referer = String(req.headers.referer || '').toLowerCase();
  const isHttps =
    socketEncrypted ||
    req.protocol === 'https' ||
    proto === 'https' ||
    proto.startsWith('https,') ||
    origin.startsWith('https://') ||
    referer.startsWith('https://') ||
    IS_VERCEL ||
    process.env.NODE_ENV === 'production';

  if (isHttps) {
    return {
      httpOnly: true,
      sameSite: 'none' as const,
      secure: true,
      partitioned: true,
      maxAge: 30 * 24 * 60 * 60 * 1000,
      path: '/',
    };
  }

  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: false,
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

function safeTokenEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function safeAssignReqBody(req: any, value: any): void {
  try {
    const desc = Object.getOwnPropertyDescriptor(req, 'body');
    if (!desc || desc.writable) {
      req.body = value;
      return;
    }
    if (desc.configurable) {
      Object.defineProperty(req, 'body', {
        value,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }
  } catch {
    // Non-writable, non-configurable getter on host request object; leave as-is
  }
}

app.use((req, _res, next) => {
  // Only bypass express.json() when the host runtime (e.g., Vercel) actually pre-parsed req.body
  // or attached a non-writable getter that causes body-parser to throw on `req.body = req.body || {}`.
  try {
    const desc = Object.getOwnPropertyDescriptor(req, 'body');
    const isGetterOnly = Boolean(desc && typeof desc.get === 'function' && !desc.writable);
    const existingBody = (req as any).body;
    if (!(req as any)._body && (existingBody !== undefined || isGetterOnly)) {
      if (Buffer.isBuffer(existingBody)) {
        const raw = existingBody.toString('utf8');
        try {
          safeAssignReqBody(req, raw ? JSON.parse(raw) : {});
        } catch {
          safeAssignReqBody(req, {});
        }
      } else if (typeof existingBody === 'string') {
        const trimmed = existingBody.trim();
        if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
          try {
            safeAssignReqBody(req, JSON.parse(trimmed));
          } catch {
            // Leave string as-is if not JSON
          }
        }
      } else if (existingBody === undefined && isGetterOnly) {
        safeAssignReqBody(req, {});
      }
      (req as any)._body = true;
    }
  } catch {
    // Never fail request if host req.body getter throws
  }
  next();
});
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());

// Static file serving in non-Vercel persistent Node environments
if (!IS_VERCEL) {
  const publicDir = path.resolve(ROOT_DIR, 'public');
  const legacyPublicDir = path.resolve(ROOT_DIR, 'Public');
  if (fs.existsSync(publicDir)) {
    app.use('/public', express.static(publicDir));
    app.use(express.static(publicDir));
  }
  if (fs.existsSync(legacyPublicDir)) {
    app.use('/Public', express.static(legacyPublicDir));
    app.use(express.static(legacyPublicDir));
  }
}

function getSessionToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.substring(7).trim();
    if (bearer) return bearer;
  }
  if (req.cookies && req.cookies.canvrlab_session) {
    return req.cookies.canvrlab_session;
  }
  if (req.cookies && req.cookies.xivarlab_session) {
    return req.cookies.xivarlab_session;
  }
  return null;
}

async function getAuthenticatedUser(req: express.Request) {
  const token = getSessionToken(req);
  if (!token) return null;

  // 1. Primary lookup: active SQL session (PostgreSQL or SQLite)
  const sess = await sqlService.getSession(token);
  if (sess) {
    const dbUser = await sqlService.getUserById(sess.userId);
    if (dbUser) return dbUser;
  }

  // 2. Stateless HMAC-signed session fallback (survives Vercel serverless cold starts / multi-instance routing)
  const verified = verifySignedSessionToken(token);
  if (verified) {
    let user =
      (await sqlService.getUserById(verified.uid)) ||
      (await sqlService.getUserByEmail(verified.email));

    if (!user) {
      try {
        user = await sqlService.createUser({
          id: verified.uid,
          name: verified.name,
          email: verified.email,
          role: verified.role,
          company: verified.company,
          auth_provider: verified.auth_provider || 'email',
        });
      } catch {
        user =
          (await sqlService.getUserById(verified.uid)) ||
          (await sqlService.getUserByEmail(verified.email));
      }
    }

    if (user) {
      try {
        await sqlService.ensureUserWorkspaceTable(user.id);
        await sqlService.createSession(
          user.id,
          token,
          getClientIp(req),
          req.headers['user-agent'] || 'Browser'
        );
      } catch {
        // Non-blocking session cache backfill
      }
      return user;
    }
  }

  // 3. Direct Supabase JWT Bearer verification fallback
  if (supabase && token.split('.').length === 3) {
    try {
      const { data, error } = await supabase.auth.getUser(token);
      const sbUser = !error ? data?.user : null;
      if (sbUser?.email) {
        const cleanEmail = sbUser.email.toLowerCase().trim();
        let user =
          (await sqlService.getUserById(sbUser.id)) ||
          (await sqlService.getUserByEmail(cleanEmail));
        if (!user) {
          user = await sqlService.createUser({
            id: sbUser.id,
            name:
              sbUser.user_metadata?.full_name ||
              sbUser.user_metadata?.name ||
              cleanEmail.split('@')[0],
            email: cleanEmail,
            role: sbUser.user_metadata?.role === 'client' ? 'client' : 'designer',
            company: sbUser.user_metadata?.company,
            avatar_url: sbUser.user_metadata?.avatar_url || '',
            auth_provider: 'supabase',
          });
        }
        return user;
      }
    } catch {
      // Ignore invalid external JWT
    }
  }

  return null;
}

async function authorizeProjectAccess(
  req: express.Request,
  res: express.Response,
  projectId: string
): Promise<{ project: any; authUser: any; viaGuestToken: boolean } | null> {
  const authUser = await getAuthenticatedUser(req);
  const rawGuestToken =
    (typeof req.headers['x-guest-token'] === 'string' ? req.headers['x-guest-token'] : '') ||
    (typeof req.query.token === 'string' ? req.query.token : '') ||
    (typeof req.body?.token === 'string' ? req.body.token : '');
  const guestToken = rawGuestToken.trim();

  const project = await sqlService.getProjectById(projectId);
  if (!project) {
    res.status(404).json({ success: false, error: 'Project not found' });
    return null;
  }

  if (authUser) {
    const owns = await sqlService.userOwnsProject(authUser.id, projectId);
    if (owns) {
      return { project, authUser, viaGuestToken: false };
    }
  }

  if (guestToken && project.guest_token && safeTokenEquals(guestToken, project.guest_token)) {
    return { project, authUser, viaGuestToken: true };
  }

  if (!authUser && !guestToken) {
    res.status(401).json({ success: false, error: 'Authentication required to access this workspace project.' });
  } else {
    res.status(403).json({ success: false, error: 'Access denied: this project is locked to another user account.' });
  }
  return null;
}

// ==============================================================================
// IDEMPOTENT DATABASE INITIALIZATION (SAFE FOR SERVERLESS COLD STARTS)
// ==============================================================================
let dbSeedPromise: Promise<void> | null = null;

export async function ensureDatabaseInitialized(): Promise<void> {
  if (!dbSeedPromise) {
    dbSeedPromise = (async () => {
      try {
        await sqlService.seedInitialDataIfEmpty(INITIAL_DATA);
        console.log('[CanvrLab SQL Database] Schema active & verified.');
      } catch (err) {
        dbSeedPromise = null;
        console.error('[CanvrLab SQL Database] Initialization error:', err);
        throw err;
      }
    })();
  }
  return dbSeedPromise;
}

// Guarantee DB initialization & CSRF check for cookie-authenticated mutations
app.use('/api', async (req, res, next) => {
  const method = req.method.toUpperCase();
  const isMutation = method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE';
  const isWebhook = req.path === '/webhooks/paystack' || req.originalUrl.startsWith('/api/webhooks/paystack');

  if (isMutation && !isWebhook) {
    const authHeader = req.headers.authorization;
    const hasBearer = Boolean(authHeader && authHeader.startsWith('Bearer ') && authHeader.substring(7).trim());
    const hasSessionCookie = Boolean(req.cookies?.canvrlab_session || req.cookies?.xivarlab_session);

    if (!hasBearer && hasSessionCookie) {
      const requestedWith = String(req.headers['x-requested-with'] || '');
      const rawOrigin = String(req.headers.origin || req.headers.referer || '');
      const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
      let sameHostOrigin = false;
      if (rawOrigin && rawHost) {
        try {
          sameHostOrigin = new URL(rawOrigin).host.toLowerCase() === rawHost.toLowerCase();
        } catch {
          sameHostOrigin = false;
        }
      }
      if (requestedWith !== 'XMLHttpRequest' && !sameHostOrigin) {
        return res.status(403).json({
          success: false,
          error: 'Cross-site request validation failed.',
        });
      }
    }
  }

  try {
    await ensureDatabaseInitialized();
    next();
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err?.message || 'Database initialization error',
    });
  }
});

// ==============================================================================
// HEALTH & PRESENCE ENDPOINTS
// ==============================================================================
app.get('/api', (_req, res) => {
  const diag = getDatabaseDiagnostics();
  res.json({
    success: true,
    service: 'CanvrLab API',
    runtime: IS_VERCEL ? 'vercel-serverless' : 'node-server',
    database: diag.activeEngine === 'postgres' ? 'supabase-postgres' : 'sqlite',
    ...diag,
    supabaseAuthConfigured: Boolean(supabase),
    supabaseAdminConfigured: Boolean(supabaseAdmin),
    status: 'operational',
  });
});

app.get('/api/health', (_req, res) => {
  const diag = getDatabaseDiagnostics();
  const sbConfigured = Boolean(supabase);
  res.json({
    success: true,
    status: 'ok',
    database: diag.activeEngine === 'postgres' ? 'supabase-postgres' : 'sqlite',
    ...diag,
    supabaseConfigured: sbConfigured,
    supabaseAdminConfigured: Boolean(supabaseAdmin),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/presence', async (req, res) => {
  const authUser = await getAuthenticatedUser(req);
  if (!authUser) {
    return res.json({ success: true, onlineUsers: [] });
  }
  const ownedProjects = await sqlService.getUserProjects(authUser.id);
  const ownedIds = new Set(ownedProjects.map((p) => p.id));
  const safeUsers = onlineUsersProvider()
    .filter((u) => u.id === authUser.id || (u.projectId && ownedIds.has(u.projectId)))
    .map(({ email: _email, ...rest }) => rest);
  res.json({ success: true, onlineUsers: safeUsers });
});

// ==============================================================================
// 1. PROJECTS API (PER-USER LOCKED SQL WORKSPACE TABLES)
// ==============================================================================

app.get('/api/projects', async (req, res) => {
  try {
    const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';
    const query = req.query.q as string | undefined;
    const stage = req.query.stage as any;

    if (token) {
      const guestProject = await sqlService.getProjectByGuestToken(token);
      return res.json({ success: true, projects: guestProject ? [guestProject] : [] });
    }

    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, error: 'Authentication required to load projects.' });
    }

    const projects = await sqlService.getUserProjects(authUser.id, { query, approval_stage: stage });
    res.json({ success: true, projects });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/projects', async (req, res) => {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, error: 'Please sign in to create a proofing project.' });
    }

    const {
      title,
      client_name,
      client_email,
      client_company,
      escrow_amount,
      deadline,
      brief,
      initial_file_url,
      initial_file_name,
      category,
      media_type,
      tags,
    } = req.body;
    if (!title || !client_name || !client_email) {
      return res.status(400).json({ success: false, error: 'Title, client name, and email are required.' });
    }

    const project = await sqlService.createProject({
      title: sanitizeInput(title),
      client_name: sanitizeInput(client_name),
      client_email: client_email.toLowerCase().trim(),
      client_company: sanitizeInput(client_company),
      escrow_amount: Number(escrow_amount) || 0,
      deadline,
      brief: sanitizeInput(brief),
      initial_file_url,
      initial_file_name: sanitizeInput(initial_file_name),
      category: sanitizeInput(category),
      media_type,
      tags,
      designer_id: authUser.id,
    });

    res.status(201).json({ success: true, project });
  } catch (error: any) {
    console.error('[Create Project Error]:', error);
    res.status(500).json({ success: false, error: 'Unable to create project.' });
  }
});

app.get('/api/projects/:id', async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    res.json({ success: true, project: access.project });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/review/:token', async (req, res) => {
  try {
    const project = await sqlService.getProjectByGuestToken(req.params.token);
    if (!project) {
      return res.status(404).json({ success: false, error: 'Invalid or expired review link token' });
    }
    res.json({ success: true, project });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.patch('/api/projects/:id/stage', async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;

    const { stage, actor } = req.body;
    const actorName = sanitizeInput(actor) || access.authUser?.name || 'Reviewer';
    const updated = await sqlService.updateApprovalStage(req.params.id, stage, actorName);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    broadcastRealtimeEvent({
      type: 'project:reviewed',
      projectId: req.params.id,
      ownerId: access.project.designer_id,
      stage,
      project: updated,
      actorName,
      message: `${actorName} reviewed "${updated.title}": Status updated to [${stage.replace('_', ' ').toUpperCase()}]`,
      timestamp: new Date().toISOString(),
    });

    res.json({ success: true, project: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.patch('/api/projects/:id', async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    if (access.viaGuestToken || !access.authUser || access.project.designer_id !== access.authUser.id) {
      return res.status(403).json({ success: false, error: 'Only the project owner can update contract details.' });
    }

    const { client_name, client_company, client_email, client_phone, escrow_amount } = req.body;
    const updated = await sqlService.updateProjectReviewDetails(req.params.id, {
      client_name: client_name !== undefined ? sanitizeInput(client_name) : undefined,
      client_company: client_company !== undefined ? sanitizeInput(client_company) : undefined,
      client_email: client_email !== undefined ? String(client_email).toLowerCase().trim() : undefined,
      client_phone: client_phone !== undefined ? sanitizeInput(client_phone) : undefined,
      escrow_amount,
    });
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }
    res.json({ success: true, project: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/projects/:id/assets', async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    if (access.viaGuestToken || !access.authUser || access.project.designer_id !== access.authUser.id) {
      return res.status(403).json({ success: false, error: 'Only the project owner can upload new asset versions.' });
    }

    const { file_url, file_name, changelog, media_type, metadata, actor } = req.body;
    if (!file_url || !file_name) {
      return res.status(400).json({ success: false, error: 'File data and file name are required.' });
    }
    const newAsset = await sqlService.addAssetVersion(
      req.params.id,
      file_url,
      file_name,
      changelog,
      media_type,
      metadata,
      sanitizeInput(actor) || access.authUser?.name || 'Designer'
    );
    if (!newAsset) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }
    const project = await sqlService.getProjectById(req.params.id);
    res.status(201).json({ success: true, asset: newAsset, project });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/projects/:id/assets/:assetId/activate', async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    if (access.viaGuestToken || !access.authUser || access.project.designer_id !== access.authUser.id) {
      return res.status(403).json({ success: false, error: 'Only the project owner can switch the active asset version.' });
    }

    const success = await sqlService.setActiveAsset(req.params.id, req.params.assetId, access.authUser?.name || 'Designer');
    if (!success) {
      return res.status(404).json({ success: false, error: 'Project or Asset not found' });
    }
    const project = await sqlService.getProjectById(req.params.id);
    res.json({ success: true, project });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==============================================================================
// 2. SPATIAL ANNOTATION PUSHPINS & COMMENTS (RELATIONAL SQL)
// ==============================================================================

app.post('/api/projects/:id/assets/:assetId/pins', async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;

    const { markup_type, coord_x, coord_y, box_width, box_height, freehand_path, category, priority, created_by, initial_message } = req.body;
    if (coord_x === undefined || coord_y === undefined || !initial_message) {
      return res.status(400).json({ success: false, error: 'Coordinates and feedback message are required.' });
    }

    const cleanCreatedBy = sanitizeInput(created_by) || access.authUser?.name || 'Client Reviewer';
    const cleanMessage = sanitizeInput(initial_message);

    const annotation = await sqlService.createAnnotation(req.params.id, req.params.assetId, {
      markup_type,
      coord_x: Number(coord_x),
      coord_y: Number(coord_y),
      box_width: box_width !== undefined ? Number(box_width) : undefined,
      box_height: box_height !== undefined ? Number(box_height) : undefined,
      freehand_path: freehand_path ? String(freehand_path).slice(0, 5000) : undefined,
      category,
      priority,
      created_by: cleanCreatedBy,
      initial_message: cleanMessage,
    });

    if (!annotation) {
      return res.status(404).json({ success: false, error: 'Project or Asset not found' });
    }

    const project = await sqlService.getProjectById(req.params.id);

    broadcastRealtimeEvent({
      type: 'pin:pushed',
      projectId: req.params.id,
      ownerId: access.project.designer_id,
      annotation,
      project,
      actorName: cleanCreatedBy,
      message: `${cleanCreatedBy} pushed Pin #${annotation.pin_number} on "${project?.title || 'Project'}"`,
      timestamp: new Date().toISOString(),
    });

    res.status(201).json({ success: true, annotation, project });
  } catch (error: any) {
    console.error('[Create Pin Error]:', error);
    res.status(500).json({ success: false, error: 'Unable to save feedback marker.' });
  }
});

app.patch('/api/projects/:id/pins/:annotationId/status', async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;

    const { status, resolved_by } = req.body;
    const cleanResolvedBy = sanitizeInput(resolved_by) || access.authUser?.name || 'Reviewer';
    const ann = await sqlService.updateAnnotationStatus(req.params.id, req.params.annotationId, status, cleanResolvedBy);
    if (!ann) {
      return res.status(404).json({ success: false, error: 'Annotation not found' });
    }
    const project = await sqlService.getProjectById(req.params.id);

    broadcastRealtimeEvent({
      type: 'pin:status_updated',
      projectId: req.params.id,
      ownerId: access.project.designer_id,
      annotation: ann,
      project,
      actorName: cleanResolvedBy,
      message: `Pushpin #${ann.pin_number} status updated to [${status.replace('_', ' ').toUpperCase()}] on "${project?.title || 'Project'}"`,
      timestamp: new Date().toISOString(),
    });

    res.json({ success: true, annotation: ann, project });
  } catch (error: any) {
    console.error('[Update Pin Status Error]:', error);
    res.status(500).json({ success: false, error: 'Failed to update review status.' });
  }
});

app.patch('/api/projects/:id/pins/:annotationId', async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;

    const { message, category, priority, coord_x, coord_y } = req.body;
    const ann = await sqlService.updateAnnotationDetails(req.params.id, req.params.annotationId, {
      message: message ? sanitizeInput(message) : undefined,
      category,
      priority,
      coord_x: coord_x !== undefined ? Number(coord_x) : undefined,
      coord_y: coord_y !== undefined ? Number(coord_y) : undefined,
    });
    if (!ann) {
      return res.status(404).json({ success: false, error: 'Annotation not found' });
    }
    const project = await sqlService.getProjectById(req.params.id);
    res.json({ success: true, annotation: ann, project });
  } catch (error: any) {
    console.error('[Update Pin Error]:', error);
    res.status(500).json({ success: false, error: 'Failed to update annotation.' });
  }
});

app.post('/api/projects/:id/pins/:annotationId/comments', async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;

    const { author_name, is_client, message } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, error: 'Message cannot be empty.' });
    }
    const cleanAuthor = sanitizeInput(author_name) || access.authUser?.name || 'Guest';
    const cleanMessage = sanitizeInput(message);

    const comment = await sqlService.addComment(req.params.id, req.params.annotationId, {
      author_name: cleanAuthor,
      is_client: is_client !== false,
      message: cleanMessage,
    });
    if (!comment) {
      return res.status(404).json({ success: false, error: 'Annotation not found' });
    }
    const project = await sqlService.getProjectById(req.params.id);

    broadcastRealtimeEvent({
      type: 'comment:added',
      projectId: req.params.id,
      ownerId: access.project.designer_id,
      annotationId: req.params.annotationId,
      comment,
      project,
      actorName: cleanAuthor,
      message: `${cleanAuthor} commented on pushpin in "${project?.title || 'Project'}"`,
      timestamp: new Date().toISOString(),
    });

    res.status(201).json({ success: true, comment, project });
  } catch (error: any) {
    console.error('[Add Comment Error]:', error);
    res.status(500).json({ success: false, error: 'Failed to save comment.' });
  }
});

app.delete('/api/projects/:id/pins/:annotationId', async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;

    const deleted = await sqlService.deleteAnnotation(req.params.id, req.params.annotationId, access.authUser?.name || 'User');
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Annotation not found' });
    }
    const project = await sqlService.getProjectById(req.params.id);

    broadcastRealtimeEvent({
      type: 'pin:deleted',
      projectId: req.params.id,
      ownerId: access.project.designer_id,
      project,
      message: `Pushpin removed and pins renumbered on "${project?.title || 'Project'}"`,
      timestamp: new Date().toISOString(),
    });

    res.json({ success: true, project });
  } catch (error: any) {
    console.error('[Delete Pin Error]:', error);
    res.status(500).json({ success: false, error: 'Failed to delete pin.' });
  }
});

// ==============================================================================
// 3. ESCROW, MILESTONE TRANSFERS & TRANSACTIONS
// ==============================================================================

app.post('/api/projects/:id/escrow/release', sensitiveRateLimiter, async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;

    const { signature, notes } = req.body;
    if (!signature) {
      return res.status(400).json({ success: false, error: 'Legal digital signature required.' });
    }
    const cleanSignature = sanitizeInput(signature);
    const cleanNotes = notes ? sanitizeInput(notes) : undefined;

    const result = await sqlService.releaseEscrowAndApprove(req.params.id, {
      signature: cleanSignature,
      notes: cleanNotes,
    });
    if (!result) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    broadcastRealtimeEvent({
      type: 'project:reviewed',
      projectId: req.params.id,
      ownerId: access.project.designer_id,
      stage: 'approved',
      project: result.project,
      actorName: result.project.client_name || 'Commercial Client',
      message: `${result.project.client_name || 'Commercial Client'} approved "${result.project.title}" and released ₦${result.project.escrow_amount.toLocaleString('en-NG')} milestone escrow!`,
      timestamp: new Date().toISOString(),
    });

    res.json({ success: true, project: result.project, transaction: result.transaction });
  } catch (error: any) {
    console.error('[Escrow Release Error]:', error);
    res.status(500).json({ success: false, error: 'Failed to release escrow funds.' });
  }
});

app.post('/api/projects/:id/escrow/fund', async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;

    const { amount, txHash } = req.body;
    const project = await sqlService.fundEscrow(req.params.id, Number(amount), txHash);
    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }
    res.json({ success: true, project });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/projects/:id/escrow/dispute', async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;

    const { reason } = req.body;
    const project = await sqlService.disputeEscrow(req.params.id, sanitizeInput(reason));
    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }
    res.json({ success: true, project });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/escrows', async (req, res) => {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, error: 'Authentication required to inspect escrow ledger.' });
    }
    const projectId = req.query.projectId as string | undefined;
    const transactions = await sqlService.getTransactionsForUser(authUser.id, projectId);
    const totalLocked = transactions
      .filter((e) => e.status === 'funded' || e.status === 'escrow_locked')
      .reduce((a, b) => a + b.amount, 0);
    const totalReleased = transactions.filter((e) => e.status === 'released').reduce((a, b) => a + b.amount, 0);
    res.json({ success: true, escrows: transactions, totalLocked, totalReleased });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==============================================================================
// 4. CREATOR BANKING, ACCOUNT RESOLUTION & PAYOUT PIPELINE
// ==============================================================================

app.get('/api/banking/banks', (_req, res) => {
  res.json({ success: true, banks: NIGERIAN_BANKS });
});

app.post('/api/banking/resolve', (req, res) => {
  const { account_number, bank_code } = req.body;
  if (!account_number || !bank_code) {
    return res.status(400).json({ success: false, error: 'Account number and bank code are required.' });
  }
  const result = resolveNigerianBankAccount(account_number, bank_code);
  if (!result.is_valid) {
    return res.status(400).json({ success: false, error: 'Invalid 10-digit NUBAN account number format.' });
  }
  res.json({ success: true, ...result });
});

app.get('/api/banking/accounts', async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Authentication required to view payout bank accounts.' });
    }
    const accounts = await sqlService.getBankAccounts(user.id);
    res.json({ success: true, accounts });
  } catch (error: any) {
    console.error('[Bank Accounts Error]:', error);
    res.status(500).json({ success: false, error: 'Unable to retrieve bank accounts.' });
  }
});

app.post('/api/banking/accounts', sensitiveRateLimiter, async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Authentication required to link a bank account.' });
    }

    const { account_number, bank_code, bank_name, account_name } = req.body;
    if (!account_number || !bank_code || !account_name) {
      return res.status(400).json({ success: false, error: 'Account number, bank code, and account name are required.' });
    }

    const account = await sqlService.saveBankAccount({
      userId: user.id,
      accountNumber: String(account_number).trim().slice(0, 10),
      bankCode: String(bank_code).trim().slice(0, 6),
      bankName: sanitizeInput(bank_name) || 'Commercial Bank',
      accountName: sanitizeInput(account_name).toUpperCase().slice(0, 100),
      isVerified: true,
    });

    await sqlService.logAuditEvent({
      userId: user.id,
      actorName: user.name,
      role: 'designer',
      eventType: 'bank.account_linked',
      description: `Linked verified settlement bank account: ${account.bank_name} - ${account.account_number} (${account.account_name}).`,
    });

    res.status(201).json({ success: true, account });
  } catch (error: any) {
    console.error('[Save Bank Account Error]:', error);
    res.status(500).json({ success: false, error: 'Unable to save bank account.' });
  }
});

app.post('/api/webhooks/paystack', async (req, res) => {
  try {
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    const signature = req.headers['x-paystack-signature'] as string | undefined;

    if (paystackSecret) {
      if (!signature) {
        return res.status(401).json({ error: 'Missing Paystack webhook signature header' });
      }
      const hash = crypto.createHmac('sha512', paystackSecret).update(JSON.stringify(req.body)).digest('hex');
      if (hash !== signature) {
        return res.status(401).json({ error: 'Invalid Paystack cryptographic webhook signature. Tampering detected.' });
      }
    }

    const event = req.body;
    console.log(`[Paystack Webhook Received] event: ${event.event}`);

    if (event.event === 'charge.success') {
      const data = event.data;
      const ref = data.reference;
      await sqlService.updateTransactionStatus(
        ref,
        'funded',
        `Paystack charge confirmed: ₦${(data.amount / 100).toLocaleString('en-NG')}`
      );
      await sqlService.logAuditEvent({
        actorName: 'Paystack Gateway',
        role: 'system',
        eventType: 'webhook.charge_success',
        description: `Paystack card/bank charge verified. Ref: ${ref}.`,
      });
    } else if (event.event === 'transfer.success') {
      const data = event.data;
      const transferCode = data.transfer_code || data.reference;
      await sqlService.updateTransactionStatus(
        transferCode,
        'released',
        `Paystack creator payout disbursed: ₦${(data.amount / 100).toLocaleString('en-NG')}`
      );
      await sqlService.logAuditEvent({
        actorName: 'Paystack Transfers',
        role: 'system',
        eventType: 'webhook.transfer_success',
        description: `Escrow payout dispatched to creator bank account. Code: ${transferCode}.`,
      });
    } else if (event.event === 'transfer.failed') {
      const data = event.data;
      const transferCode = data.transfer_code || data.reference;
      await sqlService.updateTransactionStatus(
        transferCode,
        'failed',
        `Paystack transfer failed: ${data.reason || 'Reversed'}`
      );
      await sqlService.logAuditEvent({
        actorName: 'Paystack Transfers',
        role: 'system',
        eventType: 'webhook.transfer_failed',
        description: `Escrow transfer to bank failed: ${data.reason || 'Bank declined'}.`,
      });
    }

    res.json({ status: 'success' });
  } catch (error: any) {
    console.error('[Paystack Webhook Error]', error);
    res.status(500).json({ error: 'Webhook processing error.' });
  }
});

// ==============================================================================
// 5. FORENSIC AUDIT LOGS & LIVE KPI METRICS
// ==============================================================================

app.get('/api/audit-logs', async (req, res) => {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, error: 'Authentication required to inspect audit logs.' });
    }
    const logs = await sqlService.getAuditLogsForUser(authUser.id, 100);
    res.json({ success: true, logs });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/analytics', async (req, res) => {
  try {
    const { event_name, metadata, project_id } = req.body;
    const user = await getAuthenticatedUser(req);
    const ip = getClientIp(req);
    await sqlService.trackAnalytics(event_name || 'interaction', user?.id, project_id, metadata, ip);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/metrics', async (req, res) => {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, error: 'Authentication required for workspace metrics.' });
    }
    const metrics = await sqlService.getLiveMetricsForUser(authUser.id);
    res.json({ success: true, metrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==============================================================================
// 6. WATERMARK & SIGNED MASTER DELIVERABLE DOWNLOADS
// ==============================================================================

app.get('/api/projects/:id/assets/:assetId/watermark-overlay', async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    const project = access.project;
    const asset = project.assets.find((a: any) => a.id === req.params.assetId);
    if (!asset) return res.status(404).json({ error: 'Asset not found' });

    const clientName = (req.query.reviewer as string) || project.client_name;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC';

    const overlaySvg = generateWatermarkedSvgOverlay(
      asset.metadata.dimensions.width,
      asset.metadata.dimensions.height,
      clientName,
      timestamp,
      project.approval_stage
    );

    res.json({ success: true, overlaySvg, isWatermarked: project.approval_stage !== 'approved' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/projects/:id/assets/:assetId/sign-download', sensitiveRateLimiter, async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    const project = access.project;
    const asset = project.assets.find((a: any) => a.id === req.params.assetId);
    if (!asset) return res.status(404).json({ error: 'Asset not found' });

    if (project.approval_stage !== 'approved' || project.escrow_status !== 'released') {
      return res.status(403).json({
        success: false,
        error:
          'Vault Storage Lock: High-resolution master files remain sealed in private vault until formal client sign-off and milestone escrow release are complete.',
        code: 'VAULT_SEALED',
      });
    }

    const tokenData = generateMasterDownloadToken(asset.id, project.id, 900);
    const downloadUrl = `/api/projects/${project.id}/assets/${asset.id}/master-download?token=${tokenData.token}&expires=${tokenData.expires}&sig=${tokenData.signature}`;

    res.json({
      success: true,
      downloadUrl,
      expiresAt: new Date(tokenData.expires * 1000).toISOString(),
      masterVaultKey: asset.master_vault_key,
    });
  } catch (error: any) {
    console.error('[Sign Download Error]:', error);
    res.status(500).json({ error: 'Failed to generate signed download token.' });
  }
});

app.get('/api/projects/:id/assets/:assetId/master-download', async (req, res) => {
  try {
    const { token, expires, sig } = req.query;
    if (!token || !expires || !sig) {
      return res.status(401).json({ error: 'Missing HMAC signature parameters.' });
    }

    const verification = verifyMasterDownloadToken(
      req.params.assetId,
      req.params.id,
      expires as string,
      token as string,
      sig as string
    );

    if (!verification.valid) {
      return res.status(403).json({ error: verification.reason });
    }

    const project = await sqlService.getProjectById(req.params.id);
    const asset = project?.assets.find((a) => a.id === req.params.assetId);
    if (!asset) return res.status(404).json({ error: 'Asset not found.' });

    res.setHeader('Content-Disposition', `attachment; filename="MASTER_${asset.file_name}"`);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.send(
      `/* PRODUCTION MASTER DELIVERABLE VAULT RELEASED */\nAsset: ${asset.file_name}\nVault Key: ${asset.master_vault_key}\nChecksum: HMAC-SHA256-VERIFIED`
    );
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==============================================================================
// 7. USER AUTHENTICATION & MULTI-USER SESSION CONTROLLER
// ==============================================================================

app.get('/api/users', async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    res.json({ success: true, users: [sanitizeUser(user)] });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/auth/me', async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ success: false, authenticated: false, error: 'No active session' });
    }
    await sqlService.ensureUserWorkspaceTable(user.id);
    res.json({ success: true, authenticated: true, user: sanitizeUser(user) });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/auth/register', authRateLimiter, async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const { name, email, password, role, company, avatar_url } = body;
    if (!email || !name || !password || String(password).length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Name, email, and a password of at least 6 characters are required.',
      });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
    }
    const cleanName = sanitizeInput(name);
    if (!cleanName) {
      return res.status(400).json({ success: false, error: 'Please enter a valid full name.' });
    }

    const existing = await sqlService.getUserByEmail(cleanEmail);
    if (existing) {
      return res
        .status(409)
        .json({ success: false, error: 'An account with this email address already exists. Please log in.' });
    }

    const allowedRole = role === 'client' ? 'client' : 'designer';
    const resolvedCompany =
      sanitizeInput(company) || (allowedRole === 'designer' ? 'Creative Studio' : 'Client Organization');
    let userId: string = crypto.randomUUID();
    let authProvider: 'email' | 'supabase' = 'email';
    let justCreatedInSupabase = false;

    const withAuthTimeout = <T,>(promise: Promise<T>, label: string): Promise<T> =>
      Promise.race([
        promise,
        new Promise<T>((_, reject) =>
          setTimeout(() => reject(new Error(`${label} timed out`)), 8000)
        ),
      ]);

    // Sync user registration into Supabase Auth when configured so accounts persist across deployments
    if (supabaseAdmin) {
      try {
        const { data: sbData, error: sbError } = await withAuthTimeout(
          supabaseAdmin.auth.admin.createUser({
            email: cleanEmail,
            password: String(password),
            email_confirm: true,
            user_metadata: {
              full_name: cleanName,
              role: allowedRole,
              company: resolvedCompany,
              avatar_url: avatar_url || '',
            },
          }),
          'Supabase Admin createUser'
        );

        if (sbError) {
          const msgLower = (sbError.message || '').toLowerCase();
          if (
            msgLower.includes('already') ||
            msgLower.includes('exists') ||
            sbError.code === 'email_exists'
          ) {
            return res.status(409).json({
              success: false,
              error: 'An account with this email address already exists. Please log in.',
            });
          }
          console.warn('[Supabase Admin Register Notice]:', sbError.message);
        } else if (sbData?.user?.id) {
          userId = sbData.user.id;
          authProvider = 'supabase';
          justCreatedInSupabase = true;
          try {
            await supabaseAdmin.from('profiles').upsert({
              id: userId,
              full_name: cleanName,
              email: cleanEmail,
              role: allowedRole,
              avatar_url: avatar_url || '',
            });
          } catch {
            // Optional profiles table may not exist; non-blocking
          }
        }
      } catch (sbErr: any) {
        console.warn('[Supabase Admin Register Exception]:', sbErr?.message || sbErr);
      }
    } else if (supabase) {
      try {
        const { data: sbData, error: sbError } = await withAuthTimeout<any>(
          supabase.auth.signUp({
            email: cleanEmail,
            password: String(password),
            options: {
              data: {
                full_name: cleanName,
                role: allowedRole,
                company: resolvedCompany,
                avatar_url: avatar_url || '',
              },
            },
          }),
          'Supabase signUp'
        );
        if (sbError) {
          const msgLower = (sbError.message || '').toLowerCase();
          if (msgLower.includes('already registered') || msgLower.includes('already exists')) {
            return res.status(409).json({
              success: false,
              error: 'An account with this email address already exists. Please log in.',
            });
          }
          console.warn('[Supabase Client Register Notice]:', sbError.message);
        } else if (
          sbData?.user?.id &&
          Array.isArray(sbData.user.identities) &&
          sbData.user.identities.length === 0
        ) {
          return res.status(409).json({
            success: false,
            error: 'An account with this email address already exists. Please log in.',
          });
        } else if (sbData?.user?.id) {
          userId = sbData.user.id;
          authProvider = 'supabase';
          justCreatedInSupabase = true;
        }
      } catch (sbErr: any) {
        console.warn('[Supabase Client Register Exception]:', sbErr?.message || sbErr);
      }
    }

    const pwdHash = hashPassword(String(password));
    let user: any = null;
    try {
      user = await sqlService.createUser({
        id: userId,
        name: cleanName,
        email: cleanEmail,
        password_hash: pwdHash,
        role: allowedRole,
        company: resolvedCompany,
        avatar_url: avatar_url || '',
        auth_provider: authProvider,
      });
    } catch (createErr: any) {
      // If a Supabase DB trigger auto-inserted a stub user row when auth.users was created, update it cleanly
      const isUniqueErr =
        createErr?.code === '23505' ||
        String(createErr?.message || '').toLowerCase().includes('unique') ||
        String(createErr?.message || '').toLowerCase().includes('duplicate');
      if (isUniqueErr && justCreatedInSupabase) {
        const triggerUser =
          (await sqlService.getUserById(userId)) ||
          (await sqlService.getUserByEmail(cleanEmail));
        if (triggerUser && (!triggerUser.password_hash || triggerUser.id === userId)) {
          user = await sqlService.updateUser(triggerUser.id, {
            name: cleanName,
            role: allowedRole,
            company: resolvedCompany,
            avatar_url: avatar_url || '',
            password_hash: pwdHash,
          });
          await sqlService.ensureUserWorkspaceTable(triggerUser.id);
        } else {
          throw createErr;
        }
      } else {
        throw createErr;
      }
    }

    if (!user) {
      throw new Error('Failed to persist newly registered user record.');
    }

    const token = signSessionToken(user);
    const ip = getClientIp(req);
    const userAgent = req.headers['user-agent'] || 'Browser';
    try {
      await sqlService.createSession(user.id, token, ip, userAgent);
    } catch (sessErr: any) {
      console.warn('[Auth Register Session Notice]:', sessErr?.message || sessErr);
    }

    try {
      await sqlService.logAuditEvent({
        userId: user.id,
        actorName: user.name,
        role: user.role,
        eventType: 'auth.register',
        description: `Registered new account (${user.role.toUpperCase()}) with email ${user.email}.`,
        ipAddress: ip,
        userAgent,
      });
    } catch (auditErr: any) {
      console.warn('[Auth Register Audit Notice]:', auditErr?.message || auditErr);
    }

    const cookieCfg = getCookieConfig(req);
    res.cookie('canvrlab_session', token, cookieCfg);
    res.cookie('xivarlab_session', token, cookieCfg);

    res.status(201).json({ success: true, user: sanitizeUser(user), token });
  } catch (error: any) {
    console.error('[Auth Register Error]:', error);
    const msg = error?.message || (typeof error === 'string' ? error : 'Internal registration failure');
    if (error?.code === '23505' || msg.toLowerCase().includes('unique constraint') || msg.toLowerCase().includes('duplicate key')) {
      return res.status(409).json({
        success: false,
        error: 'An account with this email address already exists. Please log in.',
        code: 'EMAIL_EXISTS',
      });
    }
    res.status(500).json({
      success: false,
      error: `Server Error: ${msg}`,
      code: error?.code || 'INTERNAL_SERVER_ERROR',
    });
  }
});

app.post('/api/auth/login', authRateLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required.' });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    let user = await sqlService.getUserByEmail(cleanEmail);
    let isAuthenticated = false;

    if (user && user.password_hash) {
      isAuthenticated = verifyPassword(String(password), user.password_hash);
    }

    let lastSbError: any = null;
    if (!isAuthenticated && supabase) {
      try {
        const { data: sbData, error: sbError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: String(password),
        });

        if (sbError) {
          lastSbError = sbError;
          console.warn('[Supabase Direct Auth Check]:', sbError);
          if (
            sbError.status >= 500 ||
            sbError.code === '500' ||
            sbError.message?.toLowerCase().includes('database') ||
            sbError.message?.toLowerCase().includes('server error') ||
            sbError.message?.toLowerCase().includes('internal')
          ) {
            return res.status(sbError.status || 500).json({
              success: false,
              error: `Supabase Database Server Error: ${sbError.message}`,
              code: sbError.code || 'SUPABASE_SERVER_ERROR',
              status: sbError.status || 500,
            });
          }
          if (sbError.message?.toLowerCase().includes('email not confirmed')) {
            return res.status(403).json({
              success: false,
              error: 'Please confirm your email address via the link sent to your inbox before signing in.',
              code: 'EMAIL_NOT_CONFIRMED',
            });
          }
        }

        if (sbData?.user && !sbError) {
          const sbUser = sbData.user;
          const resolvedName =
            sbUser.user_metadata?.full_name ||
            sbUser.user_metadata?.name ||
            sbUser.email?.split('@')[0] ||
            'Studio Designer';
          const resolvedRole = (sbUser.user_metadata?.role === 'client' ? 'client' : 'designer') as any;
          const resolvedCompany = sbUser.user_metadata?.company || undefined;

          if (!user) {
            const existingById = await sqlService.getUserById(sbUser.id);
            if (existingById) {
              await sqlService.updateUser(existingById.id, {
                password_hash: hashPassword(String(password)),
                name: resolvedName,
              });
              user = await sqlService.getUserById(existingById.id);
            } else {
              user = await sqlService.createUser({
                id: sbUser.id,
                name: resolvedName,
                email: cleanEmail,
                password_hash: hashPassword(String(password)),
                role: resolvedRole,
                company: resolvedCompany,
                avatar_url: sbUser.user_metadata?.avatar_url || '',
                auth_provider: 'supabase',
              });
            }
          } else {
            await sqlService.updateUser(user.id, {
              password_hash: hashPassword(String(password)),
              name: resolvedName,
            });
            user = await sqlService.getUserByEmail(cleanEmail);
          }
          isAuthenticated = true;
        }
      } catch (sbErr: any) {
        lastSbError = sbErr;
        console.warn('[Supabase Direct Auth Check Exception]:', sbErr);
      }
    }

    if (!isAuthenticated || !user) {
      if (
        lastSbError &&
        (lastSbError.status >= 500 ||
          lastSbError.message?.toLowerCase().includes('database') ||
          lastSbError.message?.toLowerCase().includes('server'))
      ) {
        return res.status(lastSbError.status || 500).json({
          success: false,
          error: `Supabase Server Error: ${lastSbError.message}`,
          code: lastSbError.code,
        });
      }

      return res.status(401).json({
        success: false,
        error: 'Invalid email or password. Please verify your credentials.',
      });
    }

    const ip = getClientIp(req);
    const userAgent = req.headers['user-agent'] || 'Browser';
    const now = new Date().toISOString();

    try {
      await sqlService.ensureUserWorkspaceTable(user.id);
      await sqlService.backfillOwnerProjectsToVault(user.id);
    } catch (vaultErr: any) {
      console.warn('[Auth Login Vault Notice]:', vaultErr?.message || vaultErr);
    }

    try {
      await sqlService.updateUser(user.id, { last_login_at: now });
    } catch {
      // Non-blocking last_login_at update
    }

    const token = signSessionToken(user);
    try {
      await sqlService.createSession(user.id, token, ip, userAgent);
    } catch (sessErr: any) {
      console.warn('[Auth Login Session Notice]:', sessErr?.message || sessErr);
    }

    try {
      await sqlService.logAuditEvent({
        userId: user.id,
        actorName: user.name,
        role: user.role,
        eventType: 'auth.login',
        description: `User authenticated successfully via credentials from ${ip}.`,
        ipAddress: ip,
        userAgent,
      });
    } catch (auditErr: any) {
      console.warn('[Auth Login Audit Notice]:', auditErr?.message || auditErr);
    }

    const cookieCfg = getCookieConfig(req);
    res.cookie('canvrlab_session', token, cookieCfg);
    res.cookie('xivarlab_session', token, cookieCfg);

    res.json({ success: true, user: sanitizeUser({ ...user, last_login_at: now }), token });
  } catch (error: any) {
    console.error('[Auth Login Error]:', error);
    const msg = error?.message || (typeof error === 'string' ? error : 'Authentication service error');
    res.status(500).json({
      success: false,
      error: `Server Error: ${msg}`,
      code: error?.code || 'INTERNAL_SERVER_ERROR',
      details: error?.details || undefined,
    });
  }
});

app.get('/api/auth/supabase-config', (_req, res) => {
  const supabaseUrl =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    '';
  const supabasePublishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    '';

  res.json({
    success: true,
    configured: Boolean(supabaseUrl && supabasePublishableKey),
    supabaseUrl,
    supabasePublishableKey,
    hasServerClient: Boolean(supabase),
    hasAdminClient: Boolean(supabaseAdmin),
  });
});

app.get('/api/auth/supabase-health', async (_req, res) => {
  const start = Date.now();
  const health = await checkServerSupabaseHealth();
  const latency = Date.now() - start;

  if (!health.configured) {
    return res.json({
      success: true,
      configured: false,
      status: 'unconfigured',
      postgresConfigured: isPostgresConfigured(),
      authHealthy: false,
      usersCount: null,
      authError: null,
      latencyMs: latency,
    });
  }

  res.json({
    success: true,
    configured: true,
    status: health.authHealthy ? 'connected' : 'degraded',
    latencyMs: latency,
    postgresConfigured: isPostgresConfigured(),
    authHealthy: health.authHealthy,
    usersCount: health.usersCount,
    authError: health.error,
  });
});

app.post('/api/auth/forgot-password', authRateLimiter, async (req, res) => {
  try {
    const cleanEmail = typeof req.body?.email === 'string' ? req.body.email.toLowerCase().trim() : '';
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
    }

    const existingUser = await sqlService.getUserByEmail(cleanEmail);
    if (supabase) {
      try {
        const origin = String(req.headers.origin || '').replace(/\/$/, '');
        await supabase.auth.resetPasswordForEmail(
          cleanEmail,
          origin ? { redirectTo: `${origin}/reset-password` } : undefined
        );
      } catch (sbErr: any) {
        console.warn('[Password Reset Notice]:', sbErr?.message || sbErr);
      }
    }

    if (existingUser) {
      await sqlService.logAuditEvent({
        userId: existingUser.id,
        actorName: existingUser.name,
        role: existingUser.role,
        eventType: 'auth.password_reset_requested',
        description: `Password recovery requested for ${cleanEmail}.`,
        ipAddress: getClientIp(req),
      });
    }

    res.json({
      success: true,
      message: 'If an account matches that email, password recovery instructions have been dispatched.',
    });
  } catch (error: any) {
    console.error('[Forgot Password Error]:', error);
    res.status(500).json({ success: false, error: 'Unable to process password recovery request.' });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  try {
    const token = getSessionToken(req);
    const user = await getAuthenticatedUser(req);
    const ip = getClientIp(req);

    if (token) {
      await sqlService.destroySession(token);
    }

    if (user) {
      await sqlService.logAuditEvent({
        userId: user.id,
        actorName: user.name,
        role: user.role,
        eventType: 'auth.logout',
        description: `User logged out cleanly; active session token destroyed.`,
        ipAddress: ip,
      });
    }

    const { maxAge: _maxAge, ...clearCfg } = getCookieConfig(req);
    res.clearCookie('canvrlab_session', clearCfg);
    res.clearCookie('xivarlab_session', clearCfg);
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error: any) {
    console.error('[Auth Logout Error]:', error);
    res.status(500).json({ success: false, error: 'Error during session invalidation.' });
  }
});

app.post('/api/auth/google', authRateLimiter, async (req, res) => {
  try {
    const { name, avatar_url, role, access_token } = req.body;
    if (!access_token || !supabase) {
      return res.status(401).json({
        success: false,
        error: 'Verified OAuth access token is required for Single Sign-On.',
      });
    }

    const { data, error } = await supabase.auth.getUser(String(access_token));
    if (error || !data?.user?.email) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired OAuth access token.',
      });
    }

    const sbUser = data.user;
    const verifiedEmail = sbUser.email.toLowerCase().trim();
    const allowedRole = role === 'client' ? 'client' : 'designer';
    let user = await sqlService.getUserByEmail(verifiedEmail);

    if (!user) {
      const resolvedName =
        sanitizeInput(name) ||
        sanitizeInput(sbUser.user_metadata?.full_name || sbUser.user_metadata?.name) ||
        verifiedEmail.split('@')[0];
      user = await sqlService.createUser({
        id: sbUser.id || `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
        name: resolvedName,
        email: verifiedEmail,
        role: allowedRole,
        company: 'CanvrLab Studio',
        avatar_url: avatar_url || sbUser.user_metadata?.avatar_url || '',
        auth_provider: 'google',
      });
    } else {
      await sqlService.ensureUserWorkspaceTable(user.id);
      await sqlService.backfillOwnerProjectsToVault(user.id);
    }

    const token = signSessionToken(user);
    const ip = getClientIp(req);
    await sqlService.createSession(user.id, token, ip, req.headers['user-agent'] || 'Browser');

    await sqlService.logAuditEvent({
      userId: user.id,
      actorName: user.name,
      role: user.role,
      eventType: 'auth.google_login',
      description: `Authenticated via Single Sign-On.`,
      ipAddress: ip,
    });

    const cookieCfg = getCookieConfig(req);
    res.cookie('canvrlab_session', token, cookieCfg);
    res.cookie('xivarlab_session', token, cookieCfg);

    res.json({ success: true, user: sanitizeUser(user), token });
  } catch (error: any) {
    console.error('[Auth SSO Error]:', error);
    res.status(500).json({ success: false, error: 'Authentication error. Please try again.' });
  }
});

app.patch('/api/users/:id', async (req, res) => {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }
    if (authUser.id !== req.params.id) {
      return res.status(403).json({ success: false, error: 'Access denied: you may only update your own profile.' });
    }

    const safeUpdates: Record<string, any> = {};
    if (req.body.name !== undefined) safeUpdates.name = sanitizeInput(req.body.name);
    if (req.body.company !== undefined) safeUpdates.company = sanitizeInput(req.body.company);
    if (req.body.avatar_url !== undefined) safeUpdates.avatar_url = String(req.body.avatar_url || '');
    if (req.body.bio !== undefined) safeUpdates.bio = sanitizeInput(req.body.bio);
    if (req.body.headline !== undefined) safeUpdates.headline = sanitizeInput(req.body.headline);
    if (req.body.portfolio_statement !== undefined) {
      safeUpdates.portfolio_statement = sanitizeInput(req.body.portfolio_statement);
    }
    if (
      req.body.portfolio_layout !== undefined &&
      ['grid', 'cards', 'minimal', 'featured'].includes(String(req.body.portfolio_layout))
    ) {
      safeUpdates.portfolio_layout = String(req.body.portfolio_layout);
    }
    if (Array.isArray(req.body.portfolio_project_ids)) {
      safeUpdates.portfolio_project_ids = req.body.portfolio_project_ids
        .map((id: any) => String(id).trim())
        .filter(Boolean);
    }

    const updated = await sqlService.updateUser(req.params.id, safeUpdates);
    if (!updated) return res.status(404).json({ success: false, error: 'User not found' });
    res.json({ success: true, user: sanitizeUser(updated) });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/reset-demo', async (req, res) => {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, error: 'Authentication required to load a demo workspace.' });
    }
    const projects = await sqlService.resetUserDemoWorkspace(authUser.id, INITIAL_DATA);
    res.json({ success: true, projects });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ success: false, error: 'API endpoint not found.' });
});

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const status = Number(err?.status || err?.statusCode || 500);
  const safeStatus = status >= 400 && status < 600 ? status : 500;
  console.error('[API Error]:', err);
  if (res.headersSent) return;
  res.status(safeStatus).json({
    success: false,
    error: err?.message || 'Internal server error',
    code: err?.code || 'INTERNAL_SERVER_ERROR',
  });
});

export default app;
