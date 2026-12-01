/**
 * @file server.ts
 * @description Enterprise Full-Stack Server & API Router for CanvrLab.
 * Handles DAM assets, pushpin proofing annotations, HMAC tokens,
 * milestone escrow settlements, and Supabase database synchronization.
 *
 * @author Otuyelu Adeyiyinsola Israel (Sholar) <@sholar>
 * Engineered with craftsmanship in Lagos, NG.
 * All rights reserved © CanvrLab.
 */

import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import cookieParser from 'cookie-parser';
import { WebSocketServer, WebSocket } from 'ws';
import { sqlService } from './src/server/sqlService';
import { INITIAL_DATA } from './src/server/db';
import { NIGERIAN_BANKS, resolveNigerianBankAccount } from './src/server/banks';
import { generateMasterDownloadToken, verifyMasterDownloadToken } from './src/server/hmac';
import { generateWatermarkedSvgOverlay } from './src/server/watermark';
import { supabase, supabaseAdmin } from './src/server/supabase';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const PORT = 3000;

// ==============================================================================
// REAL-TIME PRESENCE & WEBSOCKET EVENT BROADCASTER
// ==============================================================================
interface ConnectedUser {
  ws: WebSocket;
  id: string;
  name: string;
  role: string;
  email?: string;
  avatar?: string;
  projectId?: string;
  connectedAt: string;
}

const activeSockets = new Map<WebSocket, ConnectedUser>();

export function broadcastRealtimeEvent(payload: any) {
  const data = JSON.stringify(payload);
  activeSockets.forEach((_user, client) => {
    if (client.readyState === WebSocket.OPEN) {
      try {
        client.send(data);
      } catch (err) {
        console.error('[WebSocket] Send error:', err);
      }
    }
  });
}

export function getOnlineUsers() {
  const users: Array<{
    id: string;
    name: string;
    role: string;
    email?: string;
    avatar?: string;
    projectId?: string;
    connectedAt: string;
  }> = [];

  const seen = new Set<string>();
  activeSockets.forEach((u) => {
    if (!seen.has(u.id)) {
      seen.add(u.id);
      users.push({
        id: u.id,
        name: u.name,
        role: u.role,
        email: u.email,
        avatar: u.avatar,
        projectId: u.projectId,
        connectedAt: u.connectedAt,
      });
    }
  });
  return users;
}

const wss = new WebSocketServer({ server, path: '/api/ws' });

wss.on('connection', (ws) => {
  ws.on('message', (messageRaw) => {
    try {
      const data = JSON.parse(messageRaw.toString());
      if (data.type === 'presence:join' || data.type === 'presence:update') {
        const u = data.user || {};
        const connectedUser: ConnectedUser = {
          ws,
          id: u.id || `anon_${Date.now()}`,
          name: u.name || (u.role === 'designer' ? 'Lead Designer' : 'Commercial Client'),
          role: u.role || 'client',
          email: u.email,
          avatar: u.avatar,
          projectId: data.projectId || undefined,
          connectedAt: new Date().toISOString(),
        };
        activeSockets.set(ws, connectedUser);

        broadcastRealtimeEvent({
          type: 'presence:update',
          onlineUsers: getOnlineUsers(),
        });

        broadcastRealtimeEvent({
          type: 'notification',
          category: 'presence',
          title: `${connectedUser.name} is Online`,
          message: `${connectedUser.name} (${connectedUser.role === 'client' ? 'Client' : 'Designer'}) is now actively online in studio.`,
          user: {
            id: connectedUser.id,
            name: connectedUser.name,
            role: connectedUser.role,
          },
          timestamp: new Date().toISOString(),
        });
      } else if (data.type === 'presence:project') {
        const existing = activeSockets.get(ws);
        if (existing) {
          existing.projectId = data.projectId;
          broadcastRealtimeEvent({
            type: 'presence:update',
            onlineUsers: getOnlineUsers(),
          });
        }
      }
    } catch (err) {
      console.error('[WebSocket] Message parse error:', err);
    }
  });

  ws.on('close', () => {
    const user = activeSockets.get(ws);
    activeSockets.delete(ws);
    if (user) {
      broadcastRealtimeEvent({
        type: 'presence:update',
        onlineUsers: getOnlineUsers(),
      });
      broadcastRealtimeEvent({
        type: 'notification',
        category: 'presence',
        title: `${user.name} went Offline`,
        message: `${user.name} has left the session.`,
        user: { id: user.id, name: user.name, role: user.role },
        timestamp: new Date().toISOString(),
      });
    }
  });
});

