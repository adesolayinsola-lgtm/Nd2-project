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

function resolveServerRoot(): string {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.url) {
      return path.dirname(fileURLToPath(import.meta.url));
    }
  } catch {
    // Fallback for CJS / bundled runtimes
  }
  return process.cwd();
}

const ROOT_DIR = resolveServerRoot();
const server = http.createServer(app);
const PORT = Number(process.env.PORT) || 3000;

interface ConnectedUser extends OnlineUserSnapshot {
  ws: WebSocket;
}

const activeSockets = new Map<WebSocket, ConnectedUser>();

function getOnlineUsers(): OnlineUserSnapshot[] {
  const users: OnlineUserSnapshot[] = [];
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

function wsBroadcast(payload: any) {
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

setRealtimeBroadcaster(wsBroadcast);
setOnlineUsersProvider(getOnlineUsers);

if (!process.env.VERCEL) {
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
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  server.listen(PORT, () => {
    console.log(`CanvrLab Enterprise DAM & Client Proofing Server running on port ${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}
