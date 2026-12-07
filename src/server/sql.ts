/**
 * @file src/server/sql.ts
 * @description Dual-engine database connector for CanvrLab.
 * Uses Supabase PostgreSQL (`DATABASE_URL`) in production/Vercel for permanent
 * multi-user persistence, and automatically falls back to local `sql.js` SQLite
 * when no remote Postgres connection string is configured.
 *
 * @author Otuyelu Adeyiyinsola Israel (Sholar) <@sholar>
 * Engineered with precision in Lagos, NG.
 * All rights reserved © CanvrLab.
 */

import initSqlJs from 'sql.js';
import type { Database as SqlJsDatabase } from 'sql.js';
import { Pool } from 'pg';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

export interface DbClient {
  engine: 'postgres' | 'sqlite';
  query<T = Record<string, any>>(sql: string, params?: any[]): Promise<T[]>;
  queryOne<T = Record<string, any>>(sql: string, params?: any[]): Promise<T | null>;
  execute(sql: string, params?: any[]): Promise<void>;
  executeDdl(ddlSql: string): Promise<void>;
  save(): void;
}

function resolveProjectRootDirs(): string[] {
  const dirs: string[] = [process.cwd()];
  try {
    if (typeof import.meta !== 'undefined' && import.meta.url) {
      const moduleDir = path.dirname(fileURLToPath(import.meta.url));
      // When running unbundled (`src/server/sql.ts`), `../..` is the repo root;
      // when bundled into root `server.js`, `moduleDir` itself is the repo root.
      dirs.push(moduleDir, path.resolve(moduleDir, '..', '..'));
    }
  } catch {
    // Fallback for CJS / bundled runtimes
  }
  return Array.from(new Set(dirs));
}

const ROOT_DIR_CANDIDATES = resolveProjectRootDirs();
const IS_VERCEL = Boolean(process.env.VERCEL);

const SEED_SQLITE_CANDIDATES = ROOT_DIR_CANDIDATES.map((dir) =>
  path.resolve(dir, 'data', 'canvrlab.sqlite')
);

function isWritableSqliteTarget(filePath: string): boolean {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.accessSync(dir, fs.constants.W_OK);
    if (fs.existsSync(filePath)) {
      fs.accessSync(filePath, fs.constants.W_OK);
    }
    return true;
  } catch {
    return false;
  }
}

function resolveRuntimeSqliteFile(): string {
  const tmpSqlite = path.join(os.tmpdir(), 'canvrlab.sqlite');
  if (IS_VERCEL) {
    return tmpSqlite;
  }
  for (const candidate of SEED_SQLITE_CANDIDATES) {
    if (isWritableSqliteTarget(candidate)) {
      return candidate;
    }
  }
  return tmpSqlite;
}

let activeSqliteFile = resolveRuntimeSqliteFile();

const FALLBACK_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  role TEXT NOT NULL CHECK(role IN ('designer', 'client', 'admin')),
  company TEXT,
  avatar_url TEXT,
  bio TEXT,
  headline TEXT,
  portfolio_statement TEXT,
  portfolio_layout TEXT DEFAULT 'grid',
  portfolio_project_ids TEXT,
  auth_provider TEXT DEFAULT 'email',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  designer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Brand Identity',
  client_name TEXT NOT NULL,
  client_email TEXT NOT NULL,
  client_company TEXT,
  client_phone TEXT,
  client_whatsapp TEXT,
  approval_stage TEXT NOT NULL DEFAULT 'awaiting_client_review' CHECK(approval_stage IN ('internal_review', 'awaiting_client_review', 'changes_requested', 'approved')),
  escrow_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
  escrow_status TEXT NOT NULL DEFAULT 'pending' CHECK(escrow_status IN ('pending', 'funded', 'released', 'disputed')),
  guest_token TEXT UNIQUE NOT NULL,
  deadline TIMESTAMP WITH TIME ZONE,
  brief TEXT,
  escrow_tx_hash TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_projects_designer_id ON projects(designer_id);
CREATE INDEX IF NOT EXISTS idx_projects_guest_token ON projects(guest_token);
CREATE INDEX IF NOT EXISTS idx_projects_stage ON projects(approval_stage);

