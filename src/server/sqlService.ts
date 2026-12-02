/**
 * @file src/server/sqlService.ts
 * @description Persistent database repository service for CanvrLab.
 * Manages projects, assets, coordinate pushpins, comments, user accounts,
 * escrow transactions, and audit logs with transactional safety.
 *
 * @author Otuyelu Adeyiyinsola Israel (Sholar) <@sholar>
 * Engineered with precision in Lagos, NG.
 * All rights reserved © CanvrLab.
 */

import crypto from 'crypto';
import { getSqlDb, saveSqlDb } from './sql';
import { 
  Project, 
  Asset, 
  Annotation, 
  Comment, 
  EscrowTransaction, 
  User, 
  Role,
  ApprovalStage, 
  EscrowStatus, 
  MarkupType, 
  ResolutionStatus,
  MediaType,
  AssetSearchFilters,
  PinCategory,
  PinPriority
} from './types';

export interface BankAccount {
  id: string;
  user_id: string;
  account_number: string;
  bank_code: string;
  bank_name: string;
  account_name: string;
  recipient_code?: string;
  is_verified: boolean;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  user_id?: string;
  actor_name: string;
  role: string;
  event_type: string;
  description: string;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

export interface AnalyticsEvent {
  id: string;
  event_name: string;
  user_id?: string;
  project_id?: string;
  metadata_json?: string;
  ip_address?: string;
  created_at: string;
}

export interface SqlTransaction {
  id: string;
  project_id: string;
  user_id?: string;
  amount: number;
  currency: string;
  status: string;
  gateway_reference?: string;
  transfer_reference?: string;
  tx_hash: string;
  signature?: string;
  source_account?: string;
  destination_account?: string;
  notes?: string;
  client_name?: string;
  created_at: string;
  locked_at?: string;
  released_at?: string;
}

function generateTxHash(): string {
  return '0x' + crypto.randomBytes(20).toString('hex');
}

const VAULT_LOCK_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export function getUserVaultTableName(userId: string): string {
  const safe = String(userId || '').replace(/[^a-zA-Z0-9_]/g, '_');
  if (!safe || !/^[a-zA-Z0-9_]+$/.test(safe)) {
    throw new Error('Invalid user identifier for workspace data table.');
  }
  return `user_vault_${safe}`;
}

function generateVaultLockHash(userId: string, projectId: string): string {
  return crypto
    .createHmac('sha256', VAULT_LOCK_SECRET)
    .update(`${userId}:${projectId}`)
    .digest('hex');
}

export const sqlService = {
  // --- PER-USER LOCKED WORKSPACE TABLES ---
  async ensureUserWorkspaceTable(userId: string): Promise<string> {
    const db = await getSqlDb();
    const tableName = getUserVaultTableName(userId);
    db.run(`
      CREATE TABLE IF NOT EXISTS "${tableName}" (
        project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
        owner_user_id TEXT NOT NULL,
        access_role TEXT NOT NULL DEFAULT 'owner',
        auth_lock_hash TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);
    saveSqlDb();
    return tableName;
  },

  async lockProjectInUserVault(
    userId: string,
    projectId: string,
    accessRole: 'owner' | 'collaborator' = 'owner'
  ): Promise<void> {
    const db = await getSqlDb();
    const tableName = await this.ensureUserWorkspaceTable(userId);
    const lockHash = generateVaultLockHash(userId, projectId);
    db.run(
      `INSERT OR REPLACE INTO "${tableName}" (project_id, owner_user_id, access_role, auth_lock_hash, created_at)
       VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)`,
      [projectId, userId, accessRole, lockHash]
    );
    saveSqlDb();
  },

  async backfillOwnerProjectsToVault(userId: string): Promise<void> {
    const db = await getSqlDb();
    const tableName = await this.ensureUserWorkspaceTable(userId);
    const stmt = db.prepare('SELECT id FROM projects WHERE designer_id = ?');
    stmt.bind([userId]);
    const ownedIds: string[] = [];
    while (stmt.step()) {
      const row = stmt.getAsObject() as any;
      if (row?.id) ownedIds.push(String(row.id));
    }
    stmt.free();

    for (const projId of ownedIds) {
      const lockHash = generateVaultLockHash(userId, projId);
      db.run(
        `INSERT OR IGNORE INTO "${tableName}" (project_id, owner_user_id, access_role, auth_lock_hash, created_at)
         VALUES (?, ?, 'owner', ?, CURRENT_TIMESTAMP)`,
        [projId, userId, lockHash]
      );
    }
    if (ownedIds.length > 0) {
      saveSqlDb();
    }
  },

  async userOwnsProject(userId: string, projectId: string): Promise<boolean> {
    if (!userId || !projectId) return false;
    const db = await getSqlDb();
    const tableName = await this.ensureUserWorkspaceTable(userId);
    await this.backfillOwnerProjectsToVault(userId);

    const stmt = db.prepare(
      `SELECT p.id FROM projects p
       INNER JOIN "${tableName}" v ON v.project_id = p.id
       WHERE p.id = ? AND p.designer_id = ? AND v.owner_user_id = ?
       LIMIT 1`
    );
    stmt.bind([projectId, userId, userId]);
    const owns = stmt.step();
    stmt.free();
    return owns;
  },
  // --- USERS & AUTH ---
  async getUserByEmail(email: string): Promise<User | null> {
    const db = await getSqlDb();
    const stmt = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1');
    stmt.bind([email.trim()]);
    if (stmt.step()) {
      const row = stmt.getAsObject() as any;
      stmt.free();
      return {
        id: row.id,
        name: row.name,
        email: row.email,
        password_hash: row.password_hash,
        role: row.role as Role,
        company: row.company || undefined,
        avatar_url: row.avatar_url || undefined,
        auth_provider: row.auth_provider || 'email',
        created_at: row.created_at,
        last_login_at: row.last_login_at
      };
    }
    stmt.free();
    return null;
  },

  async getUserById(id: string): Promise<User | null> {
    const db = await getSqlDb();
    const stmt = db.prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
    stmt.bind([id]);
    if (stmt.step()) {
      const row = stmt.getAsObject() as any;
      stmt.free();
      return {
        id: row.id,
        name: row.name,
        email: row.email,
        password_hash: row.password_hash,
        role: row.role as Role,
        company: row.company || undefined,
        avatar_url: row.avatar_url || undefined,
        auth_provider: row.auth_provider || 'email',
        created_at: row.created_at,
        last_login_at: row.last_login_at
      };
    }
    stmt.free();
    return null;
  },

  async createUser(data: {
    id: string;
    name: string;
    email: string;
    password_hash?: string;
    role: Role;
    company?: string;
    avatar_url?: string;
    auth_provider?: string;
  }): Promise<User> {
    const db = await getSqlDb();
    const now = new Date().toISOString();
    db.run(
      `INSERT INTO users (id, name, email, password_hash, role, company, avatar_url, auth_provider, created_at, last_login_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id,
        data.name,
        data.email.toLowerCase().trim(),
        data.password_hash || null,
        data.role,
        data.company || null,
        data.avatar_url || null,
        data.auth_provider || 'email',
        now,
        now
      ]
    );
    await this.ensureUserWorkspaceTable(data.id);
    saveSqlDb();
    return {
      id: data.id,
      name: data.name,
      email: data.email.toLowerCase().trim(),
      password_hash: data.password_hash,
      role: data.role,
      company: data.company,
      avatar_url: data.avatar_url,
      auth_provider: data.auth_provider as any || 'email',
      created_at: now,
      last_login_at: now
    };
  },

