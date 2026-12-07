/**
 * @file server.ts
 * @description Persistent Full-Stack Node Server & WebSocket Hub for CanvrLab.
 * Attaches real-time WebSocket presence and Vite middleware (dev) or static `dist/`
 * serving (prod) onto the shared Express API app (`src/server/app.ts`).
 *
 * @author Otuyelu Adeyiyinsola Israel (Sholar) <@sholar>
 * Engineered with craftsmanship in Lagos, NG.
 * All rights reserved © CanvrLab.
 */

import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  app,
  setRealtimeBroadcaster,
  setOnlineUsersProvider,
  ensureDatabaseInitialized,
  broadcastRealtimeEvent,
  type OnlineUserSnapshot,
} from './src/server/app';
import { sqlService } from './src/server/sqlService';

function resolveServerRoot(): string {
  const candidates: string[] = [process.cwd()];
  try {
    if (typeof import.meta !== 'undefined' && import.meta.url) {
      candidates.unshift(path.dirname(fileURLToPath(import.meta.url)));
    }
  } catch {
    // Fallback for CJS / bundled runtimes
  }
  for (const dir of candidates) {
    if (fs.existsSync(path.resolve(dir, 'dist')) || fs.existsSync(path.resolve(dir, 'package.json'))) {
      return dir;
    }
  }
  return process.cwd();
}

const ROOT_DIR = resolveServerRoot();
const server = http.createServer(app);
const PORT = Number(process.env.PORT) || 3000;

interface ConnectedUser extends OnlineUserSnapshot {
  ws: WebSocket;
  ownedProjectIds: string[];
  guestProjectId?: string;
  viaGuestToken?: boolean;
}

const activeSockets = new Map<WebSocket, ConnectedUser>();

function toPublicSnapshot(u: ConnectedUser): OnlineUserSnapshot {
  return {
    id: u.id,
    name: u.name,
    role: u.role,
    avatar: u.avatar,
    projectId: u.projectId,
    connectedAt: u.connectedAt,
  };
}

function getOnlineUsers(): OnlineUserSnapshot[] {
  const users: OnlineUserSnapshot[] = [];
  const seen = new Set<string>();
  activeSockets.forEach((u) => {
    if (!seen.has(u.id)) {
      seen.add(u.id);
      users.push(toPublicSnapshot(u));
    }
  });
  return users;
}

function usersShareScope(a: ConnectedUser, b: ConnectedUser): boolean {
  if (a.id === b.id) return true;
  if (b.projectId && a.ownedProjectIds.includes(b.projectId)) return true;
  if (a.projectId && b.ownedProjectIds.includes(a.projectId)) return true;
  if (a.guestProjectId && b.ownedProjectIds.includes(a.guestProjectId)) return true;
  if (b.guestProjectId && a.ownedProjectIds.includes(b.guestProjectId)) return true;
  if (a.guestProjectId && b.guestProjectId && a.guestProjectId === b.guestProjectId) return true;
  return false;
}

function getOnlineUsersForViewer(viewer: ConnectedUser): OnlineUserSnapshot[] {
  const users: OnlineUserSnapshot[] = [];
  const seen = new Set<string>();
  activeSockets.forEach((u) => {
    if (!seen.has(u.id) && usersShareScope(viewer, u)) {
      seen.add(u.id);
      users.push(toPublicSnapshot(u));
    }
  });
  return users;
}

function broadcastPresenceSnapshots() {
  activeSockets.forEach((viewer, client) => {
    if (client.readyState === WebSocket.OPEN) {
      try {
        client.send(
          JSON.stringify({
            type: 'presence:update',
            onlineUsers: getOnlineUsersForViewer(viewer),
          })
        );
      } catch (err) {
        console.error('[WebSocket] Presence snapshot error:', err);
      }
    }
  });
}

function recipientAuthorizedForPayload(recipient: ConnectedUser, payload: any): boolean {
  if (!payload || typeof payload !== 'object') return false;

  if (payload.projectId) {
    if (recipient.ownedProjectIds.includes(payload.projectId)) return true;
    if (recipient.guestProjectId === payload.projectId) return true;
    if (payload.ownerId && recipient.id === payload.ownerId) return true;
    return false;
  }

  if (payload.ownerId) {
    return recipient.id === payload.ownerId;
  }

  if (payload.user?.id) {
    if (recipient.id === payload.user.id) return true;
    const actorSocket = Array.from(activeSockets.values()).find((u) => u.id === payload.user.id);
    if (actorSocket && usersShareScope(recipient, actorSocket)) return true;
    return false;
  }

  return false;
}