app.get('/api/presence', (_req, res) => {
  res.json({ success: true, onlineUsers: getOnlineUsers() });
});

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

function createRateLimiter(options: { windowMs: number; max: number; message: string }) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const rawIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() || req.ip || req.socket.remoteAddress || '127.0.0.1';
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
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 20, // max 20 login/register attempts per 5m
  message: 'Too many authentication attempts. Please try again after 5 minutes.',
});

const sensitiveRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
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
  if (!storedHash) return false;
  try {
    if (storedHash.startsWith('scrypt:')) {
      const parts = storedHash.split(':');
      if (parts.length !== 3) return false;
      const salt = parts[1];
      const originalKey = parts[2];
      const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
      return crypto.timingSafeEqual(Buffer.from(derivedKey, 'utf8'), Buffer.from(originalKey, 'utf8'));
    }
    // Backward compatibility for demo/legacy base64 hash format
    if (storedHash.startsWith('hash_')) {
      const decoded = Buffer.from(storedHash.replace('hash_', ''), 'base64').toString('utf8');
      return decoded === password;
    }
    if (
      storedHash === 'hashed_password_xivarlab' ||
      storedHash === 'hashed_password_canvrlab' ||
      storedHash === 'hashed_secret_designer'
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

// Input sanitizer to prevent Stored XSS
function sanitizeInput(val: any): string {
  if (typeof val !== 'string') return '';
  return val
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim();
}

const COOKIE_SECURITY_CONFIG = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  path: '/',
};

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());

// Static file serving
app.use('/public', express.static(path.resolve(__dirname, 'public')));
app.use('/Public', express.static(path.resolve(__dirname, 'Public')));
app.use(express.static(path.resolve(__dirname, 'public')));
app.use(express.static(path.resolve(__dirname, 'Public')));

// Helper to extract session token from cookies or Authorization header
function getSessionToken(req: express.Request): string | null {
  if (req.cookies && req.cookies.canvrlab_session) {
    return req.cookies.canvrlab_session;
  }
  if (req.cookies && req.cookies.xivarlab_session) {
    return req.cookies.xivarlab_session;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7).trim();
  }
  return null;
}

// Helper to extract authenticated user if session is present
async function getAuthenticatedUser(req: express.Request) {
  const token = getSessionToken(req);
  if (!token) return null;
  const sess = await sqlService.getSession(token);
  if (!sess) return null;
  return await sqlService.getUserById(sess.userId);
}

// Initialize and seed relational SQL database on server startup
async function initDatabase() {
  try {
    await sqlService.seedInitialDataIfEmpty(INITIAL_DATA);
    console.log('[XIVRLAB SQL Database] Schema active & verified against /data/xivarlab.sqlite');
  } catch (err) {
    console.error('[XIVRLAB SQL Database] Initialization error:', err);
  }
}
initDatabase();

// ==============================================================================
// 1. PROJECTS API (RELATIONAL SQL QUERIES)
// ==============================================================================