  async updateUser(id: string, updates: Partial<User>): Promise<User | null> {
    const db = await getSqlDb();
    const user = await this.getUserById(id);
    if (!user) return null;

    const name = updates.name !== undefined ? updates.name : user.name;
    const role = updates.role !== undefined ? updates.role : user.role;
    const company = updates.company !== undefined ? updates.company : user.company;
    const avatar_url = updates.avatar_url !== undefined ? updates.avatar_url : user.avatar_url;
    const password_hash = updates.password_hash !== undefined ? updates.password_hash : user.password_hash;
    const last_login_at = updates.last_login_at !== undefined ? updates.last_login_at : user.last_login_at;

    db.run(
      `UPDATE users SET name = ?, role = ?, company = ?, avatar_url = ?, password_hash = ?, last_login_at = ? WHERE id = ?`,
      [name, role, company || null, avatar_url || null, password_hash || null, last_login_at || null, id]
    );
    saveSqlDb();
    return await this.getUserById(id);
  },

  async getAllUsers(): Promise<User[]> {
    const db = await getSqlDb();
    const res = db.exec('SELECT * FROM users ORDER BY created_at DESC');
    if (!res || res.length === 0) return [];
    const columns = res[0].columns;
    return res[0].values.map((val: any[]) => {
      const obj: any = {};
      columns.forEach((col, idx) => { obj[col] = val[idx]; });
      return {
        id: obj.id,
        name: obj.name,
        email: obj.email,
        role: obj.role as Role,
        company: obj.company || undefined,
        avatar_url: obj.avatar_url || undefined,
        auth_provider: obj.auth_provider || 'email',
        created_at: obj.created_at,
        last_login_at: obj.last_login_at
      };
    });
  },

  // --- SESSIONS ---
  async createSession(userId: string, token: string, ip?: string, userAgent?: string, ttlDays = 30): Promise<string> {
    const db = await getSqlDb();
    const id = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date();
    const expires = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000);

