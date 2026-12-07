import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

// Ephemeral in-memory HMAC secret fallback for local development and isolated tests only
let cachedFallbackSecret: string | null = null;

export function validateProductionSecurityConfig(env: NodeJS.ProcessEnv = process.env): void {
  const isProduction = env.NODE_ENV === 'production';
  const configured = env.SESSION_SECRET?.trim() || env.JWT_SECRET?.trim() || '';
  if (isProduction && configured.length < 32) {
    throw new Error(
      'Fatal configuration error: SESSION_SECRET is mandatory in production and must be at least 32 characters long.'
    );
  }
}

export function getRuntimeTokenSecret(env: NodeJS.ProcessEnv = process.env): string {
  const isProduction = env.NODE_ENV === 'production';
  const configured = env.SESSION_SECRET?.trim() || env.JWT_SECRET?.trim() || '';

  if (isProduction) {
    if (configured.length < 32) {
      throw new Error(
        'Fatal configuration error: SESSION_SECRET is mandatory in production and must be at least 32 characters long.'
      );
    }
    return configured;
  }

  if (configured.length >= 16) {
    return configured;
  }
  if (!cachedFallbackSecret) {
    cachedFallbackSecret = crypto.randomBytes(32).toString('hex');
  }
  return cachedFallbackSecret;
}

export function hashPassword(plainPassword: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(plainPassword, salt, 64).toString('hex');
  return `scrypt:${salt}:${derivedKey}`;
}

export function verifyPassword(plainPassword: string, storedHash: string): boolean {
  try {
    const parts = storedHash.split(':');
    if (parts.length !== 3 || parts[0] !== 'scrypt') {
      return false;
    }
    const [, salt, keyHex] = parts;
    const derivedBuffer = crypto.scryptSync(plainPassword, salt, 64);
    const keyBuffer = Buffer.from(keyHex, 'hex');
    if (derivedBuffer.length !== keyBuffer.length) {
      return false;
    }
    return crypto.timingSafeEqual(derivedBuffer, keyBuffer);
  } catch {
    return false;
  }
}

export function generateSecureResetToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashResetToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken.trim()).digest('hex');
}

export interface TokenPayload {
  sub: string;
  email: string;
  role: string;
  jti?: string;
  iat: number;
  exp: number;
}

export interface TokenRevocationPersistence {
  isRevoked: (signature: string) => boolean;
  revoke: (signature: string, expiresAtIso: string) => void;
}

// Local bounded map (signature -> expiryEpochMs) + optional database-backed persistence
const revokedTokenCache = new Map<string, number>();
let persistenceHook: TokenRevocationPersistence | null = null;

export function setTokenRevocationPersistence(hook: TokenRevocationPersistence | null): void {
  persistenceHook = hook;
}

function pruneRevokedTokenCache(nowMs: number): void {
  if (revokedTokenCache.size < 200) return;
  for (const [sig, expMs] of revokedTokenCache.entries()) {
    if (expMs <= nowMs) {
      revokedTokenCache.delete(sig);
    }
  }
  // Hard cap to prevent unbounded RAM growth
  if (revokedTokenCache.size > 5000) {
    const excess = revokedTokenCache.size - 5000;
    let count = 0;
    for (const key of revokedTokenCache.keys()) {
      revokedTokenCache.delete(key);
      count += 1;
      if (count >= excess) break;
    }
  }
}

export function issueAuthToken(userId: string, email: string, role: string): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: TokenPayload = {
    sub: userId,
    email,
    role,
    jti: crypto.randomBytes(8).toString('hex'),
    iat: now,
    exp: now + 60 * 60 * 12, // 12 hours
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getRuntimeTokenSecret())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function revokeAuthToken(token: string): void {
  const parts = token.split('.');
  if (parts.length !== 2) return;
  const [encodedPayload, signature] = parts;
  let expMs = Date.now() + 12 * 60 * 60 * 1000;
  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as Partial<TokenPayload>;
    if (typeof payload.exp === 'number' && payload.exp > 0) {
      expMs = payload.exp * 1000;
    }
  } catch {
    // Fallback to default 12h expiry
  }
  pruneRevokedTokenCache(Date.now());
  revokedTokenCache.set(signature, expMs);
  if (persistenceHook) {
    persistenceHook.revoke(signature, new Date(expMs).toISOString());
  }
}

