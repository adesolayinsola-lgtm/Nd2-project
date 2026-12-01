import initSqlJs from 'sql.js';
import type { Database as SqlJsDatabase } from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SQLITE_FILE = path.resolve(__dirname, '..', '..', 'data', 'canvrlab.sqlite');

let sqlDbInstance: SqlJsDatabase | null = null;

export async function getSqlDb(): Promise<SqlJsDatabase> {
  if (sqlDbInstance) return sqlDbInstance;

  const SQL = await initSqlJs();
  const dir = path.dirname(SQLITE_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (fs.existsSync(SQLITE_FILE)) {
    try {
      const fileBuffer = fs.readFileSync(SQLITE_FILE);
      sqlDbInstance = new SQL.Database(fileBuffer);
    } catch (e) {
      console.warn('[SQL] Corrupt database file, initializing fresh:', e);
      sqlDbInstance = new SQL.Database();
    }
  } else {
    sqlDbInstance = new SQL.Database();
  }

  // Execute schema
  const schemaPath = path.resolve(__dirname, 'schema.sql');
  if (fs.existsSync(schemaPath)) {
    const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
    sqlDbInstance.run(schemaSql);
  }

  return sqlDbInstance;
}

export function saveSqlDb() {
  if (!sqlDbInstance) return;
  try {
    const data = sqlDbInstance.export();
    const buffer = Buffer.from(data);
    const dir = path.dirname(SQLITE_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(SQLITE_FILE, buffer);
  } catch (err) {
    console.error('[SQL] Failed to write database to disk:', err);
  }
}