    db.run(
      `INSERT INTO sessions (id, user_id, token, ip_address, user_agent, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, token, ip || null, userAgent || null, now.toISOString(), expires.toISOString()]
    );
    saveSqlDb();
    return token;
  },

  async getSession(token: string): Promise<{ userId: string; expiresAt: string } | null> {
    const db = await getSqlDb();
    const stmt = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token = ? LIMIT 1');
    stmt.bind([token]);
    if (stmt.step()) {
      const row = stmt.getAsObject() as any;
      stmt.free();
      // Check expiration
      if (new Date(row.expires_at) < new Date()) {
        this.destroySession(token);
        return null;
      }
      return { userId: row.user_id, expiresAt: row.expires_at };
    }
    stmt.free();
    return null;
  },

  async destroySession(token: string): Promise<void> {
    const db = await getSqlDb();
    db.run('DELETE FROM sessions WHERE token = ?', [token]);
    saveSqlDb();
  },

  async destroyAllUserSessions(userId: string): Promise<void> {
    const db = await getSqlDb();
    db.run('DELETE FROM sessions WHERE user_id = ?', [userId]);
    saveSqlDb();
  },

  // --- AUDIT LOGS ---
  async logAuditEvent(params: {
    userId?: string;
    actorName: string;
    role: string;
    eventType: string;
    description: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<AuditLog> {
    const db = await getSqlDb();
    const id = `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    db.run(
      `INSERT INTO audit_logs (id, user_id, actor_name, role, event_type, description, ip_address, user_agent, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        params.userId || null,
        params.actorName,
        params.role,
        params.eventType,
        params.description,
        params.ipAddress || '127.0.0.1',
        params.userAgent || null,
        now
      ]
    );
    saveSqlDb();
    return {
      id,
      user_id: params.userId,
      actor_name: params.actorName,
      role: params.role,
      event_type: params.eventType,
      description: params.description,
      ip_address: params.ipAddress,
      user_agent: params.userAgent,
      created_at: now
    };
  },

  async getAuditLogs(limit = 50): Promise<AuditLog[]> {
    const db = await getSqlDb();
    const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 500));
    const stmt = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?');
    stmt.bind([safeLimit]);
    const logs: AuditLog[] = [];
    while (stmt.step()) {
      logs.push(stmt.getAsObject() as unknown as AuditLog);
    }
    stmt.free();
    return logs;
  },

  async getAuditLogsForUser(userId: string, limit = 50): Promise<AuditLog[]> {
    const db = await getSqlDb();
    const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 500));
    const stmt = db.prepare('SELECT * FROM audit_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT ?');
    stmt.bind([userId, safeLimit]);
    const logs: AuditLog[] = [];
    while (stmt.step()) {
      logs.push(stmt.getAsObject() as unknown as AuditLog);
    }
    stmt.free();
    return logs;
  },

  // --- ANALYTICS ---
  async trackAnalytics(eventName: string, userId?: string, projectId?: string, metadata?: any, ip?: string): Promise<void> {
    const db = await getSqlDb();
    const id = `evt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();
    db.run(
      `INSERT INTO analytics_events (id, event_name, user_id, project_id, metadata_json, ip_address, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, eventName, userId || null, projectId || null, metadata ? JSON.stringify(metadata) : null, ip || null, now]
    );
    saveSqlDb();
  },

  async getLiveMetrics() {
    const db = await getSqlDb();
    
    // Aggregates computed directly via SQL
    const userCount = db.exec('SELECT COUNT(*) as c FROM users')[0]?.values[0][0] as number || 0;
    const projectCount = db.exec('SELECT COUNT(*) as c FROM projects')[0]?.values[0][0] as number || 0;
    const completedProjects = db.exec("SELECT COUNT(*) as c FROM projects WHERE approval_stage = 'approved'")[0]?.values[0][0] as number || 0;
    const inReviewProjects = db.exec("SELECT COUNT(*) as c FROM projects WHERE approval_stage = 'awaiting_client_review'")[0]?.values[0][0] as number || 0;
    const changesRequested = db.exec("SELECT COUNT(*) as c FROM projects WHERE approval_stage = 'changes_requested'")[0]?.values[0][0] as number || 0;
    
    const revenueSettled = db.exec("SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE status = 'released'")[0]?.values[0][0] as number || 0;
    const escrowCustody = db.exec("SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE status IN ('funded', 'escrow_locked')")[0]?.values[0][0] as number || 0;
    
    const pinStats = db.exec("SELECT COUNT(*) as total, COALESCE(SUM(CASE WHEN is_resolved = 1 THEN 1 ELSE 0 END), 0) as resolved FROM annotations")[0]?.values[0] || [0, 0];
    const totalPins = (pinStats[0] as number) || 0;
    const resolvedPins = (pinStats[1] as number) || 0;
    const openPins = totalPins - resolvedPins;
    const resolutionRate = totalPins > 0 ? Math.round((resolvedPins / totalPins) * 100) : 100;

    const eventCount = db.exec('SELECT COUNT(*) as c FROM analytics_events')[0]?.values[0][0] as number || 0;

    return {
      totalUsers: userCount,
      totalProjects: projectCount,
      completedProjects,
      inReviewProjects,
      changesRequested,
      revenueSettled,
      escrowCustody,
      totalPins,
      resolvedPins,
      openPins,
      resolutionRate,
      analyticsEventCount: eventCount
    };
  },

  async getLiveMetricsForUser(userId: string) {
    const db = await getSqlDb();
    const tableName = await this.ensureUserWorkspaceTable(userId);
    await this.backfillOwnerProjectsToVault(userId);

    const countScalar = (sql: string, params: any[]): number => {
      const stmt = db.prepare(sql);
      stmt.bind(params);
      let val = 0;
      if (stmt.step()) {
        const row = stmt.getAsObject() as any;
        val = Number(row.v || 0);
      }
      stmt.free();
      return val;
    };

    const projectCount = countScalar(
      `SELECT COUNT(*) as v FROM projects p INNER JOIN "${tableName}" vlt ON vlt.project_id = p.id WHERE p.designer_id = ? AND vlt.owner_user_id = ?`,
      [userId, userId]
    );
    const completedProjects = countScalar(
      `SELECT COUNT(*) as v FROM projects p INNER JOIN "${tableName}" vlt ON vlt.project_id = p.id WHERE p.designer_id = ? AND vlt.owner_user_id = ? AND p.approval_stage = 'approved'`,
      [userId, userId]
    );
    const inReviewProjects = countScalar(
      `SELECT COUNT(*) as v FROM projects p INNER JOIN "${tableName}" vlt ON vlt.project_id = p.id WHERE p.designer_id = ? AND vlt.owner_user_id = ? AND p.approval_stage = 'awaiting_client_review'`,
      [userId, userId]
    );
    const changesRequested = countScalar(
      `SELECT COUNT(*) as v FROM projects p INNER JOIN "${tableName}" vlt ON vlt.project_id = p.id WHERE p.designer_id = ? AND vlt.owner_user_id = ? AND p.approval_stage = 'changes_requested'`,
      [userId, userId]
    );

    const revenueSettled = countScalar(
      `SELECT COALESCE(SUM(t.amount), 0) as v FROM transactions t INNER JOIN "${tableName}" vlt ON vlt.project_id = t.project_id WHERE vlt.owner_user_id = ? AND t.status = 'released'`,
      [userId]
    );
    const escrowCustody = countScalar(
      `SELECT COALESCE(SUM(t.amount), 0) as v FROM transactions t INNER JOIN "${tableName}" vlt ON vlt.project_id = t.project_id WHERE vlt.owner_user_id = ? AND t.status IN ('funded', 'escrow_locked')`,
      [userId]
    );

    const totalPins = countScalar(
      `SELECT COUNT(*) as v FROM annotations an INNER JOIN assets a ON a.id = an.asset_id INNER JOIN "${tableName}" vlt ON vlt.project_id = a.project_id WHERE vlt.owner_user_id = ?`,
      [userId]
    );
    const resolvedPins = countScalar(
      `SELECT COUNT(*) as v FROM annotations an INNER JOIN assets a ON a.id = an.asset_id INNER JOIN "${tableName}" vlt ON vlt.project_id = a.project_id WHERE vlt.owner_user_id = ? AND an.is_resolved = 1`,
      [userId]
    );
    const openPins = totalPins - resolvedPins;
    const resolutionRate = totalPins > 0 ? Math.round((resolvedPins / totalPins) * 100) : 100;
    const eventCount = countScalar(
      `SELECT COUNT(*) as v FROM analytics_events WHERE user_id = ?`,
      [userId]
    );

    return {
      totalUsers: 1,
      totalProjects: projectCount,
      completedProjects,
      inReviewProjects,
      changesRequested,
      revenueSettled,
      escrowCustody,
      totalPins,
      resolvedPins,
      openPins,
      resolutionRate,
      analyticsEventCount: eventCount
    };
  },

  // --- BANK ACCOUNTS & PAYOUT RECIPIENTS ---
  async getBankAccounts(userId: string): Promise<BankAccount[]> {
    const db = await getSqlDb();
    const stmt = db.prepare('SELECT * FROM bank_accounts WHERE user_id = ? ORDER BY is_primary DESC, created_at DESC');
    stmt.bind([userId]);
    const accounts: BankAccount[] = [];
    while (stmt.step()) {
      const o: any = stmt.getAsObject();
      o.is_verified = Boolean(o.is_verified);
      o.is_primary = Boolean(o.is_primary);
      accounts.push(o as BankAccount);
    }
    stmt.free();
    return accounts;
  },

  async saveBankAccount(data: {
    userId: string;
    accountNumber: string;
    bankCode: string;
    bankName: string;
    accountName: string;
    recipientCode?: string;
    isVerified?: boolean;
  }): Promise<BankAccount> {
    const db = await getSqlDb();
    const id = `bank_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    // Set other accounts to non-primary if this is the first or new primary
    db.run(`UPDATE bank_accounts SET is_primary = 0 WHERE user_id = ?`, [data.userId]);

    db.run(
      `INSERT INTO bank_accounts (id, user_id, account_number, bank_code, bank_name, account_name, recipient_code, is_verified, is_primary, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [
        id,
        data.userId,
        data.accountNumber,
        data.bankCode,
        data.bankName,
        data.accountName,
        data.recipientCode || `RCP_${Date.now().toString(36).toUpperCase()}`,
        data.isVerified ? 1 : 0,
        now,
        now
      ]
    );
    saveSqlDb();

    return {
      id,
      user_id: data.userId,
      account_number: data.accountNumber,
      bank_code: data.bankCode,
      bank_name: data.bankName,
      account_name: data.accountName,
      recipient_code: data.recipientCode,
      is_verified: !!data.isVerified,
      is_primary: true,
      created_at: now,
      updated_at: now
    };
  },

  // --- TRANSACTIONS & ESCROW ---
  async getTransactions(projectId?: string): Promise<SqlTransaction[]> {
    const db = await getSqlDb();
    let stmt;
    if (projectId) {
      stmt = db.prepare('SELECT * FROM transactions WHERE project_id = ? ORDER BY created_at DESC');
      stmt.bind([projectId]);
    } else {
      stmt = db.prepare('SELECT * FROM transactions ORDER BY created_at DESC');
    }
    const list: SqlTransaction[] = [];
    while (stmt.step()) {
      list.push(stmt.getAsObject() as unknown as SqlTransaction);
    }
    stmt.free();
    return list;
  },

  async getTransactionsForUser(userId: string, projectId?: string): Promise<SqlTransaction[]> {
    const db = await getSqlDb();
    const tableName = await this.ensureUserWorkspaceTable(userId);
    await this.backfillOwnerProjectsToVault(userId);

    let stmt;
    if (projectId) {
      stmt = db.prepare(
        `SELECT t.* FROM transactions t
         INNER JOIN "${tableName}" vlt ON vlt.project_id = t.project_id
         WHERE vlt.owner_user_id = ? AND t.project_id = ?
         ORDER BY t.created_at DESC`
      );
      stmt.bind([userId, projectId]);
    } else {
      stmt = db.prepare(
        `SELECT t.* FROM transactions t
         INNER JOIN "${tableName}" vlt ON vlt.project_id = t.project_id
         WHERE vlt.owner_user_id = ?
         ORDER BY t.created_at DESC`
      );
      stmt.bind([userId]);
    }
    const list: SqlTransaction[] = [];
    while (stmt.step()) {
      list.push(stmt.getAsObject() as unknown as SqlTransaction);
    }
    stmt.free();
    return list;
  },

  async createTransaction(data: {
    projectId: string;
    userId?: string;
    amount: number;
    currency?: string;
    status: 'pending' | 'funded' | 'escrow_locked' | 'released' | 'disputed' | 'failed';
    gatewayReference?: string;
    transferReference?: string;
    sourceAccount?: string;
    destinationAccount?: string;
    notes?: string;
    clientName?: string;
    signature?: string;
  }): Promise<SqlTransaction> {
    const db = await getSqlDb();
    const id = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const txHash = generateTxHash();
    const now = new Date().toISOString();
    const lockedAt = data.status === 'funded' || data.status === 'escrow_locked' ? now : null;
    const releasedAt = data.status === 'released' ? now : null;

    db.run(
      `INSERT INTO transactions (id, project_id, user_id, amount, currency, status, gateway_reference, transfer_reference, tx_hash, signature, source_account, destination_account, notes, client_name, created_at, locked_at, released_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.projectId,
        data.userId || null,
        data.amount,
        data.currency || 'NGN',
        data.status,
        data.gatewayReference || null,
        data.transferReference || null,
        txHash,
        data.signature || null,
        data.sourceAccount || null,
        data.destinationAccount || null,
        data.notes || null,
        data.clientName || null,
        now,
        lockedAt,
        releasedAt
      ]
    );
    saveSqlDb();

    return {
      id,
      project_id: data.projectId,
      user_id: data.userId,
      amount: data.amount,
      currency: data.currency || 'NGN',
      status: data.status,
      gateway_reference: data.gatewayReference,
      transfer_reference: data.transferReference,
      tx_hash: txHash,
      signature: data.signature,
      source_account: data.sourceAccount,
      destination_account: data.destinationAccount,
      notes: data.notes,
      client_name: data.clientName,
      created_at: now,
      locked_at: lockedAt || undefined,
      released_at: releasedAt || undefined
    };
  },

  async updateTransactionStatus(gatewayReference: string, status: string, notes?: string): Promise<boolean> {
    const db = await getSqlDb();
    const now = new Date().toISOString();
    const releasedAt = status === 'released' ? now : null;
    db.run(
      `UPDATE transactions SET status = ?, notes = COALESCE(?, notes), released_at = COALESCE(?, released_at) WHERE gateway_reference = ? OR transfer_reference = ?`,
      [status, notes || null, releasedAt, gatewayReference, gatewayReference]
    );
    saveSqlDb();
    return true;
  },

  // --- PROJECTS HYDRATION & PERSISTENCE ---
  async getFullProjects(token?: string, filters?: AssetSearchFilters): Promise<Project[]> {
    const db = await getSqlDb();
    let query = 'SELECT * FROM projects WHERE 1=1';
    const params: any[] = [];

    if (token) {
      query += ' AND guest_token = ?';
      params.push(token);
    }
    if (filters?.approval_stage && filters.approval_stage !== 'all') {
      query += ' AND approval_stage = ?';
      params.push(filters.approval_stage);
    }
    query += ' ORDER BY created_at DESC';

    const pStmt = db.prepare(query);
    pStmt.bind(params);
    return this.hydrateProjectsFromStatement(db, pStmt, filters);
  },

  async getUserProjects(userId: string, filters?: AssetSearchFilters): Promise<Project[]> {
    const db = await getSqlDb();
    const tableName = await this.ensureUserWorkspaceTable(userId);
    await this.backfillOwnerProjectsToVault(userId);

    let query = `
      SELECT p.* FROM projects p
      INNER JOIN "${tableName}" vlt ON vlt.project_id = p.id
      WHERE p.designer_id = ? AND vlt.owner_user_id = ?
    `;
    const params: any[] = [userId, userId];

    if (filters?.approval_stage && filters.approval_stage !== 'all') {
      query += ' AND p.approval_stage = ?';
      params.push(filters.approval_stage);
    }
    query += ' ORDER BY p.created_at DESC';

    const pStmt = db.prepare(query);
    pStmt.bind(params);
    return this.hydrateProjectsFromStatement(db, pStmt, filters);
  },

  hydrateProjectsFromStatement(db: any, pStmt: any, filters?: AssetSearchFilters): Project[] {
    const projects: Project[] = [];

    while (pStmt.step()) {
      const pRow = pStmt.getAsObject() as any;
      const projId = pRow.id;

      // Fetch assets
      const aStmt = db.prepare('SELECT * FROM assets WHERE project_id = ? ORDER BY version_number ASC');
      aStmt.bind([projId]);
      const assets: Asset[] = [];

      while (aStmt.step()) {
        const aRow = aStmt.getAsObject() as any;
        const assetId = aRow.id;

        // Fetch annotations
        const annStmt = db.prepare('SELECT * FROM annotations WHERE asset_id = ? ORDER BY pin_number ASC');
        annStmt.bind([assetId]);
        const annotations: Annotation[] = [];

        while (annStmt.step()) {
          const annRow = annStmt.getAsObject() as any;
          const annId = annRow.id;

          // Fetch comments
          const cStmt = db.prepare('SELECT * FROM comments WHERE annotation_id = ? ORDER BY created_at ASC');
          cStmt.bind([annId]);
          const comments: Comment[] = [];
          while (cStmt.step()) {
            const cRow = cStmt.getAsObject() as any;
            comments.push({
              id: cRow.id,
              annotation_id: cRow.annotation_id,
              author_name: cRow.author_name,
              author_email: cRow.author_email || undefined,
              is_client: Boolean(cRow.is_client),
              message: cRow.message,
              created_at: cRow.created_at
            });
          }
          cStmt.free();

          annotations.push({
            id: annRow.id,
            asset_id: annRow.asset_id,
            pin_number: annRow.pin_number,
            markup_type: annRow.markup_type as MarkupType,
            coord_x: Number(annRow.coord_x),
            coord_y: Number(annRow.coord_y),
            box_width: annRow.box_width ? Number(annRow.box_width) : undefined,
            box_height: annRow.box_height ? Number(annRow.box_height) : undefined,
            freehand_path: annRow.freehand_path || undefined,
            category: annRow.category as PinCategory,
            priority: annRow.priority as PinPriority,
            resolution_status: annRow.resolution_status as ResolutionStatus,
            is_resolved: Boolean(annRow.is_resolved),
            created_by: annRow.created_by,
            created_at: annRow.created_at,
            resolved_by: annRow.resolved_by || undefined,
            resolved_at: annRow.resolved_at || undefined,
            comments
          });
        }
        annStmt.free();

        let metadata: any = {};
        try {
          metadata = JSON.parse(aRow.metadata_json || '{}');
        } catch {
          metadata = {};
        }

        assets.push({
          id: aRow.id,
          project_id: aRow.project_id,
          parent_asset_id: aRow.parent_asset_id || undefined,
          file_name: aRow.file_name,
          media_type: aRow.media_type as MediaType,
          preview_url: typeof aRow.preview_url === 'string' && aRow.preview_url.startsWith('data:image/svg+xml')
            ? aRow.preview_url.replace(/stopColor/g, 'stop-color')
            : aRow.preview_url,
          watermarked_preview_url: aRow.watermarked_preview_url || undefined,
          master_vault_key: aRow.master_vault_key,
          version_number: Number(aRow.version_number),
          version_label: aRow.version_label,
          is_active: Boolean(aRow.is_active),
          changelog: aRow.changelog || undefined,
          uploaded_at: aRow.uploaded_at,
          metadata: {
            dimensions: metadata.dimensions || { width: 1100, height: 750 },
            color_profile: metadata.color_profile || 'sRGB',
            format: metadata.format || 'SVG',
            file_size_bytes: metadata.file_size_bytes || 524288,
            file_size_formatted: metadata.file_size_formatted || '512 KB',
            orientation: metadata.orientation || 'landscape',
            dpi: metadata.dpi || 300,
            tags: metadata.tags || ['Deliverable']
          },
          annotations
        });
      }
      aStmt.free();

      // Fetch escrow transactions
      const txStmt = db.prepare('SELECT * FROM transactions WHERE project_id = ? ORDER BY created_at ASC');
      txStmt.bind([projId]);
      const txs: EscrowTransaction[] = [];
      while (txStmt.step()) {
        const tRow = txStmt.getAsObject() as any;
        txs.push({
          id: tRow.id,
          project_id: tRow.project_id,
          amount: Number(tRow.amount),
          currency: tRow.currency || 'NGN',
          status: (tRow.status === 'released' ? 'released' : tRow.status === 'funded' ? 'funded' : 'pending'),
          tx_hash: tRow.tx_hash,
          signature: tRow.signature || undefined,
          client_name: tRow.client_name || undefined,
          notes: tRow.notes || undefined,
          timestamp: tRow.created_at
        });
      }
      txStmt.free();

      projects.push({
        id: pRow.id,
        designer_id: pRow.designer_id,
        title: pRow.title,
        category: pRow.category,
        client_name: pRow.client_name,
        client_email: pRow.client_email,
        client_company: pRow.client_company || '',
        client_phone: pRow.client_phone || undefined,
        client_whatsapp: pRow.client_whatsapp || undefined,
        approval_stage: pRow.approval_stage as ApprovalStage,
        escrow_amount: Number(pRow.escrow_amount),
        escrow_status: pRow.escrow_status as EscrowStatus,
        guest_token: pRow.guest_token,
        created_at: pRow.created_at,
        deadline: pRow.deadline || undefined,
        brief: pRow.brief || undefined,
        escrow_tx_hash: pRow.escrow_tx_hash || undefined,
        updated_at: pRow.updated_at || undefined,
        assets,
        escrow_transactions: txs
      });
    }
    pStmt.free();

    if (filters?.query) {
      const q = filters.query.toLowerCase();
      return projects.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.client_name.toLowerCase().includes(q) ||
          p.client_company.toLowerCase().includes(q) ||
          p.assets.some((a) => a.metadata.tags.some((t) => t.toLowerCase().includes(q)))
      );
    }

    return projects;
  },

  async insertFullProject(proj: Project): Promise<void> {
    if (!proj.designer_id) {
      throw new Error('Project owner (designer_id) is required.');
    }
    const db = await getSqlDb();
    await this.ensureUserWorkspaceTable(proj.designer_id);
    db.run(
      `INSERT OR REPLACE INTO projects (id, designer_id, title, category, client_name, client_email, client_company, client_phone, client_whatsapp, approval_stage, escrow_amount, escrow_status, guest_token, deadline, brief, escrow_tx_hash, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        proj.id,
        proj.designer_id,
        proj.title,
        proj.category,
        proj.client_name,
        proj.client_email,
        proj.client_company,
        proj.client_phone || null,
        proj.client_whatsapp || null,
        proj.approval_stage,
        proj.escrow_amount,
        proj.escrow_status,
        proj.guest_token,
        proj.deadline || null,
        proj.brief || null,
        proj.escrow_tx_hash || null,
        proj.created_at,
        proj.updated_at || proj.created_at
      ]
    );

    // Insert assets
    for (const a of proj.assets) {
      db.run(
        `INSERT OR REPLACE INTO assets (id, project_id, parent_asset_id, file_name, media_type, preview_url, watermarked_preview_url, master_vault_key, version_number, version_label, is_active, changelog, metadata_json, uploaded_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          a.id,
          a.project_id,
          a.parent_asset_id || null,
          a.file_name,
          a.media_type,
          a.preview_url,
          a.watermarked_preview_url || null,
          a.master_vault_key,
          a.version_number,
          a.version_label,
          a.is_active ? 1 : 0,
          a.changelog || null,
          JSON.stringify(a.metadata || {}),
          a.uploaded_at
        ]
      );

      for (const ann of a.annotations) {
        db.run(
          `INSERT OR REPLACE INTO annotations (id, asset_id, pin_number, markup_type, coord_x, coord_y, box_width, box_height, freehand_path, category, priority, resolution_status, is_resolved, created_by, created_at, resolved_by, resolved_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            ann.id,
            ann.asset_id,
            ann.pin_number,
            ann.markup_type,
            ann.coord_x,
            ann.coord_y,
            ann.box_width || null,
            ann.box_height || null,
            ann.freehand_path || null,
            ann.category,
            ann.priority,
            ann.resolution_status,
            ann.is_resolved ? 1 : 0,
            ann.created_by,
            ann.created_at,
            ann.resolved_by || null,
            ann.resolved_at || null
          ]
        );

        for (const comm of ann.comments) {
          db.run(
            `INSERT OR REPLACE INTO comments (id, annotation_id, author_name, author_email, is_client, message, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              comm.id,
              comm.annotation_id,
              comm.author_name,
              comm.author_email || null,
              comm.is_client ? 1 : 0,
              comm.message,
              comm.created_at
            ]
          );
        }
      }
    }

