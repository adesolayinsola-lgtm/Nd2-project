// src/server/app.ts
import "dotenv/config";
import express from "express";
import path2 from "path";
import fs2 from "fs";
import crypto3 from "crypto";
import { fileURLToPath as fileURLToPath2 } from "url";
import cookieParser from "cookie-parser";

// src/server/sqlService.ts
import crypto from "crypto";

// src/server/sql.ts
import initSqlJs from "sql.js";
import { Pool } from "pg";
import fs from "fs";
import os from "os";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";
function resolveProjectRootDirs() {
  const dirs = [process.cwd()];
  try {
    if (typeof import.meta !== "undefined" && import.meta.url) {
      const moduleDir = path.dirname(fileURLToPath(import.meta.url));
      dirs.push(moduleDir, path.resolve(moduleDir, "..", ".."));
    }
  } catch {
  }
  return Array.from(new Set(dirs));
}
var ROOT_DIR_CANDIDATES = resolveProjectRootDirs();
var IS_VERCEL = Boolean(process.env.VERCEL);
var SEED_SQLITE_CANDIDATES = ROOT_DIR_CANDIDATES.map(
  (dir) => path.resolve(dir, "data", "canvrlab.sqlite")
);
function isWritableSqliteTarget(filePath) {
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
function resolveRuntimeSqliteFile() {
  const tmpSqlite = path.join(os.tmpdir(), "canvrlab.sqlite");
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
var activeSqliteFile = resolveRuntimeSqliteFile();
var FALLBACK_SCHEMA_SQL = `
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
function sanitizePgConnectionString(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.delete("sslmode");
    parsed.searchParams.delete("pgbouncer");
    parsed.searchParams.delete("supa");
    return parsed.toString();
  } catch {
    return rawUrl.replace(
      /([?&])(sslmode|pgbouncer|supa)=[^&]*(&|$)/gi,
      (_m, sep, _k, tail) => sep === "?" && tail ? "?" : tail ? sep : ""
    ).replace(/[?&]$/, "");
  }
}
function resolvePostgresCandidates() {
  const rawCandidates = [
    process.env.POSTGRES_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.DATABASE_URL,
    process.env.SUPABASE_DB_URL,
    process.env.POSTGRES_URL_NON_POOLING
  ];
  const valid = [];
  for (const raw of rawCandidates) {
    const val = (raw || "").trim();
    if (!val) continue;
    if (!val.startsWith("postgres://") && !val.startsWith("postgresql://")) continue;
    if (val.includes("your-supabase-project") || val.includes("[YOUR-PASSWORD]") || val.includes("db.your-")) {
      console.warn("[DB] Placeholder Postgres URL detected; skipping candidate.");
      continue;
    }
    const sanitized = sanitizePgConnectionString(val);
    if (!valid.includes(sanitized)) {
      valid.push(sanitized);
    }
  }
  return valid.sort((a, b) => {
    const score = (u) => {
      let s = 0;
      if (u.includes("pooler.supabase.com")) s -= 2;
      if (u.includes(":6543")) s -= 1;
      return s;
    };
    return score(a) - score(b);
  });
}
var lastPostgresError = null;
var lastPostgresAttemptAt = 0;
var activeDbEngine = null;
var pgUsersIdIsUuid = false;
var pgProjectsIdIsUuid = false;
function isPostgresConfigured() {
  return resolvePostgresCandidates().length > 0;
}
function getPostgresIdColumnTypes() {
  return {
    usersIdIsUuid: pgUsersIdIsUuid,
    projectsIdIsUuid: pgProjectsIdIsUuid
  };
}
function getDatabaseDiagnostics() {
  return {
    postgresConfigured: isPostgresConfigured(),
    activeEngine: activeDbEngine,
    postgresConnected: activeDbEngine === "postgres",
    postgresError: lastPostgresError,
    usersIdIsUuid: pgUsersIdIsUuid,
    projectsIdIsUuid: pgProjectsIdIsUuid
  };
}
function convertPlaceholdersToPg(sql) {
  let out = "";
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
    if (ch === "?" && !inSingle && !inDouble) {
      out += `$${paramIdx++}`;
      continue;
    }
    out += ch;
  }
  return out;
}
function normalizePgRow(row) {
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    out[k] = v instanceof Date ? v.toISOString() : v;
  }
  return out;
}
function normalizeSqliteParams(params = []) {
  return params.map((p) => {
    if (p === void 0) return null;
    if (typeof p === "boolean") return p ? 1 : 0;
    if (p instanceof Date) return p.toISOString();
    return p;
  });
}
function loadSqlWasmBinary() {
  const candidates = ROOT_DIR_CANDIDATES.map(
    (dir) => path.resolve(dir, "node_modules", "sql.js", "dist", "sql-wasm.wasm")
  );
  try {
    const reqUrl = typeof import.meta !== "undefined" && import.meta.url ? import.meta.url : void 0;
    if (reqUrl) {
      const req = createRequire(reqUrl);
      candidates.unshift(req.resolve("sql.js/dist/sql-wasm.wasm"));
    }
  } catch {
  }
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const buf = fs.readFileSync(candidate);
        return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      }
    } catch {
    }
  }
  return void 0;
}
function loadSchemaSql() {
  const schemaCandidates = [];
  for (const dir of ROOT_DIR_CANDIDATES) {
    schemaCandidates.push(
      path.resolve(dir, "src", "server", "schema.sql"),
      path.resolve(dir, "schema.sql")
    );
  }
  for (const candidate of schemaCandidates) {
    try {
      if (fs.existsSync(candidate)) {
        return fs.readFileSync(candidate, "utf-8");
      }
    } catch {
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
      console.warn("[SQL] WASM init failed, falling back to pure-JS sql-asm:", err);
    }
  }
  try {
    const reqUrl = typeof import.meta !== "undefined" && import.meta.url ? import.meta.url : void 0;
    if (reqUrl) {
      const req = createRequire(reqUrl);
      const initAsm = req("sql.js/dist/sql-asm.js");
      const initFn = typeof initAsm === "function" ? initAsm : initAsm?.default;
      if (typeof initFn === "function") {
        return await initFn();
      }
    }
  } catch (err) {
    console.warn("[SQL] createRequire sql-asm fallback failed:", err);
  }
  try {
    const asmMod = await import("sql.js/dist/sql-asm.js");
    const initFn = typeof asmMod === "function" ? asmMod : asmMod?.default;
    if (typeof initFn === "function") {
      return await initFn();
    }
  } catch (err) {
    console.warn("[SQL] ESM import sql-asm fallback failed:", err);
  }
  return await initSqlJs();
}
var sqlDbInstance = null;
var pgPoolInstance = null;
var dbClientInstance = null;
var dbClientInitPromise = null;
async function initPostgresClient(connectionString) {
  const isLocal = connectionString.includes("localhost") || connectionString.includes("127.0.0.1");
  const pool = new Pool({
    connectionString,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: IS_VERCEL ? 3 : 10,
    idleTimeoutMillis: 2e4,
    connectionTimeoutMillis: 1e4
  });
  pool.on("error", (err) => {
    lastPostgresError = err?.message || "Unexpected PostgreSQL pool error";
    console.error("[CanvrLab Database] Idle PostgreSQL pool error:", lastPostgresError);
  });
  pgPoolInstance = pool;
  const client = {
    engine: "postgres",
    async query(sql, params = []) {
      const pgSql = convertPlaceholdersToPg(sql);
      const res = await pool.query(pgSql, params);
      return res.rows.map((r) => normalizePgRow(r));
    },
    async queryOne(sql, params = []) {
      const rows = await this.query(sql, params);
      return rows[0] || null;
    },
    async execute(sql, params = []) {
      const pgSql = convertPlaceholdersToPg(sql);
      await pool.query(pgSql, params);
    },
    async executeDdl(ddlSql) {
      const statements = [];
      let current = "";
      let inSingle = false;
      for (let i = 0; i < ddlSql.length; i++) {
        const ch = ddlSql[i];
        if (!inSingle && ch === "-" && ddlSql[i + 1] === "-") {
          while (i < ddlSql.length && ddlSql[i] !== "\n") i++;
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
        if (ch === ";" && !inSingle) {
          const stmt = current.trim();
          if (stmt) statements.push(stmt);
          current = "";
          continue;
        }
        current += ch;
      }
      const tail = current.trim();
      if (tail) statements.push(tail);
      for (const stmt of statements) {
        try {
          await pool.query(stmt);
        } catch (err) {
          if (err?.code === "23505" || err?.code === "42P07" || err?.code === "42710" || err?.code === "42701") {
            continue;
          }
          if (err?.code === "42804" || err?.code === "42830") {
            const strippedStmt = stmt.replace(
              /\s+REFERENCES\s+[a-zA-Z0-9_"]+\s*\([^)]+\)(?:\s+ON\s+DELETE\s+(?:CASCADE|SET\s+NULL|RESTRICT|NO\s+ACTION))?/gi,
              ""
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
    }
  };
  await pool.query("SELECT 1");
  const schemaSql = loadSchemaSql();
  await client.executeDdl(schemaSql);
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
    pgUsersIdIsUuid = colTypes.rows.some((r) => r.table_name === "users" && r.data_type === "uuid");
    pgProjectsIdIsUuid = colTypes.rows.some((r) => r.table_name === "projects" && r.data_type === "uuid");
  } catch {
    pgUsersIdIsUuid = false;
    pgProjectsIdIsUuid = false;
  }
  lastPostgresError = null;
  console.log("[CanvrLab Database] Connected to Supabase PostgreSQL.");
  return client;
}
async function initSqliteClient() {
  const SQL = await initSqlJsEngine();
  activeSqliteFile = resolveRuntimeSqliteFile();
  const dir = path.dirname(activeSqliteFile);
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  } catch {
    activeSqliteFile = path.join(os.tmpdir(), "canvrlab.sqlite");
    const tmpDir = path.dirname(activeSqliteFile);
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
  }
  let db2 = null;
  if (fs.existsSync(activeSqliteFile)) {
    try {
      const fileBuffer = fs.readFileSync(activeSqliteFile);
      db2 = new SQL.Database(fileBuffer);
    } catch (e) {
      console.warn("[SQL] Corrupt runtime database file, re-initializing:", e);
    }
  }
  if (!db2) {
    for (const seedPath of SEED_SQLITE_CANDIDATES) {
      if (fs.existsSync(seedPath)) {
        try {
          const seedBuffer = fs.readFileSync(seedPath);
          db2 = new SQL.Database(seedBuffer);
          break;
        } catch (e) {
          console.warn("[SQL] Failed to read bundled seed SQLite:", e);
        }
      }
    }
  }
  const finalDb = db2 ?? new SQL.Database();
  const schemaSql = loadSchemaSql();
  finalDb.run("PRAGMA foreign_keys = ON;");
  finalDb.run(schemaSql);
  try {
    const colsRes = finalDb.exec("PRAGMA table_info(users)");
    const existingCols = new Set(
      (colsRes[0]?.values || []).map((row) => String(row[1] || "").toLowerCase())
    );
    const optionalCols = [
      ["bio", "TEXT"],
      ["headline", "TEXT"],
      ["portfolio_statement", "TEXT"],
      ["portfolio_layout", "TEXT DEFAULT 'grid'"],
      ["portfolio_project_ids", "TEXT"]
    ];
    for (const [col, def] of optionalCols) {
      if (!existingCols.has(col)) {
        finalDb.run(`ALTER TABLE users ADD COLUMN ${col} ${def};`);
      }
    }
  } catch (migrationErr) {
    console.warn("[SQL] Optional user column migration notice:", migrationErr);
  }
  sqlDbInstance = finalDb;
  const client = {
    engine: "sqlite",
    async query(sql, params = []) {
      const stmt = finalDb.prepare(sql);
      const bound = normalizeSqliteParams(params);
      if (bound.length > 0) stmt.bind(bound);
      const rows = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      stmt.free();
      return rows;
    },
    async queryOne(sql, params = []) {
      const stmt = finalDb.prepare(sql);
      const bound = normalizeSqliteParams(params);
      if (bound.length > 0) stmt.bind(bound);
      let row = null;
      if (stmt.step()) {
        row = stmt.getAsObject();
      }
      stmt.free();
      return row;
    },
    async execute(sql, params = []) {
      finalDb.run(sql, normalizeSqliteParams(params));
    },
    async executeDdl(ddlSql) {
      finalDb.run(ddlSql);
    },
    save() {
      saveSqlDb();
    }
  };
  return client;
}
async function getDbClient() {
  const pgCandidates = resolvePostgresCandidates();
  if (dbClientInstance) {
    if (dbClientInstance.engine === "sqlite" && pgCandidates.length > 0 && Date.now() - lastPostgresAttemptAt > 3e4) {
      dbClientInstance = null;
      dbClientInitPromise = null;
    } else {
      return dbClientInstance;
    }
  }
  if (dbClientInitPromise) return dbClientInitPromise;
  dbClientInitPromise = (async () => {
    if (pgCandidates.length > 0) {
      lastPostgresAttemptAt = Date.now();
      for (const pgUrl of pgCandidates) {
        try {
          dbClientInstance = await initPostgresClient(pgUrl);
          activeDbEngine = "postgres";
          return dbClientInstance;
        } catch (pgErr) {
          const rawMsg = pgErr?.message || String(pgErr);
          const needsPoolerHint = rawMsg.includes("ENETUNREACH") || rawMsg.includes("ETIMEDOUT") || pgUrl.includes(":5432/");
          lastPostgresError = needsPoolerHint ? `${rawMsg} (Tip: On Vercel, use Supabase's Session/Transaction Pooler URI *.pooler.supabase.com:6543 instead of the direct IPv6 db.*.supabase.co:5432 URL.)` : rawMsg;
          console.error("[CanvrLab Database] PostgreSQL candidate failed:", lastPostgresError);
          if (pgPoolInstance) {
            try {
              await pgPoolInstance.end();
            } catch {
            }
            pgPoolInstance = null;
          }
        }
      }
      console.error("[CanvrLab Database] All PostgreSQL candidates failed, falling back to SQLite:", lastPostgresError);
    }
    dbClientInstance = await initSqliteClient();
    activeDbEngine = "sqlite";
    return dbClientInstance;
  })();
  try {
    return await dbClientInitPromise;
  } catch (err) {
    dbClientInitPromise = null;
    throw err;
  }
}
function saveSqlDb() {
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
      const fallbackTmp = path.join(os.tmpdir(), "canvrlab.sqlite");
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
    console.error("[SQL] Failed to write database to disk:", err);
  }
}