CREATE TABLE IF NOT EXISTS assets (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  parent_asset_id TEXT REFERENCES assets(id) ON DELETE SET NULL,
  file_name TEXT NOT NULL,
  media_type TEXT NOT NULL DEFAULT 'vector' CHECK(media_type IN ('raster', 'vector', 'pdf', 'video')),
  preview_url TEXT NOT NULL,
  watermarked_preview_url TEXT,
  master_vault_key TEXT NOT NULL,
  version_number NUMERIC(4, 1) NOT NULL DEFAULT 1.0,
  version_label TEXT NOT NULL DEFAULT 'v1.0',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  changelog TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_assets_project_id ON assets(project_id);
CREATE INDEX IF NOT EXISTS idx_assets_is_active ON assets(project_id, is_active);

CREATE TABLE IF NOT EXISTS annotations (
  id TEXT PRIMARY KEY,
  asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  pin_number INTEGER NOT NULL,
  markup_type TEXT NOT NULL DEFAULT 'pin' CHECK(markup_type IN ('pin', 'box', 'freehand')),
  coord_x NUMERIC(6, 2) NOT NULL,
  coord_y NUMERIC(6, 2) NOT NULL,
  box_width NUMERIC(6, 2),
  box_height NUMERIC(6, 2),
  freehand_path TEXT,
  category TEXT NOT NULL DEFAULT 'visual' CHECK(category IN ('visual', 'copy', 'layout', 'color', 'general')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high', 'urgent')),
  resolution_status TEXT NOT NULL DEFAULT 'unresolved' CHECK(resolution_status IN ('unresolved', 'in_progress', 'resolved')),
  is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_by TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  resolved_by TEXT,
  resolved_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX IF NOT EXISTS idx_annotations_asset_id ON annotations(asset_id);
CREATE INDEX IF NOT EXISTS idx_annotations_resolution ON annotations(asset_id, is_resolved);

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  annotation_id TEXT NOT NULL REFERENCES annotations(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  author_email TEXT,
  is_client BOOLEAN NOT NULL DEFAULT FALSE,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_comments_annotation_id ON comments(annotation_id);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  actor_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'system',
  event_type TEXT NOT NULL,
  description TEXT NOT NULL,
  ip_address TEXT DEFAULT '127.0.0.1',
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  event_name TEXT NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  metadata_json TEXT,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON analytics_events(created_at DESC);

CREATE TABLE IF NOT EXISTS bank_accounts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_number TEXT NOT NULL,
  bank_code TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  account_name TEXT NOT NULL,
  recipient_code TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_primary BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_bank_accounts_user_id ON bank_accounts(user_id);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  amount NUMERIC(15, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'funded', 'escrow_locked', 'released', 'disputed', 'failed')),
  gateway_reference TEXT UNIQUE,
  transfer_reference TEXT,
  tx_hash TEXT UNIQUE NOT NULL,
  signature TEXT,
  source_account TEXT,
  destination_account TEXT,
  notes TEXT,
  client_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  locked_at TIMESTAMP WITH TIME ZONE,
  released_at TIMESTAMP WITH TIME ZONE
);
CREATE INDEX IF NOT EXISTS idx_transactions_project_id ON transactions(project_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at DESC);
`;

function sanitizePgConnectionString(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    // Strip sslmode / pgbouncer flags injected by Vercel Marketplace integrations
    // so our explicit Pool `ssl` config works cleanly with Supabase's pooler certs.
    parsed.searchParams.delete('sslmode');
    parsed.searchParams.delete('pgbouncer');
    parsed.searchParams.delete('supa');
    return parsed.toString();
  } catch {
    return rawUrl
      .replace(/([?&])(sslmode|pgbouncer|supa)=[^&]*(&|$)/gi, (_m, sep, _k, tail) =>
        sep === '?' && tail ? '?' : tail ? sep : ''
      )
      .replace(/[?&]$/, '');
  }
}

function resolvePostgresCandidates(): string[] {
  const rawCandidates = [
    process.env.POSTGRES_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.DATABASE_URL,
    process.env.SUPABASE_DB_URL,
    process.env.POSTGRES_URL_NON_POOLING,
  ];

  const valid: string[] = [];
  for (const raw of rawCandidates) {
    const val = (raw || '').trim();
    if (!val) continue;
    if (!val.startsWith('postgres://') && !val.startsWith('postgresql://')) continue;
    if (
      val.includes('your-supabase-project') ||
      val.includes('[YOUR-PASSWORD]') ||
      val.includes('db.your-')
    ) {
      console.warn('[DB] Placeholder Postgres URL detected; skipping candidate.');
      continue;
    }
    const sanitized = sanitizePgConnectionString(val);
    if (!valid.includes(sanitized)) {
      valid.push(sanitized);
    }
  }

  // On serverless platforms like Vercel (IPv4-only), prefer Supabase Pooler / port 6543 URIs first
  // to avoid direct IPv6 :5432 ENETUNREACH errors when multiple env vars are present.
  return valid.sort((a, b) => {
    const score = (u: string) => {
      let s = 0;
      if (u.includes('pooler.supabase.com')) s -= 2;
      if (u.includes(':6543')) s -= 1;
      return s;
    };
    return score(a) - score(b);
  });
}

let lastPostgresError: string | null = null;
let lastPostgresAttemptAt = 0;
let activeDbEngine: 'postgres' | 'sqlite' | null = null;
let pgUsersIdIsUuid = false;
let pgProjectsIdIsUuid = false;

export function isPostgresConfigured(): boolean {
  return resolvePostgresCandidates().length > 0;
}

export function getPostgresIdColumnTypes() {
  return {
    usersIdIsUuid: pgUsersIdIsUuid,
    projectsIdIsUuid: pgProjectsIdIsUuid,
  };
}

export function getDatabaseDiagnostics() {
  return {
    postgresConfigured: isPostgresConfigured(),
    activeEngine: activeDbEngine,
    postgresConnected: activeDbEngine === 'postgres',
    postgresError: lastPostgresError,
    usersIdIsUuid: pgUsersIdIsUuid,
    projectsIdIsUuid: pgProjectsIdIsUuid,
  };
}

/**
 * Converts `?` positional placeholders outside string literals/identifiers into `$1, $2, ...` for PostgreSQL.
 */
function convertPlaceholdersToPg(sql: string): string {
  let out = '';
  let paramIdx = 1;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && !inDouble) {
      out += ch;
      if (inSingle && sql[i + 1] === "'") {
        out += "'";
        i++;
      } else {
        inSingle = !inSingle;
      }
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      out += ch;
      continue;
    }
    if (ch === '?' && !inSingle && !inDouble) {
      out += `$${paramIdx++}`;
      continue;
    }
    out += ch;
  }
  return out;
}

function normalizePgRow<T = Record<string, any>>(row: Record<string, any>): T {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(row)) {
    out[k] = v instanceof Date ? v.toISOString() : v;
  }
  return out as T;
}

function normalizeSqliteParams(params: any[] = []): any[] {
  return params.map((p) => {
    if (p === undefined) return null;
    if (typeof p === 'boolean') return p ? 1 : 0;
    if (p instanceof Date) return p.toISOString();
    return p;
  });
}

function loadSqlWasmBinary(): ArrayBuffer | undefined {
  const candidates = ROOT_DIR_CANDIDATES.map((dir) =>
    path.resolve(dir, 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm')
  );

  try {
    const reqUrl = typeof import.meta !== 'undefined' && import.meta.url ? import.meta.url : undefined;
    if (reqUrl) {
      const req = createRequire(reqUrl);
      candidates.unshift(req.resolve('sql.js/dist/sql-wasm.wasm'));
    }
  } catch {
    // Ignore resolution error and check static candidates
  }

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const buf = fs.readFileSync(candidate);
        return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      }
    } catch {
      // Continue trying candidates
    }
  }
  return undefined;
}

function loadSchemaSql(): string {
  const schemaCandidates: string[] = [];
  for (const dir of ROOT_DIR_CANDIDATES) {
    schemaCandidates.push(
      path.resolve(dir, 'src', 'server', 'schema.sql'),
      path.resolve(dir, 'schema.sql')
    );
  }
  for (const candidate of schemaCandidates) {
    try {
      if (fs.existsSync(candidate)) {
        return fs.readFileSync(candidate, 'utf-8');
      }
    } catch {
      // Fall back to embedded schema
    }
  }
  return FALLBACK_SCHEMA_SQL;
}

async function initSqlJsEngine() {
  const wasmBinary = loadSqlWasmBinary();
  if (wasmBinary) {
    try {
      return await initSqlJs({ wasmBinary });
    } catch (err) {
      console.warn('[SQL] WASM init failed, falling back to pure-JS sql-asm:', err);
    }
  }

  try {
    const reqUrl = typeof import.meta !== 'undefined' && import.meta.url ? import.meta.url : undefined;
    if (reqUrl) {
      const req = createRequire(reqUrl);
      const initAsm = req('sql.js/dist/sql-asm.js');
      const initFn = typeof initAsm === 'function' ? initAsm : initAsm?.default;
      if (typeof initFn === 'function') {
        return await initFn();
      }
    }
  } catch (err) {
    console.warn('[SQL] createRequire sql-asm fallback failed:', err);
  }

  try {
    const asmMod: any = await import('sql.js/dist/sql-asm.js');
    const initFn = typeof asmMod === 'function' ? asmMod : asmMod?.default;
    if (typeof initFn === 'function') {
      return await initFn();
    }
  } catch (err) {
    console.warn('[SQL] ESM import sql-asm fallback failed:', err);
  }

  return await initSqlJs();
}

let sqlDbInstance: SqlJsDatabase | null = null;
let pgPoolInstance: Pool | null = null;
let dbClientInstance: DbClient | null = null;
let dbClientInitPromise: Promise<DbClient> | null = null;

async function initPostgresClient(connectionString: string): Promise<DbClient> {
  const isLocal =
    connectionString.includes('localhost') ||
    connectionString.includes('127.0.0.1');

  const pool = new Pool({
    connectionString,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: IS_VERCEL ? 3 : 10,
    idleTimeoutMillis: 20000,
    connectionTimeoutMillis: 10000,
  });

  pool.on('error', (err) => {
    lastPostgresError = err?.message || 'Unexpected PostgreSQL pool error';
    console.error('[CanvrLab Database] Idle PostgreSQL pool error:', lastPostgresError);
  });

  pgPoolInstance = pool;

  const client: DbClient = {
    engine: 'postgres',
    async query<T = Record<string, any>>(sql: string, params: any[] = []): Promise<T[]> {
      const pgSql = convertPlaceholdersToPg(sql);
      const res = await pool.query(pgSql, params);
      return res.rows.map((r) => normalizePgRow<T>(r));
    },
    async queryOne<T = Record<string, any>>(sql: string, params: any[] = []): Promise<T | null> {
      const rows = await this.query<T>(sql, params);
      return rows[0] || null;
    },
    async execute(sql: string, params: any[] = []): Promise<void> {
      const pgSql = convertPlaceholdersToPg(sql);
      await pool.query(pgSql, params);
    },
    async executeDdl(ddlSql: string): Promise<void> {
      const statements: string[] = [];
      let current = '';
      let inSingle = false;
      for (let i = 0; i < ddlSql.length; i++) {
        const ch = ddlSql[i];
        if (!inSingle && ch === '-' && ddlSql[i + 1] === '-') {
          while (i < ddlSql.length && ddlSql[i] !== '\n') i++;
          continue;
        }
        if (ch === "'") {
          current += ch;
          if (inSingle && ddlSql[i + 1] === "'") {
            current += "'";
            i++;
          } else {
            inSingle = !inSingle;
          }
          continue;
        }
        if (ch === ';' && !inSingle) {
          const stmt = current.trim();
          if (stmt) statements.push(stmt);
          current = '';
          continue;
        }
        current += ch;
      }
      const tail = current.trim();
      if (tail) statements.push(tail);

      for (const stmt of statements) {
        try {
          await pool.query(stmt);
        } catch (err: any) {
          // Ignore harmless concurrent CREATE TABLE/INDEX IF NOT EXISTS races or duplicate column notices
          if (
            err?.code === '23505' ||
            err?.code === '42P07' ||
            err?.code === '42710' ||
            err?.code === '42701'
          ) {
            continue;
          }
          // If a pre-existing Supabase table uses UUID primary keys while schema DDL uses TEXT FKs,
          // retry table creation without cross-type FK constraints so the app stays operational.
          if (err?.code === '42804' || err?.code === '42830') {
            const strippedStmt = stmt.replace(
              /\s+REFERENCES\s+[a-zA-Z0-9_"]+\s*\([^)]+\)(?:\s+ON\s+DELETE\s+(?:CASCADE|SET\s+NULL|RESTRICT|NO\s+ACTION))?/gi,
              ''
            );
            if (strippedStmt !== stmt) {
              await pool.query(strippedStmt);
              continue;
            }
          }
          throw err;
        }
      }
    },
    save() {
      // PostgreSQL commits queries durably; no disk snapshot needed
    },
  };

  await pool.query('SELECT 1');
  const schemaSql = loadSchemaSql();
  await client.executeDdl(schemaSql);
  // Ensure required & optional columns exist if a pre-existing public.users table was created previously
  await client.executeDdl(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS name TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'designer';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS company TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS headline TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS portfolio_statement TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS portfolio_layout TEXT DEFAULT 'grid';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS portfolio_project_ids TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_provider TEXT DEFAULT 'email';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
  `);

  try {
    const colTypes = await pool.query(
      `SELECT table_name, data_type FROM information_schema.columns
       WHERE table_schema = 'public' AND column_name = 'id' AND table_name IN ('users', 'projects')`
    );
    pgUsersIdIsUuid = colTypes.rows.some((r: any) => r.table_name === 'users' && r.data_type === 'uuid');
    pgProjectsIdIsUuid = colTypes.rows.some((r: any) => r.table_name === 'projects' && r.data_type === 'uuid');
  } catch {
    pgUsersIdIsUuid = false;
    pgProjectsIdIsUuid = false;
  }

  lastPostgresError = null;
  console.log('[CanvrLab Database] Connected to Supabase PostgreSQL.');
  return client;
}