    // Insert transactions
    for (const tx of proj.escrow_transactions) {
      db.run(
        `INSERT OR REPLACE INTO transactions (id, project_id, user_id, amount, currency, status, tx_hash, signature, client_name, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          tx.id,
          tx.project_id,
          proj.designer_id,
          tx.amount,
          tx.currency,
          tx.status,
          tx.tx_hash,
          tx.signature || null,
          tx.client_name || null,
          tx.notes || null,
          tx.timestamp
        ]
      );
    }

    await this.lockProjectInUserVault(proj.designer_id, proj.id, 'owner');
    saveSqlDb();
  },

  async getProjectById(id: string): Promise<Project | null> {
    const projects = await this.getFullProjects();
    return projects.find((p) => p.id === id) || null;
  },

  async getProjectByGuestToken(token: string): Promise<Project | null> {
    const projects = await this.getFullProjects(token);
    return projects[0] || null;
  },

  async createProject(params: {
    title: string;
    client_name: string;
    client_email: string;
    client_company?: string;
    escrow_amount?: number;
    deadline?: string;
    brief?: string;
    initial_file_url?: string;
    initial_file_name?: string;
    category?: string;
    media_type?: MediaType;
    tags?: string[];
    designer_id: string;
  }): Promise<Project> {
    if (!params.designer_id) {
      throw new Error('Authenticated user ID is required to create a project.');
    }
    const db = await getSqlDb();
    const id = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const guestToken = `pm_sec_${crypto.randomBytes(12).toString('hex')}`;
    const now = new Date().toISOString();
    const escrowAmount = Number(params.escrow_amount) || 0;
    const designerId = params.designer_id;

    await this.ensureUserWorkspaceTable(designerId);

    db.run(
      `INSERT INTO projects (id, designer_id, title, category, client_name, client_email, client_company, approval_stage, escrow_amount, escrow_status, guest_token, deadline, brief, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        designerId,
        params.title,
        params.category || 'Brand Identity',
        params.client_name,
        params.client_email,
        params.client_company || '',
        'awaiting_client_review',
        escrowAmount,
        escrowAmount > 0 ? 'funded' : 'pending',
        guestToken,
        params.deadline || null,
        params.brief || null,
        now,
        now
      ]
    );

    // Lock project exclusively inside this user's dedicated table
    await this.lockProjectInUserVault(designerId, id, 'owner');

    // Initial asset
    const assetId = `asset_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const initialUrl = params.initial_file_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80';
    const initialName = params.initial_file_name || `${params.title.replace(/\s+/g, '_')}_v1.0.svg`;

    const metadata = {
      dimensions: { width: 1200, height: 800 },
      color_profile: 'sRGB / Display P3',
      format: initialName.endsWith('.svg') ? 'SVG' : 'Raster Image',
      file_size_bytes: 420000,
      file_size_formatted: '410 KB',
      orientation: 'landscape',
      dpi: 300,
      tags: params.tags || ['Deliverable', 'Initial Draft']
    };

    db.run(
      `INSERT INTO assets (id, project_id, file_name, media_type, preview_url, master_vault_key, version_number, version_label, is_active, changelog, metadata_json, uploaded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
      [
        assetId,
        id,
        initialName,
        params.media_type || 'raster',
        initialUrl,
        `vault://masters/${id}/${initialName}`,
        1.0,
        'v1.0',
        'Initial client deliverable upload.',
        JSON.stringify(metadata),
        now
      ]
    );

    // Escrow transaction if funded
    if (escrowAmount > 0) {
      const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const txHash = generateTxHash();
      db.run(
        `INSERT INTO transactions (id, project_id, user_id, amount, currency, status, tx_hash, client_name, notes, created_at, locked_at)
         VALUES (?, ?, ?, ?, 'NGN', 'funded', ?, ?, ?, ?, ?)`,
        [
          txId,
          id,
          designerId,
          escrowAmount,
          txHash,
          params.client_name,
          `Initial milestone deposit of ₦${escrowAmount.toLocaleString('en-NG')} placed into milestone escrow vault.`,
          now,
          now
        ]
      );
    }

    await this.logAuditEvent({
      userId: designerId,
      actorName: 'Designer',
      role: 'designer',
      eventType: 'project.create',
      description: `Created new project "${params.title}" with ₦${escrowAmount.toLocaleString('en-NG')} milestone escrow.`
    });

    saveSqlDb();
    const created = await this.getProjectById(id);
    return created!;
  },

