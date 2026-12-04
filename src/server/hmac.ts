import crypto from 'crypto';
import type { Role, User } from './types';

// Use explicit HMAC/session secret, derive from server-only DB/Supabase secret across serverless invocations, or fall back to an ephemeral random secret.
const EPHEMERAL_HMAC_FALLBACK = crypto.randomBytes(32).toString('hex');
const SERVER_SEED =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.POSTGRES_URL ||
  process.env.DATABASE_URL ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.VERCEL_PROJECT_PRODUCTION_URL ||
  process.env.VERCEL_URL;

const HMAC_SECRET =
  process.env.HMAC_SECRET ||
  process.env.SESSION_SECRET ||
  (SERVER_SEED
    ? crypto.createHash('sha256').update(`canvrlab-hmac:${SERVER_SEED}`).digest('hex')
    : EPHEMERAL_HMAC_FALLBACK);

export interface SignedDownloadToken {
  assetId: string;
  projectId: string;
  expires: number; // UNIX timestamp
  token: string;
  signature: string;
}

export interface SignedSessionPayload {
  uid: string;
  email: string;
  name: string;
  role: Role;
  company?: string;
  auth_provider?: 'email' | 'google' | 'guest';
  exp: number; // UNIX timestamp in ms
}

export function signSessionToken(user: Pick<User, 'id' | 'email' | 'name' | 'role' | 'company' | 'auth_provider'>, ttlDays = 30): string {
  const payload: SignedSessionPayload = {
    uid: user.id,
    email: String(user.email || '').toLowerCase().trim(),
    name: user.name || 'Studio User',
    role: user.role === 'client' ? 'client' : 'designer',
    company: user.company,
    auth_provider: (user.auth_provider as any) || 'email',
    exp: Date.now() + ttlDays * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', HMAC_SECRET)
    .update(`session:${encoded}`)
    .digest('base64url');
  return `cl1.${encoded}.${sig}`;
}

export function verifySignedSessionToken(token: string): SignedSessionPayload | null {
  if (!token || !token.startsWith('cl1.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', HMAC_SECRET)
      .update(`session:${encoded}`)
      .digest('base64url');

    const a = Buffer.from(providedSig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length === 0 || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SignedSessionPayload;
    if (!decoded?.uid || !decoded?.email || !decoded?.exp || Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function generateMasterDownloadToken(assetId: string, projectId: string, ttlSeconds = 900): SignedDownloadToken {
  const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
  const token = crypto.randomBytes(16).toString('hex');
  const payload = `${assetId}:${projectId}:${expires}:${token}`;
  
  const signature = crypto
    .createHmac('sha256', HMAC_SECRET)
    .update(payload)
    .digest('hex');

  return {
    assetId,
    projectId,
    expires,
    token,
    signature,
  };
}

export function verifyMasterDownloadToken(
  assetId: string,
  projectId: string,
  expiresStr: string,
  token: string,
  providedSignature: string
): { valid: boolean; reason?: string } {
  const expires = parseInt(expiresStr, 10);
  const now = Math.floor(Date.now() / 1000);

  if (isNaN(expires) || now > expires) {
    return { valid: false, reason: 'Signed download token has expired (TTL exceeded).' };
  }

  const payload = `${assetId}:${projectId}:${expires}:${token}`;
  const expectedSignature = crypto
    .createHmac('sha256', HMAC_SECRET)
    .update(payload)
    .digest('hex');

  const providedBuf = Buffer.from(providedSignature, 'utf8');
  const expectedBuf = Buffer.from(expectedSignature, 'utf8');

  if (providedBuf.length !== expectedBuf.length) {
    return { valid: false, reason: 'Invalid cryptographic HMAC signature length. Tamper detected.' };
  }

  const isValid = crypto.timingSafeEqual(providedBuf, expectedBuf);

  if (!isValid) {
    return { valid: false, reason: 'Invalid cryptographic HMAC signature. Tamper detected.' };
  }

  return { valid: true };
}