// src/server/sqlService.ts
function generateTxHash() {
  return "0x" + crypto.randomBytes(20).toString("hex");
}
var VAULT_SEED = process.env.SESSION_SECRET || process.env.HMAC_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || process.env.DATABASE_URL;
var VAULT_LOCK_SECRET = VAULT_SEED ? crypto.createHash("sha256").update(`canvrlab-vault:${VAULT_SEED}`).digest("hex") : crypto.randomBytes(32).toString("hex");
var ensuredPgTables = /* @__PURE__ */ new Set();
function parsePortfolioIds(raw) {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw !== "string" || !raw.trim()) return void 0;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : void 0;
  } catch {
    return void 0;
  }
}
function mapUserRow(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    password_hash: row.password_hash || void 0,
    role: row.role,
    company: row.company || void 0,
    avatar_url: row.avatar_url || void 0,
    bio: row.bio || void 0,
    headline: row.headline || void 0,
    portfolio_statement: row.portfolio_statement || void 0,
    portfolio_layout: row.portfolio_layout || void 0,
    portfolio_project_ids: parsePortfolioIds(row.portfolio_project_ids),
    auth_provider: row.auth_provider || "email",
    created_at: row.created_at,
    last_login_at: row.last_login_at
  };
}
function getUserVaultTableName(userId) {
  const safe = String(userId || "").replace(/[^a-zA-Z0-9_]/g, "_");
  if (!safe || !/^[a-zA-Z0-9_]+$/.test(safe)) {
    throw new Error("Invalid user identifier for workspace data table.");
  }
  if (safe.length <= 48) {
    return `user_vault_${safe}`;
  }
  const digest = crypto.createHash("sha256").update(userId).digest("hex").slice(0, 12);
  return `user_vault_${safe.slice(0, 35)}_${digest}`;
}
function generateVaultLockHash(userId, projectId) {
  return crypto.createHmac("sha256", VAULT_LOCK_SECRET).update(`${userId}:${projectId}`).digest("hex");
}
function buildInClause(count) {
  return Array.from({ length: count }, () => "?").join(", ");
}
var sqlService = {
  // --- PER-USER LOCKED WORKSPACE TABLES ---
  async ensureUserWorkspaceTable(userId) {
    const db2 = await getDbClient();
    const tableName = getUserVaultTableName(userId);
    if (db2.engine === "postgres" && ensuredPgTables.has(tableName)) {
      return tableName;
    }
    try {
      await db2.executeDdl(`
        CREATE TABLE IF NOT EXISTS "${tableName}" (
          project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
          owner_user_id TEXT NOT NULL,
          access_role TEXT NOT NULL DEFAULT 'owner',
          auth_lock_hash TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
      `);
    } catch (ddlErr) {
      if (ddlErr?.code === "42804" || ddlErr?.code === "42P01" || ddlErr?.code === "42830") {
        await db2.executeDdl(`
          CREATE TABLE IF NOT EXISTS "${tableName}" (
            project_id TEXT PRIMARY KEY,
            owner_user_id TEXT NOT NULL,
            access_role TEXT NOT NULL DEFAULT 'owner',
            auth_lock_hash TEXT NOT NULL,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
          )
        `);
      } else {
        throw ddlErr;
      }
    }
    if (db2.engine === "postgres") {
      ensuredPgTables.add(tableName);
    }
    db2.save();
    return tableName;
  },
  async lockProjectInUserVault(userId, projectId, accessRole = "owner") {
    const db2 = await getDbClient();
    const tableName = await this.ensureUserWorkspaceTable(userId);
    const lockHash = generateVaultLockHash(userId, projectId);
    await db2.execute(
      `INSERT INTO "${tableName}" (project_id, owner_user_id, access_role, auth_lock_hash, created_at)
       VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT (project_id) DO UPDATE SET
         owner_user_id = EXCLUDED.owner_user_id,
         access_role = EXCLUDED.access_role,
         auth_lock_hash = EXCLUDED.auth_lock_hash,
         created_at = CURRENT_TIMESTAMP`,
      [projectId, userId, accessRole, lockHash]
    );
    db2.save();
  },
  async backfillOwnerProjectsToVault(userId) {
    const db2 = await getDbClient();
    const tableName = await this.ensureUserWorkspaceTable(userId);
    const rows = await db2.query(
      "SELECT id FROM projects WHERE designer_id = ?",
      [userId]
    );
    for (const row of rows) {
      if (!row?.id) continue;
      const lockHash = generateVaultLockHash(userId, String(row.id));
      await db2.execute(
        `INSERT INTO "${tableName}" (project_id, owner_user_id, access_role, auth_lock_hash, created_at)
         VALUES (?, ?, 'owner', ?, CURRENT_TIMESTAMP)
         ON CONFLICT (project_id) DO NOTHING`,
        [String(row.id), userId, lockHash]
      );
    }
    if (rows.length > 0) {
      db2.save();
    }
  },
  async userOwnsProject(userId, projectId) {
    if (!userId || !projectId) return false;
    const db2 = await getDbClient();
    const tableName = await this.ensureUserWorkspaceTable(userId);
    await this.backfillOwnerProjectsToVault(userId);
    const ownedRow = await db2.queryOne(
      `SELECT p.id FROM projects p
       INNER JOIN "${tableName}" v ON v.project_id = p.id
       WHERE p.id = ? AND p.designer_id = ? AND v.owner_user_id = ?
       LIMIT 1`,
      [projectId, userId, userId]
    );
    if (ownedRow?.id) return true;
    const user = await this.getUserById(userId);
    if (user?.email) {
      const clientRow = await db2.queryOne(
        `SELECT id FROM projects WHERE id = ? AND LOWER(client_email) = LOWER(?) LIMIT 1`,
        [projectId, user.email.trim()]
      );
      if (clientRow?.id) return true;
    }
    return false;
  },
  // --- USERS & AUTH ---
  async getUserByEmail(email) {
    const db2 = await getDbClient();
    const row = await db2.queryOne(
      "SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1",
      [email.trim()]
    );
    if (!row) return null;
    return mapUserRow(row);
  },
  async getUserById(id) {
    const db2 = await getDbClient();
    try {
      const row = await db2.queryOne("SELECT * FROM users WHERE id = ? LIMIT 1", [id]);
      if (!row) return null;
      return mapUserRow(row);
    } catch (err) {
      if (err?.code === "22P02") return null;
      throw err;
    }
  },
  async createUser(data) {
    const db2 = await getDbClient();
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const cleanEmail = data.email.toLowerCase().trim();
    const portfolioIdsJson = Array.isArray(data.portfolio_project_ids) ? JSON.stringify(data.portfolio_project_ids) : null;
    await db2.execute(
      `INSERT INTO users (id, name, email, password_hash, role, company, avatar_url, bio, headline, portfolio_statement, portfolio_layout, portfolio_project_ids, auth_provider, created_at, last_login_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id,
        data.name,
        cleanEmail,
        data.password_hash || null,
        data.role,
        data.company || null,
        data.avatar_url || null,
        data.bio || null,
        data.headline || null,
        data.portfolio_statement || null,
        data.portfolio_layout || "grid",
        portfolioIdsJson,
        data.auth_provider || "email",
        now,
        now
      ]
    );
    await this.ensureUserWorkspaceTable(data.id);
    db2.save();
    return {
      id: data.id,
      name: data.name,
      email: cleanEmail,
      password_hash: data.password_hash,
      role: data.role,
      company: data.company,
      avatar_url: data.avatar_url,
      bio: data.bio,
      headline: data.headline,
      portfolio_statement: data.portfolio_statement,
      portfolio_layout: data.portfolio_layout || "grid",
      portfolio_project_ids: data.portfolio_project_ids,
      auth_provider: data.auth_provider || "email",
      created_at: now,
      last_login_at: now
    };
  },
  async updateUser(id, updates) {
    const db2 = await getDbClient();
    const user = await this.getUserById(id);
    if (!user) return null;
    const name = updates.name !== void 0 ? updates.name : user.name;
    const role = updates.role !== void 0 ? updates.role : user.role;
    const company = updates.company !== void 0 ? updates.company : user.company;
    const avatar_url = updates.avatar_url !== void 0 ? updates.avatar_url : user.avatar_url;
    const bio = updates.bio !== void 0 ? updates.bio : user.bio;
    const headline = updates.headline !== void 0 ? updates.headline : user.headline;
    const portfolio_statement = updates.portfolio_statement !== void 0 ? updates.portfolio_statement : user.portfolio_statement;
    const portfolio_layout = updates.portfolio_layout !== void 0 ? updates.portfolio_layout : user.portfolio_layout || "grid";
    const portfolio_project_ids = updates.portfolio_project_ids !== void 0 ? updates.portfolio_project_ids : user.portfolio_project_ids;
    const password_hash = updates.password_hash !== void 0 ? updates.password_hash : user.password_hash;
    const last_login_at = updates.last_login_at !== void 0 ? updates.last_login_at : user.last_login_at;
    await db2.execute(
      `UPDATE users SET name = ?, role = ?, company = ?, avatar_url = ?, bio = ?, headline = ?, portfolio_statement = ?, portfolio_layout = ?, portfolio_project_ids = ?, password_hash = ?, last_login_at = ? WHERE id = ?`,
      [
        name,
        role,
        company || null,
        avatar_url || null,
        bio || null,
        headline || null,
        portfolio_statement || null,
        portfolio_layout || "grid",
        Array.isArray(portfolio_project_ids) ? JSON.stringify(portfolio_project_ids) : null,
        password_hash || null,
        last_login_at || null,
        id
      ]
    );
    db2.save();
    return await this.getUserById(id);
  },
  async getAllUsers() {
    const db2 = await getDbClient();
    const rows = await db2.query("SELECT * FROM users ORDER BY created_at DESC");
    return rows.map((obj) => {
      const { password_hash: _ignored, ...safe } = mapUserRow(obj);
      return safe;
    });
  },
  // --- SESSIONS ---
  async createSession(userId, token, ip, userAgent, ttlDays = 30) {
    const db2 = await getDbClient();
    const id = crypto.randomUUID();
    const now = /* @__PURE__ */ new Date();
    const expires = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1e3);
    await db2.execute(
      `INSERT INTO sessions (id, user_id, token, ip_address, user_agent, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, token, ip || null, userAgent || null, now.toISOString(), expires.toISOString()]
    );
    db2.save();
    return token;
  },
  async getSession(token) {
    const db2 = await getDbClient();
    const row = await db2.queryOne(
      "SELECT user_id, expires_at FROM sessions WHERE token = ? LIMIT 1",
      [token]
    );
    if (!row) return null;
    if (new Date(row.expires_at) < /* @__PURE__ */ new Date()) {
      await this.destroySession(token);
      return null;
    }
    return {
      userId: row.user_id,
      expiresAt: typeof row.expires_at === "string" ? row.expires_at : new Date(row.expires_at).toISOString()
    };
  },
  async destroySession(token) {
    const db2 = await getDbClient();
    await db2.execute("DELETE FROM sessions WHERE token = ?", [token]);
    db2.save();
  },
  async destroyAllUserSessions(userId) {
    const db2 = await getDbClient();
    await db2.execute("DELETE FROM sessions WHERE user_id = ?", [userId]);
    db2.save();
  },
  // --- AUDIT LOGS ---
  async logAuditEvent(params) {
    const db2 = await getDbClient();
    const id = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await db2.execute(
      `INSERT INTO audit_logs (id, user_id, actor_name, role, event_type, description, ip_address, user_agent, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        params.userId || null,
        params.actorName,
        params.role,
        params.eventType,
        params.description,
        params.ipAddress || "127.0.0.1",
        params.userAgent || null,
        now
      ]
    );
    db2.save();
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
  async getAuditLogs(limit = 50) {
    const db2 = await getDbClient();
    const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 500));
    return await db2.query(
      "SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?",
      [safeLimit]
    );
  },
  async getAuditLogsForUser(userId, limit = 50) {
    const db2 = await getDbClient();
    const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 500));
    return await db2.query(
      "SELECT * FROM audit_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT ?",
      [userId, safeLimit]
    );
  },
  // --- ANALYTICS ---
  async trackAnalytics(eventName, userId, projectId, metadata, ip) {
    const db2 = await getDbClient();
    const id = `evt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await db2.execute(
      `INSERT INTO analytics_events (id, event_name, user_id, project_id, metadata_json, ip_address, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, eventName, userId || null, projectId || null, metadata ? JSON.stringify(metadata) : null, ip || null, now]
    );
    db2.save();
  },
  async getLiveMetrics() {
    const db2 = await getDbClient();
    const scalar = async (sql, params = []) => {
      const row = await db2.queryOne(sql, params);
      return Number(row?.v || 0);
    };
    const userCount = await scalar("SELECT COUNT(*) as v FROM users");
    const projectCount = await scalar("SELECT COUNT(*) as v FROM projects");
    const completedProjects = await scalar("SELECT COUNT(*) as v FROM projects WHERE approval_stage = 'approved'");
    const inReviewProjects = await scalar("SELECT COUNT(*) as v FROM projects WHERE approval_stage = 'awaiting_client_review'");
    const changesRequested = await scalar("SELECT COUNT(*) as v FROM projects WHERE approval_stage = 'changes_requested'");
    const revenueSettled = await scalar("SELECT COALESCE(SUM(amount), 0) as v FROM transactions WHERE status = 'released'");
    const escrowCustody = await scalar("SELECT COALESCE(SUM(amount), 0) as v FROM transactions WHERE status IN ('funded', 'escrow_locked')");
    const pinRow = await db2.queryOne(
      "SELECT COUNT(*) as total, COALESCE(SUM(CASE WHEN is_resolved THEN 1 ELSE 0 END), 0) as resolved FROM annotations"
    );
    const totalPins = Number(pinRow?.total || 0);
    const resolvedPins = Number(pinRow?.resolved || 0);
    const openPins = totalPins - resolvedPins;
    const resolutionRate = totalPins > 0 ? Math.round(resolvedPins / totalPins * 100) : 100;
    const eventCount = await scalar("SELECT COUNT(*) as v FROM analytics_events");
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
  async getLiveMetricsForUser(userId) {
    const db2 = await getDbClient();
    const tableName = await this.ensureUserWorkspaceTable(userId);
    await this.backfillOwnerProjectsToVault(userId);
    const user = await this.getUserById(userId);
    const conditions = [
      `(p.designer_id = ? AND EXISTS (SELECT 1 FROM "${tableName}" vlt WHERE vlt.project_id = p.id AND vlt.owner_user_id = ?))`
    ];
    const scopeParams = [userId, userId];
    if (user?.email) {
      conditions.push(`LOWER(p.client_email) = LOWER(?)`);
      scopeParams.push(user.email.trim());
    }
    const projectScopeClause = `(${conditions.join(" OR ")})`;
    const countScalar = async (sql, params) => {
      const row = await db2.queryOne(sql, params);
      return Number(row?.v || 0);
    };
    const projectCount = await countScalar(
      `SELECT COUNT(*) as v FROM projects p WHERE ${projectScopeClause}`,
      scopeParams
    );
    const completedProjects = await countScalar(
      `SELECT COUNT(*) as v FROM projects p WHERE ${projectScopeClause} AND p.approval_stage = 'approved'`,
      scopeParams
    );
    const inReviewProjects = await countScalar(
      `SELECT COUNT(*) as v FROM projects p WHERE ${projectScopeClause} AND p.approval_stage = 'awaiting_client_review'`,
      scopeParams
    );
    const changesRequested = await countScalar(
      `SELECT COUNT(*) as v FROM projects p WHERE ${projectScopeClause} AND p.approval_stage = 'changes_requested'`,
      scopeParams
    );
    const revenueSettled = await countScalar(
      `SELECT COALESCE(SUM(t.amount), 0) as v FROM transactions t INNER JOIN projects p ON p.id = t.project_id WHERE ${projectScopeClause} AND t.status = 'released'`,
      scopeParams
    );
    const escrowCustody = await countScalar(
      `SELECT COALESCE(SUM(t.amount), 0) as v FROM transactions t INNER JOIN projects p ON p.id = t.project_id WHERE ${projectScopeClause} AND t.status IN ('funded', 'escrow_locked')`,
      scopeParams
    );
    const totalPins = await countScalar(
      `SELECT COUNT(*) as v FROM annotations an INNER JOIN assets a ON a.id = an.asset_id INNER JOIN projects p ON p.id = a.project_id WHERE ${projectScopeClause}`,
      scopeParams
    );
    const resolvedPins = await countScalar(
      `SELECT COUNT(*) as v FROM annotations an INNER JOIN assets a ON a.id = an.asset_id INNER JOIN projects p ON p.id = a.project_id WHERE ${projectScopeClause} AND an.is_resolved = ?`,
      [...scopeParams, true]
    );
    const openPins = totalPins - resolvedPins;
    const resolutionRate = totalPins > 0 ? Math.round(resolvedPins / totalPins * 100) : 100;
    const eventCount = await countScalar(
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
  async getBankAccounts(userId) {
    const db2 = await getDbClient();
    const rows = await db2.query(
      "SELECT * FROM bank_accounts WHERE user_id = ? ORDER BY is_primary DESC, created_at DESC",
      [userId]
    );
    return rows.map((o) => ({
      ...o,
      is_verified: Boolean(o.is_verified),
      is_primary: Boolean(o.is_primary)
    }));
  },
  async saveBankAccount(data) {
    const db2 = await getDbClient();
    const id = `bank_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await db2.execute(`UPDATE bank_accounts SET is_primary = ? WHERE user_id = ?`, [false, data.userId]);
    await db2.execute(
      `INSERT INTO bank_accounts (id, user_id, account_number, bank_code, bank_name, account_name, recipient_code, is_verified, is_primary, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.userId,
        data.accountNumber,
        data.bankCode,
        data.bankName,
        data.accountName,
        data.recipientCode || `RCP_${Date.now().toString(36).toUpperCase()}`,
        Boolean(data.isVerified),
        true,
        now,
        now
      ]
    );
    db2.save();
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
  async getTransactions(projectId) {
    const db2 = await getDbClient();
    const rows = projectId ? await db2.query("SELECT * FROM transactions WHERE project_id = ? ORDER BY created_at DESC", [projectId]) : await db2.query("SELECT * FROM transactions ORDER BY created_at DESC");
    return rows.map((r) => ({ ...r, amount: Number(r.amount) }));
  },
  async getTransactionsForUser(userId, projectId) {
    const db2 = await getDbClient();
    const tableName = await this.ensureUserWorkspaceTable(userId);
    await this.backfillOwnerProjectsToVault(userId);
    const user = await this.getUserById(userId);
    const conditions = [
      `(p.designer_id = ? AND EXISTS (SELECT 1 FROM "${tableName}" vlt WHERE vlt.project_id = p.id AND vlt.owner_user_id = ?))`
    ];
    const params = [userId, userId];
    if (user?.email) {
      conditions.push(`LOWER(p.client_email) = LOWER(?)`);
      params.push(user.email.trim());
    }
    let query = `
      SELECT t.* FROM transactions t
      INNER JOIN projects p ON p.id = t.project_id
      WHERE (${conditions.join(" OR ")})
    `;
    if (projectId) {
      query += " AND t.project_id = ?";
      params.push(projectId);
    }
    query += " ORDER BY t.created_at DESC";
    const rows = await db2.query(query, params);
    return rows.map((r) => ({ ...r, amount: Number(r.amount) }));
  },
  async createTransaction(data) {
    const db2 = await getDbClient();
    const id = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const txHash = generateTxHash();
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const lockedAt = data.status === "funded" || data.status === "escrow_locked" ? now : null;
    const releasedAt = data.status === "released" ? now : null;
    await db2.execute(
      `INSERT INTO transactions (id, project_id, user_id, amount, currency, status, gateway_reference, transfer_reference, tx_hash, signature, source_account, destination_account, notes, client_name, created_at, locked_at, released_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.projectId,
        data.userId || null,
        data.amount,
        data.currency || "NGN",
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
    db2.save();
    return {
      id,
      project_id: data.projectId,
      user_id: data.userId,
      amount: data.amount,
      currency: data.currency || "NGN",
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
      locked_at: lockedAt || void 0,
      released_at: releasedAt || void 0
    };
  },
  async updateTransactionStatus(gatewayReference, status, notes) {
    const db2 = await getDbClient();
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const releasedAt = status === "released" ? now : null;
    await db2.execute(
      `UPDATE transactions SET status = ?, notes = COALESCE(?, notes), released_at = COALESCE(?, released_at) WHERE gateway_reference = ? OR transfer_reference = ?`,
      [status, notes || null, releasedAt, gatewayReference, gatewayReference]
    );
    db2.save();
    return true;
  },
  // --- PROJECTS HYDRATION & PERSISTENCE ---
  async getFullProjects(token, filters) {
    const db2 = await getDbClient();
    let query = "SELECT * FROM projects WHERE 1=1";
    const params = [];
    if (token) {
      query += " AND guest_token = ?";
      params.push(token);
    }
    if (filters?.approval_stage && filters.approval_stage !== "all") {
      query += " AND approval_stage = ?";
      params.push(filters.approval_stage);
    }
    query += " ORDER BY created_at DESC";
    const pRows = await db2.query(query, params);
    return await this.hydrateProjectsFromRows(db2, pRows, filters);
  },
  async getUserProjects(userId, filters) {
    const db2 = await getDbClient();
    const tableName = await this.ensureUserWorkspaceTable(userId);
    await this.backfillOwnerProjectsToVault(userId);
    const user = await this.getUserById(userId);
    const conditions = [
      `EXISTS (SELECT 1 FROM "${tableName}" vlt WHERE vlt.project_id = p.id AND vlt.owner_user_id = ? AND p.designer_id = ?)`
    ];
    const params = [userId, userId];
    if (user?.email) {
      conditions.push(`LOWER(p.client_email) = LOWER(?)`);
      params.push(user.email.trim());
    }
    let query = `
      SELECT p.* FROM projects p
      WHERE (${conditions.join(" OR ")})
    `;
    if (filters?.approval_stage && filters.approval_stage !== "all") {
      query += " AND p.approval_stage = ?";
      params.push(filters.approval_stage);
    }
    query += " ORDER BY p.created_at DESC";
    const pRows = await db2.query(query, params);
    return await this.hydrateProjectsFromRows(db2, pRows, filters);
  },
  async hydrateProjectsFromRows(db2, pRows, filters) {
    if (!pRows || pRows.length === 0) return [];
    const projIds = pRows.map((p) => String(p.id));
    const projPlaceholders = buildInClause(projIds.length);
    const [assetRows, txRows] = await Promise.all([
      db2.query(
        `SELECT * FROM assets WHERE project_id IN (${projPlaceholders}) ORDER BY version_number ASC`,
        projIds
      ),
      db2.query(
        `SELECT * FROM transactions WHERE project_id IN (${projPlaceholders}) ORDER BY created_at ASC`,
        projIds
      )
    ]);
    const assetIds = assetRows.map((a) => String(a.id));
    const annRows = assetIds.length > 0 ? await db2.query(
      `SELECT * FROM annotations WHERE asset_id IN (${buildInClause(assetIds.length)}) ORDER BY pin_number ASC`,
      assetIds
    ) : [];
    const annIds = annRows.map((ann) => String(ann.id));
    const commentRows = annIds.length > 0 ? await db2.query(
      `SELECT * FROM comments WHERE annotation_id IN (${buildInClause(annIds.length)}) ORDER BY created_at ASC`,
      annIds
    ) : [];
    const commentsByAnn = /* @__PURE__ */ new Map();
    for (const cRow of commentRows) {
      const list = commentsByAnn.get(cRow.annotation_id) || [];
      list.push({
        id: cRow.id,
        annotation_id: cRow.annotation_id,
        author_name: cRow.author_name,
        author_email: cRow.author_email || void 0,
        is_client: Boolean(cRow.is_client),
        message: cRow.message,
        created_at: cRow.created_at
      });
      commentsByAnn.set(cRow.annotation_id, list);
    }
    const annotationsByAsset = /* @__PURE__ */ new Map();
    for (const annRow of annRows) {
      const list = annotationsByAsset.get(annRow.asset_id) || [];
      list.push({
        id: annRow.id,
        asset_id: annRow.asset_id,
        pin_number: Number(annRow.pin_number),
        markup_type: annRow.markup_type,
        coord_x: Number(annRow.coord_x),
        coord_y: Number(annRow.coord_y),
        box_width: annRow.box_width !== null && annRow.box_width !== void 0 ? Number(annRow.box_width) : void 0,
        box_height: annRow.box_height !== null && annRow.box_height !== void 0 ? Number(annRow.box_height) : void 0,
        freehand_path: annRow.freehand_path || void 0,
        category: annRow.category,
        priority: annRow.priority,
        resolution_status: annRow.resolution_status,
        is_resolved: Boolean(annRow.is_resolved),
        created_by: annRow.created_by,
        created_at: annRow.created_at,
        resolved_by: annRow.resolved_by || void 0,
        resolved_at: annRow.resolved_at || void 0,
        comments: commentsByAnn.get(annRow.id) || []
      });
      annotationsByAsset.set(annRow.asset_id, list);
    }
    const assetsByProj = /* @__PURE__ */ new Map();
    for (const aRow of assetRows) {
      let metadata = {};
      try {
        metadata = JSON.parse(aRow.metadata_json || "{}");
      } catch {
        metadata = {};
      }
      const list = assetsByProj.get(aRow.project_id) || [];
      list.push({
        id: aRow.id,
        project_id: aRow.project_id,
        parent_asset_id: aRow.parent_asset_id || void 0,
        file_name: aRow.file_name,
        media_type: aRow.media_type,
        preview_url: typeof aRow.preview_url === "string" && aRow.preview_url.startsWith("data:image/svg+xml") ? aRow.preview_url.replace(/stopColor/g, "stop-color") : aRow.preview_url,
        watermarked_preview_url: aRow.watermarked_preview_url || void 0,
        master_vault_key: aRow.master_vault_key,
        version_number: Number(aRow.version_number),
        version_label: aRow.version_label,
        is_active: Boolean(aRow.is_active),
        changelog: aRow.changelog || void 0,
        uploaded_at: aRow.uploaded_at,
        metadata: {
          dimensions: metadata.dimensions || { width: 1100, height: 750 },
          color_profile: metadata.color_profile || "sRGB",
          format: metadata.format || "SVG",
          file_size_bytes: metadata.file_size_bytes || 524288,
          file_size_formatted: metadata.file_size_formatted || "512 KB",
          orientation: metadata.orientation || "landscape",
          dpi: metadata.dpi || 300,
          tags: metadata.tags || ["Deliverable"]
        },
        annotations: annotationsByAsset.get(aRow.id) || []
      });
      assetsByProj.set(aRow.project_id, list);
    }
    const txsByProj = /* @__PURE__ */ new Map();
    for (const tRow of txRows) {
      const list = txsByProj.get(tRow.project_id) || [];
      list.push({
        id: tRow.id,
        project_id: tRow.project_id,
        amount: Number(tRow.amount),
        currency: tRow.currency || "NGN",
        status: tRow.status === "released" ? "released" : tRow.status === "funded" ? "funded" : "pending",
        tx_hash: tRow.tx_hash,
        signature: tRow.signature || void 0,
        client_name: tRow.client_name || void 0,
        notes: tRow.notes || void 0,
        timestamp: tRow.created_at
      });
      txsByProj.set(tRow.project_id, list);
    }
    const projects = pRows.map((pRow) => ({
      id: pRow.id,
      designer_id: pRow.designer_id,
      title: pRow.title,
      category: pRow.category,
      client_name: pRow.client_name,
      client_email: pRow.client_email,
      client_company: pRow.client_company || "",
      client_phone: pRow.client_phone || void 0,
      client_whatsapp: pRow.client_whatsapp || void 0,
      approval_stage: pRow.approval_stage,
      escrow_amount: Number(pRow.escrow_amount),
      escrow_status: pRow.escrow_status,
      guest_token: pRow.guest_token,
      created_at: pRow.created_at,
      deadline: pRow.deadline || void 0,
      brief: pRow.brief || void 0,
      escrow_tx_hash: pRow.escrow_tx_hash || void 0,
      updated_at: pRow.updated_at || void 0,
      assets: assetsByProj.get(pRow.id) || [],
      escrow_transactions: txsByProj.get(pRow.id) || []
    }));
    if (filters?.query) {
      const q = filters.query.toLowerCase();
      return projects.filter(
        (p) => p.title.toLowerCase().includes(q) || p.client_name.toLowerCase().includes(q) || p.client_company.toLowerCase().includes(q) || p.assets.some((a) => a.metadata.tags.some((t) => t.toLowerCase().includes(q)))
      );
    }
    return projects;
  },
  async insertFullProject(proj) {
    if (!proj.designer_id) {
      throw new Error("Project owner (designer_id) is required.");
    }
    const db2 = await getDbClient();
    await this.ensureUserWorkspaceTable(proj.designer_id);
    await db2.execute(
      `INSERT INTO projects (id, designer_id, title, category, client_name, client_email, client_company, client_phone, client_whatsapp, approval_stage, escrow_amount, escrow_status, guest_token, deadline, brief, escrow_tx_hash, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         designer_id = EXCLUDED.designer_id,
         title = EXCLUDED.title,
         category = EXCLUDED.category,
         client_name = EXCLUDED.client_name,
         client_email = EXCLUDED.client_email,
         client_company = EXCLUDED.client_company,
         client_phone = EXCLUDED.client_phone,
         client_whatsapp = EXCLUDED.client_whatsapp,
         approval_stage = EXCLUDED.approval_stage,
         escrow_amount = EXCLUDED.escrow_amount,
         escrow_status = EXCLUDED.escrow_status,
         guest_token = EXCLUDED.guest_token,
         deadline = EXCLUDED.deadline,
         brief = EXCLUDED.brief,
         escrow_tx_hash = EXCLUDED.escrow_tx_hash,
         updated_at = EXCLUDED.updated_at`,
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
    for (const a of proj.assets) {
      await db2.execute(
        `INSERT INTO assets (id, project_id, parent_asset_id, file_name, media_type, preview_url, watermarked_preview_url, master_vault_key, version_number, version_label, is_active, changelog, metadata_json, uploaded_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET
           file_name = EXCLUDED.file_name,
           media_type = EXCLUDED.media_type,
           preview_url = EXCLUDED.preview_url,
           watermarked_preview_url = EXCLUDED.watermarked_preview_url,
           master_vault_key = EXCLUDED.master_vault_key,
           version_number = EXCLUDED.version_number,
           version_label = EXCLUDED.version_label,
           is_active = EXCLUDED.is_active,
           changelog = EXCLUDED.changelog,
           metadata_json = EXCLUDED.metadata_json`,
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
          Boolean(a.is_active),
          a.changelog || null,
          JSON.stringify(a.metadata || {}),
          a.uploaded_at
        ]
      );
      for (const ann of a.annotations) {
        await db2.execute(
          `INSERT INTO annotations (id, asset_id, pin_number, markup_type, coord_x, coord_y, box_width, box_height, freehand_path, category, priority, resolution_status, is_resolved, created_by, created_at, resolved_by, resolved_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (id) DO UPDATE SET
             pin_number = EXCLUDED.pin_number,
             markup_type = EXCLUDED.markup_type,
             coord_x = EXCLUDED.coord_x,
             coord_y = EXCLUDED.coord_y,
             box_width = EXCLUDED.box_width,
             box_height = EXCLUDED.box_height,
             freehand_path = EXCLUDED.freehand_path,
             category = EXCLUDED.category,
             priority = EXCLUDED.priority,
             resolution_status = EXCLUDED.resolution_status,
             is_resolved = EXCLUDED.is_resolved,
             resolved_by = EXCLUDED.resolved_by,
             resolved_at = EXCLUDED.resolved_at`,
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
            Boolean(ann.is_resolved),
            ann.created_by,
            ann.created_at,
            ann.resolved_by || null,
            ann.resolved_at || null
          ]
        );
        for (const comm of ann.comments) {
          await db2.execute(
            `INSERT INTO comments (id, annotation_id, author_name, author_email, is_client, message, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT (id) DO UPDATE SET
               message = EXCLUDED.message`,
            [
              comm.id,
              comm.annotation_id,
              comm.author_name,
              comm.author_email || null,
              Boolean(comm.is_client),
              comm.message,
              comm.created_at
            ]
          );
        }
      }
    }
    for (const tx of proj.escrow_transactions) {
      await db2.execute(
        `INSERT INTO transactions (id, project_id, user_id, amount, currency, status, tx_hash, signature, client_name, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET
           status = EXCLUDED.status,
           notes = EXCLUDED.notes`,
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
    await this.lockProjectInUserVault(proj.designer_id, proj.id, "owner");
    db2.save();
  },
  async getProjectById(id) {
    const db2 = await getDbClient();
    const pRows = await db2.query("SELECT * FROM projects WHERE id = ? LIMIT 1", [id]);
    const list = await this.hydrateProjectsFromRows(db2, pRows);
    return list[0] || null;
  },
  async getProjectByGuestToken(token) {
    const projects = await this.getFullProjects(token);
    return projects[0] || null;
  },
  async createProject(params) {
    if (!params.designer_id) {
      throw new Error("Authenticated user ID is required to create a project.");
    }
    const db2 = await getDbClient();
    const id = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const guestToken = `pm_sec_${crypto.randomBytes(12).toString("hex")}`;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const escrowAmount = Number(params.escrow_amount) || 0;
    const designerId = params.designer_id;
    await this.ensureUserWorkspaceTable(designerId);
    await db2.execute(
      `INSERT INTO projects (id, designer_id, title, category, client_name, client_email, client_company, approval_stage, escrow_amount, escrow_status, guest_token, deadline, brief, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        designerId,
        params.title,
        params.category || "Brand Identity",
        params.client_name,
        params.client_email,
        params.client_company || "",
        "awaiting_client_review",
        escrowAmount,
        escrowAmount > 0 ? "funded" : "pending",
        guestToken,
        params.deadline || null,
        params.brief || null,
        now,
        now
      ]
    );
    await this.lockProjectInUserVault(designerId, id, "owner");
    const assetId = `asset_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const initialUrl = params.initial_file_url || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80";
    const initialName = params.initial_file_name || `${params.title.replace(/\s+/g, "_")}_v1.0.svg`;
    const metadata = {
      dimensions: { width: 1200, height: 800 },
      color_profile: "sRGB / Display P3",
      format: initialName.endsWith(".svg") ? "SVG" : "Raster Image",
      file_size_bytes: 42e4,
      file_size_formatted: "410 KB",
      orientation: "landscape",
      dpi: 300,
      tags: params.tags || ["Deliverable", "Initial Draft"]
    };
    await db2.execute(
      `INSERT INTO assets (id, project_id, file_name, media_type, preview_url, master_vault_key, version_number, version_label, is_active, changelog, metadata_json, uploaded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        assetId,
        id,
        initialName,
        params.media_type || "raster",
        initialUrl,
        `vault://masters/${id}/${initialName}`,
        1,
        "v1.0",
        true,
        "Initial client deliverable upload.",
        JSON.stringify(metadata),
        now
      ]
    );
    if (escrowAmount > 0) {
      const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const txHash = generateTxHash();
      await db2.execute(
        `INSERT INTO transactions (id, project_id, user_id, amount, currency, status, tx_hash, client_name, notes, created_at, locked_at)
         VALUES (?, ?, ?, ?, 'NGN', 'funded', ?, ?, ?, ?, ?)`,
        [
          txId,
          id,
          designerId,
          escrowAmount,
          txHash,
          params.client_name,
          `Initial milestone deposit of \u20A6${escrowAmount.toLocaleString("en-NG")} placed into milestone escrow vault.`,
          now,
          now
        ]
      );
    }
    await this.logAuditEvent({
      userId: designerId,
      actorName: "Designer",
      role: "designer",
      eventType: "project.create",
      description: `Created new project "${params.title}" with \u20A6${escrowAmount.toLocaleString("en-NG")} milestone escrow.`
    });
    db2.save();
    const created = await this.getProjectById(id);
    return created;
  },
  async updateApprovalStage(projectId, stage, actorName = "User") {
    const db2 = await getDbClient();
    const project = await this.getProjectById(projectId);
    if (!project) return null;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await db2.execute(
      `UPDATE projects SET approval_stage = ?, updated_at = ? WHERE id = ?`,
      [stage, now, projectId]
    );
    await this.logAuditEvent({
      userId: project.designer_id,
      actorName,
      role: "client",
      eventType: "stage.update",
      description: `Updated project approval status to [${stage.toUpperCase()}].`
    });
    db2.save();
    return await this.getProjectById(projectId);
  },
  async updateProjectReviewDetails(projectId, data) {
    const db2 = await getDbClient();
    const project = await this.getProjectById(projectId);
    if (!project) return null;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const newName = data.client_name !== void 0 ? data.client_name : project.client_name;
    const newCompany = data.client_company !== void 0 ? data.client_company : project.client_company;
    const newEmail = data.client_email !== void 0 ? data.client_email : project.client_email;
    const newPhone = data.client_phone !== void 0 ? data.client_phone : project.client_phone || null;
    const newEscrow = data.escrow_amount !== void 0 ? Number(data.escrow_amount) : project.escrow_amount;
    await db2.execute(
      `UPDATE projects SET client_name = ?, client_company = ?, client_email = ?, client_phone = ?, escrow_amount = ?, updated_at = ? WHERE id = ?`,
      [newName, newCompany, newEmail, newPhone, newEscrow, now, projectId]
    );
    await this.logAuditEvent({
      userId: project.designer_id,
      actorName: newName || "Client Reviewer",
      role: "client",
      eventType: "project.update_details",
      description: `Updated review client details & escrow amount (\u20A6${newEscrow.toLocaleString("en-NG")}).`
    });
    db2.save();
    return await this.getProjectById(projectId);
  },
  async addAssetVersion(projectId, fileUrl, fileName, changelog = "New linear revision uploaded", mediaType = "vector", metadata, actorName = "Designer") {
    const db2 = await getDbClient();
    const project = await this.getProjectById(projectId);
    if (!project) return null;
    await db2.execute(`UPDATE assets SET is_active = ? WHERE project_id = ?`, [false, projectId]);
    const nextVerNumber = project.assets.length > 0 ? Math.max(...project.assets.map((a) => a.version_number)) + 1 : 1;
    const nextVerLabel = `v${nextVerNumber.toFixed(1)}`;
    const assetId = `asset_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const meta = metadata || {
      dimensions: { width: 1100, height: 750 },
      color_profile: "Display P3",
      format: fileName.endsWith(".svg") ? "SVG" : "Raster",
      file_size_bytes: 524e3,
      file_size_formatted: "512 KB",
      orientation: "landscape",
      dpi: 300,
      tags: ["Revision", nextVerLabel]
    };
    await db2.execute(
      `INSERT INTO assets (id, project_id, file_name, media_type, preview_url, master_vault_key, version_number, version_label, is_active, changelog, metadata_json, uploaded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        assetId,
        projectId,
        fileName,
        mediaType,
        fileUrl,
        `vault://masters/${projectId}/${fileName}`,
        nextVerNumber,
        nextVerLabel,
        true,
        changelog,
        JSON.stringify(meta),
        now
      ]
    );
    await db2.execute(
      `UPDATE projects SET approval_stage = 'awaiting_client_review', updated_at = ? WHERE id = ?`,
      [now, projectId]
    );
    await this.logAuditEvent({
      userId: project.designer_id,
      actorName,
      role: "designer",
      eventType: "asset.upload",
      description: `Ingested new deliverable asset version ${nextVerLabel}: "${fileName}".`
    });
    db2.save();
    const updated = await this.getProjectById(projectId);
    return updated?.assets.find((a) => a.id === assetId) || null;
  },
  async setActiveAsset(projectId, assetId, actorName = "User") {
    const db2 = await getDbClient();
    const project = await this.getProjectById(projectId);
    if (!project) return false;
    await db2.execute(`UPDATE assets SET is_active = (id = ?) WHERE project_id = ?`, [assetId, projectId]);
    await this.logAuditEvent({
      userId: project.designer_id,
      actorName,
      role: "system",
      eventType: "asset.activate",
      description: `Active revision switched to asset ${assetId}.`
    });
    db2.save();
    return true;
  },
  async createAnnotation(projectId, assetId, data, actorName) {
    const db2 = await getDbClient();
    const project = await this.getProjectById(projectId);
    if (!project) return null;
    const asset = project.assets.find((a) => a.id === assetId);
    if (!asset) return null;
    const annId = `ann_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const pinNumber = asset.annotations.length + 1;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const createdBy = data.created_by || actorName || "Client Reviewer";
    await db2.execute(
      `INSERT INTO annotations (id, asset_id, pin_number, markup_type, coord_x, coord_y, box_width, box_height, freehand_path, category, priority, resolution_status, is_resolved, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unresolved', ?, ?, ?)`,
      [
        annId,
        assetId,
        pinNumber,
        data.markup_type || "pin",
        data.coord_x,
        data.coord_y,
        data.box_width || null,
        data.box_height || null,
        data.freehand_path || null,
        data.category || "visual",
        data.priority || "medium",
        false,
        createdBy,
        now
      ]
    );
    const commId = `comm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    await db2.execute(
      `INSERT INTO comments (id, annotation_id, author_name, is_client, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [commId, annId, createdBy, true, data.initial_message, now]
    );
    if (project.approval_stage === "awaiting_client_review") {
      await db2.execute(
        `UPDATE projects SET approval_stage = 'changes_requested', updated_at = ? WHERE id = ?`,
        [now, projectId]
      );
    }
    await this.logAuditEvent({
      userId: project.designer_id,
      actorName: createdBy,
      role: "client",
      eventType: "pin.create",
      description: `Attached Pin #${pinNumber} (${data.category || "visual"}, ${data.priority || "medium"} priority) at (${data.coord_x.toFixed(1)}%, ${data.coord_y.toFixed(1)}%).`
    });
    db2.save();
    const updated = await this.getProjectById(projectId);
    const updatedAsset = updated?.assets.find((a) => a.id === assetId);
    return updatedAsset?.annotations.find((a) => a.id === annId) || null;
  },
  async updateAnnotationStatus(projectId, annotationId, status, resolvedBy = "Designer") {
    const db2 = await getDbClient();
    const existingProj = await this.getProjectById(projectId);
    if (!existingProj) return null;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const isResolved = status === "resolved";
    const resolvedAt = status === "resolved" ? now : null;
    await db2.execute(
      `UPDATE annotations SET resolution_status = ?, is_resolved = ?, resolved_by = ?, resolved_at = ? WHERE id = ?`,
      [status, isResolved, resolvedBy, resolvedAt, annotationId]
    );
    await this.logAuditEvent({
      userId: existingProj.designer_id,
      actorName: resolvedBy,
      role: "designer",
      eventType: "pin.resolve",
      description: `Updated pin feedback status to [${status.toUpperCase()}].`
    });
    db2.save();
    const project = await this.getProjectById(projectId);
    for (const a of project?.assets || []) {
      const match = a.annotations.find((ann) => ann.id === annotationId);
      if (match) return match;
    }
    return null;
  },
  async updateAnnotationDetails(projectId, annotationId, data) {
    const db2 = await getDbClient();
    if (data.category) {
      await db2.execute("UPDATE annotations SET category = ? WHERE id = ?", [data.category, annotationId]);
    }
    if (data.priority) {
      await db2.execute("UPDATE annotations SET priority = ? WHERE id = ?", [data.priority, annotationId]);
    }
    if (data.coord_x !== void 0 && data.coord_y !== void 0) {
      await db2.execute("UPDATE annotations SET coord_x = ?, coord_y = ? WHERE id = ?", [
        data.coord_x,
        data.coord_y,
        annotationId
      ]);
    }
    if (data.message) {
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const commId = `comm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      await db2.execute(
        "INSERT INTO comments (id, annotation_id, author_name, is_client, message, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        [commId, annotationId, "Reviewer", true, data.message, now]
      );
    }
    db2.save();
    const project = await this.getProjectById(projectId);
    for (const a of project?.assets || []) {
      const match = a.annotations.find((ann) => ann.id === annotationId);
      if (match) return match;
    }
    return null;
  },
  async addComment(projectId, annotationId, data) {
    const db2 = await getDbClient();
    const project = await this.getProjectById(projectId);
    if (!project) return null;
    const id = `comm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await db2.execute(
      `INSERT INTO comments (id, annotation_id, author_name, is_client, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, annotationId, data.author_name, Boolean(data.is_client), data.message, now]
    );
    await this.logAuditEvent({
      userId: project.designer_id,
      actorName: data.author_name,
      role: data.is_client ? "client" : "designer",
      eventType: "comment.add",
      description: `Replied to pushpin thread: "${data.message.slice(0, 60)}..."`
    });
    db2.save();
    return {
      id,
      annotation_id: annotationId,
      author_name: data.author_name,
      is_client: Boolean(data.is_client),
      message: data.message,
      created_at: now
    };
  },
  async deleteAnnotation(projectId, annotationId, actorName = "User") {
    const db2 = await getDbClient();
    const findRow = await db2.queryOne(
      "SELECT asset_id, pin_number FROM annotations WHERE id = ? LIMIT 1",
      [annotationId]
    );
    const assetId = findRow?.asset_id || "";
    const deletedPinNumber = Number(findRow?.pin_number) || 0;
    await db2.execute("DELETE FROM comments WHERE annotation_id = ?", [annotationId]);
    await db2.execute("DELETE FROM annotations WHERE id = ?", [annotationId]);
    if (assetId) {
      const remainingRows = await db2.query(
        "SELECT id FROM annotations WHERE asset_id = ? ORDER BY pin_number ASC, created_at ASC",
        [assetId]
      );
      for (let i = 0; i < remainingRows.length; i++) {
        await db2.execute("UPDATE annotations SET pin_number = ? WHERE id = ?", [i + 1, remainingRows[i].id]);
      }
    }
    const project = await this.getProjectById(projectId);
    await this.logAuditEvent({
      userId: project?.designer_id,
      actorName,
      role: "designer",
      eventType: "pin.delete",
      description: `Removed annotation pin #${deletedPinNumber || annotationId}. Renumbered remaining pins sequentially.`
    });
    db2.save();
    return true;
  },
  async releaseEscrowAndApprove(projectId, data, actorName = "Commercial Client") {
    const db2 = await getDbClient();
    const project = await this.getProjectById(projectId);
    if (!project) return null;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const txHash = generateTxHash();
    await db2.execute(
      `UPDATE projects SET approval_stage = 'approved', escrow_status = 'released', updated_at = ? WHERE id = ?`,
      [now, projectId]
    );
    await db2.execute(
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
      role: "client",
      eventType: "escrow.release",
      description: `Released \u20A6${project.escrow_amount.toLocaleString("en-NG")} milestone escrow with cryptographic signature (${data.signature.slice(0, 16)}...).`
    });
    db2.save();
    const updated = await this.getProjectById(projectId);
    const tx = {
      id: txId,
      project_id: projectId,
      amount: project.escrow_amount,
      currency: "NGN",
      status: "released",
      tx_hash: txHash,
      signature: data.signature,
      client_name: project.client_name,
      notes: data.notes,
      timestamp: now
    };
    return { project: updated, transaction: tx };
  },
  async fundEscrow(projectId, amount, txHash, actorName = "Client") {
    const db2 = await getDbClient();
    const project = await this.getProjectById(projectId);
    if (!project) return null;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const hash = txHash || generateTxHash();
    const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    await db2.execute(
      `UPDATE projects SET escrow_status = 'funded', escrow_amount = ?, updated_at = ? WHERE id = ?`,
      [amount, now, projectId]
    );
    await db2.execute(
      `INSERT INTO transactions (id, project_id, user_id, amount, currency, status, tx_hash, client_name, notes, created_at, locked_at)
       VALUES (?, ?, ?, ?, 'NGN', 'funded', ?, ?, 'Milestone escrow deposit funded.', ?, ?)`,
      [txId, projectId, project.designer_id, amount, hash, project.client_name, now, now]
    );
    await this.logAuditEvent({
      userId: project.designer_id,
      actorName,
      role: "client",
      eventType: "escrow.fund",
      description: `Milestone escrow deposit funded with \u20A6${amount.toLocaleString("en-NG")}.`
    });
    db2.save();
    return await this.getProjectById(projectId);
  },
  async disputeEscrow(projectId, reason, actorName = "Client") {
    const db2 = await getDbClient();
    const project = await this.getProjectById(projectId);
    if (!project) return null;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await db2.execute(
      `UPDATE projects SET escrow_status = 'disputed', updated_at = ? WHERE id = ?`,
      [now, projectId]
    );
    await this.logAuditEvent({
      userId: project.designer_id,
      actorName,
      role: "client",
      eventType: "escrow.dispute",
      description: `Escrow dispute raised: ${reason || "Deliverable specs under mediation."}`
    });
    db2.save();
    return await this.getProjectById(projectId);
  },
  async seedInitialDataIfEmpty(initialData) {
    const db2 = await getDbClient();
    const { usersIdIsUuid, projectsIdIsUuid } = getPostgresIdColumnTypes();
    if (db2.engine === "postgres" && (usersIdIsUuid || projectsIdIsUuid)) {
      return;
    }
    try {
      const projRow = await db2.queryOne("SELECT COUNT(*) as c FROM projects");
      const projCount = Number(projRow?.c || 0);
      const seedDesignerExists = Boolean(await this.getUserById("usr_designer_1"));
      for (const u of initialData.users) {
        const existing = await this.getUserById(u.id) || await this.getUserByEmail(u.email);
        if (!existing) {
          await this.createUser({
            id: u.id,
            name: u.name,
            email: u.email,
            password_hash: "hashed_password_canvrlab",
            role: u.role,
            company: u.company,
            avatar_url: u.avatar_url,
            auth_provider: u.auth_provider || "email"
          });
        } else {
          await this.ensureUserWorkspaceTable(existing.id);
        }
      }
      if (projCount === 0 && !seedDesignerExists) {
        console.log(`[SQL Database:${db2.engine}] Seeding initial workspace sample data...`);
        for (const p of initialData.projects) {
          await this.insertFullProject(p);
        }
        await this.saveBankAccount({
          userId: "usr_designer_1",
          accountNumber: "0123456789",
          bankCode: "058",
          bankName: "Guaranty Trust Bank (GTBank)",
          accountName: "Otuyelu Adeyiyinsola",
          recipientCode: "RCP_GTB_OTUYELU",
          isVerified: true
        });
        await this.logAuditEvent({
          userId: "usr_designer_1",
          actorName: "Lead Designer",
          role: "designer",
          eventType: "workspace.init",
          description: "Initialized CanvrLab studio workspace and uploaded Lumina Dynamics Brand Master Spec v1.0.",
          ipAddress: "197.210.53.42"
        });
      }
      db2.save();
    } catch (seedErr) {
      console.warn(`[SQL Database:${db2.engine}] Non-fatal demo seed notice:`, seedErr?.message || seedErr);
    }
  },
  async resetUserDemoWorkspace(userId, initialData) {
    const template = initialData.projects[0];
    if (!template) return [];
    await this.ensureUserWorkspaceTable(userId);
    const suffix = `${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
    const newProjectId = `proj_demo_${suffix}`;
    const cloned = {
      ...JSON.parse(JSON.stringify(template)),
      id: newProjectId,
      designer_id: userId,
      guest_token: `pm_sec_${crypto.randomBytes(10).toString("hex")}`,
      created_at: (/* @__PURE__ */ new Date()).toISOString(),
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    };
    cloned.assets = (cloned.assets || []).map((asset, aIdx) => {
      const newAssetId = `asset_${suffix}_${aIdx}`;
      return {
        ...asset,
        id: newAssetId,
        project_id: newProjectId,
        annotations: (asset.annotations || []).map((ann, pIdx) => {
          const newAnnId = `ann_${suffix}_${aIdx}_${pIdx}`;
          return {
            ...ann,
            id: newAnnId,
            asset_id: newAssetId,
            comments: (ann.comments || []).map((comm, cIdx) => ({
              ...comm,
              id: `comm_${suffix}_${aIdx}_${pIdx}_${cIdx}`,
              annotation_id: newAnnId
            }))
          };
        })
      };
    });
    cloned.escrow_transactions = (cloned.escrow_transactions || []).map((tx, tIdx) => ({
      ...tx,
      id: `tx_${suffix}_${tIdx}`,
      project_id: newProjectId,
      tx_hash: generateTxHash()
    }));
    await this.insertFullProject(cloned);
    return await this.getUserProjects(userId);
  },
  async resetToDemo(initialData) {
    await this.seedInitialDataIfEmpty(initialData);
  }
};

// src/shared/seedData.ts
var createSvgDataUri = (svgMarkup) => {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup.trim())}`;
};
var rawSvgLuminaLogoV1 = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 750" width="1100" height="750">
  <defs>
    <filter id="cardShadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="12" stdDeviation="24" flood-color="#000000" flood-opacity="0.06" />
    </filter>
    <linearGradient id="luminaGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4f46e5" />
      <stop offset="50%" stop-color="#06b6d4" />
      <stop offset="100%" stop-color="#10b981" />
    </linearGradient>
    <linearGradient id="luminaGrad2" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#f97316" />
      <stop offset="100%" stop-color="#ec4899" />
    </linearGradient>
  </defs>

  <!-- Clean Canvas Background -->
  <rect width="1100" height="750" fill="#ffffff" />
  
  <!-- Subtle Canvas Frame Box -->
  <rect x="50" y="50" width="1000" height="650" rx="16" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5" filter="url(#cardShadow)" />
  
  <!-- Top Frame Spec Header -->
  <text x="80" y="90" fill="#64748b" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="600" letter-spacing="2">LUMINA DYNAMICS &#8226; MASTER BRAND SPECIFICATION &#8226; v1.0</text>
  <line x1="80" y1="110" x2="1020" y2="110" stroke="#f1f5f9" stroke-width="1.5" />

  <!-- Center Stage: Geometric Emblem & Wordmark -->
  <g transform="translate(320, 210)">
    <!-- Isometric Prism Logo Mark -->
    <path d="M 60 20 L 140 20 L 180 80 L 100 80 Z" fill="url(#luminaGrad1)" />
    <path d="M 140 20 L 180 80 L 140 140 L 100 80 Z" fill="url(#luminaGrad2)" opacity="0.9" />
    <path d="M 60 20 L 100 80 L 60 140 L 20 80 Z" fill="#312e81" opacity="0.8" />
    <circle cx="100" cy="80" r="14" fill="#ffffff" />

    <!-- Typography Wordmark -->
    <text x="210" y="74" fill="#0f172a" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="44" font-weight="900" letter-spacing="4">LUMINA</text>
    <text x="214" y="106" fill="#f97316" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" font-weight="800" letter-spacing="8">DYNAMICS LAB</text>
  </g>

  <!-- Technical Construction Safe Zone Guides -->
  <rect x="240" y="180" width="620" height="220" fill="none" stroke="#38bdf8" stroke-width="1" stroke-dasharray="6,6" opacity="0.6" />
  <text x="250" y="170" fill="#38bdf8" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="11" font-weight="600">SAFE CLEARSPACE BOUNDING BOX &#8226; 4X MINIMUM PADDING</text>

  <!-- Color Palette Swatches -->
  <g transform="translate(180, 520)">
    <rect x="0" y="0" width="160" height="52" rx="8" fill="#f8fafc" stroke="#e2e8f0" />
    <circle cx="26" cy="26" r="14" fill="#4f46e5" />
    <text x="52" y="22" fill="#0f172a" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="bold">Indigo Prime</text>
    <text x="52" y="38" fill="#64748b" font-family="monospace" font-size="10">#4F46E5</text>

    <rect x="180" y="0" width="160" height="52" rx="8" fill="#f8fafc" stroke="#e2e8f0" />
    <circle cx="206" cy="26" r="14" fill="#F97316" />
    <text x="232" y="22" fill="#0f172a" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="bold">Solar Flame</text>
    <text x="232" y="38" fill="#64748b" font-family="monospace" font-size="10">#F97316</text>

    <rect x="360" y="0" width="160" height="52" rx="8" fill="#f8fafc" stroke="#e2e8f0" />
    <circle cx="386" cy="26" r="14" fill="#06B6D4" />
    <text x="412" y="22" fill="#0f172a" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="bold">Cyan Glow</text>
    <text x="412" y="38" fill="#64748b" font-family="monospace" font-size="10">#06B6D4</text>

    <rect x="540" y="0" width="160" height="52" rx="8" fill="#f8fafc" stroke="#e2e8f0" />
    <circle cx="566" cy="26" r="14" fill="#10B981" />
    <text x="592" y="22" fill="#0f172a" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="bold">Emerald Core</text>
    <text x="592" y="38" fill="#64748b" font-family="monospace" font-size="10">#10B981</text>
  </g>
</svg>
`;
var rawSvgLuminaLogoV2 = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 750" width="1100" height="750">
  <defs>
    <filter id="cardShadow2" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="12" stdDeviation="24" flood-color="#000000" flood-opacity="0.06" />
    </filter>
    <linearGradient id="luminaGrad1B" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4f46e5" />
      <stop offset="50%" stop-color="#06b6d4" />
      <stop offset="100%" stop-color="#10b981" />
    </linearGradient>
    <linearGradient id="luminaGrad2B" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#f97316" />
      <stop offset="100%" stop-color="#ec4899" />
    </linearGradient>
  </defs>

  <rect width="1100" height="750" fill="#ffffff" />
  <rect x="50" y="50" width="1000" height="650" rx="16" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5" filter="url(#cardShadow2)" />
  
  <text x="80" y="90" fill="#10b981" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="bold" letter-spacing="2">&#8226; LUMINA DYNAMICS &#8226; REVISED v2.0 (CALIBRATED CLEARSPACE &amp; KERNING)</text>
  <line x1="80" y1="110" x2="1020" y2="110" stroke="#f1f5f9" stroke-width="1.5" />

  <g transform="translate(310, 210)">
    <path d="M 60 20 L 140 20 L 180 80 L 100 80 Z" fill="url(#luminaGrad1B)" />
    <path d="M 140 20 L 180 80 L 140 140 L 100 80 Z" fill="url(#luminaGrad2B)" opacity="0.9" />
    <path d="M 60 20 L 100 80 L 60 140 L 20 80 Z" fill="#312e81" opacity="0.8" />
    <circle cx="100" cy="80" r="14" fill="#ffffff" />

    <text x="215" y="74" fill="#0f172a" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="44" font-weight="900" letter-spacing="5">LUMINA</text>
    <text x="219" y="106" fill="#f97316" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" font-weight="800" letter-spacing="9">DYNAMICS LAB</text>
  </g>

  <!-- Approved spec tag -->
  <g transform="translate(180, 520)">
    <rect x="0" y="0" width="700" height="52" rx="8" fill="#f0fdf4" stroke="#bbf7d0" />
    <circle cx="26" cy="26" r="10" fill="#10b981" />
    <text x="48" y="24" fill="#065f46" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="bold">Clearspace Optical Grid Approved</text>
    <text x="48" y="40" fill="#047857" font-size="11">Exact SVG vectors &#8226; Digital &amp; Print Master &#8226; Display P3 Calibration</text>
  </g>
</svg>
`;
var svgLuminaLogoV1 = createSvgDataUri(rawSvgLuminaLogoV1);
var svgLuminaLogoV2 = createSvgDataUri(rawSvgLuminaLogoV2);
var INITIAL_DATA = {
  users: [
    {
      id: "usr_designer_1",
      name: "Otuyelu Adeyiyinsola",
      email: "adesola@canvrlab.com",
      role: "designer",
      company: "CanvrLab Creative Studio",
      avatar_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80"
    },
    {
      id: "usr_client_1",
      name: "Steven Okoro",
      email: "steven@okoromedia.ng",
      role: "client",
      company: "Okoro Ventures & Media",
      avatar_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80"
    },
    {
      id: "usr_adesola_1",
      name: "Adesola Yinsola",
      email: "adesolayinsola@gmail.com",
      role: "designer",
      company: "CanvrLab Creative Studio",
      avatar_url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80",
      auth_provider: "email"
    }
  ],
  projects: [
    {
      id: "proj_lumina_identity",
      designer_id: "usr_designer_1",
      title: "Lumina Dynamics - Visual Identity & Master Vector System",
      category: "Brand Identity",
      client_name: "Steven Okoro",
      client_email: "steven@okoromedia.ng",
      client_company: "Okoro Ventures & Media",
      approval_stage: "awaiting_client_review",
      escrow_amount: 1e5,
      escrow_status: "funded",
      guest_token: "pm_sec_lumina88x",
      created_at: "2026-10-06T10:00:00Z",
      deadline: "2026-10-20T17:00:00Z",
      brief: "Optical kerning review and clearspace verification for official Lumina vector master mark.",
      escrow_tx_hash: "0x8f2a11b901a883e49e210b429d5118742ca8190",
      escrow_transactions: [
        {
          id: "tx_init_ng_1",
          project_id: "proj_lumina_identity",
          amount: 1e5,
          currency: "NGN",
          status: "funded",
          tx_hash: "0x8f2a11b901a883e49e210b429d5118742ca8190",
          client_name: "Steven Okoro",
          notes: "Milestone pre-funded into escrow: \u20A6100,000 (One Hundred Thousand Naira).",
          timestamp: "2026-10-06T10:15:00Z"
        }
      ],
      assets: [
        {
          id: "asset_lumina_v1",
          project_id: "proj_lumina_identity",
          file_name: "Lumina_Brand_Master_v1.0.svg",
          media_type: "vector",
          preview_url: svgLuminaLogoV1,
          master_vault_key: "vault://masters/lumina_master_brand_asset_300dpi.svg",
          version_number: 1,
          version_label: "v1.0",
          is_active: false,
          uploaded_at: "2026-10-06T10:30:00Z",
          changelog: "Initial optical vector layout with safe bounding clearspace.",
          metadata: {
            dimensions: { width: 1100, height: 750 },
            color_profile: "Display P3 / sRGB",
            format: "SVG / Vector",
            file_size_bytes: 524288,
            file_size_formatted: "512 KB",
            orientation: "landscape",
            dpi: 300,
            tags: ["Lumina", "Brand Identity", "Vector", "Display P3"]
          },
          annotations: [
            {
              id: "ann_lumina_1",
              asset_id: "asset_lumina_v1",
              pin_number: 1,
              markup_type: "box",
              coord_x: 63,
              coord_y: 35,
              box_width: 14,
              box_height: 24,
              category: "layout",
              priority: "urgent",
              resolution_status: "resolved",
              is_resolved: true,
              created_by: "Steven Okoro",
              created_at: "2026-10-06T11:00:00Z",
              resolved_by: "Otuyelu Adeyiyinsola",
              resolved_at: "2026-10-06T11:45:00Z",
              comments: [
                {
                  id: "comm_l1",
                  annotation_id: "ann_lumina_1",
                  author_name: "Steven Okoro",
                  is_client: true,
                  message: 'Adjust letterspacing on "DYNAMICS LAB" by +4px for optical balance on mobile.',
                  created_at: "2026-10-06T11:00:00Z"
                },
                {
                  id: "comm_l2",
                  annotation_id: "ann_lumina_1",
                  author_name: "Lead Designer",
                  is_client: false,
                  message: "Done! Calibrated kerning in Version 2.0 with +4px breathing room.",
                  created_at: "2026-10-06T11:45:00Z"
                }
              ]
            }
          ]
        },
        {
          id: "asset_lumina_v2",
          project_id: "proj_lumina_identity",
          file_name: "Lumina_Brand_Master_Revision_v2.0.svg",
          media_type: "vector",
          preview_url: svgLuminaLogoV2,
          master_vault_key: "vault://masters/lumina_master_brand_asset_v2_press_master.svg",
          version_number: 2,
          version_label: "v2.0",
          is_active: true,
          uploaded_at: "2026-10-06T12:00:00Z",
          changelog: "Calibrated optical kerning and updated color profile guidelines.",
          metadata: {
            dimensions: { width: 1100, height: 750 },
            color_profile: "Display P3",
            format: "SVG / Vector",
            file_size_bytes: 532480,
            file_size_formatted: "520 KB",
            orientation: "landscape",
            dpi: 300,
            tags: ["Lumina", "Kerning", "Revised", "v2.0"]
          },
          annotations: [
            {
              id: "ann_lumina_2",
              asset_id: "asset_lumina_v2",
              pin_number: 1,
              markup_type: "pin",
              coord_x: 23.5,
              coord_y: 38,
              category: "visual",
              priority: "medium",
              resolution_status: "in_progress",
              is_resolved: false,
              created_by: "Steven Okoro",
              created_at: "2026-10-06T12:15:00Z",
              comments: [
                {
                  id: "comm_g_v2_1",
                  annotation_id: "ann_lumina_2",
                  author_name: "Tunde Ednut",
                  is_client: true,
                  message: "The isometric prism geometry looks super clean! Ready for final sign-off and \u20A6100,000 disbursement.",
                  created_at: "2026-10-06T12:15:00Z"
                }
              ]
            }
          ]
        }
      ]
    }
  ]
};

// src/server/db.ts
function generateToken(prefix = "pm_sec") {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let token = "";
  for (let i = 0; i < 20; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}_${token}`;
}
function generateTxHash2() {
  const hex = "0123456789abcdef";
  let hash = "0x";
  for (let i = 0; i < 40; i++) {
    hash += hex.charAt(Math.floor(Math.random() * hex.length));
  }
  return hash;
}
var Database = class {
  constructor() {
    this.projects = [];
    this.users = [];
    this.storageKey = "canvrlab_proof_db_v2";
    this.loadFromStorage();
  }
  loadFromStorage() {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        const stored = window.localStorage.getItem(this.storageKey);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.projects && parsed.users) {
            this.projects = parsed.projects;
            this.users = parsed.users;
            return;
          }
        }
      }
    } catch {
    }
    this.reset();
  }
  persist() {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(
          this.storageKey,
          JSON.stringify({
            projects: this.projects,
            users: this.users,
            updated_at: (/* @__PURE__ */ new Date()).toISOString()
          })
        );
      }
    } catch (err) {
      console.warn("Could not persist to localStorage:", err);
    }
  }
  reset() {
    this.projects = JSON.parse(JSON.stringify(INITIAL_DATA.projects));
    this.users = JSON.parse(JSON.stringify(INITIAL_DATA.users));
    this.persist();
  }
  // --- USER AUTHENTICATION & ACCOUNT STORAGE ---
  getUsers() {
    return this.users;
  }
  getUserById(id) {
    return this.users.find((u) => u.id === id);
  }
  getUserByEmail(email) {
    return this.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }
  registerUser(data) {
    const existing = this.getUserByEmail(data.email);
    if (existing) {
      existing.name = data.name || existing.name;
      existing.role = data.role || existing.role;
      if (data.company) existing.company = data.company;
      if (data.avatar_url) existing.avatar_url = data.avatar_url;
      existing.last_login_at = (/* @__PURE__ */ new Date()).toISOString();
      if (data.auth_provider) existing.auth_provider = data.auth_provider;
      this.persist();
      return { user: existing, token: `tok_${existing.id}_${Date.now()}` };
    }
    const newUser = {
      id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: data.name,
      email: data.email.toLowerCase(),
      role: data.role,
      company: data.company || (data.role === "designer" ? "Design Studio" : "Client Organization"),
      avatar_url: data.avatar_url || "",
      auth_provider: data.auth_provider || "email",
      created_at: (/* @__PURE__ */ new Date()).toISOString(),
      last_login_at: (/* @__PURE__ */ new Date()).toISOString(),
      password_hash: data.password ? `hashed_${btoa(data.password)}` : void 0
    };
    this.users.push(newUser);
    this.persist();
    return { user: newUser, token: `tok_${newUser.id}_${Date.now()}` };
  }
  loginUser(email, _password) {
    const user = this.getUserByEmail(email);
    if (!user) {
      return { error: "Account not found. Please register your account." };
    }
    user.last_login_at = (/* @__PURE__ */ new Date()).toISOString();
    this.persist();
    return { user, token: `tok_${user.id}_${Date.now()}` };
  }
  loginWithGoogle(email, name = "Google User", avatarUrl, role = "designer") {
    let user = this.getUserByEmail(email);
    if (!user) {
      user = {
        id: `usr_g_${Date.now()}`,
        name,
        email: email.toLowerCase(),
        role,
        company: "Google Workspace",
        avatar_url: avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80",
        auth_provider: "google",
        created_at: (/* @__PURE__ */ new Date()).toISOString(),
        last_login_at: (/* @__PURE__ */ new Date()).toISOString()
      };
      this.users.push(user);
    } else {
      user.last_login_at = (/* @__PURE__ */ new Date()).toISOString();
      if (avatarUrl) user.avatar_url = avatarUrl;
    }
    this.persist();
    return { user, token: `tok_g_${user.id}_${Date.now()}` };
  }
  updateUser(id, updates) {
    const user = this.getUserById(id);
    if (user) {
      Object.assign(user, updates);
      this.persist();
      return user;
    }
    return void 0;
  }
  getProjects(token, filters) {
    let result = this.projects;
    if (token) {
      result = result.filter((p) => p.guest_token === token);
    }
    if (filters?.query) {
      const q = filters.query.toLowerCase();
      result = result.filter(
        (p) => p.title.toLowerCase().includes(q) || p.client_name.toLowerCase().includes(q) || p.client_company.toLowerCase().includes(q) || p.assets.some((a) => a.metadata.tags.some((t) => t.toLowerCase().includes(q)))
      );
    }
    if (filters?.approval_stage && filters.approval_stage !== "all") {
      result = result.filter((p) => p.approval_stage === filters.approval_stage);
    }
    return result;
  }
  getProjectById(id) {
    return this.projects.find((p) => p.id === id);
  }
  getProjectByToken(token) {
    return this.projects.find((p) => p.guest_token === token);
  }
  createProject(data) {
    const projectId = `proj_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const guestToken = generateToken();
    const escrowAmount = Number(data.escrow_amount) || 0;
    const initialAsset = data.initial_file_url ? {
      id: `asset_${Date.now()}`,
      project_id: projectId,
      file_name: data.initial_file_name || "Design_Asset_v1.0.png",
      media_type: data.media_type || "raster",
      preview_url: data.initial_file_url,
      master_vault_key: `vault://masters/${projectId}_v1_raw_master`,
      version_number: 1,
      version_label: "v1.0",
      is_active: true,
      uploaded_at: (/* @__PURE__ */ new Date()).toISOString(),
      changelog: "Initial version draft.",
      metadata: {
        dimensions: { width: 1100, height: 750 },
        color_profile: "Display P3",
        format: data.media_type === "vector" ? "SVG" : "PNG",
        file_size_bytes: 1048576,
        file_size_formatted: "1.0 MB",
        orientation: "landscape",
        dpi: 300,
        tags: data.tags || ["Design", "v1.0"]
      },
      annotations: []
    } : void 0;
    const escrowTransactions = [];
    if (escrowAmount > 0) {
      escrowTransactions.push({
        id: `tx_${Date.now()}`,
        project_id: projectId,
        amount: escrowAmount,
        currency: "NGN",
        status: "funded",
        tx_hash: generateTxHash2(),
        client_name: data.client_name,
        notes: `Milestone escrow locked: \u20A6${escrowAmount.toLocaleString()} funded by ${data.client_name}.`,
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    const customMembers = data.teamMembers || data.team_members;
    const initialTeamMembers = Array.isArray(customMembers) && customMembers.length > 0 ? customMembers : [
      { id: "tm_owner", name: "Workspace Lead", role: "designer", status: "online" },
      { id: "tm_client", name: data.client_name, email: data.client_email, role: "client", status: "online" }
    ];
    const newProject = {
      id: projectId,
      designer_id: "usr_designer_1",
      title: data.title,
      category: data.category || "Visual Design",
      client_name: data.client_name,
      client_email: data.client_email,
      client_company: data.client_company || "Client Co.",
      approval_stage: "internal_review",
      escrow_amount: escrowAmount,
      escrow_status: escrowAmount > 0 ? "funded" : "pending",
      guest_token: guestToken,
      created_at: (/* @__PURE__ */ new Date()).toISOString(),
      deadline: data.deadline,
      brief: data.brief,
      assets: initialAsset ? [initialAsset] : [],
      escrow_transactions: escrowTransactions,
      teamMembers: initialTeamMembers,
      team_members: initialTeamMembers
    };
    this.projects.unshift(newProject);
    this.persist();
    return newProject;
  }
  updateApprovalStage(projectId, stage) {
    const proj = this.getProjectById(projectId);
    if (!proj) return void 0;
    proj.approval_stage = stage;
    this.persist();
    return proj;
  }
  addAssetVersion(projectId, file_url, file_name, changelog, media_type = "raster", metadataOverride) {
    const proj = this.getProjectById(projectId);
    if (!proj) return void 0;
    const nextVerNumber = proj.assets.length > 0 ? Math.max(...proj.assets.map((a) => a.version_number)) + 1 : 1;
    proj.assets.forEach((a) => a.is_active = false);
    const newAsset = {
      id: `asset_${Date.now()}`,
      project_id: projectId,
      file_name,
      media_type,
      preview_url: file_url,
      master_vault_key: `vault://masters/${projectId}_v${nextVerNumber}_raw_master`,
      version_number: nextVerNumber,
      version_label: `v${nextVerNumber}.0`,
      is_active: true,
      uploaded_at: (/* @__PURE__ */ new Date()).toISOString(),
      changelog: changelog || `Revision v${nextVerNumber}.0`,
      metadata: {
        dimensions: { width: 1100, height: 750 },
        color_profile: "Display P3",
        format: media_type === "vector" ? "SVG" : "PNG",
        file_size_bytes: 1048576,
        file_size_formatted: "1.0 MB",
        orientation: "landscape",
        dpi: 300,
        tags: ["Revision", `v${nextVerNumber}.0`],
        ...metadataOverride
      },
      annotations: []
    };
    proj.assets.push(newAsset);
    this.persist();
    return newAsset;
  }
  setActiveAsset(projectId, assetId) {
    const proj = this.getProjectById(projectId);
    if (!proj) return false;
    let found = false;
    proj.assets.forEach((a) => {
      if (a.id === assetId) {
        a.is_active = true;
        found = true;
      } else {
        a.is_active = false;
      }
    });
    this.persist();
    return found;
  }
  createAnnotation(projectId, assetId, data) {
    const proj = this.getProjectById(projectId);
    if (!proj) return void 0;
    const asset = proj.assets.find((a) => a.id === assetId);
    if (!asset) return void 0;
    const nextPinNumber = asset.annotations.length > 0 ? Math.max(...asset.annotations.map((a) => a.pin_number)) + 1 : 1;
    const annotationId = `ann_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const commentId = `comm_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const newComment = {
      id: commentId,
      annotation_id: annotationId,
      author_name: data.created_by,
      is_client: true,
      message: data.initial_message,
      created_at: (/* @__PURE__ */ new Date()).toISOString()
    };
    const newAnnotation = {
      id: annotationId,
      asset_id: assetId,
      pin_number: nextPinNumber,
      markup_type: data.markup_type || "pin",
      coord_x: Math.max(1, Math.min(99, Number(data.coord_x.toFixed(2)))),
      coord_y: Math.max(1, Math.min(99, Number(data.coord_y.toFixed(2)))),
      box_width: data.box_width ? Math.max(1, Math.min(95, Number(data.box_width.toFixed(2)))) : void 0,
      box_height: data.box_height ? Math.max(1, Math.min(95, Number(data.box_height.toFixed(2)))) : void 0,
      freehand_path: data.freehand_path,
      category: data.category || "visual",
      priority: data.priority || "medium",
      resolution_status: "unresolved",
      is_resolved: false,
      created_by: data.created_by,
      created_at: (/* @__PURE__ */ new Date()).toISOString(),
      comments: [newComment]
    };
    asset.annotations.push(newAnnotation);
    this.persist();
    return newAnnotation;
  }
  updateAnnotationStatus(projectId, annotationId, status, resolvedBy) {
    const proj = this.getProjectById(projectId);
    if (!proj) return void 0;
    for (const asset of proj.assets) {
      const ann = asset.annotations.find((a) => a.id === annotationId);
      if (ann) {
        ann.resolution_status = status;
        ann.is_resolved = status === "resolved";
        if (status === "resolved") {
          ann.resolved_by = resolvedBy || "Otuyelu Adeyiyinsola";
          ann.resolved_at = (/* @__PURE__ */ new Date()).toISOString();
        } else {
          ann.resolved_by = void 0;
          ann.resolved_at = void 0;
        }
        this.persist();
        return ann;
      }
    }
    return void 0;
  }
  updateAnnotationDetails(projectId, annotationId, data) {
    const proj = this.getProjectById(projectId);
    if (!proj) return void 0;
    for (const asset of proj.assets) {
      const ann = asset.annotations.find((a) => a.id === annotationId);
      if (ann) {
        if (data.message !== void 0 && ann.comments.length > 0) {
          ann.comments[0].message = data.message;
        }
        if (data.category !== void 0) {
          ann.category = data.category;
        }
        if (data.priority !== void 0) {
          ann.priority = data.priority;
        }
        if (data.coord_x !== void 0) {
          ann.coord_x = Math.max(1, Math.min(99, Number(data.coord_x.toFixed(2))));
        }
        if (data.coord_y !== void 0) {
          ann.coord_y = Math.max(1, Math.min(99, Number(data.coord_y.toFixed(2))));
        }
        this.persist();
        return ann;
      }
    }
    return void 0;
  }
  addComment(projectId, annotationId, data) {
    const proj = this.getProjectById(projectId);
    if (!proj) return void 0;
    for (const asset of proj.assets) {
      const ann = asset.annotations.find((a) => a.id === annotationId);
      if (ann) {
        const comment = {
          id: `comm_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          annotation_id: annotationId,
          author_name: data.author_name,
          is_client: data.is_client,
          message: data.message,
          created_at: (/* @__PURE__ */ new Date()).toISOString()
        };
        ann.comments.push(comment);
        this.persist();
        return comment;
      }
    }
    return void 0;
  }
  deleteAnnotation(projectId, annotationId) {
    const proj = this.getProjectById(projectId);
    if (!proj) return false;
    for (const asset of proj.assets) {
      const index = asset.annotations.findIndex((a) => a.id === annotationId);
      if (index !== -1) {
        asset.annotations.splice(index, 1);
        asset.annotations.forEach((ann, idx) => {
          ann.pin_number = idx + 1;
        });
        this.persist();
        return true;
      }
    }
    return false;
  }
  releaseEscrowAndApprove(projectId, data) {
    const proj = this.getProjectById(projectId);
    if (!proj) return void 0;
    const txHash = generateTxHash2();
    const releaseTx = {
      id: `tx_${Date.now()}`,
      project_id: projectId,
      amount: proj.escrow_amount,
      currency: "NGN",
      status: "released",
      tx_hash: txHash,
      signature: data.signature,
      client_name: proj.client_name,
      notes: data.notes || `Formal approval signed by ${data.signature}. Escrow \u20A6${proj.escrow_amount.toLocaleString()} released.`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    };
    proj.escrow_status = "released";
    proj.approval_stage = "approved";
    proj.escrow_transactions.push(releaseTx);
    this.persist();
    return { project: proj, transaction: releaseTx };
  }
  fundEscrow(projectId, amount, txHash) {
    const project = this.getProjectById(projectId);
    if (!project) return null;
    project.escrow_status = "funded";
    if (amount) project.escrow_amount = amount;
    project.escrow_tx_hash = txHash || generateTxHash2();
    this.persist();
    return project;
  }
  disputeEscrow(projectId, _reason) {
    const project = this.getProjectById(projectId);
    if (!project) return null;
    project.escrow_status = "disputed";
    project.approval_stage = "changes_requested";
    this.persist();
    return project;
  }
  getAllEscrows() {
    return this.projects.map((p) => ({
      project_id: p.id,
      project_title: p.title,
      client_name: p.client_name,
      client_company: p.client_company,
      amount: p.escrow_amount,
      status: p.escrow_status,
      tx_hash: p.escrow_tx_hash,
      approval_stage: p.approval_stage,
      transactions: p.escrow_transactions,
      updated_at: p.updated_at
    }));
  }
  getState() {
    return { projects: this.projects, users: this.users };
  }
  restore(data) {
    if (data.projects && Array.isArray(data.projects)) this.projects = data.projects;
    if (data.users && Array.isArray(data.users)) this.users = data.users;
    this.persist();
  }
};
var db = new Database();

// src/server/banks.ts
var NIGERIAN_BANKS = [
  { name: "Guaranty Trust Bank (GTBank)", code: "058", slug: "gtbank" },
  { name: "Zenith Bank", code: "057", slug: "zenith-bank" },
  { name: "Access Bank", code: "044", slug: "access-bank" },
  { name: "First Bank of Nigeria", code: "011", slug: "first-bank" },
  { name: "United Bank for Africa (UBA)", code: "033", slug: "uba" },
  { name: "Kuda Microfinance Bank", code: "50211", slug: "kuda-bank" },
  { name: "Sterling Bank", code: "232", slug: "sterling-bank" },
  { name: "Stanbic IBTC Bank", code: "221", slug: "stanbic-ibtc" },
  { name: "Fidelity Bank", code: "070", slug: "fidelity-bank" },
  { name: "Wema Bank / ALAT", code: "035", slug: "wema-bank" },
  { name: "Union Bank of Nigeria", code: "032", slug: "union-bank" },
  { name: "Polaris Bank", code: "076", slug: "polaris-bank" },
  { name: "OPay Digital Services", code: "999992", slug: "opay" },
  { name: "PalmPay Limited", code: "999991", slug: "palmpay" },
  { name: "Moniepoint MFB", code: "50515", slug: "moniepoint" }
];
function resolveNigerianBankAccount(accountNumber, bankCode) {
  const bank = NIGERIAN_BANKS.find((b) => b.code === bankCode) || {
    name: "Commercial Bank of Nigeria",
    code: bankCode,
    slug: "commercial-bank"
  };
  const cleanNumber = accountNumber.trim().replace(/\D/g, "");
  if (cleanNumber.length !== 10) {
    return {
      account_number: cleanNumber,
      account_name: "",
      bank_code: bank.code,
      bank_name: bank.name,
      is_valid: false
    };
  }
  const knownHolders = {
    "0123456789": "OTUYELU ADEYIYINSOLA",
    "0987654321": "FALEYIMU COLLINS",
    "2084759302": "CANVRLAB DIGITAL CREATIVE LTD",
    "1122334455": "UBOH PATRICK",
    "5544332211": "STERLING & PARTNERS CONSULTING",
    "0234567891": "CHUKWUMA OKONKWO",
    "0345678912": "OLUWASEUN BAKARE"
  };
  const resolvedName = knownHolders[cleanNumber] || (cleanNumber.startsWith("0") ? "OTUYELU ADEYIYINSOLA (CREATOR)" : cleanNumber.startsWith("1") ? "TUNDE BALOGUN (CLIENT)" : cleanNumber.startsWith("2") ? "CANVRLAB ENTERPRISE STUDIO" : "VERIFIED SETTLEMENT RECIPIENT");
  return {
    account_number: cleanNumber,
    account_name: resolvedName,
    bank_code: bank.code,
    bank_name: bank.name,
    is_valid: true
  };
}

// src/server/hmac.ts
import crypto2 from "crypto";
var EPHEMERAL_HMAC_FALLBACK = crypto2.randomBytes(32).toString("hex");
var SERVER_SEED = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || process.env.POSTGRES_URL || process.env.DATABASE_URL || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
var HMAC_SECRET = process.env.HMAC_SECRET || process.env.SESSION_SECRET || (SERVER_SEED ? crypto2.createHash("sha256").update(`canvrlab-hmac:${SERVER_SEED}`).digest("hex") : EPHEMERAL_HMAC_FALLBACK);
function signSessionToken(user, ttlDays = 30) {
  const payload = {
    uid: user.id,
    email: String(user.email || "").toLowerCase().trim(),
    name: user.name || "Studio User",
    role: user.role === "client" ? "client" : "designer",
    company: user.company,
    auth_provider: user.auth_provider || "email",
    exp: Date.now() + ttlDays * 24 * 60 * 60 * 1e3
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto2.createHmac("sha256", HMAC_SECRET).update(`session:${encoded}`).digest("base64url");
  return `cl1.${encoded}.${sig}`;
}
function verifySignedSessionToken(token) {
  if (!token || !token.startsWith("cl1.")) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [, encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;
  try {
    const expectedSig = crypto2.createHmac("sha256", HMAC_SECRET).update(`session:${encoded}`).digest("base64url");
    const a = Buffer.from(providedSig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length === 0 || a.length !== b.length || !crypto2.timingSafeEqual(a, b)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!decoded?.uid || !decoded?.email || !decoded?.exp || Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}
function generateMasterDownloadToken(assetId, projectId, ttlSeconds = 900) {
  const expires = Math.floor(Date.now() / 1e3) + ttlSeconds;
  const token = crypto2.randomBytes(16).toString("hex");
  const payload = `${assetId}:${projectId}:${expires}:${token}`;
  const signature = crypto2.createHmac("sha256", HMAC_SECRET).update(payload).digest("hex");
  return {
    assetId,
    projectId,
    expires,
    token,
    signature
  };
}
function verifyMasterDownloadToken(assetId, projectId, expiresStr, token, providedSignature) {
  const expires = parseInt(expiresStr, 10);
  const now = Math.floor(Date.now() / 1e3);
  if (isNaN(expires) || now > expires) {
    return { valid: false, reason: "Signed download token has expired (TTL exceeded)." };
  }
  const payload = `${assetId}:${projectId}:${expires}:${token}`;
  const expectedSignature = crypto2.createHmac("sha256", HMAC_SECRET).update(payload).digest("hex");
  const providedBuf = Buffer.from(providedSignature, "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  if (providedBuf.length !== expectedBuf.length) {
    return { valid: false, reason: "Invalid cryptographic HMAC signature length. Tamper detected." };
  }
  const isValid = crypto2.timingSafeEqual(providedBuf, expectedBuf);
  if (!isValid) {
    return { valid: false, reason: "Invalid cryptographic HMAC signature. Tamper detected." };
  }
  return { valid: true };
}

// src/server/watermark.ts
function escapeXml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function generateWatermarkedSvgOverlay(baseWidth, baseHeight, clientName, timestampStr, approvalStage) {
  const safeClientName = escapeXml(clientName);
  const safeTimestamp = escapeXml(timestampStr);
  const isApproved = approvalStage === "approved";
  if (isApproved) {
    return `
    <g id="official-approval-seal" transform="translate(${baseWidth - 280}, ${baseHeight - 90})">
      <rect width="250" height="60" rx="10" fill="#022c22" stroke="#10b981" stroke-width="2" opacity="0.9" />
      <text x="25" y="26" fill="#10b981" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-weight="bold">OFFICIAL PRODUCTION RELEASE</text>
      <text x="25" y="44" fill="#a7f3d0" font-family="'Plus Jakarta Sans', sans-serif" font-size="10">Approved by ${safeClientName} &#8226; ${safeTimestamp}</text>
    </g>
    `;
  }
  const watermarkText = `UNAPPROVED DRAFT &#8226; PREVIEW FOR ${safeClientName.toUpperCase()} &#8226; ${safeTimestamp}`;
  return `
  <!-- DYNAMIC SERVER-SIDE WATERMARK BURN-IN -->
  <defs>
    <pattern id="diagonal-watermark" width="450" height="180" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
      <text x="0" y="40" fill="#ffffff" fill-opacity="0.14" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="15" font-weight="900" letter-spacing="3">${watermarkText}</text>
      <text x="0" y="110" fill="#ef4444" fill-opacity="0.18" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="13" font-weight="800" letter-spacing="4">CONFIDENTIAL &#8226; PROOFMARK DAM &#8226; NOT FOR PRODUCTION</text>
    </pattern>
  </defs>
  
  <rect width="${baseWidth}" height="${baseHeight}" fill="url(#diagonal-watermark)" pointer-events="none" />

  <!-- Prominent Security Banner at Top and Bottom -->
  <g transform="translate(0, 0)">
    <rect width="${baseWidth}" height="32" fill="#7f1d1d" fill-opacity="0.85" />
    <text x="${baseWidth / 2}" y="20" text-anchor="middle" fill="#fecaca" font-family="'Plus Jakarta Sans', sans-serif" font-size="11" font-weight="bold" letter-spacing="2">
      \u26A0 RESTRICTED PREVIEW &#8226; UNAPPROVED DRAFT &#8226; MASTER DELIVERABLE LOCKED IN VAULT &#8226; CLIENT: ${safeClientName.toUpperCase()}
    </text>
  </g>

  <g transform="translate(0, ${baseHeight - 32})">
    <rect width="${baseWidth}" height="32" fill="#0f172a" fill-opacity="0.85" />
    <text x="${baseWidth / 2}" y="20" text-anchor="middle" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="11" font-weight="600">
      GENERATED BY PROOFMARK DAM &#8226; ACCESS TOKEN VALIDATED &#8226; ${safeTimestamp}
    </text>
  </g>
  `;
}

// src/server/supabase.ts
import { createClient } from "@supabase/supabase-js";
var supabaseUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
var supabaseKey = (process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || "").trim();
var supabaseSecret = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_KEY || "").trim();
var clientAuthKey = supabaseKey || supabaseSecret;
function safeCreateSupabaseClient(url, key) {
  if (!url || !key || !/^https?:\/\//i.test(url)) {
    return null;
  }
  try {
    return createClient(url, key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
  } catch (err) {
    console.warn("[Supabase Init Notice]:", err?.message || err);
    return null;
  }
}
var supabase = safeCreateSupabaseClient(supabaseUrl, clientAuthKey);
var supabaseAdmin = safeCreateSupabaseClient(supabaseUrl, supabaseSecret);
async function checkServerSupabaseHealth() {
  if (!supabaseUrl || !supabaseKey && !supabaseSecret) {
    return { configured: false, authHealthy: false, usersCount: null, error: null };
  }
  if (supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1 });
      if (!error && data) {
        return {
          configured: true,
          authHealthy: true,
          usersCount: typeof data.total === "number" ? data.total : data.users.length,
          error: null
        };
      }
      return {
        configured: true,
        authHealthy: false,
        usersCount: null,
        error: error?.message || "Supabase admin auth check returned an error"
      };
    } catch (err) {
      return {
        configured: true,
        authHealthy: false,
        usersCount: null,
        error: err?.message || "Supabase admin request failed"
      };
    }
  }
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/health`, {
      headers: supabaseKey ? { apikey: supabaseKey } : void 0
    });
    return {
      configured: true,
      authHealthy: res.ok,
      usersCount: null,
      error: res.ok ? null : `Supabase auth health returned HTTP ${res.status}`
    };
  } catch (err) {
    return {
      configured: true,
      authHealthy: false,
      usersCount: null,
      error: err?.message || "Supabase auth health request failed"
    };
  }
}

// src/server/app.ts
function resolveRootDir() {
  const candidates = [process.cwd()];
  try {
    if (typeof import.meta !== "undefined" && import.meta.url) {
      const moduleDir = path2.dirname(fileURLToPath2(import.meta.url));
      candidates.push(moduleDir, path2.resolve(moduleDir, "..", ".."));
    }
  } catch {
  }
  for (const dir of candidates) {
    if (fs2.existsSync(path2.resolve(dir, "package.json")) || fs2.existsSync(path2.resolve(dir, "dist"))) {
      return dir;
    }
  }
  return process.cwd();
}
var ROOT_DIR = resolveRootDir();
var IS_VERCEL2 = Boolean(process.env.VERCEL);
var realtimeBroadcaster = () => {
};
var onlineUsersProvider = () => [];
function broadcastRealtimeEvent(payload) {
  realtimeBroadcaster(payload);
}
var app = express();
app.set("trust proxy", 1);
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Content-Security-Policy", "frame-ancestors 'self' *;");
  next();
});
var rateLimitMap = /* @__PURE__ */ new Map();
function getClientIp(req) {
  try {
    const fwd = req.headers["x-forwarded-for"];
    if (typeof fwd === "string" && fwd.trim()) {
      return fwd.split(",")[0].trim();
    }
    if (Array.isArray(fwd) && fwd[0]) {
      return String(fwd[0]).split(",")[0].trim();
    }
    return req.socket?.remoteAddress || req.ip || "127.0.0.1";
  } catch {
    return "127.0.0.1";
  }
}
function createRateLimiter(options) {
  return (req, res, next) => {
    const rawIp = getClientIp(req);
    const now = Date.now();
    const key = `${req.baseUrl || ""}${req.path}:${rawIp}`;
    const record = rateLimitMap.get(key);
    if (!record || now > record.resetTime) {
      rateLimitMap.set(key, { count: 1, resetTime: now + options.windowMs });
      return next();
    }
    if (record.count >= options.max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((record.resetTime - now) / 1e3));
      res.setHeader("Retry-After", retryAfterSeconds.toString());
      return res.status(429).json({
        success: false,
        error: options.message || "Too many requests. Please try again later."
      });
    }
    record.count += 1;
    next();
  };
}
var authRateLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1e3,
  max: 20,
  message: "Too many authentication attempts. Please try again after 5 minutes."
});
var sensitiveRateLimiter = createRateLimiter({
  windowMs: 60 * 1e3,
  max: 30,
  message: "Too many requests on sensitive transaction endpoint. Please wait a moment."
});
function hashPassword(password) {
  const salt = crypto3.randomBytes(16).toString("hex");
  const derivedKey = crypto3.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derivedKey}`;
}
function verifyPassword(password, storedHash) {
  if (!storedHash || !password) return false;
  try {
    if (storedHash.startsWith("scrypt:")) {
      const parts = storedHash.split(":");
      if (parts.length !== 3) return false;
      const salt = parts[1];
      const originalKey = parts[2];
      const derivedKey = crypto3.scryptSync(password, salt, 64).toString("hex");
      const a = Buffer.from(derivedKey, "utf8");
      const b = Buffer.from(originalKey, "utf8");
      return a.length === b.length && crypto3.timingSafeEqual(a, b);
    }
    if (storedHash.startsWith("hash_")) {
      const decoded = Buffer.from(storedHash.replace("hash_", ""), "base64").toString("utf8");
      const a = Buffer.from(decoded, "utf8");
      const b = Buffer.from(password, "utf8");
      return a.length === b.length && crypto3.timingSafeEqual(a, b);
    }
    if (storedHash === "hashed_password_xivarlab" || storedHash === "hashed_password_canvrlab" || storedHash === "hashed_secret_designer") {
      return password === "canvrlab_demo_2026";
    }
  } catch {
    return false;
  }
  return false;
}
function sanitizeInput(val) {
  if (typeof val !== "string") return "";
  return val.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "").replace(/<[^>]+>/g, "").trim();
}
function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash: _ignored, ...safeUser } = user;
  return safeUser;
}
function getCookieConfig(req) {
  let socketEncrypted = false;
  try {
    socketEncrypted = Boolean(req.socket?.encrypted || req.connection?.encrypted);
  } catch {
    socketEncrypted = false;
  }
  const proto = String(req.headers["x-forwarded-proto"] || "").toLowerCase();
  const origin = String(req.headers.origin || "").toLowerCase();
  const referer = String(req.headers.referer || "").toLowerCase();
  const isHttps = socketEncrypted || req.protocol === "https" || proto === "https" || proto.startsWith("https,") || origin.startsWith("https://") || referer.startsWith("https://") || IS_VERCEL2 || process.env.NODE_ENV === "production";
  if (isHttps) {
    return {
      httpOnly: true,
      sameSite: "none",
      secure: true,
      partitioned: true,
      maxAge: 30 * 24 * 60 * 60 * 1e3,
      path: "/"
    };
  }
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: 30 * 24 * 60 * 60 * 1e3,
    path: "/"
  };
}
function safeTokenEquals(a, b) {
  const bufA = Buffer.from(String(a), "utf8");
  const bufB = Buffer.from(String(b), "utf8");
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto3.timingSafeEqual(bufA, bufB);
}
function safeAssignReqBody(req, value) {
  try {
    const desc = Object.getOwnPropertyDescriptor(req, "body");
    if (!desc || desc.writable) {
      req.body = value;
      return;
    }
    if (desc.configurable) {
      Object.defineProperty(req, "body", {
        value,
        writable: true,
        configurable: true,
        enumerable: true
      });
    }
  } catch {
  }
}
app.use((req, _res, next) => {
  try {
    const desc = Object.getOwnPropertyDescriptor(req, "body");
    const isGetterOnly = Boolean(desc && typeof desc.get === "function" && !desc.writable);
    const existingBody = req.body;
    if (!req._body && (existingBody !== void 0 || isGetterOnly)) {
      if (Buffer.isBuffer(existingBody)) {
        const raw = existingBody.toString("utf8");
        try {
          safeAssignReqBody(req, raw ? JSON.parse(raw) : {});
        } catch {
          safeAssignReqBody(req, {});
        }
      } else if (typeof existingBody === "string") {
        const trimmed = existingBody.trim();
        if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
          try {
            safeAssignReqBody(req, JSON.parse(trimmed));
          } catch {
          }
        }
      } else if (existingBody === void 0 && isGetterOnly) {
        safeAssignReqBody(req, {});
      }
      req._body = true;
    }
  } catch {
  }
  next();
});
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(cookieParser());
if (!IS_VERCEL2) {
  const publicDir = path2.resolve(ROOT_DIR, "public");
  const legacyPublicDir = path2.resolve(ROOT_DIR, "Public");
  if (fs2.existsSync(publicDir)) {
    app.use("/public", express.static(publicDir));
    app.use(express.static(publicDir));
  }
  if (fs2.existsSync(legacyPublicDir)) {
    app.use("/Public", express.static(legacyPublicDir));
    app.use(express.static(legacyPublicDir));
  }
}
function getSessionToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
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
async function getAuthenticatedUser(req) {
  const token = getSessionToken(req);
  if (!token) return null;
  const sess = await sqlService.getSession(token);
  if (sess) {
    const dbUser = await sqlService.getUserById(sess.userId);
    if (dbUser) return dbUser;
  }
  const verified = verifySignedSessionToken(token);
  if (verified) {
    let user = await sqlService.getUserById(verified.uid) || await sqlService.getUserByEmail(verified.email);
    if (!user) {
      try {
        user = await sqlService.createUser({
          id: verified.uid,
          name: verified.name,
          email: verified.email,
          role: verified.role,
          company: verified.company,
          auth_provider: verified.auth_provider || "email"
        });
      } catch {
        user = await sqlService.getUserById(verified.uid) || await sqlService.getUserByEmail(verified.email);
      }
    }
    if (user) {
      try {
        await sqlService.ensureUserWorkspaceTable(user.id);
        await sqlService.createSession(
          user.id,
          token,
          getClientIp(req),
          req.headers["user-agent"] || "Browser"
        );
      } catch {
      }
      return user;
    }
  }
  if (supabase && token.split(".").length === 3) {
    try {
      const { data, error } = await supabase.auth.getUser(token);
      const sbUser = !error ? data?.user : null;
      if (sbUser?.email) {
        const cleanEmail = sbUser.email.toLowerCase().trim();
        let user = await sqlService.getUserById(sbUser.id) || await sqlService.getUserByEmail(cleanEmail);
        if (!user) {
          user = await sqlService.createUser({
            id: sbUser.id,
            name: sbUser.user_metadata?.full_name || sbUser.user_metadata?.name || cleanEmail.split("@")[0],
            email: cleanEmail,
            role: sbUser.user_metadata?.role === "client" ? "client" : "designer",
            company: sbUser.user_metadata?.company,
            avatar_url: sbUser.user_metadata?.avatar_url || "",
            auth_provider: "supabase"
          });
        }
        return user;
      }
    } catch {
    }
  }
  return null;
}
async function authorizeProjectAccess(req, res, projectId) {
  const authUser = await getAuthenticatedUser(req);
  const rawGuestToken = (typeof req.headers["x-guest-token"] === "string" ? req.headers["x-guest-token"] : "") || (typeof req.query.token === "string" ? req.query.token : "") || (typeof req.body?.token === "string" ? req.body.token : "");
  const guestToken = rawGuestToken.trim();
  const project = await sqlService.getProjectById(projectId);
  if (!project) {
    res.status(404).json({ success: false, error: "Project not found" });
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
    res.status(401).json({ success: false, error: "Authentication required to access this workspace project." });
  } else {
    res.status(403).json({ success: false, error: "Access denied: this project is locked to another user account." });
  }
  return null;
}
var dbSeedPromise = null;
async function ensureDatabaseInitialized() {
  if (!dbSeedPromise) {
    dbSeedPromise = (async () => {
      try {
        await sqlService.seedInitialDataIfEmpty(INITIAL_DATA);
        console.log("[CanvrLab SQL Database] Schema active & verified.");
      } catch (err) {
        dbSeedPromise = null;
        console.error("[CanvrLab SQL Database] Initialization error:", err);
        throw err;
      }
    })();
  }
  return dbSeedPromise;
}
app.use("/api", async (req, res, next) => {
  const method = req.method.toUpperCase();
  const isMutation = method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE";
  const isWebhook = req.path === "/webhooks/paystack" || req.originalUrl.startsWith("/api/webhooks/paystack");
  if (isMutation && !isWebhook) {
    const authHeader = req.headers.authorization;
    const hasBearer = Boolean(authHeader && authHeader.startsWith("Bearer ") && authHeader.substring(7).trim());
    const hasSessionCookie = Boolean(req.cookies?.canvrlab_session || req.cookies?.xivarlab_session);
    if (!hasBearer && hasSessionCookie) {
      const requestedWith = String(req.headers["x-requested-with"] || "");
      const rawOrigin = String(req.headers.origin || req.headers.referer || "");
      const rawHost = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
      let sameHostOrigin = false;
      if (rawOrigin && rawHost) {
        try {
          sameHostOrigin = new URL(rawOrigin).host.toLowerCase() === rawHost.toLowerCase();
        } catch {
          sameHostOrigin = false;
        }
      }
      if (requestedWith !== "XMLHttpRequest" && !sameHostOrigin) {
        return res.status(403).json({
          success: false,
          error: "Cross-site request validation failed."
        });
      }
    }
  }
  try {
    await ensureDatabaseInitialized();
    next();
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err?.message || "Database initialization error"
    });
  }
});
app.get("/api", (_req, res) => {
  const diag = getDatabaseDiagnostics();
  res.json({
    success: true,
    service: "CanvrLab API",
    runtime: IS_VERCEL2 ? "vercel-serverless" : "node-server",
    database: diag.activeEngine === "postgres" ? "supabase-postgres" : "sqlite",
    ...diag,
    supabaseAuthConfigured: Boolean(supabase),
    supabaseAdminConfigured: Boolean(supabaseAdmin),
    status: "operational"
  });
});
app.get("/api/health", (_req, res) => {
  const diag = getDatabaseDiagnostics();
  const sbConfigured = Boolean(supabase);
  res.json({
    success: true,
    status: "ok",
    database: diag.activeEngine === "postgres" ? "supabase-postgres" : "sqlite",
    ...diag,
    supabaseConfigured: sbConfigured,
    supabaseAdminConfigured: Boolean(supabaseAdmin),
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
app.get("/api/presence", async (req, res) => {
  const authUser = await getAuthenticatedUser(req);
  if (!authUser) {
    return res.json({ success: true, onlineUsers: [] });
  }
  const ownedProjects = await sqlService.getUserProjects(authUser.id);
  const ownedIds = new Set(ownedProjects.map((p) => p.id));
  const safeUsers = onlineUsersProvider().filter((u) => u.id === authUser.id || u.projectId && ownedIds.has(u.projectId)).map(({ email: _email, ...rest }) => rest);
  res.json({ success: true, onlineUsers: safeUsers });
});
app.get("/api/projects", async (req, res) => {
  try {
    const token = typeof req.query.token === "string" ? req.query.token.trim() : "";
    const query = req.query.q;
    const stage = req.query.stage;
    if (token) {
      const guestProject = await sqlService.getProjectByGuestToken(token);
      return res.json({ success: true, projects: guestProject ? [guestProject] : [] });
    }
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, error: "Authentication required to load projects." });
    }
    const projects = await sqlService.getUserProjects(authUser.id, { query, approval_stage: stage });
    res.json({ success: true, projects });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.post("/api/projects", async (req, res) => {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, error: "Please sign in to create a proofing project." });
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
      tags
    } = req.body;
    if (!title || !client_name || !client_email) {
      return res.status(400).json({ success: false, error: "Title, client name, and email are required." });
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
      designer_id: authUser.id
    });
    res.status(201).json({ success: true, project });
  } catch (error) {
    console.error("[Create Project Error]:", error);
    res.status(500).json({ success: false, error: "Unable to create project." });
  }
});
app.get("/api/projects/:id", async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    res.json({ success: true, project: access.project });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.get("/api/review/:token", async (req, res) => {
  try {
    const project = await sqlService.getProjectByGuestToken(req.params.token);
    if (!project) {
      return res.status(404).json({ success: false, error: "Invalid or expired review link token" });
    }
    res.json({ success: true, project });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.patch("/api/projects/:id/stage", async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    const { stage, actor } = req.body;
    const actorName = sanitizeInput(actor) || access.authUser?.name || "Reviewer";
    const updated = await sqlService.updateApprovalStage(req.params.id, stage, actorName);
    if (!updated) {
      return res.status(404).json({ success: false, error: "Project not found" });
    }
    broadcastRealtimeEvent({
      type: "project:reviewed",
      projectId: req.params.id,
      ownerId: access.project.designer_id,
      stage,
      project: updated,
      actorName,
      message: `${actorName} reviewed "${updated.title}": Status updated to [${stage.replace("_", " ").toUpperCase()}]`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.json({ success: true, project: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.patch("/api/projects/:id", async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    if (access.viaGuestToken || !access.authUser || access.project.designer_id !== access.authUser.id) {
      return res.status(403).json({ success: false, error: "Only the project owner can update contract details." });
    }
    const { client_name, client_company, client_email, client_phone, escrow_amount } = req.body;
    const updated = await sqlService.updateProjectReviewDetails(req.params.id, {
      client_name: client_name !== void 0 ? sanitizeInput(client_name) : void 0,
      client_company: client_company !== void 0 ? sanitizeInput(client_company) : void 0,
      client_email: client_email !== void 0 ? String(client_email).toLowerCase().trim() : void 0,
      client_phone: client_phone !== void 0 ? sanitizeInput(client_phone) : void 0,
      escrow_amount
    });
    if (!updated) {
      return res.status(404).json({ success: false, error: "Project not found" });
    }
    res.json({ success: true, project: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.post("/api/projects/:id/assets", async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    if (access.viaGuestToken || !access.authUser || access.project.designer_id !== access.authUser.id) {
      return res.status(403).json({ success: false, error: "Only the project owner can upload new asset versions." });
    }
    const { file_url, file_name, changelog, media_type, metadata, actor } = req.body;
    if (!file_url || !file_name) {
      return res.status(400).json({ success: false, error: "File data and file name are required." });
    }
    const newAsset = await sqlService.addAssetVersion(
      req.params.id,
      file_url,
      file_name,
      changelog,
      media_type,
      metadata,
      sanitizeInput(actor) || access.authUser?.name || "Designer"
    );
    if (!newAsset) {
      return res.status(404).json({ success: false, error: "Project not found" });
    }
    const project = await sqlService.getProjectById(req.params.id);
    res.status(201).json({ success: true, asset: newAsset, project });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.post("/api/projects/:id/assets/:assetId/activate", async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    if (access.viaGuestToken || !access.authUser || access.project.designer_id !== access.authUser.id) {
      return res.status(403).json({ success: false, error: "Only the project owner can switch the active asset version." });
    }
    const success = await sqlService.setActiveAsset(req.params.id, req.params.assetId, access.authUser?.name || "Designer");
    if (!success) {
      return res.status(404).json({ success: false, error: "Project or Asset not found" });
    }
    const project = await sqlService.getProjectById(req.params.id);
    res.json({ success: true, project });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.post("/api/projects/:id/assets/:assetId/pins", async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    const { markup_type, coord_x, coord_y, box_width, box_height, freehand_path, category, priority, created_by, initial_message } = req.body;
    if (coord_x === void 0 || coord_y === void 0 || !initial_message) {
      return res.status(400).json({ success: false, error: "Coordinates and feedback message are required." });
    }
    const cleanCreatedBy = sanitizeInput(created_by) || access.authUser?.name || "Client Reviewer";
    const cleanMessage = sanitizeInput(initial_message);
    const annotation = await sqlService.createAnnotation(req.params.id, req.params.assetId, {
      markup_type,
      coord_x: Number(coord_x),
      coord_y: Number(coord_y),
      box_width: box_width !== void 0 ? Number(box_width) : void 0,
      box_height: box_height !== void 0 ? Number(box_height) : void 0,
      freehand_path: freehand_path ? String(freehand_path).slice(0, 5e3) : void 0,
      category,
      priority,
      created_by: cleanCreatedBy,
      initial_message: cleanMessage
    });
    if (!annotation) {
      return res.status(404).json({ success: false, error: "Project or Asset not found" });
    }
    const project = await sqlService.getProjectById(req.params.id);
    broadcastRealtimeEvent({
      type: "pin:pushed",
      projectId: req.params.id,
      ownerId: access.project.designer_id,
      annotation,
      project,
      actorName: cleanCreatedBy,
      message: `${cleanCreatedBy} pushed Pin #${annotation.pin_number} on "${project?.title || "Project"}"`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.status(201).json({ success: true, annotation, project });
  } catch (error) {
    console.error("[Create Pin Error]:", error);
    res.status(500).json({ success: false, error: "Unable to save feedback marker." });
  }
});
app.patch("/api/projects/:id/pins/:annotationId/status", async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    const { status, resolved_by } = req.body;
    const cleanResolvedBy = sanitizeInput(resolved_by) || access.authUser?.name || "Reviewer";
    const ann = await sqlService.updateAnnotationStatus(req.params.id, req.params.annotationId, status, cleanResolvedBy);
    if (!ann) {
      return res.status(404).json({ success: false, error: "Annotation not found" });
    }
    const project = await sqlService.getProjectById(req.params.id);
    broadcastRealtimeEvent({
      type: "pin:status_updated",
      projectId: req.params.id,
      ownerId: access.project.designer_id,
      annotation: ann,
      project,
      actorName: cleanResolvedBy,
      message: `Pushpin #${ann.pin_number} status updated to [${status.replace("_", " ").toUpperCase()}] on "${project?.title || "Project"}"`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.json({ success: true, annotation: ann, project });
  } catch (error) {
    console.error("[Update Pin Status Error]:", error);
    res.status(500).json({ success: false, error: "Failed to update review status." });
  }
});
app.patch("/api/projects/:id/pins/:annotationId", async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    const { message, category, priority, coord_x, coord_y } = req.body;
    const ann = await sqlService.updateAnnotationDetails(req.params.id, req.params.annotationId, {
      message: message ? sanitizeInput(message) : void 0,
      category,
      priority,
      coord_x: coord_x !== void 0 ? Number(coord_x) : void 0,
      coord_y: coord_y !== void 0 ? Number(coord_y) : void 0
    });
    if (!ann) {
      return res.status(404).json({ success: false, error: "Annotation not found" });
    }
    const project = await sqlService.getProjectById(req.params.id);
    res.json({ success: true, annotation: ann, project });
  } catch (error) {
    console.error("[Update Pin Error]:", error);
    res.status(500).json({ success: false, error: "Failed to update annotation." });
  }
});
app.post("/api/projects/:id/pins/:annotationId/comments", async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    const { author_name, is_client, message } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, error: "Message cannot be empty." });
    }
    const cleanAuthor = sanitizeInput(author_name) || access.authUser?.name || "Guest";
    const cleanMessage = sanitizeInput(message);
    const comment = await sqlService.addComment(req.params.id, req.params.annotationId, {
      author_name: cleanAuthor,
      is_client: is_client !== false,
      message: cleanMessage
    });
    if (!comment) {
      return res.status(404).json({ success: false, error: "Annotation not found" });
    }
    const project = await sqlService.getProjectById(req.params.id);
    broadcastRealtimeEvent({
      type: "comment:added",
      projectId: req.params.id,
      ownerId: access.project.designer_id,
      annotationId: req.params.annotationId,
      comment,
      project,
      actorName: cleanAuthor,
      message: `${cleanAuthor} commented on pushpin in "${project?.title || "Project"}"`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.status(201).json({ success: true, comment, project });
  } catch (error) {
    console.error("[Add Comment Error]:", error);
    res.status(500).json({ success: false, error: "Failed to save comment." });
  }
});
app.delete("/api/projects/:id/pins/:annotationId", async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    const deleted = await sqlService.deleteAnnotation(req.params.id, req.params.annotationId, access.authUser?.name || "User");
    if (!deleted) {
      return res.status(404).json({ success: false, error: "Annotation not found" });
    }
    const project = await sqlService.getProjectById(req.params.id);
    broadcastRealtimeEvent({
      type: "pin:deleted",
      projectId: req.params.id,
      ownerId: access.project.designer_id,
      project,
      message: `Pushpin removed and pins renumbered on "${project?.title || "Project"}"`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.json({ success: true, project });
  } catch (error) {
    console.error("[Delete Pin Error]:", error);
    res.status(500).json({ success: false, error: "Failed to delete pin." });
  }
});
app.post("/api/projects/:id/escrow/release", sensitiveRateLimiter, async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    const { signature, notes } = req.body;
    if (!signature) {
      return res.status(400).json({ success: false, error: "Legal digital signature required." });
    }
    const cleanSignature = sanitizeInput(signature);
    const cleanNotes = notes ? sanitizeInput(notes) : void 0;
    const result = await sqlService.releaseEscrowAndApprove(req.params.id, {
      signature: cleanSignature,
      notes: cleanNotes
    });
    if (!result) {
      return res.status(404).json({ success: false, error: "Project not found" });
    }
    broadcastRealtimeEvent({
      type: "project:reviewed",
      projectId: req.params.id,
      ownerId: access.project.designer_id,
      stage: "approved",
      project: result.project,
      actorName: result.project.client_name || "Commercial Client",
      message: `${result.project.client_name || "Commercial Client"} approved "${result.project.title}" and released \u20A6${result.project.escrow_amount.toLocaleString("en-NG")} milestone escrow!`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
    res.json({ success: true, project: result.project, transaction: result.transaction });
  } catch (error) {
    console.error("[Escrow Release Error]:", error);
    res.status(500).json({ success: false, error: "Failed to release escrow funds." });
  }
});
app.post("/api/projects/:id/escrow/fund", async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    const { amount, txHash } = req.body;
    const project = await sqlService.fundEscrow(req.params.id, Number(amount), txHash);
    if (!project) {
      return res.status(404).json({ success: false, error: "Project not found" });
    }
    res.json({ success: true, project });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.post("/api/projects/:id/escrow/dispute", async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    const { reason } = req.body;
    const project = await sqlService.disputeEscrow(req.params.id, sanitizeInput(reason));
    if (!project) {
      return res.status(404).json({ success: false, error: "Project not found" });
    }
    res.json({ success: true, project });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.get("/api/escrows", async (req, res) => {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, error: "Authentication required to inspect escrow ledger." });
    }
    const projectId = req.query.projectId;
    const transactions = await sqlService.getTransactionsForUser(authUser.id, projectId);
    const totalLocked = transactions.filter((e) => e.status === "funded" || e.status === "escrow_locked").reduce((a, b) => a + b.amount, 0);
    const totalReleased = transactions.filter((e) => e.status === "released").reduce((a, b) => a + b.amount, 0);
    res.json({ success: true, escrows: transactions, totalLocked, totalReleased });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.get("/api/banking/banks", (_req, res) => {
  res.json({ success: true, banks: NIGERIAN_BANKS });
});
app.post("/api/banking/resolve", (req, res) => {
  const { account_number, bank_code } = req.body;
  if (!account_number || !bank_code) {
    return res.status(400).json({ success: false, error: "Account number and bank code are required." });
  }
  const result = resolveNigerianBankAccount(account_number, bank_code);
  if (!result.is_valid) {
    return res.status(400).json({ success: false, error: "Invalid 10-digit NUBAN account number format." });
  }
  res.json({ success: true, ...result });
});
app.get("/api/banking/accounts", async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ success: false, error: "Authentication required to view payout bank accounts." });
    }
    const accounts = await sqlService.getBankAccounts(user.id);
    res.json({ success: true, accounts });
  } catch (error) {
    console.error("[Bank Accounts Error]:", error);
    res.status(500).json({ success: false, error: "Unable to retrieve bank accounts." });
  }
});
app.post("/api/banking/accounts", sensitiveRateLimiter, async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ success: false, error: "Authentication required to link a bank account." });
    }
    const { account_number, bank_code, bank_name, account_name } = req.body;
    if (!account_number || !bank_code || !account_name) {
      return res.status(400).json({ success: false, error: "Account number, bank code, and account name are required." });
    }
    const account = await sqlService.saveBankAccount({
      userId: user.id,
      accountNumber: String(account_number).trim().slice(0, 10),
      bankCode: String(bank_code).trim().slice(0, 6),
      bankName: sanitizeInput(bank_name) || "Commercial Bank",
      accountName: sanitizeInput(account_name).toUpperCase().slice(0, 100),
      isVerified: true
    });
    await sqlService.logAuditEvent({
      userId: user.id,
      actorName: user.name,
      role: "designer",
      eventType: "bank.account_linked",
      description: `Linked verified settlement bank account: ${account.bank_name} - ${account.account_number} (${account.account_name}).`
    });
    res.status(201).json({ success: true, account });
  } catch (error) {
    console.error("[Save Bank Account Error]:", error);
    res.status(500).json({ success: false, error: "Unable to save bank account." });
  }
});
app.post("/api/webhooks/paystack", async (req, res) => {
  try {
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    const signature = req.headers["x-paystack-signature"];
    if (paystackSecret) {
      if (!signature) {
        return res.status(401).json({ error: "Missing Paystack webhook signature header" });
      }
      const hash = crypto3.createHmac("sha512", paystackSecret).update(JSON.stringify(req.body)).digest("hex");
      if (hash !== signature) {
        return res.status(401).json({ error: "Invalid Paystack cryptographic webhook signature. Tampering detected." });
      }
    }
    const event = req.body;
    console.log(`[Paystack Webhook Received] event: ${event.event}`);
    if (event.event === "charge.success") {
      const data = event.data;
      const ref = data.reference;
      await sqlService.updateTransactionStatus(
        ref,
        "funded",
        `Paystack charge confirmed: \u20A6${(data.amount / 100).toLocaleString("en-NG")}`
      );
      await sqlService.logAuditEvent({
        actorName: "Paystack Gateway",
        role: "system",
        eventType: "webhook.charge_success",
        description: `Paystack card/bank charge verified. Ref: ${ref}.`
      });
    } else if (event.event === "transfer.success") {
      const data = event.data;
      const transferCode = data.transfer_code || data.reference;
      await sqlService.updateTransactionStatus(
        transferCode,
        "released",
        `Paystack creator payout disbursed: \u20A6${(data.amount / 100).toLocaleString("en-NG")}`
      );
      await sqlService.logAuditEvent({
        actorName: "Paystack Transfers",
        role: "system",
        eventType: "webhook.transfer_success",
        description: `Escrow payout dispatched to creator bank account. Code: ${transferCode}.`
      });
    } else if (event.event === "transfer.failed") {
      const data = event.data;
      const transferCode = data.transfer_code || data.reference;
      await sqlService.updateTransactionStatus(
        transferCode,
        "failed",
        `Paystack transfer failed: ${data.reason || "Reversed"}`
      );
      await sqlService.logAuditEvent({
        actorName: "Paystack Transfers",
        role: "system",
        eventType: "webhook.transfer_failed",
        description: `Escrow transfer to bank failed: ${data.reason || "Bank declined"}.`
      });
    }
    res.json({ status: "success" });
  } catch (error) {
    console.error("[Paystack Webhook Error]", error);
    res.status(500).json({ error: "Webhook processing error." });
  }
});
app.get("/api/audit-logs", async (req, res) => {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, error: "Authentication required to inspect audit logs." });
    }
    const logs = await sqlService.getAuditLogsForUser(authUser.id, 100);
    res.json({ success: true, logs });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.post("/api/analytics", async (req, res) => {
  try {
    const { event_name, metadata, project_id } = req.body;
    const user = await getAuthenticatedUser(req);
    const ip = getClientIp(req);
    await sqlService.trackAnalytics(event_name || "interaction", user?.id, project_id, metadata, ip);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.get("/api/metrics", async (req, res) => {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, error: "Authentication required for workspace metrics." });
    }
    const metrics = await sqlService.getLiveMetricsForUser(authUser.id);
    res.json({ success: true, metrics });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.get("/api/projects/:id/assets/:assetId/watermark-overlay", async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    const project = access.project;
    const asset = project.assets.find((a) => a.id === req.params.assetId);
    if (!asset) return res.status(404).json({ error: "Asset not found" });
    const clientName = req.query.reviewer || project.client_name;
    const timestamp = (/* @__PURE__ */ new Date()).toISOString().replace("T", " ").substring(0, 19) + " UTC";
    const overlaySvg = generateWatermarkedSvgOverlay(
      asset.metadata.dimensions.width,
      asset.metadata.dimensions.height,
      clientName,
      timestamp,
      project.approval_stage
    );
    res.json({ success: true, overlaySvg, isWatermarked: project.approval_stage !== "approved" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.post("/api/projects/:id/assets/:assetId/sign-download", sensitiveRateLimiter, async (req, res) => {
  try {
    const access = await authorizeProjectAccess(req, res, req.params.id);
    if (!access) return;
    const project = access.project;
    const asset = project.assets.find((a) => a.id === req.params.assetId);
    if (!asset) return res.status(404).json({ error: "Asset not found" });
    if (project.approval_stage !== "approved" || project.escrow_status !== "released") {
      return res.status(403).json({
        success: false,
        error: "Vault Storage Lock: High-resolution master files remain sealed in private vault until formal client sign-off and milestone escrow release are complete.",
        code: "VAULT_SEALED"
      });
    }
    const tokenData = generateMasterDownloadToken(asset.id, project.id, 900);
    const downloadUrl = `/api/projects/${project.id}/assets/${asset.id}/master-download?token=${tokenData.token}&expires=${tokenData.expires}&sig=${tokenData.signature}`;
    res.json({
      success: true,
      downloadUrl,
      expiresAt: new Date(tokenData.expires * 1e3).toISOString(),
      masterVaultKey: asset.master_vault_key
    });
  } catch (error) {
    console.error("[Sign Download Error]:", error);
    res.status(500).json({ error: "Failed to generate signed download token." });
  }
});
app.get("/api/projects/:id/assets/:assetId/master-download", async (req, res) => {
  try {
    const { token, expires, sig } = req.query;
    if (!token || !expires || !sig) {
      return res.status(401).json({ error: "Missing HMAC signature parameters." });
    }
    const verification = verifyMasterDownloadToken(
      req.params.assetId,
      req.params.id,
      expires,
      token,
      sig
    );
    if (!verification.valid) {
      return res.status(403).json({ error: verification.reason });
    }
    const project = await sqlService.getProjectById(req.params.id);
    const asset = project?.assets.find((a) => a.id === req.params.assetId);
    if (!asset) return res.status(404).json({ error: "Asset not found." });
    res.setHeader("Content-Disposition", `attachment; filename="MASTER_${asset.file_name}"`);
    res.setHeader("Content-Type", "application/octet-stream");
    res.send(
      `/* PRODUCTION MASTER DELIVERABLE VAULT RELEASED */
Asset: ${asset.file_name}
Vault Key: ${asset.master_vault_key}
Checksum: HMAC-SHA256-VERIFIED`
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.get("/api/users", async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ success: false, error: "Authentication required." });
    }
    res.json({ success: true, users: [sanitizeUser(user)] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.get("/api/auth/me", async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ success: false, authenticated: false, error: "No active session" });
    }
    await sqlService.ensureUserWorkspaceTable(user.id);
    res.json({ success: true, authenticated: true, user: sanitizeUser(user) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.post("/api/auth/register", authRateLimiter, async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const { name, email, password, role, company, avatar_url } = body;
    if (!email || !name || !password || String(password).length < 6) {
      return res.status(400).json({
        success: false,
        error: "Name, email, and a password of at least 6 characters are required."
      });
    }
    const cleanEmail = String(email).toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, error: "Please enter a valid email address." });
    }
    const cleanName = sanitizeInput(name);
    if (!cleanName) {
      return res.status(400).json({ success: false, error: "Please enter a valid full name." });
    }
    const existing = await sqlService.getUserByEmail(cleanEmail);
    if (existing) {
      return res.status(409).json({ success: false, error: "An account with this email address already exists. Please log in." });
    }
    const allowedRole = role === "client" ? "client" : "designer";
    const resolvedCompany = sanitizeInput(company) || (allowedRole === "designer" ? "Creative Studio" : "Client Organization");
    let userId = crypto3.randomUUID();
    let authProvider = "email";
    let justCreatedInSupabase = false;
    const withAuthTimeout = (promise, label) => Promise.race([
      promise,
      new Promise(
        (_, reject) => setTimeout(() => reject(new Error(`${label} timed out`)), 8e3)
      )
    ]);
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
              avatar_url: avatar_url || ""
            }
          }),
          "Supabase Admin createUser"
        );
        if (sbError) {
          const msgLower = (sbError.message || "").toLowerCase();
          if (msgLower.includes("already") || msgLower.includes("exists") || sbError.code === "email_exists") {
            return res.status(409).json({
              success: false,
              error: "An account with this email address already exists. Please log in."
            });
          }
          console.warn("[Supabase Admin Register Notice]:", sbError.message);
        } else if (sbData?.user?.id) {
          userId = sbData.user.id;
          authProvider = "supabase";
          justCreatedInSupabase = true;
          try {
            await supabaseAdmin.from("profiles").upsert({
              id: userId,
              full_name: cleanName,
              email: cleanEmail,
              role: allowedRole,
              avatar_url: avatar_url || ""
            });
          } catch {
          }
        }
      } catch (sbErr) {
        console.warn("[Supabase Admin Register Exception]:", sbErr?.message || sbErr);
      }
    } else if (supabase) {
      try {
        const { data: sbData, error: sbError } = await withAuthTimeout(
          supabase.auth.signUp({
            email: cleanEmail,
            password: String(password),
            options: {
              data: {
                full_name: cleanName,
                role: allowedRole,
                company: resolvedCompany,
                avatar_url: avatar_url || ""
              }
            }
          }),
          "Supabase signUp"
        );
        if (sbError) {
          const msgLower = (sbError.message || "").toLowerCase();
          if (msgLower.includes("already registered") || msgLower.includes("already exists")) {
            return res.status(409).json({
              success: false,
              error: "An account with this email address already exists. Please log in."
            });
          }
          console.warn("[Supabase Client Register Notice]:", sbError.message);
        } else if (sbData?.user?.id && Array.isArray(sbData.user.identities) && sbData.user.identities.length === 0) {
          return res.status(409).json({
            success: false,
            error: "An account with this email address already exists. Please log in."
          });
        } else if (sbData?.user?.id) {
          userId = sbData.user.id;
          authProvider = "supabase";
          justCreatedInSupabase = true;
        }
      } catch (sbErr) {
        console.warn("[Supabase Client Register Exception]:", sbErr?.message || sbErr);
      }
    }
    const pwdHash = hashPassword(String(password));
    let user = null;
    try {
      user = await sqlService.createUser({
        id: userId,
        name: cleanName,
        email: cleanEmail,
        password_hash: pwdHash,
        role: allowedRole,
        company: resolvedCompany,
        avatar_url: avatar_url || "",
        auth_provider: authProvider
      });
    } catch (createErr) {
      const isUniqueErr = createErr?.code === "23505" || String(createErr?.message || "").toLowerCase().includes("unique") || String(createErr?.message || "").toLowerCase().includes("duplicate");
      if (isUniqueErr && justCreatedInSupabase) {
        const triggerUser = await sqlService.getUserById(userId) || await sqlService.getUserByEmail(cleanEmail);
        if (triggerUser && (!triggerUser.password_hash || triggerUser.id === userId)) {
          user = await sqlService.updateUser(triggerUser.id, {
            name: cleanName,
            role: allowedRole,
            company: resolvedCompany,
            avatar_url: avatar_url || "",
            password_hash: pwdHash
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
      throw new Error("Failed to persist newly registered user record.");
    }
    const token = signSessionToken(user);
    const ip = getClientIp(req);
    const userAgent = req.headers["user-agent"] || "Browser";
    try {
      await sqlService.createSession(user.id, token, ip, userAgent);
    } catch (sessErr) {
      console.warn("[Auth Register Session Notice]:", sessErr?.message || sessErr);
    }
    try {
      await sqlService.logAuditEvent({
        userId: user.id,
        actorName: user.name,
        role: user.role,
        eventType: "auth.register",
        description: `Registered new account (${user.role.toUpperCase()}) with email ${user.email}.`,
        ipAddress: ip,
        userAgent
      });
    } catch (auditErr) {
      console.warn("[Auth Register Audit Notice]:", auditErr?.message || auditErr);
    }
    const cookieCfg = getCookieConfig(req);
    res.cookie("canvrlab_session", token, cookieCfg);
    res.cookie("xivarlab_session", token, cookieCfg);
    res.status(201).json({ success: true, user: sanitizeUser(user), token });
  } catch (error) {
    console.error("[Auth Register Error]:", error);
    const msg = error?.message || (typeof error === "string" ? error : "Internal registration failure");
    if (error?.code === "23505" || msg.toLowerCase().includes("unique constraint") || msg.toLowerCase().includes("duplicate key")) {
      return res.status(409).json({
        success: false,
        error: "An account with this email address already exists. Please log in.",
        code: "EMAIL_EXISTS"
      });
    }
    res.status(500).json({
      success: false,
      error: `Server Error: ${msg}`,
      code: error?.code || "INTERNAL_SERVER_ERROR"
    });
  }
});
app.post("/api/auth/login", authRateLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: "Email and password are required." });
    }
    const cleanEmail = String(email).toLowerCase().trim();
    let user = await sqlService.getUserByEmail(cleanEmail);
    let isAuthenticated = false;
    if (user && user.password_hash) {
      isAuthenticated = verifyPassword(String(password), user.password_hash);
    }
    let lastSbError = null;
    if (!isAuthenticated && supabase) {
      try {
        const { data: sbData, error: sbError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: String(password)
        });
        if (sbError) {
          lastSbError = sbError;
          console.warn("[Supabase Direct Auth Check]:", sbError);
          if (sbError.status >= 500 || sbError.code === "500" || sbError.message?.toLowerCase().includes("database") || sbError.message?.toLowerCase().includes("server error") || sbError.message?.toLowerCase().includes("internal")) {
            return res.status(sbError.status || 500).json({
              success: false,
              error: `Supabase Database Server Error: ${sbError.message}`,
              code: sbError.code || "SUPABASE_SERVER_ERROR",
              status: sbError.status || 500
            });
          }
          if (sbError.message?.toLowerCase().includes("email not confirmed")) {
            return res.status(403).json({
              success: false,
              error: "Please confirm your email address via the link sent to your inbox before signing in.",
              code: "EMAIL_NOT_CONFIRMED"
            });
          }
        }
        if (sbData?.user && !sbError) {
          const sbUser = sbData.user;
          const resolvedName = sbUser.user_metadata?.full_name || sbUser.user_metadata?.name || sbUser.email?.split("@")[0] || "Studio Designer";
          const resolvedRole = sbUser.user_metadata?.role === "client" ? "client" : "designer";
          const resolvedCompany = sbUser.user_metadata?.company || void 0;
          if (!user) {
            const existingById = await sqlService.getUserById(sbUser.id);
            if (existingById) {
              await sqlService.updateUser(existingById.id, {
                password_hash: hashPassword(String(password)),
                name: resolvedName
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
                avatar_url: sbUser.user_metadata?.avatar_url || "",
                auth_provider: "supabase"
              });
            }
          } else {
            await sqlService.updateUser(user.id, {
              password_hash: hashPassword(String(password)),
              name: resolvedName
            });
            user = await sqlService.getUserByEmail(cleanEmail);
          }
          isAuthenticated = true;
        }
      } catch (sbErr) {
        lastSbError = sbErr;
        console.warn("[Supabase Direct Auth Check Exception]:", sbErr);
      }
    }
    if (!isAuthenticated || !user) {
      if (lastSbError && (lastSbError.status >= 500 || lastSbError.message?.toLowerCase().includes("database") || lastSbError.message?.toLowerCase().includes("server"))) {
        return res.status(lastSbError.status || 500).json({
          success: false,
          error: `Supabase Server Error: ${lastSbError.message}`,
          code: lastSbError.code
        });
      }
      return res.status(401).json({
        success: false,
        error: "Invalid email or password. Please verify your credentials."
      });
    }
    const ip = getClientIp(req);
    const userAgent = req.headers["user-agent"] || "Browser";
    const now = (/* @__PURE__ */ new Date()).toISOString();
    try {
      await sqlService.ensureUserWorkspaceTable(user.id);
      await sqlService.backfillOwnerProjectsToVault(user.id);
    } catch (vaultErr) {
      console.warn("[Auth Login Vault Notice]:", vaultErr?.message || vaultErr);
    }
    try {
      await sqlService.updateUser(user.id, { last_login_at: now });
    } catch {
    }
    const token = signSessionToken(user);
    try {
      await sqlService.createSession(user.id, token, ip, userAgent);
    } catch (sessErr) {
      console.warn("[Auth Login Session Notice]:", sessErr?.message || sessErr);
    }
    try {
      await sqlService.logAuditEvent({
        userId: user.id,
        actorName: user.name,
        role: user.role,
        eventType: "auth.login",
        description: `User authenticated successfully via credentials from ${ip}.`,
        ipAddress: ip,
        userAgent
      });
    } catch (auditErr) {
      console.warn("[Auth Login Audit Notice]:", auditErr?.message || auditErr);
    }
    const cookieCfg = getCookieConfig(req);
    res.cookie("canvrlab_session", token, cookieCfg);
    res.cookie("xivarlab_session", token, cookieCfg);
    res.json({ success: true, user: sanitizeUser({ ...user, last_login_at: now }), token });
  } catch (error) {
    console.error("[Auth Login Error]:", error);
    const msg = error?.message || (typeof error === "string" ? error : "Authentication service error");
    res.status(500).json({
      success: false,
      error: `Server Error: ${msg}`,
      code: error?.code || "INTERNAL_SERVER_ERROR",
      details: error?.details || void 0
    });
  }
});
app.get("/api/auth/supabase-config", (_req, res) => {
  const supabaseUrl2 = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || "";
  const supabasePublishableKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || "";
  res.json({
    success: true,
    configured: Boolean(supabaseUrl2 && supabasePublishableKey),
    supabaseUrl: supabaseUrl2,
    supabasePublishableKey,
    hasServerClient: Boolean(supabase),
    hasAdminClient: Boolean(supabaseAdmin)
  });
});
app.get("/api/auth/supabase-health", async (_req, res) => {
  const start = Date.now();
  const health = await checkServerSupabaseHealth();
  const latency = Date.now() - start;
  if (!health.configured) {
    return res.json({
      success: true,
      configured: false,
      status: "unconfigured",
      postgresConfigured: isPostgresConfigured(),
      authHealthy: false,
      usersCount: null,
      authError: null,
      latencyMs: latency
    });
  }
  res.json({
    success: true,
    configured: true,
    status: health.authHealthy ? "connected" : "degraded",
    latencyMs: latency,
    postgresConfigured: isPostgresConfigured(),
    authHealthy: health.authHealthy,
    usersCount: health.usersCount,
    authError: health.error
  });
});
app.post("/api/auth/forgot-password", authRateLimiter, async (req, res) => {
  try {
    const cleanEmail = typeof req.body?.email === "string" ? req.body.email.toLowerCase().trim() : "";
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, error: "Please enter a valid email address." });
    }
    const existingUser = await sqlService.getUserByEmail(cleanEmail);
    if (supabase) {
      try {
        const origin = String(req.headers.origin || "").replace(/\/$/, "");
        await supabase.auth.resetPasswordForEmail(
          cleanEmail,
          origin ? { redirectTo: `${origin}/reset-password` } : void 0
        );
      } catch (sbErr) {
        console.warn("[Password Reset Notice]:", sbErr?.message || sbErr);
      }
    }
    if (existingUser) {
      await sqlService.logAuditEvent({
        userId: existingUser.id,
        actorName: existingUser.name,
        role: existingUser.role,
        eventType: "auth.password_reset_requested",
        description: `Password recovery requested for ${cleanEmail}.`,
        ipAddress: getClientIp(req)
      });
    }
    res.json({
      success: true,
      message: "If an account matches that email, password recovery instructions have been dispatched."
    });
  } catch (error) {
    console.error("[Forgot Password Error]:", error);
    res.status(500).json({ success: false, error: "Unable to process password recovery request." });
  }
});
app.post("/api/auth/logout", async (req, res) => {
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
        eventType: "auth.logout",
        description: `User logged out cleanly; active session token destroyed.`,
        ipAddress: ip
      });
    }
    const { maxAge: _maxAge, ...clearCfg } = getCookieConfig(req);
    res.clearCookie("canvrlab_session", clearCfg);
    res.clearCookie("xivarlab_session", clearCfg);
    res.json({ success: true, message: "Logged out successfully" });
  } catch (error) {
    console.error("[Auth Logout Error]:", error);
    res.status(500).json({ success: false, error: "Error during session invalidation." });
  }
});
app.post("/api/auth/google", authRateLimiter, async (req, res) => {
  try {
    const { name, avatar_url, role, access_token } = req.body;
    if (!access_token || !supabase) {
      return res.status(401).json({
        success: false,
        error: "Verified OAuth access token is required for Single Sign-On."
      });
    }
    const { data, error } = await supabase.auth.getUser(String(access_token));
    if (error || !data?.user?.email) {
      return res.status(401).json({
        success: false,
        error: "Invalid or expired OAuth access token."
      });
    }
    const sbUser = data.user;
    const verifiedEmail = sbUser.email.toLowerCase().trim();
    const allowedRole = role === "client" ? "client" : "designer";
    let user = await sqlService.getUserByEmail(verifiedEmail);
    if (!user) {
      const resolvedName = sanitizeInput(name) || sanitizeInput(sbUser.user_metadata?.full_name || sbUser.user_metadata?.name) || verifiedEmail.split("@")[0];
      user = await sqlService.createUser({
        id: sbUser.id || `usr_${Date.now()}_${crypto3.randomBytes(4).toString("hex")}`,
        name: resolvedName,
        email: verifiedEmail,
        role: allowedRole,
        company: "CanvrLab Studio",
        avatar_url: avatar_url || sbUser.user_metadata?.avatar_url || "",
        auth_provider: "google"
      });
    } else {
      await sqlService.ensureUserWorkspaceTable(user.id);
      await sqlService.backfillOwnerProjectsToVault(user.id);
    }
    const token = signSessionToken(user);
    const ip = getClientIp(req);
    await sqlService.createSession(user.id, token, ip, req.headers["user-agent"] || "Browser");
    await sqlService.logAuditEvent({
      userId: user.id,
      actorName: user.name,
      role: user.role,
      eventType: "auth.google_login",
      description: `Authenticated via Single Sign-On.`,
      ipAddress: ip
    });
    const cookieCfg = getCookieConfig(req);
    res.cookie("canvrlab_session", token, cookieCfg);
    res.cookie("xivarlab_session", token, cookieCfg);
    res.json({ success: true, user: sanitizeUser(user), token });
  } catch (error) {
    console.error("[Auth SSO Error]:", error);
    res.status(500).json({ success: false, error: "Authentication error. Please try again." });
  }
});
app.patch("/api/users/:id", async (req, res) => {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, error: "Authentication required." });
    }
    if (authUser.id !== req.params.id) {
      return res.status(403).json({ success: false, error: "Access denied: you may only update your own profile." });
    }
    const safeUpdates = {};
    if (req.body.name !== void 0) safeUpdates.name = sanitizeInput(req.body.name);
    if (req.body.company !== void 0) safeUpdates.company = sanitizeInput(req.body.company);
    if (req.body.avatar_url !== void 0) safeUpdates.avatar_url = String(req.body.avatar_url || "");
    if (req.body.bio !== void 0) safeUpdates.bio = sanitizeInput(req.body.bio);
    if (req.body.headline !== void 0) safeUpdates.headline = sanitizeInput(req.body.headline);
    if (req.body.portfolio_statement !== void 0) {
      safeUpdates.portfolio_statement = sanitizeInput(req.body.portfolio_statement);
    }
    if (req.body.portfolio_layout !== void 0 && ["grid", "cards", "minimal", "featured"].includes(String(req.body.portfolio_layout))) {
      safeUpdates.portfolio_layout = String(req.body.portfolio_layout);
    }
    if (Array.isArray(req.body.portfolio_project_ids)) {
      safeUpdates.portfolio_project_ids = req.body.portfolio_project_ids.map((id) => String(id).trim()).filter(Boolean);
    }
    const updated = await sqlService.updateUser(req.params.id, safeUpdates);
    if (!updated) return res.status(404).json({ success: false, error: "User not found" });
    res.json({ success: true, user: sanitizeUser(updated) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.post("/api/reset-demo", async (req, res) => {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return res.status(401).json({ success: false, error: "Authentication required to load a demo workspace." });
    }
    const projects = await sqlService.resetUserDemoWorkspace(authUser.id, INITIAL_DATA);
    res.json({ success: true, projects });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.use("/api", (_req, res) => {
  res.status(404).json({ success: false, error: "API endpoint not found." });
});
app.use((err, _req, res, _next) => {
  const status = Number(err?.status || err?.statusCode || 500);
  const safeStatus = status >= 400 && status < 600 ? status : 500;
  console.error("[API Error]:", err);
  if (res.headersSent) return;
  res.status(safeStatus).json({
    success: false,
    error: err?.message || "Internal server error",
    code: err?.code || "INTERNAL_SERVER_ERROR"
  });
});

// src/server/vercelHandler.ts
function normalizeApiRequestUrl(req) {
  const rawUrl = typeof req?.url === "string" && req.url.length > 0 ? req.url : "/api";
  try {
    const parsed = new URL(rawUrl, "http://localhost");
    const pathOverride = parsed.searchParams.get("__path");
    if (pathOverride !== null) {
      parsed.searchParams.delete("__path");
      const cleanedPath = pathOverride.startsWith("/") ? pathOverride : `/${pathOverride}`;
      const normalized = cleanedPath === "/" ? "/api" : `/api${cleanedPath}`;
      const qs = parsed.searchParams.toString();
      req.url = qs ? `${normalized}?${qs}` : normalized;
      return;
    }
    if (parsed.pathname === "/api/index") {
      const qs = parsed.searchParams.toString();
      req.url = qs ? `/api?${qs}` : "/api";
      return;
    }
    if (!parsed.pathname.startsWith("/api")) {
      const normalized = parsed.pathname === "/" ? "/api" : `/api${parsed.pathname}`;
      const qs = parsed.searchParams.toString();
      req.url = qs ? `${normalized}?${qs}` : normalized;
    }
  } catch {
    if (!rawUrl.startsWith("/api")) {
      req.url = rawUrl === "/" ? "/api" : `/api${rawUrl.startsWith("/") ? "" : "/"}${rawUrl}`;
    }
  }
}
function safeDefineBody(req, value) {
  try {
    const desc = Object.getOwnPropertyDescriptor(req, "body");
    if (!desc || desc.writable) {
      req.body = value;
      return;
    }
    if (desc.configurable) {
      Object.defineProperty(req, "body", {
        value,
        writable: true,
        configurable: true,
        enumerable: true
      });
    }
  } catch {
  }
}
function hydratePreParsedVercelBody(req) {
  if (!req || req._body) return;
  const desc = Object.getOwnPropertyDescriptor(req, "body");
  const hasGetter = Boolean(desc && typeof desc.get === "function" && !desc.writable);
  let rawBody;
  try {
    rawBody = req.body;
  } catch {
    rawBody = void 0;
  }
  const hasBodyProp = rawBody !== void 0;
  const contentLength = Number(req.headers?.["content-length"] || 0);
  const isEmptyDrainedStream = !hasBodyProp && (hasGetter || Boolean(req.readableEnded)) && Number(req.readableLength || 0) === 0 && contentLength === 0;
  if (!hasBodyProp && !isEmptyDrainedStream && !hasGetter) return;
  if (Buffer.isBuffer(rawBody)) {
    const raw = rawBody.toString("utf8");
    if (raw) {
      try {
        safeDefineBody(req, JSON.parse(raw));
      } catch {
        safeDefineBody(req, {});
      }
    } else {
      safeDefineBody(req, {});
    }
  } else if (typeof rawBody === "string") {
    const trimmed = rawBody.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        safeDefineBody(req, JSON.parse(trimmed));
      } catch {
      }
    }
  } else if (rawBody === void 0) {
    safeDefineBody(req, {});
  }
  if (hasBodyProp || isEmptyDrainedStream || hasGetter) {
    req._body = true;
  }
}
function handler(req, res) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };
    try {
      res.once?.("finish", finish);
      res.once?.("close", finish);
      normalizeApiRequestUrl(req);
      hydratePreParsedVercelBody(req);
      app(req, res, (err) => {
        if (err) {
          console.error("[Vercel Handler Dispatch Error]:", err);
        }
        if (!res.headersSent) {
          res.statusCode = err ? 500 : 404;
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              success: false,
              error: err?.message || "API endpoint not found.",
              code: err?.code || (err ? "FUNCTION_DISPATCH_ERROR" : "NOT_FOUND")
            })
          );
        }
        finish();
      });
    } catch (err) {
      console.error("[Vercel Handler Fatal Guard]:", err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json");
        res.end(
          JSON.stringify({
            success: false,
            error: err?.message || "Serverless invocation error.",
            code: err?.code || "FUNCTION_HANDLER_ERROR"
          })
        );
      }
      finish();
    }
  });
}
export {
  handler as default
};