export function verifyAuthToken(token: string): TokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encodedPayload, signature] = parts;

    const nowMs = Date.now();
    const cachedExpiry = revokedTokenCache.get(signature);
    if (cachedExpiry !== undefined) {
      if (cachedExpiry > nowMs) return null;
      revokedTokenCache.delete(signature);
    }
    if (persistenceHook && persistenceHook.isRevoked(signature)) {
      return null;
    }

    const expectedSignature = crypto
      .createHmac('sha256', getRuntimeTokenSecret())
      .update(encodedPayload)
      .digest('base64url');

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSignature);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as TokenPayload;
    const now = Math.floor(nowMs / 1000);
    if (payload.exp < now) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function sanitizeText(input: unknown, maxLength = 5000): string {
  if (typeof input !== 'string') return '';
  return input
    .trim()
    .slice(0, maxLength)
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/javascript:/gi, '');
}

export function sanitizeInternalRedirect(raw: unknown, fallback = '/'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/')) return fallback;
  // Block protocol-relative URLs (//evil.com), backslashes (/\evil.com), and control chars
  if (trimmed.startsWith('//') || trimmed.includes('\\') || /[\r\n\0]/.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

export function validateSafeUrl(urlInput: unknown): string {
  if (typeof urlInput !== 'string' || !urlInput.trim()) return '';
  const trimmed = urlInput.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function validateDataThumbnailOrUrl(input: unknown): string {
  if (typeof input !== 'string' || !input.trim()) return '';
  const trimmed = input.trim();
  if (
    trimmed.startsWith('data:image/png;base64,') ||
    trimmed.startsWith('data:image/jpeg;base64,') ||
    trimmed.startsWith('data:image/webp;base64,')
  ) {
    if (trimmed.length > 1_500_000) {
      throw new Error('Uploaded image exceeds maximum allowed size (1.5 MB).');
    }
    return trimmed;
  }
  return validateSafeUrl(trimmed);
}

// Security HTTP Headers Middleware
export function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
}

// Prevent browser/proxy caching on sensitive authentication responses
export function noStoreAuthHeadersMiddleware(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
}

// Bounded Rate Limiting Middleware per IP + Bucket with periodic pruning
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const MAX_RATE_BUCKETS = 10_000;
let lastPruneAt = 0;

function pruneRateBuckets(now: number): void {
  if (now - lastPruneAt < 60_000 && rateBuckets.size < MAX_RATE_BUCKETS) return;
  lastPruneAt = now;
  for (const [k, v] of rateBuckets.entries()) {
    if (v.resetAt <= now) {
      rateBuckets.delete(k);
    }
  }
  if (rateBuckets.size > MAX_RATE_BUCKETS) {
    const excess = rateBuckets.size - MAX_RATE_BUCKETS;
    let removed = 0;
    for (const k of rateBuckets.keys()) {
      rateBuckets.delete(k);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    pruneRateBuckets(now);

    const ip = req.ip || req.socket.remoteAddress || 'local';
    const key = `${ip}:${req.baseUrl || req.path}`;
    const existing = rateBuckets.get(key);

    if (!existing || existing.resetAt < now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (existing.count >= maxRequests) {
      res.status(429).json({
        error: 'Too many requests. Please wait before trying again.',
      });
      return;
    }

    existing.count += 1;
    next();
  };
}

export function signEphemeralPayload(data: Record<string, unknown>, ttlSeconds = 600): string {
  const now = Math.floor(Date.now() / 1000);
  const body = { ...data, iat: now, exp: now + ttlSeconds };
  const encoded = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getRuntimeTokenSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyEphemeralPayload<T extends Record<string, unknown>>(token: string): T | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expected = crypto
      .createHmac('sha256', getRuntimeTokenSecret())
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T & {
      exp?: number;
    };
    const now = Math.floor(Date.now() / 1000);
    if (typeof parsed.exp !== 'number' || parsed.exp < now) return null;
    return parsed;
  } catch {
    return null;
  }
}

export const SESSION_COOKIE_NAME = 'coinedu_session';

export function parseCookieHeader(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  const segments = cookieHeader.split(';');
  for (const segment of segments) {
    const idx = segment.indexOf('=');
    if (idx === -1) continue;
    const key = segment.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(segment.slice(idx + 1).trim());
    }
  }
  return null;
}

function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim().toLowerCase() === 'https') {
    return true;
  }
  return false;
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  const secure = isHttpsRequest(req);
  const maxAge = 60 * 60 * 12; // 12 hours, matches token expiry
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAge}`,
    'HttpOnly',
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
}
