import crypto from 'crypto';

// Use environment variable HMAC secret or a deterministic fallback across serverless invocations
const HMAC_SECRET =
  process.env.HMAC_SECRET ||
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(`canvrlab-hmac:${process.env.SUPABASE_URL || 'local-dev'}`).digest('hex');

export interface SignedDownloadToken {
  assetId: string;
  projectId: string;
  expires: number; // UNIX timestamp
  token: string;
  signature: string;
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