async function initSqliteClient(): Promise<DbClient> {
  const SQL = await initSqlJsEngine();

  activeSqliteFile = resolveRuntimeSqliteFile();
  const dir = path.dirname(activeSqliteFile);
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  } catch {
    activeSqliteFile = path.join(os.tmpdir(), 'canvrlab.sqlite');
    const tmpDir = path.dirname(activeSqliteFile);
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
  }

  let db: SqlJsDatabase | null = null;
  if (fs.existsSync(activeSqliteFile)) {
    try {
      const fileBuffer = fs.readFileSync(activeSqliteFile);
      db = new SQL.Database(fileBuffer);
    } catch (e) {
      console.warn('[SQL] Corrupt runtime database file, re-initializing:', e);
    }
  }

  if (!db) {
    for (const seedPath of SEED_SQLITE_CANDIDATES) {
      if (fs.existsSync(seedPath)) {
        try {
          const seedBuffer = fs.readFileSync(seedPath);
          db = new SQL.Database(seedBuffer);
          break;
        } catch (e) {
          console.warn('[SQL] Failed to read bundled seed SQLite:', e);
        }
      }
    }
  }

  const finalDb: SqlJsDatabase = db ?? new SQL.Database();
  const schemaSql = loadSchemaSql();
  finalDb.run('PRAGMA foreign_keys = ON;');
  finalDb.run(schemaSql);
  try {
    const colsRes = finalDb.exec('PRAGMA table_info(users)');
    const existingCols = new Set(
      (colsRes[0]?.values || []).map((row) => String(row[1] || '').toLowerCase())
    );
    const optionalCols: Array<[string, string]> = [
      ['bio', 'TEXT'],
      ['headline', 'TEXT'],
      ['portfolio_statement', 'TEXT'],
      ['portfolio_layout', "TEXT DEFAULT 'grid'"],
      ['portfolio_project_ids', 'TEXT'],
    ];
    for (const [col, def] of optionalCols) {
      if (!existingCols.has(col)) {
        finalDb.run(`ALTER TABLE users ADD COLUMN ${col} ${def};`);
      }
    }
  } catch (migrationErr) {
    console.warn('[SQL] Optional user column migration notice:', migrationErr);
  }
  sqlDbInstance = finalDb;

  const client: DbClient = {
    engine: 'sqlite',
    async query<T = Record<string, any>>(sql: string, params: any[] = []): Promise<T[]> {
      const stmt = finalDb.prepare(sql);
      const bound = normalizeSqliteParams(params);
      if (bound.length > 0) stmt.bind(bound);
      const rows: T[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as T);
      }
      stmt.free();
      return rows;
    },
    async queryOne<T = Record<string, any>>(sql: string, params: any[] = []): Promise<T | null> {
      const stmt = finalDb.prepare(sql);
      const bound = normalizeSqliteParams(params);
      if (bound.length > 0) stmt.bind(bound);
      let row: T | null = null;
      if (stmt.step()) {
        row = stmt.getAsObject() as T;
      }
      stmt.free();
      return row;
    },
    async execute(sql: string, params: any[] = []): Promise<void> {
      finalDb.run(sql, normalizeSqliteParams(params));
    },
    async executeDdl(ddlSql: string): Promise<void> {
      finalDb.run(ddlSql);
    },
    save() {
      saveSqlDb();
    },
  };

  return client;
}