function wsBroadcast(payload: any) {
  if (payload?.type === 'presence:update') {
    broadcastPresenceSnapshots();
    return;
  }

  const data = JSON.stringify(payload);
  activeSockets.forEach((recipient, client) => {
    if (client.readyState === WebSocket.OPEN && recipientAuthorizedForPayload(recipient, payload)) {
      try {
        client.send(data);
      } catch (err) {
        console.error('[WebSocket] Send error:', err);
      }
    }
  });
}

setRealtimeBroadcaster(wsBroadcast);
setOnlineUsersProvider(getOnlineUsers);

if (!process.env.VERCEL) {
  const wss = new WebSocketServer({ server, path: '/api/ws' });

  wss.on('connection', (ws) => {
    ws.on('message', async (messageRaw) => {
      try {
        const data = JSON.parse(messageRaw.toString());

        if (data.type === 'presence:leave') {
          const departing = activeSockets.get(ws);
          activeSockets.delete(ws);
          if (departing) {
            broadcastPresenceSnapshots();
          }
          return;
        }

        if (data.type === 'presence:join' || data.type === 'presence:update') {
          await ensureDatabaseInitialized();

          const sessionToken = typeof data.sessionToken === 'string' ? data.sessionToken.trim() : '';
          const guestToken = typeof data.guestToken === 'string' ? data.guestToken.trim() : '';

          let verifiedUser: ConnectedUser | null = null;

          if (sessionToken) {
            const sess = await sqlService.getSession(sessionToken);
            if (sess) {
              const dbUser = await sqlService.getUserById(sess.userId);
              if (dbUser) {
                const owned = await sqlService.getUserProjects(dbUser.id);
                const ownedIds = owned.map((p) => p.id);
                const requestedProjectId =
                  typeof data.projectId === 'string' && ownedIds.includes(data.projectId)
                    ? data.projectId
                    : undefined;

                verifiedUser = {
                  ws,
                  id: dbUser.id,
                  name: dbUser.name,
                  role: dbUser.role,
                  avatar: dbUser.avatar_url,
                  projectId: requestedProjectId,
                  ownedProjectIds: ownedIds,
                  connectedAt: new Date().toISOString(),
                };
              }
            }
          }

          if (!verifiedUser && guestToken) {
            const guestProject = await sqlService.getProjectByGuestToken(guestToken);
            if (guestProject) {
              verifiedUser = {
                ws,
                id: `guest_${guestProject.id}`,
                name: guestProject.client_name || 'Client Reviewer',
                role: 'client',
                projectId: guestProject.id,
                ownedProjectIds: [],
                guestProjectId: guestProject.id,
                viaGuestToken: true,
                connectedAt: new Date().toISOString(),
              };
            }
          }

          if (!verifiedUser) {
            activeSockets.delete(ws);
            return;
          }

          activeSockets.set(ws, verifiedUser);
          broadcastPresenceSnapshots();

          if (verifiedUser.projectId) {
            wsBroadcast({
              type: 'notification',
              category: 'presence',
              projectId: verifiedUser.projectId,
              title: `${verifiedUser.name} is Online`,
              message: `${verifiedUser.name} (${verifiedUser.role === 'client' ? 'Client' : 'Designer'}) is now actively online in studio.`,
              user: {
                id: verifiedUser.id,
                name: verifiedUser.name,
                role: verifiedUser.role,
              },
              timestamp: new Date().toISOString(),
            });
          }
        } else if (data.type === 'presence:project') {
          const existing = activeSockets.get(ws);
          if (!existing) return;

          if (existing.viaGuestToken) {
            existing.projectId = existing.guestProjectId;
          } else {
            const owned = await sqlService.getUserProjects(existing.id);
            existing.ownedProjectIds = owned.map((p) => p.id);
            const nextId = typeof data.projectId === 'string' ? data.projectId : null;
            existing.projectId = nextId && existing.ownedProjectIds.includes(nextId) ? nextId : undefined;
          }

          broadcastPresenceSnapshots();
        }
      } catch (err) {
        console.error('[WebSocket] Message parse error:', err);
      }
    });

    ws.on('close', () => {
      const user = activeSockets.get(ws);
      activeSockets.delete(ws);
      if (user) {
        broadcastPresenceSnapshots();
        if (user.projectId) {
          wsBroadcast({
            type: 'notification',
            category: 'presence',
            projectId: user.projectId,
            title: `${user.name} went Offline`,
            message: `${user.name} has left the session.`,
            user: { id: user.id, name: user.name, role: user.role },
            timestamp: new Date().toISOString(),
          });
        }
      }
    });
  });
}

export { app, server, broadcastRealtimeEvent, getOnlineUsers };
export default app;

async function startServer() {
  await ensureDatabaseInitialized();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    const indexHtml = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(503).send('Application build directory not found.');
      }
    });
  }

  server.listen(PORT, () => {
    console.log(`CanvrLab Enterprise DAM & Client Proofing Server running on port ${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}
