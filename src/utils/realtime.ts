import { Project, Annotation, User } from '../server/types';

export interface OnlineUser {
  id: string;
  name: string;
  role: string;
  email?: string;
  avatar?: string;
  projectId?: string;
  connectedAt: string;
}

export type RealtimeEventType = 
  | 'presence:update'
  | 'user:online'
  | 'user:offline'
  | 'notification'
  | 'pin:pushed'
  | 'pin:deleted'
  | 'pin:status_updated'
  | 'project:reviewed'
  | 'comment:added';

export interface RealtimeEvent {
  type: RealtimeEventType;
  onlineUsers?: OnlineUser[];
  user?: Partial<OnlineUser>;
  projectId?: string;
  project?: Project;
  annotation?: Annotation;
  stage?: string;
  comment?: any;
  actorName?: string;
  message?: string;
  title?: string;
  category?: string;
  timestamp?: string;
}

type RealtimeListener = (event: RealtimeEvent) => void;

class RealtimeClient {
  private ws: WebSocket | null = null;
  private listeners: Set<RealtimeListener> = new Set();
  private onlineUsers: OnlineUser[] = [];
  private currentUser: User | null = null;
  private currentProjectId: string | null = null;
  private reconnectTimer: any = null;
  private isConnecting = false;
  private everConnected = false;
  private consecutiveFailures = 0;

  constructor() {
    if (typeof window !== 'undefined' && typeof WebSocket !== 'undefined') {
      this.initWebSocket();
    }
  }

  private getWsUrl(): string {
    const isHttps = window.location.protocol === 'https:';
    const protocol = isHttps ? 'wss:' : 'ws:';
    const host = window.location.host;
    return `${protocol}//${host}/api/ws`;
  }

  private initWebSocket() {
    if (this.isConnecting || (this.ws && this.ws.readyState === WebSocket.OPEN)) return;
    if (!this.everConnected && this.consecutiveFailures >= 2) return;
    this.isConnecting = true;

    try {
      const url = this.getWsUrl();
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        this.isConnecting = false;
        this.everConnected = true;
        this.consecutiveFailures = 0;
        if (this.currentUser) {
          this.sendPresence();
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const parsed: RealtimeEvent = JSON.parse(event.data);
          
          if (parsed.type === 'presence:update' && parsed.onlineUsers) {
            this.onlineUsers = parsed.onlineUsers;
          }

          // Notify all subscribers
          this.listeners.forEach((listener) => {
            try {
              listener(parsed);
            } catch (err) {
              console.error('[RealtimeClient] Listener error:', err);
            }
          });
        } catch (err) {
          console.error('[RealtimeClient] Message parse error:', err);
        }
      };

      this.ws.onclose = () => {
        this.isConnecting = false;
        this.ws = null;
        this.consecutiveFailures += 1;
        this.scheduleReconnect();
      };

      this.ws.onerror = () => {
        this.isConnecting = false;
      };
    } catch {
      this.isConnecting = false;
      this.consecutiveFailures += 1;
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (!this.everConnected && this.consecutiveFailures >= 2) return;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    const delayMs = Math.min(3000 * Math.pow(2, Math.max(0, this.consecutiveFailures - 1)), 30000);
    this.reconnectTimer = setTimeout(() => {
      this.initWebSocket();
    }, delayMs);
  }

  public setUser(user: User | null) {
    this.currentUser = user;
    if (this.ws && this.ws.readyState === WebSocket.OPEN && user) {
      this.sendPresence();
    }
  }

  public setProject(projectId: string | null) {
    this.currentProjectId = projectId;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'presence:project',
        projectId,
      }));
    }
  }

  private sendPresence() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.currentUser) return;
    this.ws.send(JSON.stringify({
      type: 'presence:join',
      user: {
        id: this.currentUser.id,
        name: this.currentUser.name,
        role: this.currentUser.role,
        email: this.currentUser.email,
        avatar: this.currentUser.avatar_url,
      },
      projectId: this.currentProjectId,
    }));
  }

  public subscribe(listener: RealtimeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getCachedOnlineUsers(): OnlineUser[] {
    return this.onlineUsers;
  }
}

export const realtime = new RealtimeClient();