export async function getDbClient(): Promise<DbClient> {
  const pgCandidates = resolvePostgresCandidates();
  if (dbClientInstance) {
    if (
      dbClientInstance.engine === 'sqlite' &&
      pgCandidates.length > 0 &&
      Date.now() - lastPostgresAttemptAt > 30000
    ) {
      dbClientInstance = null;
      dbClientInitPromise = null;
    } else {
      return dbClientInstance;
    }
  }
  if (dbClientInitPromise) return dbClientInitPromise;

  dbClientInitPromise = (async (): Promise<DbClient> => {
    if (pgCandidates.length > 0) {
      lastPostgresAttemptAt = Date.now();
      for (const pgUrl of pgCandidates) {
        try {
          dbClientInstance = await initPostgresClient(pgUrl);
          activeDbEngine = 'postgres';
          return dbClientInstance;
        } catch (pgErr: any) {
          const rawMsg = pgErr?.message || String(pgErr);
          const needsPoolerHint =
            rawMsg.includes('ENETUNREACH') ||
            rawMsg.includes('ETIMEDOUT') ||
            pgUrl.includes(':5432/');
          lastPostgresError = needsPoolerHint
            ? `${rawMsg} (Tip: On Vercel, use Supabase's Session/Transaction Pooler URI *.pooler.supabase.com:6543 instead of the direct IPv6 db.*.supabase.co:5432 URL.)`
            : rawMsg;
          console.error('[CanvrLab Database] PostgreSQL candidate failed:', lastPostgresError);
          if (pgPoolInstance) {
            try {
              await pgPoolInstance.end();
            } catch {}
            pgPoolInstance = null;
          }
        }
      }
      console.error('[CanvrLab Database] All PostgreSQL candidates failed, falling back to SQLite:', lastPostgresError);
    }
    dbClientInstance = await initSqliteClient();
    activeDbEngine = 'sqlite';
    return dbClientInstance;
  })();

  try {
    return await dbClientInitPromise;
  } catch (err) {
    dbClientInitPromise = null;
    throw err;
  }
}