  async updateApprovalStage(projectId: string, stage: ApprovalStage, actorName = 'User'): Promise<Project | null> {
    const db = await getSqlDb();
    const project = await this.getProjectById(projectId);
    if (!project) return null;
    const now = new Date().toISOString();
    db.run(
      `UPDATE projects SET approval_stage = ?, updated_at = ? WHERE id = ?`,
      [stage, now, projectId]
    );

    await this.logAuditEvent({
      userId: project.designer_id,
      actorName,
      role: 'client',
      eventType: 'stage.update',
      description: `Updated project approval status to [${stage.toUpperCase()}].`
    });

    saveSqlDb();
    return await this.getProjectById(projectId);
  },

  async updateProjectReviewDetails(projectId: string, data: {
    client_name?: string;
    client_company?: string;
    client_email?: string;
    client_phone?: string;
    escrow_amount?: number;
  }): Promise<Project | null> {
    const db = await getSqlDb();
    const project = await this.getProjectById(projectId);
    if (!project) return null;

    const now = new Date().toISOString();
    const newName = data.client_name !== undefined ? data.client_name : project.client_name;
    const newCompany = data.client_company !== undefined ? data.client_company : project.client_company;
    const newEmail = data.client_email !== undefined ? data.client_email : project.client_email;
    const newPhone = data.client_phone !== undefined ? data.client_phone : (project.client_phone || null);
    const newEscrow = data.escrow_amount !== undefined ? Number(data.escrow_amount) : project.escrow_amount;

    db.run(
      `UPDATE projects SET client_name = ?, client_company = ?, client_email = ?, client_phone = ?, escrow_amount = ?, updated_at = ? WHERE id = ?`,
      [newName, newCompany, newEmail, newPhone, newEscrow, now, projectId]
    );

    await this.logAuditEvent({
      userId: project.designer_id,
      actorName: newName || 'Client Reviewer',
      role: 'client',
      eventType: 'project.update_details',
      description: `Updated review client details & escrow amount (₦${newEscrow.toLocaleString('en-NG')}).`
    });

    saveSqlDb();
    return await this.getProjectById(projectId);
  },