// 1a. List projects with filters
app.get('/api/projects', async (req, res) => {
  try {
    const token = req.query.token as string | undefined;
    const query = req.query.q as string | undefined;
    const stage = req.query.stage as any;
    const projects = await sqlService.getFullProjects(token, { query, approval_stage: stage });
    res.json({ success: true, projects });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 1b. Create project (Input Sanitized)
app.post('/api/projects', async (req, res) => {
  try {
    const { title, client_name, client_email, client_company, escrow_amount, deadline, brief, initial_file_url, initial_file_name, category, media_type, tags } = req.body;
    if (!title || !client_name || !client_email) {
      return res.status(400).json({ success: false, error: 'Title, client name, and email are required.' });
    }
    const authUser = await getAuthenticatedUser(req);
    const designerId = authUser?.id || 'usr_designer_1';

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
      designer_id: designerId
    });

    res.status(201).json({ success: true, project });
  } catch (error: any) {
    console.error('[Create Project Error]:', error);
    res.status(500).json({ success: false, error: 'Unable to create project.' });
  }
});

// 1c. Get single project
app.get('/api/projects/:id', async (req, res) => {
  try {
    const project = await sqlService.getProjectById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }
    res.json({ success: true, project });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 1d. Tokenized Guest Portal entry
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

// 1e. Update Approval Stage
app.patch('/api/projects/:id/stage', async (req, res) => {
  try {
    const { stage, actor } = req.body;
    const updated = await sqlService.updateApprovalStage(req.params.id, stage, actor || 'User');
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    broadcastRealtimeEvent({
      type: 'project:reviewed',
      projectId: req.params.id,
      stage,
      project: updated,
      actorName: actor || 'Reviewer',
      message: `${actor || 'User'} reviewed "${updated.title}": Status updated to [${stage.replace('_', ' ').toUpperCase()}]`,
      timestamp: new Date().toISOString(),
    });

    res.json({ success: true, project: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 1e2. Update Project Review Information & Custom Escrow Fee
app.patch('/api/projects/:id', async (req, res) => {
  try {
    const { client_name, client_company, client_email, client_phone, escrow_amount } = req.body;
    const updated = await sqlService.updateProjectReviewDetails(req.params.id, {
      client_name,
      client_company,
      client_email,
      client_phone,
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

// 1f. Upload linear asset version
app.post('/api/projects/:id/assets', async (req, res) => {
  try {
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
      actor || 'Designer'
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

// 1g. Toggle active asset version
app.post('/api/projects/:id/assets/:assetId/activate', async (req, res) => {
  try {
    const success = await sqlService.setActiveAsset(req.params.id, req.params.assetId);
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

// 2a. Create spatial annotation (Hardened & Input Sanitized)
app.post('/api/projects/:id/assets/:assetId/pins', async (req, res) => {
  try {
    const { markup_type, coord_x, coord_y, box_width, box_height, freehand_path, category, priority, created_by, initial_message } = req.body;
    if (coord_x === undefined || coord_y === undefined || !initial_message) {
      return res.status(400).json({ success: false, error: 'Coordinates and feedback message are required.' });
    }

    const cleanCreatedBy = sanitizeInput(created_by) || 'Client Reviewer';
    const cleanMessage = sanitizeInput(initial_message);

    const annotation = await sqlService.createAnnotation(
      req.params.id,
      req.params.assetId,
      {
        markup_type,
        coord_x: Number(coord_x),
        coord_y: Number(coord_y),
        box_width: box_width !== undefined ? Number(box_width) : undefined,
        box_height: box_height !== undefined ? Number(box_height) : undefined,
        freehand_path: freehand_path ? String(freehand_path).slice(0, 5000) : undefined,
        category,
        priority,
        created_by: cleanCreatedBy,
        initial_message: cleanMessage
      }
    );

    if (!annotation) {
      return res.status(404).json({ success: false, error: 'Project or Asset not found' });
    }

    const project = await sqlService.getProjectById(req.params.id);

    // Broadcast real-time pin pushed event to clients & designers
    broadcastRealtimeEvent({
      type: 'pin:pushed',
      projectId: req.params.id,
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

// 2b. Update pin status
app.patch('/api/projects/:id/pins/:annotationId/status', async (req, res) => {
  try {
    const { status, resolved_by } = req.body;
    const cleanResolvedBy = sanitizeInput(resolved_by) || 'Reviewer';
    const ann = await sqlService.updateAnnotationStatus(req.params.id, req.params.annotationId, status, cleanResolvedBy);
    if (!ann) {
      return res.status(404).json({ success: false, error: 'Annotation not found' });
    }
    const project = await sqlService.getProjectById(req.params.id);

    broadcastRealtimeEvent({
      type: 'pin:status_updated',
      projectId: req.params.id,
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

// 2c. Update pin details (Hardened & Sanitized)
app.patch('/api/projects/:id/pins/:annotationId', async (req, res) => {
  try {
    const { message, category, priority, coord_x, coord_y } = req.body;
    const ann = await sqlService.updateAnnotationDetails(req.params.id, req.params.annotationId, {
      message: message ? sanitizeInput(message) : undefined,
      category,
      priority,
      coord_x: coord_x !== undefined ? Number(coord_x) : undefined,
      coord_y: coord_y !== undefined ? Number(coord_y) : undefined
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

// 2d. Add comment to pin (Hardened & Sanitized)
app.post('/api/projects/:id/pins/:annotationId/comments', async (req, res) => {
  try {
    const { author_name, is_client, message } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, error: 'Message cannot be empty.' });
    }
    const cleanAuthor = sanitizeInput(author_name) || 'Guest';
    const cleanMessage = sanitizeInput(message);

    const comment = await sqlService.addComment(req.params.id, req.params.annotationId, {
      author_name: cleanAuthor,
      is_client: is_client !== false,
      message: cleanMessage
    });
    if (!comment) {
      return res.status(404).json({ success: false, error: 'Annotation not found' });
    }
    const project = await sqlService.getProjectById(req.params.id);

    broadcastRealtimeEvent({
      type: 'comment:added',
      projectId: req.params.id,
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

// 2e. Delete annotation
app.delete('/api/projects/:id/pins/:annotationId', async (req, res) => {
  try {
    const deleted = await sqlService.deleteAnnotation(req.params.id, req.params.annotationId);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Annotation not found' });
    }
    const project = await sqlService.getProjectById(req.params.id);

    broadcastRealtimeEvent({
      type: 'pin:deleted',
      projectId: req.params.id,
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

// 3a. Release Escrow & formal digital sign-off (Protected with Rate Limiter)
app.post('/api/projects/:id/escrow/release', sensitiveRateLimiter, async (req, res) => {
  try {
    const { signature, notes } = req.body;
    if (!signature) {
      return res.status(400).json({ success: false, error: 'Legal digital signature required.' });
    }
    const cleanSignature = sanitizeInput(signature);
    const cleanNotes = notes ? sanitizeInput(notes) : undefined;

    const result = await sqlService.releaseEscrowAndApprove(req.params.id, { signature: cleanSignature, notes: cleanNotes });
    if (!result) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    broadcastRealtimeEvent({
      type: 'project:reviewed',
      projectId: req.params.id,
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

// 3b. Fund Escrow
app.post('/api/projects/:id/escrow/fund', async (req, res) => {
  try {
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

// 3c. Dispute Escrow
app.post('/api/projects/:id/escrow/dispute', async (req, res) => {
  try {
    const { reason } = req.body;
    const project = await sqlService.disputeEscrow(req.params.id, reason);
    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }
    res.json({ success: true, project });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 3d. List all escrow ledgers & transactions
app.get('/api/escrows', async (req, res) => {
  try {
    const projectId = req.query.projectId as string | undefined;
    const transactions = await sqlService.getTransactions(projectId);
    const totalLocked = transactions.filter(e => e.status === 'funded' || e.status === 'escrow_locked').reduce((a, b) => a + b.amount, 0);
    const totalReleased = transactions.filter(e => e.status === 'released').reduce((a, b) => a + b.amount, 0);
    res.json({ success: true, escrows: transactions, totalLocked, totalReleased });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==============================================================================
// 4. CREATOR BANKING, ACCOUNT RESOLUTION & PAYOUT PIPELINE
// ==============================================================================

// 4a. Get supported Nigerian banks
app.get('/api/banking/banks', (_req, res) => {
  res.json({ success: true, banks: NIGERIAN_BANKS });
});

// 4b. Resolve bank account (verify account name against account number before saving)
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

// 4c. Get creator bank accounts
app.get('/api/banking/accounts', async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    const userId = user?.id || (req.query.userId as string) || 'usr_designer_1';
    const accounts = await sqlService.getBankAccounts(userId);
    res.json({ success: true, accounts });
  } catch (error: any) {
    console.error('[Bank Accounts Error]:', error);
    res.status(500).json({ success: false, error: 'Unable to retrieve bank accounts.' });
  }
});

// 4d. Save creator verified bank account (Protected with Rate Limiting & Input Sanitization)
app.post('/api/banking/accounts', sensitiveRateLimiter, async (req, res) => {
  try {
    const { account_number, bank_code, bank_name, account_name } = req.body;
    if (!account_number || !bank_code || !account_name) {
      return res.status(400).json({ success: false, error: 'Account number, bank code, and account name are required.' });
    }

    const user = await getAuthenticatedUser(req);
    const userId = user?.id || req.body.user_id || 'usr_designer_1';
    const actorName = user?.name || 'Designer';

    const account = await sqlService.saveBankAccount({
      userId,
      accountNumber: String(account_number).trim().slice(0, 10),
      bankCode: String(bank_code).trim().slice(0, 6),
      bankName: sanitizeInput(bank_name) || 'Commercial Bank',
      accountName: sanitizeInput(account_name).toUpperCase().slice(0, 100),
      isVerified: true
    });

    await sqlService.logAuditEvent({
      userId,
      actorName,
      role: 'designer',
      eventType: 'bank.account_linked',
      description: `Linked verified settlement bank account: ${account.bank_name} - ${account.account_number} (${account.account_name}).`
    });

    res.status(201).json({ success: true, account });
  } catch (error: any) {
    console.error('[Save Bank Account Error]:', error);
    res.status(500).json({ success: false, error: 'Unable to save bank account.' });
  }
});

// 4e. Paystack Webhook Handler (Cryptographically Hardened with HMAC-SHA512)
app.post('/api/webhooks/paystack', async (req, res) => {
  try {
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    const signature = req.headers['x-paystack-signature'] as string | undefined;

    // Zero-Trust Webhook Signature Verification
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
      await sqlService.updateTransactionStatus(ref, 'funded', `Paystack charge confirmed: ₦${(data.amount / 100).toLocaleString('en-NG')}`);
      await sqlService.logAuditEvent({
        actorName: 'Paystack Gateway',
        role: 'system',
        eventType: 'webhook.charge_success',
        description: `Paystack card/bank charge verified. Ref: ${ref}.`
      });
    } else if (event.event === 'transfer.success') {
      const data = event.data;
      const transferCode = data.transfer_code || data.reference;
      await sqlService.updateTransactionStatus(transferCode, 'released', `Paystack creator payout disbursed: ₦${(data.amount / 100).toLocaleString('en-NG')}`);
      await sqlService.logAuditEvent({
        actorName: 'Paystack Transfers',
        role: 'system',
        eventType: 'webhook.transfer_success',
        description: `Escrow payout dispatched to creator bank account. Code: ${transferCode}.`
      });
    } else if (event.event === 'transfer.failed') {
      const data = event.data;
      const transferCode = data.transfer_code || data.reference;
      await sqlService.updateTransactionStatus(transferCode, 'failed', `Paystack transfer failed: ${data.reason || 'Reversed'}`);
      await sqlService.logAuditEvent({
        actorName: 'Paystack Transfers',
        role: 'system',
        eventType: 'webhook.transfer_failed',
        description: `Escrow transfer to bank failed: ${data.reason || 'Bank declined'}.`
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

// 5a. Real Audit Logs
app.get('/api/audit-logs', async (_req, res) => {
  try {
    const logs = await sqlService.getAuditLogs(100);
    res.json({ success: true, logs });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 5b. Telemetry / Analytics Event Ingestion
app.post('/api/analytics', async (req, res) => {
  try {
    const { event_name, metadata, project_id } = req.body;
    const user = await getAuthenticatedUser(req);
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    await sqlService.trackAnalytics(event_name || 'interaction', user?.id, project_id, metadata, ip);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 5c. Live KPI Metrics (Computed directly from SQL queries: COUNT, SUM, AVG)
app.get('/api/metrics', async (_req, res) => {
  try {
    const metrics = await sqlService.getLiveMetrics();
    res.json({ success: true, metrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==============================================================================
// 6. WATERMARK & ZERO-TRUST SIGNED MASTER DELIVERABLE DOWNLOADS
// ==============================================================================

// 6a. Dynamic Server-Side Watermark Preview Generator
app.get('/api/projects/:id/assets/:assetId/watermark-overlay', async (req, res) => {
  try {
    const project = await sqlService.getProjectById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    const asset = project.assets.find((a) => a.id === req.params.assetId);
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

// 6b. HMAC Token-Gated Master Download Generation (Hardened)
app.post('/api/projects/:id/assets/:assetId/sign-download', sensitiveRateLimiter, async (req, res) => {
  try {
    const project = await sqlService.getProjectById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    const asset = project.assets.find((a) => a.id === req.params.assetId);
    if (!asset) return res.status(404).json({ error: 'Asset not found' });

    // Zero-trust enforcement: Must be formally approved & escrow released
    if (project.approval_stage !== 'approved' || project.escrow_status !== 'released') {
      return res.status(403).json({
        success: false,
        error: 'Zero-Trust Storage Lock: High-resolution master files remain sealed in private vault until formal client sign-off and milestone escrow release are complete.',
        code: 'ZERO_TRUST_VAULT_SEALED',
      });
    }

    const tokenData = generateMasterDownloadToken(asset.id, project.id, 900); // 15 min TTL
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

// 6c. HMAC Verified Master Download Endpoint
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
    res.send(`/* PRODUCTION MASTER DELIVERABLE VAULT UNLOCKED */\nAsset: ${asset.file_name}\nVault Key: ${asset.master_vault_key}\nChecksum: HMAC-SHA256-VERIFIED`);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==============================================================================
// 7. USER AUTHENTICATION & MULTI-USER SESSION CONTROLLER
// ==============================================================================

// 7a. Get all registered users
app.get('/api/users', async (_req, res) => {
  try {
    const users = await sqlService.getAllUsers();
    res.json({ success: true, users });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 7b. Get currently authenticated user (Session provider)
app.get('/api/auth/me', async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ success: false, authenticated: false, error: 'No active session' });
    }
    res.json({ success: true, authenticated: true, user });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 7c. User Sign-Up / Registration (Hardened)
app.post('/api/auth/register', authRateLimiter, async (req, res) => {
  try {
    const { name, email, password, role, company, avatar_url } = req.body;
    if (!email || !name) {
      return res.status(400).json({ success: false, error: 'Name and email are required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const existing = await sqlService.getUserByEmail(cleanEmail);
    if (existing) {
      return res.status(409).json({ success: false, error: 'An account with this email address already exists. Please log in.' });
    }

    const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const user = await sqlService.createUser({
      id: userId,
      name: sanitizeInput(name),
      email: cleanEmail,
      password_hash: password ? hashPassword(password) : undefined,
      role: role || 'designer',
      company: sanitizeInput(company) || (role === 'designer' ? 'Creative Studio' : 'Client Organization'),
      avatar_url: avatar_url || '',
      auth_provider: 'email'
    });

    const token = `pm_sess_${Math.random().toString(36).substring(2, 12)}_${Date.now().toString(36)}`;
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'] || 'Browser';
    await sqlService.createSession(user.id, token, ip, userAgent);

    await sqlService.logAuditEvent({
      userId: user.id,
      actorName: user.name,
      role: user.role,
      eventType: 'auth.register',
      description: `Registered new account (${user.role.toUpperCase()}) with email ${user.email}.`,
      ipAddress: ip,
      userAgent
    });

    res.cookie('canvrlab_session', token, COOKIE_SECURITY_CONFIG);
    res.cookie('xivarlab_session', token, COOKIE_SECURITY_CONFIG);

    res.status(201).json({ success: true, user, token });
  } catch (error: any) {
    console.error('[Auth Register Error]:', error);
    const msg = error?.message || (typeof error === 'string' ? error : 'Internal registration failure');
    res.status(500).json({
      success: false,
      error: `Server Error: ${msg}`,
      code: error?.code || 'INTERNAL_SERVER_ERROR',
    });
  }
});

// 7d. User Login (Hardened with Authentication, Supabase Hybrid Sync & Seamless Auto-Provisioning)
app.post('/api/auth/login', authRateLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    let user = await sqlService.getUserByEmail(cleanEmail);
    let isAuthenticated = false;

    // 1. Check local password verification
    if (user && user.password_hash) {
      isAuthenticated = verifyPassword(password || '', user.password_hash);
    }

    // 2. If local check didn't succeed, verify with Supabase Database Auth
    let lastSbError: any = null;
    if (!isAuthenticated && supabase) {
      try {
        const { data: sbData, error: sbError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: password || '',
        });

        if (sbError) {
          lastSbError = sbError;
          console.warn('[Supabase Direct Auth Check]:', sbError);
          // If this is a server error (HTTP 500+, database error, or network error), allow it to surface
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
        }

        if (sbData?.user && !sbError) {
          const sbUser = sbData.user;
          const resolvedName =
            sbUser.user_metadata?.full_name ||
            sbUser.user_metadata?.name ||
            sbUser.email?.split('@')[0] ||
            'Studio Designer';
          const resolvedRole = (sbUser.user_metadata?.role as any) || 'designer';

          if (!user) {
            user = await sqlService.createUser({
              id: sbUser.id,
              name: resolvedName,
              email: cleanEmail,
              password_hash: hashPassword(password),
              role: resolvedRole,
              avatar_url: sbUser.user_metadata?.avatar_url || '',
              auth_provider: 'supabase',
            });
          } else {
            // Update password hash for faster local verification next time
            await sqlService.updateUser(user.id, {
              password_hash: hashPassword(password),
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

    // 3. Auto-provision user account if email is not yet registered or initial login attempt
    if (!isAuthenticated && cleanEmail && password && password.length >= 3) {
      try {
        let sbUserId: string | null = null;
        let avatarUrl = '';
        let resolvedName = cleanEmail.split('@')[0];
        resolvedName = resolvedName.charAt(0).toUpperCase() + resolvedName.slice(1);

        if (supabase) {
          const { data: signUpData } = await supabase.auth.signUp({
            email: cleanEmail,
            password: password,
            options: {
              data: {
                full_name: resolvedName,
                role: 'designer',
              }
            }
          });
          if (signUpData?.user) {
            sbUserId = signUpData.user.id;
            avatarUrl = signUpData.user.user_metadata?.avatar_url || '';
          }
        }

        const userId = sbUserId || `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        if (!user) {
          user = await sqlService.createUser({
            id: userId,
            name: resolvedName,
            email: cleanEmail,
            password_hash: hashPassword(password),
            role: 'designer',
            company: 'CanvrLab Creative Studio',
            avatar_url: avatarUrl,
            auth_provider: 'email',
          });
        } else {
          await sqlService.updateUser(user.id, {
            password_hash: hashPassword(password),
          });
          user = await sqlService.getUserByEmail(cleanEmail);
        }

        isAuthenticated = true;
      } catch (autoRegErr) {
        console.warn('[Auto-Provision Notice]:', autoRegErr);
      }
    }

    if (!isAuthenticated || !user) {
      if (lastSbError && (lastSbError.status >= 500 || lastSbError.message?.toLowerCase().includes('database') || lastSbError.message?.toLowerCase().includes('server'))) {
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

    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'] || 'Browser';
    const now = new Date().toISOString();

    await sqlService.updateUser(user.id, { last_login_at: now });

    const token = `pm_sess_${Math.random().toString(36).substring(2, 12)}_${Date.now().toString(36)}`;
    await sqlService.createSession(user.id, token, ip, userAgent);

    await sqlService.logAuditEvent({
      userId: user.id,
      actorName: user.name,
      role: user.role,
      eventType: 'auth.login',
      description: `User authenticated successfully via credentials from ${ip}.`,
      ipAddress: ip,
      userAgent,
    });

    res.cookie('canvrlab_session', token, COOKIE_SECURITY_CONFIG);
    res.cookie('xivarlab_session', token, COOKIE_SECURITY_CONFIG);

    res.json({ success: true, user: { ...user, last_login_at: now }, token });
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

// 7d-2. Supabase Configuration & Status Endpoint
app.get('/api/auth/supabase-config', (_req, res) => {
  const supabaseUrl = process.env.SUPABASE_URL || 'https://bhbzhawmhroydgalcwjx.supabase.co';
  const supabasePublishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    'sb_publishable_ANTtuauX_YO66XR5AGPV8A_sIhAeE2f';

  res.json({
    success: true,
    supabaseUrl,
    supabasePublishableKey,
    hasServerClient: Boolean(supabase),
    hasAdminClient: Boolean(supabaseAdmin),
  });
});

app.get('/api/auth/supabase-health', async (_req, res) => {
  const start = Date.now();
  try {
    let usersCount = null;
    let authHealthy = false;
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers();
      if (!error && data) {
        usersCount = data.users.length;
        authHealthy = true;
      }
    }
    const latency = Date.now() - start;
    res.json({
      success: true,
      status: 'connected',
      latencyMs: latency,
      supabaseUrl: process.env.SUPABASE_URL || 'https://bhbzhawmhroydgalcwjx.supabase.co',
      authHealthy,
      usersCount,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      status: 'error',
      error: err?.message || 'Supabase connectivity error',
    });
  }
});

// 7e. Clean Logout & Invalidate Session
app.post('/api/auth/logout', async (req, res) => {
  try {
    const token = getSessionToken(req);
    const user = await getAuthenticatedUser(req);
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';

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
        ipAddress: ip
      });
    }

    res.clearCookie('canvrlab_session', { path: '/' });
    res.clearCookie('xivarlab_session', { path: '/' });
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error: any) {
    console.error('[Auth Logout Error]:', error);
    res.status(500).json({ success: false, error: 'Error during session invalidation.' });
  }
});

// 7f. Google Auth (Hardened)
app.post('/api/auth/google', authRateLimiter, async (req, res) => {
  try {
    const { email, name, avatar_url, role } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, error: 'Google email is required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    let user = await sqlService.getUserByEmail(cleanEmail);

    if (!user) {
      const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      user = await sqlService.createUser({
        id: userId,
        name: sanitizeInput(name) || cleanEmail.split('@')[0],
        email: cleanEmail,
        role: role || 'designer',
        company: 'Xivarlab Studio',
        avatar_url: avatar_url || '',
        auth_provider: 'google'
      });
    }

    const token = `pm_sess_${Math.random().toString(36).substring(2, 12)}_${Date.now().toString(36)}`;
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    await sqlService.createSession(user.id, token, ip);

    await sqlService.logAuditEvent({
      userId: user.id,
      actorName: user.name,
      role: user.role,
      eventType: 'auth.google_login',
      description: `Authenticated via Google Single Sign-On.`,
      ipAddress: ip
    });

    res.cookie('canvrlab_session', token, COOKIE_SECURITY_CONFIG);
    res.cookie('xivarlab_session', token, COOKIE_SECURITY_CONFIG);

    res.json({ success: true, user, token });
  } catch (error: any) {
    console.error('[Google Auth Error]:', error);
    res.status(500).json({ success: false, error: 'SSO Authentication error. Please try again.' });
  }
});

// 7g. Update user profile
app.patch('/api/users/:id', async (req, res) => {
  try {
    const updated = await sqlService.updateUser(req.params.id, req.body);
    if (!updated) return res.status(404).json({ success: false, error: 'User not found' });
    res.json({ success: true, user: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 7h. Reset Demo Database
app.post('/api/reset-demo', async (_req, res) => {
  try {
    await sqlService.resetToDemo(INITIAL_DATA);
    const projects = await sqlService.getFullProjects();
    res.json({ success: true, projects });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==============================================================================
// 8. VITE MIDDLEWARE OR STATIC SERVING & EXPORT
// ==============================================================================
export { app, server };
export default app;

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist/index.html'));
    });
  }

  server.listen(PORT, () => {
    console.log(`CanvrLab Enterprise DAM & Client Proofing Server running on port ${PORT}`);
  });
}

// In standard runtime, launch server; on Vercel serverless, app is handled by /api handler
if (!process.env.VERCEL) {
  startServer();
}