export async function getSqlDb(): Promise<SqlJsDatabase> {
  const client = await getDbClient();
  if (client.engine !== 'sqlite' || !sqlDbInstance) {
    throw new Error('Raw SQLite instance requested while PostgreSQL engine is active.');
  }
  return sqlDbInstance;
}

export function saveSqlDb() {
  if (!sqlDbInstance) return;
  try {
    const data = sqlDbInstance.export();
    const buffer = Buffer.from(data);
    try {
      const dir = path.dirname(activeSqliteFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(activeSqliteFile, buffer);
    } catch {
      const fallbackTmp = path.join(os.tmpdir(), 'canvrlab.sqlite');
      if (activeSqliteFile !== fallbackTmp) {
        activeSqliteFile = fallbackTmp;
        const tmpDir = path.dirname(fallbackTmp);
        if (!fs.existsSync(tmpDir)) {
          fs.mkdirSync(tmpDir, { recursive: true });
        }
        fs.writeFileSync(fallbackTmp, buffer);
      }
    }
  } catch (err) {
    console.error('[SQL] Failed to write database to disk:', err);
  }
}

export async function closeDbConnections(): Promise<void> {
  if (pgPoolInstance) {
    await pgPoolInstance.end();
    pgPoolInstance = null;
  }
  dbClientInstance = null;
  dbClientInitPromise = null;
}