  async addAssetVersion(
    projectId: string,
    fileUrl: string,
    fileName: string,
    changelog = 'New linear revision uploaded',
    mediaType: MediaType = 'vector',
    metadata?: any,
    actorName = 'Designer'
  ): Promise<Asset | null> {
    const db = await getSqlDb();
    const project = await this.getProjectById(projectId);
    if (!project) return null;

    // Set other assets inactive
    db.run(`UPDATE assets SET is_active = 0 WHERE project_id = ?`, [projectId]);

    const nextVerNumber = project.assets.length > 0 
      ? Math.max(...project.assets.map(a => a.version_number)) + 1.0 
      : 1.0;
    const nextVerLabel = `v${nextVerNumber.toFixed(1)}`;
    const assetId = `asset_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const meta = metadata || {
      dimensions: { width: 1100, height: 750 },
      color_profile: 'Display P3',
      format: fileName.endsWith('.svg') ? 'SVG' : 'Raster',
      file_size_bytes: 524000,
      file_size_formatted: '512 KB',
      orientation: 'landscape',
      dpi: 300,
      tags: ['Revision', nextVerLabel]
    };

    db.run(
      `INSERT INTO assets (id, project_id, file_name, media_type, preview_url, master_vault_key, version_number, version_label, is_active, changelog, metadata_json, uploaded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
      [
        assetId,
        projectId,
        fileName,
        mediaType,
        fileUrl,
        `vault://masters/${projectId}/${fileName}`,
        nextVerNumber,
        nextVerLabel,
        changelog,
        JSON.stringify(meta),
        now
      ]
    );

    // If project was changes_requested, flip back to awaiting_client_review
    db.run(
      `UPDATE projects SET approval_stage = 'awaiting_client_review', updated_at = ? WHERE id = ?`,
      [now, projectId]
    );

    await this.logAuditEvent({
      userId: project.designer_id,
      actorName,
      role: 'designer',
      eventType: 'asset.upload',
      description: `Ingested new deliverable asset version ${nextVerLabel}: "${fileName}".`
    });

    saveSqlDb();
    const updated = await this.getProjectById(projectId);
    return updated?.assets.find(a => a.id === assetId) || null;
  },

  async setActiveAsset(projectId: string, assetId: string, actorName = 'User'): Promise<boolean> {
    const db = await getSqlDb();
    const project = await this.getProjectById(projectId);
    if (!project) return false;
    db.run(`UPDATE assets SET is_active = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE project_id = ?`, [assetId, projectId]);
    
    await this.logAuditEvent({
      userId: project.designer_id,
      actorName,
      role: 'system',
      eventType: 'asset.activate',
      description: `Active revision switched to asset ${assetId}.`
    });

    saveSqlDb();
    return true;
  },

  async createAnnotation(
    projectId: string,
    assetId: string,
    data: {
      markup_type?: MarkupType;
      coord_x: number;
      coord_y: number;
      box_width?: number;
      box_height?: number;
      freehand_path?: string;
      category?: PinCategory;
      priority?: PinPriority;
      created_by?: string;
      initial_message: string;
    },
    actorName?: string
  ): Promise<Annotation | null> {
    const db = await getSqlDb();
    const project = await this.getProjectById(projectId);
    if (!project) return null;
    const asset = project.assets.find(a => a.id === assetId);
    if (!asset) return null;

    const annId = `ann_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const pinNumber = asset.annotations.length + 1;
    const now = new Date().toISOString();
    const createdBy = data.created_by || actorName || 'Client Reviewer';

    db.run(
      `INSERT INTO annotations (id, asset_id, pin_number, markup_type, coord_x, coord_y, box_width, box_height, freehand_path, category, priority, resolution_status, is_resolved, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unresolved', 0, ?, ?)`,
      [
        annId,
        assetId,
        pinNumber,
        data.markup_type || 'pin',
        data.coord_x,
        data.coord_y,
        data.box_width || null,
        data.box_height || null,
        data.freehand_path || null,
        data.category || 'visual',
        data.priority || 'medium',
        createdBy,
        now
      ]
    );

    // Initial message comment
    const commId = `comm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    db.run(
      `INSERT INTO comments (id, annotation_id, author_name, is_client, message, created_at)
       VALUES (?, ?, ?, 1, ?, ?)`,
      [commId, annId, createdBy, data.initial_message, now]
    );

    // Update project stage to changes_requested if it was in review
    if (project.approval_stage === 'awaiting_client_review') {
      db.run(`UPDATE projects SET approval_stage = 'changes_requested', updated_at = ? WHERE id = ?`, [now, projectId]);
    }

    await this.logAuditEvent({
      userId: project.designer_id,
      actorName: createdBy,
      role: 'client',
      eventType: 'pin.create',
      description: `Attached Pin #${pinNumber} (${data.category || 'visual'}, ${data.priority || 'medium'} priority) at (${data.coord_x.toFixed(1)}%, ${data.coord_y.toFixed(1)}%).`
    });

    saveSqlDb();
    const updated = await this.getProjectById(projectId);
    const updatedAsset = updated?.assets.find(a => a.id === assetId);
    return updatedAsset?.annotations.find(a => a.id === annId) || null;
  },

  async updateAnnotationStatus(
    projectId: string,
    annotationId: string,
    status: ResolutionStatus,
    resolvedBy = 'Designer'
  ): Promise<Annotation | null> {
    const db = await getSqlDb();
    const existingProj = await this.getProjectById(projectId);
    if (!existingProj) return null;
    const now = new Date().toISOString();
    const isResolved = status === 'resolved' ? 1 : 0;
    const resolvedAt = status === 'resolved' ? now : null;

    db.run(
      `UPDATE annotations SET resolution_status = ?, is_resolved = ?, resolved_by = ?, resolved_at = ? WHERE id = ?`,
      [status, isResolved, resolvedBy, resolvedAt, annotationId]
    );

    await this.logAuditEvent({
      userId: existingProj.designer_id,
      actorName: resolvedBy,
      role: 'designer',
      eventType: 'pin.resolve',
      description: `Updated pin feedback status to [${status.toUpperCase()}].`
    });

    saveSqlDb();
    const project = await this.getProjectById(projectId);
    for (const a of project?.assets || []) {
      const match = a.annotations.find(ann => ann.id === annotationId);
      if (match) return match;
    }
    return null;
  },

  async updateAnnotationDetails(
    projectId: string,
    annotationId: string,
    data: { message?: string; category?: PinCategory; priority?: PinPriority; coord_x?: number; coord_y?: number }
  ): Promise<Annotation | null> {
    const db = await getSqlDb();
    if (data.category) {
      db.run('UPDATE annotations SET category = ? WHERE id = ?', [data.category, annotationId]);
    }
    if (data.priority) {
      db.run('UPDATE annotations SET priority = ? WHERE id = ?', [data.priority, annotationId]);
    }
    if (data.coord_x !== undefined && data.coord_y !== undefined) {
      db.run('UPDATE annotations SET coord_x = ?, coord_y = ? WHERE id = ?', [data.coord_x, data.coord_y, annotationId]);
    }
    if (data.message) {
      const now = new Date().toISOString();
      const commId = `comm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      db.run('INSERT INTO comments (id, annotation_id, author_name, is_client, message, created_at) VALUES (?, ?, ?, 1, ?, ?)',
        [commId, annotationId, 'Reviewer', data.message, now]
      );
    }
    saveSqlDb();
    const project = await this.getProjectById(projectId);
    for (const a of project?.assets || []) {
      const match = a.annotations.find(ann => ann.id === annotationId);
      if (match) return match;
    }
    return null;
  },

  async addComment(
    projectId: string,
    annotationId: string,
    data: { author_name: string; is_client: boolean; message: string }
  ): Promise<Comment | null> {
    const db = await getSqlDb();
    const project = await this.getProjectById(projectId);
    if (!project) return null;
    const id = `comm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    db.run(
      `INSERT INTO comments (id, annotation_id, author_name, is_client, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, annotationId, data.author_name, data.is_client ? 1 : 0, data.message, now]
    );

    await this.logAuditEvent({
      userId: project.designer_id,
      actorName: data.author_name,
      role: data.is_client ? 'client' : 'designer',
      eventType: 'comment.add',
      description: `Replied to pushpin thread: "${data.message.slice(0, 60)}..."`
    });

    saveSqlDb();
    return {
      id,
      annotation_id: annotationId,
      author_name: data.author_name,
      is_client: data.is_client,
      message: data.message,
      created_at: now
    };
  },

  async deleteAnnotation(projectId: string, annotationId: string, actorName = 'User'): Promise<boolean> {
    const db = await getSqlDb();
    
    // 1. Identify which asset this annotation belongs to and what its pin number was
    const findStmt = db.prepare('SELECT asset_id, pin_number FROM annotations WHERE id = ?');
    findStmt.bind([annotationId]);
    let assetId = '';
    let deletedPinNumber = 0;
    if (findStmt.step()) {
      const row = findStmt.getAsObject() as any;
      assetId = row.asset_id;
      deletedPinNumber = Number(row.pin_number) || 0;
    }
    findStmt.free();

    // 2. Delete comments and the annotation
    db.run('DELETE FROM comments WHERE annotation_id = ?', [annotationId]);
    db.run('DELETE FROM annotations WHERE id = ?', [annotationId]);

    // 3. Renumber all remaining annotations on this asset sequentially: 1, 2, 3...
    if (assetId) {
      const annStmt = db.prepare('SELECT id FROM annotations WHERE asset_id = ? ORDER BY pin_number ASC, created_at ASC');
      annStmt.bind([assetId]);
      const remainingIds: string[] = [];
      while (annStmt.step()) {
        const row = annStmt.getAsObject() as any;
        remainingIds.push(row.id);
      }
      annStmt.free();

      for (let i = 0; i < remainingIds.length; i++) {
        const newNumber = i + 1;
        db.run('UPDATE annotations SET pin_number = ? WHERE id = ?', [newNumber, remainingIds[i]]);
      }
    }
    
    const project = await this.getProjectById(projectId);
    await this.logAuditEvent({
      userId: project?.designer_id,
      actorName,
      role: 'designer',
      eventType: 'pin.delete',
      description: `Removed annotation pin #${deletedPinNumber || annotationId}. Renumbered remaining pins sequentially.`
    });

    saveSqlDb();
    return true;
  },

  async releaseEscrowAndApprove(
    projectId: string,
    data: { signature: string; notes?: string },
    actorName = 'Commercial Client'
  ): Promise<{ project: Project; transaction: EscrowTransaction } | null> {
    const db = await getSqlDb();
    const project = await this.getProjectById(projectId);
    if (!project) return null;

    const now = new Date().toISOString();
    const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const txHash = generateTxHash();

    // 1. Update project status to approved and released
    db.run(
      `UPDATE projects SET approval_stage = 'approved', escrow_status = 'released', updated_at = ? WHERE id = ?`,
      [now, projectId]
    );

    // 2. Insert transaction
    db.run(
      `INSERT INTO transactions (id, project_id, user_id, amount, currency, status, tx_hash, signature, client_name, notes, created_at, released_at)
       VALUES (?, ?, ?, ?, 'NGN', 'released', ?, ?, ?, ?, ?, ?)`,
      [
        txId,
        projectId,
        project.designer_id,
        project.escrow_amount,
        txHash,
        data.signature,
        project.client_name,
        data.notes || `Formal milestone escrow settlement released upon legal client sign-off.`,
        now,
        now
      ]
    );

    await this.logAuditEvent({
      userId: project.designer_id,
      actorName: project.client_name || actorName,
      role: 'client',
      eventType: 'escrow.release',
      description: `Released ₦${project.escrow_amount.toLocaleString('en-NG')} milestone escrow with cryptographic signature (${data.signature.slice(0, 16)}...).`
    });

    saveSqlDb();
    const updated = await this.getProjectById(projectId);
    const tx: EscrowTransaction = {
      id: txId,
      project_id: projectId,
      amount: project.escrow_amount,
      currency: 'NGN',
      status: 'released',
      tx_hash: txHash,
      signature: data.signature,
      client_name: project.client_name,
      notes: data.notes,
      timestamp: now
    };
    return { project: updated!, transaction: tx };
  },

  async fundEscrow(projectId: string, amount: number, txHash?: string, actorName = 'Client'): Promise<Project | null> {
    const db = await getSqlDb();
    const project = await this.getProjectById(projectId);
    if (!project) return null;

    const now = new Date().toISOString();
    const hash = txHash || generateTxHash();
    const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    db.run(
      `UPDATE projects SET escrow_status = 'funded', escrow_amount = ?, updated_at = ? WHERE id = ?`,
      [amount, now, projectId]
    );

    db.run(
      `INSERT INTO transactions (id, project_id, user_id, amount, currency, status, tx_hash, client_name, notes, created_at, locked_at)
       VALUES (?, ?, ?, ?, 'NGN', 'funded', ?, ?, 'Milestone escrow deposit funded.', ?, ?)`,
      [txId, projectId, project.designer_id, amount, hash, project.client_name, now, now]
    );

    await this.logAuditEvent({
      userId: project.designer_id,
      actorName,
      role: 'client',
      eventType: 'escrow.fund',
      description: `Milestone escrow deposit funded with ₦${amount.toLocaleString('en-NG')}.`
    });

    saveSqlDb();
    return await this.getProjectById(projectId);
  },

  async disputeEscrow(projectId: string, reason?: string, actorName = 'Client'): Promise<Project | null> {
    const db = await getSqlDb();
    const project = await this.getProjectById(projectId);
    if (!project) return null;
    const now = new Date().toISOString();

    db.run(
      `UPDATE projects SET escrow_status = 'disputed', updated_at = ? WHERE id = ?`,
      [now, projectId]
    );

    await this.logAuditEvent({
      userId: project.designer_id,
      actorName,
      role: 'client',
      eventType: 'escrow.dispute',
      description: `Escrow dispute raised: ${reason || 'Deliverable specs under mediation.'}`
    });

    saveSqlDb();
    return await this.getProjectById(projectId);
  },

  async seedInitialDataIfEmpty(initialData: { users: User[]; projects: Project[] }): Promise<void> {
    const db = await getSqlDb();
    const userRes = db.exec('SELECT COUNT(*) as count FROM users');
    const userCount = (userRes[0]?.values[0][0] as number) || 0;
    const projRes = db.exec('SELECT COUNT(*) as count FROM projects');
    const projCount = (projRes[0]?.values[0][0] as number) || 0;

    if (userCount > 0) {
      // Ensure every existing user has their own locked workspace table initialized
      const users = await this.getAllUsers();
      for (const u of users) {
        await this.ensureUserWorkspaceTable(u.id);
        await this.backfillOwnerProjectsToVault(u.id);
      }
      return;
    }

    console.log('[SQL Database] Initializing user accounts & per-user vault tables...');

    for (const u of initialData.users) {
      const existing = await this.getUserById(u.id);
      const existingEmail = existing || (await this.getUserByEmail(u.email));
      if (!existingEmail) {
        await this.createUser({
          id: u.id,
          name: u.name,
          email: u.email,
          password_hash: 'hashed_password_canvrlab',
          role: u.role,
          company: u.company,
          avatar_url: u.avatar_url,
          auth_provider: u.auth_provider || 'email'
        });
      } else {
        await this.ensureUserWorkspaceTable(existingEmail.id);
      }
    }

    if (projCount === 0) {
      // Seed demo showcase project strictly into demo designer usr_designer_1's vault
      for (const p of initialData.projects) {
        await this.insertFullProject(p);
      }

      await this.saveBankAccount({
        userId: 'usr_designer_1',
        accountNumber: '0123456789',
        bankCode: '058',
        bankName: 'Guaranty Trust Bank (GTBank)',
        accountName: 'Otuyelu Adeyiyinsola',
        recipientCode: 'RCP_GTB_OTUYELU',
        isVerified: true
      });

      await this.logAuditEvent({
        userId: 'usr_designer_1',
        actorName: 'Lead Designer',
        role: 'designer',
        eventType: 'workspace.init',
        description: 'Initialized CanvrLab studio workspace and uploaded Lumina Dynamics Brand Master Spec v1.0.',
        ipAddress: '197.210.53.42'
      });
    }

    saveSqlDb();
  },

  async resetUserDemoWorkspace(userId: string, initialData: { projects: Project[] }): Promise<Project[]> {
    const template = initialData.projects[0];
    if (!template) return [];

    await this.ensureUserWorkspaceTable(userId);
    const suffix = `${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
    const newProjectId = `proj_demo_${suffix}`;

    const cloned: Project = {
      ...JSON.parse(JSON.stringify(template)),
      id: newProjectId,
      designer_id: userId,
      guest_token: `pm_sec_${crypto.randomBytes(10).toString('hex')}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    cloned.assets = (cloned.assets || []).map((asset: Asset, aIdx: number) => {
      const newAssetId = `asset_${suffix}_${aIdx}`;
      return {
        ...asset,
        id: newAssetId,
        project_id: newProjectId,
        annotations: (asset.annotations || []).map((ann: Annotation, pIdx: number) => {
          const newAnnId = `ann_${suffix}_${aIdx}_${pIdx}`;
          return {
            ...ann,
            id: newAnnId,
            asset_id: newAssetId,
            comments: (ann.comments || []).map((comm: Comment, cIdx: number) => ({
              ...comm,
              id: `comm_${suffix}_${aIdx}_${pIdx}_${cIdx}`,
              annotation_id: newAnnId,
            })),
          };
        }),
      };
    });

    cloned.escrow_transactions = (cloned.escrow_transactions || []).map((tx: EscrowTransaction, tIdx: number) => ({
      ...tx,
      id: `tx_${suffix}_${tIdx}`,
      project_id: newProjectId,
      tx_hash: generateTxHash(),
    }));

    await this.insertFullProject(cloned);
    return await this.getUserProjects(userId);
  },

  async resetToDemo(initialData: { users: User[]; projects: Project[] }): Promise<void> {
    await this.seedInitialDataIfEmpty(initialData);
  }
};
