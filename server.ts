import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { dbEngine } from './src/server/database.ts';
import {
  hashPassword,
  verifyPassword,
  issueAuthToken,
  verifyAuthToken,
  revokeAuthToken,
  generateSecureResetToken,
  hashResetToken,
  sanitizeText,
  validateSafeUrl,
  validateDataThumbnailOrUrl,
  securityHeadersMiddleware,
  noStoreAuthHeadersMiddleware,
  createRateLimiter,
  signEphemeralPayload,
  verifyEphemeralPayload,
  parseCookieHeader,
  setSessionCookie,
  clearSessionCookie,
  validateProductionSecurityConfig,
  SESSION_COOKIE_NAME,
} from './src/server/security.ts';
import { calculateCourseProgress } from './src/utils/financialCalculators.ts';
import { validateUsername, normalizeUsername } from './src/utils/usernameValidation.ts';
import { createDictionaryRouter } from './src/server/dictionaryRoutes.ts';
import type {
  UserRecord,
  AdministratorPermission,
  LearningContentType,
  FlashcardMasteryStatus,
} from './src/types/models.ts';

interface AuthenticatedRequest extends Request {
  authUser?: UserRecord;
  authToken?: string;
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(securityHeadersMiddleware);
app.use(express.json({ limit: '2mb' }));

// Rate limiters
const authLimiter = createRateLimiter(30, 60 * 1000);
const apiLimiter = createRateLimiter(240, 60 * 1000);

app.use('/api/auth', noStoreAuthHeadersMiddleware, authLimiter);
app.use('/api', apiLimiter);

// Multi-worker Passenger consistency: refresh in-memory view if another worker wrote to PostgreSQL
app.use('/api', async (_req: Request, _res: Response, next: NextFunction) => {
  try {
    await dbEngine.syncFromPostgresIfStale();
  } catch (err) {
    console.error('Multi-worker sync check warning:', err);
  }
  next();
});

// Read-only health check (no credentials or internal host details exposed)
app.get('/api/health', async (_req: Request, res: Response) => {
  const database = await dbEngine.getDatabaseHealth();
  const isProd = process.env.NODE_ENV === 'production';

  const isHealthy = isProd
    ? database.provider === 'postgresql' && database.connected && database.configured
    : !database.configured || database.connected;

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    database: {
      provider: database.provider,
      connected: database.connected,
      configured: database.configured,
    },
  });
});

app.get('/api/brand/logo-download', (_req: Request, res: Response) => {
  const candidates = [
    path.resolve(process.cwd(), 'public', 'coinedu-logo.png'),
    path.resolve(process.cwd(), 'dist', 'coinedu-logo.png'),
  ];
  const logoPath = candidates.find((p) => fs.existsSync(p));
  if (!logoPath) {
    res.status(404).json({ error: 'Logo file not found.' });
    return;
  }
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Content-Disposition', 'attachment; filename="coinedu-logo.png"');
  res.sendFile(logoPath);
});

// Server-side authentication middleware (supports Bearer header and HttpOnly session cookie fallback)
function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length).trim()
      : '';
  const cookieToken = parseCookieHeader(req.headers.cookie, SESSION_COOKIE_NAME) || '';
  const token = bearerToken || cookieToken;

  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }

  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session token. Please log in again.' });
    return;
  }

  const user = dbEngine.getState().users.find((u) => u.id === payload.sub);
  if (!user || !user.isActive) {
    res.status(403).json({ error: 'Account is inactive or no longer exists.' });
    return;
  }

  req.authUser = user;
  req.authToken = token;
  next();
}

// Server-side administrator authorization middleware — never trusts frontend role state
function requireAdmin(permissionKey?: keyof Omit<AdministratorPermission, 'id' | 'userId' | 'updatedAt'>) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const user = req.authUser;
    if (!user || (user.roleName !== 'ADMIN' && user.roleName !== 'SUPER_ADMIN')) {
      res.status(403).json({ error: 'Forbidden: Administrator privileges required.' });
      return;
    }

    if (user.roleName === 'SUPER_ADMIN') {
      next();
      return;
    }

    if (permissionKey) {
      const perms = dbEngine.getState().administrator_permissions.find((p) => p.userId === user.id);
      if (!perms || !perms[permissionKey]) {
        res.status(403).json({
          error: `Forbidden: Missing required administrator permission (${permissionKey}).`,
        });
        return;
      }
    }

    next();
  };
}

// ============================================================================
// 1. AUTHENTICATION & SECURE INITIAL ADMINISTRATOR BOOTSTRAP
// ============================================================================

function stripEnvQuotes(raw: string | undefined): string {
  if (!raw) return '';
  return raw.trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function tryExtractGoogleJsonCredentials(raw: string): { clientId: string; clientSecret: string } | null {
  if (!raw.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, any>;
    const block = parsed.web || parsed.installed || parsed;
    const cid = typeof block?.client_id === 'string' ? stripEnvQuotes(block.client_id) : '';
    const csec = typeof block?.client_secret === 'string' ? stripEnvQuotes(block.client_secret) : '';
    if (cid && csec) {
      return { clientId: cid, clientSecret: csec };
    }
  } catch {
    // Not valid JSON
  }
  return null;
}

function getGoogleOAuthConfig(): { clientId: string; clientSecret: string } | null {
  const rawId = stripEnvQuotes(process.env.GOOGLE_CLIENT_ID);
  const rawSecret = stripEnvQuotes(process.env.GOOGLE_CLIENT_SECRET);
  const rawJson = stripEnvQuotes(process.env.GOOGLE_CREDENTIALS_JSON || process.env.GOOGLE_OAUTH_JSON);

  const fromJson =
    tryExtractGoogleJsonCredentials(rawJson) ||
    tryExtractGoogleJsonCredentials(rawId) ||
    tryExtractGoogleJsonCredentials(rawSecret);
  if (fromJson) {
    return fromJson;
  }

  if (!rawId || !rawSecret) return null;
  return { clientId: rawId, clientSecret: rawSecret };
}

function isTrustedDynamicOrigin(candidateOrigin: string, req: Request): boolean {
  try {
    const parsed = new URL(candidateOrigin);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const hostname = parsed.hostname.toLowerCase();
    if (
      hostname === 'coinedu.in' ||
      hostname === 'www.coinedu.in' ||
      hostname.endsWith('.coinedu.in') ||
      hostname.endsWith('.run.app') ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1'
    ) {
      return true;
    }
    const forwardedHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim().toLowerCase();
    if (forwardedHost && parsed.host.toLowerCase() === forwardedHost) {
      return true;
    }
    const configuredAppUrl = stripEnvQuotes(process.env.APP_URL).replace(/\/+$/, '');
    if (configuredAppUrl) {
      const appOrigin = new URL(configuredAppUrl).origin.toLowerCase();
      if (parsed.origin.toLowerCase() === appOrigin) return true;
    }
  } catch {
    return false;
  }
  return false;
}

function resolveAppOrigin(req: Request): string {
  const queryOrigin = typeof req.query.origin === 'string' ? stripEnvQuotes(req.query.origin) : '';
  if (queryOrigin && isTrustedDynamicOrigin(queryOrigin, req)) {
    try {
      return new URL(queryOrigin).origin;
    } catch {
      // Continue to header/env resolution
    }
  }

  const forwardedHost = (req.get('x-forwarded-host') || '').split(',')[0].trim();
  const forwardedProto = req.headers['x-forwarded-proto'];
  const proto =
    typeof forwardedProto === 'string' && forwardedProto.length > 0
      ? forwardedProto.split(',')[0].trim()
      : req.protocol || 'http';

  if (forwardedHost && !forwardedHost.startsWith('localhost:') && !forwardedHost.startsWith('127.0.0.1:')) {
    return `${proto}://${forwardedHost}`;
  }

  const configuredAppUrl = stripEnvQuotes(process.env.APP_URL).replace(/\/+$/, '');
  if (configuredAppUrl && configuredAppUrl !== 'MY_APP_URL') {
    try {
      return new URL(configuredAppUrl).origin;
    } catch {
      // Fallback to request host below
    }
  }

  const host = forwardedHost || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function resolveGoogleRedirectUri(req: Request): string {
  const activeOrigin = resolveAppOrigin(req);
  const explicitRedirect = stripEnvQuotes(process.env.GOOGLE_REDIRECT_URI);

  if (explicitRedirect) {
    try {
      const parsed = new URL(explicitRedirect);
      // If GOOGLE_REDIRECT_URI was entered as just a bare domain (e.g. https://coinedu.in), append the callback path
      if (!parsed.pathname || parsed.pathname === '/') {
        parsed.pathname = '/api/auth/google/callback';
      }
      const activeHost = new URL(activeOrigin).hostname.toLowerCase();
      const explicitHost = parsed.hostname.toLowerCase();
      const isPreviewOrLocal =
        activeHost.endsWith('.run.app') || activeHost === 'localhost' || activeHost === '127.0.0.1';
      // If testing in AI Studio preview (*.run.app) or localhost while GOOGLE_REDIRECT_URI is set to coinedu.in,
      // use the active preview origin so the popup returns to the active preview window.
      if (isPreviewOrLocal && explicitHost !== activeHost) {
        return `${activeOrigin}/api/auth/google/callback`;
      }
      // If user visits www.coinedu.in vs coinedu.in, keep redirect_uri exact to what was registered in GOOGLE_REDIRECT_URI
      return parsed.toString();
    } catch {
      if (explicitRedirect.startsWith('/')) {
        return `${activeOrigin}${explicitRedirect}`;
      }
    }
  }

  return `${activeOrigin}/api/auth/google/callback`;
}

function renderGooglePopupHtml(
  payload: Record<string, unknown>,
  message: string,
  targetOrigin: string
): string {
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const safeTargetOrigin = JSON.stringify(targetOrigin).replace(/</g, '\\u003c');
  const safeText = message.replace(/[<>&"]/g, (ch) =>
    ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[ch] || ch
  );
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CoinEdu Sign-In</title></head>
<body style="font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#0A1124;color:#F8FAFC;">
  <div style="text-align:center;padding:28px;max-width:380px;background:#111C38;border:1px solid #1E293B;border-radius:16px;box-shadow:0 20px 25px -5px rgba(0,0,0,0.4);">
    <p style="font-size:15px;font-weight:700;margin:0 0 8px;color:#F8FAFC;">${safeText}</p>
    <p id="coinedu-subtext" style="font-size:13px;color:#94A3B8;margin:0 0 16px;">Returning to CoinEdu automatically...</p>
    <a id="coinedu-fallback-link" href="/login" style="display:none;padding:10px 18px;background:#06B6D4;color:#020617;font-size:13px;font-weight:700;border-radius:10px;text-decoration:none;">Continue to CoinEdu</a>
  </div>
  <script>
    (function() {
      var data = ${safeJson};
      var configuredOrigin = ${safeTargetOrigin};
      var currentOrigin = window.location.origin;

      // Layer 1: Direct window.opener postMessage (try currentOrigin, configuredOrigin, and '*')
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(data, currentOrigin);
          if (configuredOrigin && configuredOrigin !== currentOrigin) {
            window.opener.postMessage(data, configuredOrigin);
          }
        }
      } catch (e) {}

      // Layer 2: BroadcastChannel & localStorage event (works even when Google COOP severs window.opener)
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          var bc = new BroadcastChannel('coinedu_google_auth');
          bc.postMessage(data);
          setTimeout(function() { try { bc.close(); } catch (e) {} }, 300);
        }
      } catch (e) {}

      try {
        localStorage.setItem('coinedu_google_auth_result', JSON.stringify({
          payload: data,
          ts: Date.now()
        }));
      } catch (e) {}

      // Build fallback URL in case window.close() is blocked (e.g. mobile tab or same-window navigation)
      var fallbackUrl = '/login';
      if (data && data.type === 'COINEDU_GOOGLE_AUTH_TICKET' && data.ticket) {
        fallbackUrl = '/login?google_ticket=' + encodeURIComponent(String(data.ticket));
      } else if (data && data.type === 'COINEDU_GOOGLE_AUTH_ERROR' && data.error) {
        fallbackUrl = '/login?google_error=' + encodeURIComponent(String(data.error));
      }
      var linkEl = document.getElementById('coinedu-fallback-link');
      if (linkEl) {
        linkEl.setAttribute('href', fallbackUrl);
      }

      setTimeout(function() {
        try { window.close(); } catch (e) {}
      }, 150);

      // Layer 4: If window is still open after 550ms (e.g., mobile browser / no opener), redirect automatically
      setTimeout(function() {
        if (!window.closed) {
          if (!window.opener) {
            window.location.replace(fallbackUrl);
          } else if (linkEl) {
            linkEl.style.display = 'inline-block';
          }
        }
      }, 550);
    })();
  </script>
</body>
</html>`;
}

// Single-use short-lived OAuth exchange tickets (180s TTL) + consumed JTI set for stateless multi-worker tickets
const googleAuthTickets = new Map<
  string,
  { userId: string; isFirstLogin: boolean; needsProfileCompletion: boolean; expiresAt: number }
>();
const consumedGoogleTicketJtis = new Map<string, number>();

function pruneExpiredGoogleTickets(): void {
  const now = Date.now();
  for (const [key, entry] of googleAuthTickets.entries()) {
    if (entry.expiresAt < now) {
      googleAuthTickets.delete(key);
    }
  }
  for (const [jti, exp] of consumedGoogleTicketJtis.entries()) {
    if (exp < now) {
      consumedGoogleTicketJtis.delete(jti);
    }
  }
}

function syncUserIdentityAcrossCommunity(user: UserRecord): void {
  const state = dbEngine.getState();
  for (const post of state.community_posts || []) {
    if (post.authorUserId === user.id) {
      post.authorName = user.fullName;
      post.authorUsername = user.username ?? null;
    }
    for (const reply of post.replies || []) {
      if (reply.authorUserId === user.id) {
        reply.authorName = user.fullName;
        reply.authorUsername = user.username ?? null;
      }
    }
  }
}

app.get('/api/auth/status', (_req: Request, res: Response) => {
  const adminBootstrapped = dbEngine.hasAnySuperAdmin() || dbEngine.hasAnyAdministrator();
  const isProd = process.env.NODE_ENV === 'production';
  const configuredSecret = process.env.INITIAL_ADMIN_BOOTSTRAP_SECRET?.trim() || '';
  const requiresBootstrapSecret = isProd || configuredSecret.length > 0;
  res.json({
    adminBootstrapped,
    requiresBootstrapSecret,
    googleAuthConfigured: Boolean(getGoogleOAuthConfig()),
  });
});

// Silent session restore via HttpOnly cookie — NEVER increments loginCount or triggers welcome animation
app.get('/api/auth/session', (req: Request, res: Response) => {
  const cookieToken = parseCookieHeader(req.headers.cookie, SESSION_COOKIE_NAME);
  if (!cookieToken) {
    res.json({ authenticated: false, token: null, user: null });
    return;
  }
  const payload = verifyAuthToken(cookieToken);
  if (!payload) {
    clearSessionCookie(req, res);
    res.json({ authenticated: false, token: null, user: null });
    return;
  }
  const user = dbEngine.getState().users.find((u) => u.id === payload.sub);
  if (!user || !user.isActive) {
    clearSessionCookie(req, res);
    res.json({ authenticated: false, token: null, user: null });
    return;
  }
  res.json({
    authenticated: true,
    token: cookieToken,
    user: dbEngine.toSafeUser(user),
  });
});

app.get('/api/auth/username-available', (req: Request, res: Response) => {
  const raw = typeof req.query.username === 'string' ? req.query.username : '';
  const validation = validateUsername(raw);
  if (!validation.valid) {
    res.json({
      valid: false,
      available: false,
      normalized: validation.normalized,
      error: validation.error,
    });
    return;
  }

  let excludeUserId: string | undefined;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const payload = verifyAuthToken(authHeader.slice('Bearer '.length).trim());
    if (payload) {
      excludeUserId = payload.sub;
    }
  }

  const available = dbEngine.isUsernameAvailable(validation.normalized, excludeUserId);
  res.json({
    valid: true,
    available,
    normalized: validation.normalized,
    error: available ? undefined : 'This username is already taken. Please choose another.',
  });
});

app.post('/api/auth/bootstrap-admin', async (req: Request, res: Response) => {
  try {
    const state = dbEngine.getState();
    const configuredSecret = process.env.INITIAL_ADMIN_BOOTSTRAP_SECRET?.trim() || '';
    const configuredEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase() || '';

    const fullName = sanitizeText(req.body.fullName, 120);
    const email = sanitizeText(req.body.email, 200).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const suppliedSecret = typeof req.body.bootstrapSecret === 'string' ? req.body.bootstrapSecret.trim() : '';
    const rawUsername = typeof req.body.username === 'string' ? req.body.username.trim() : '';

    // Permanently lock bootstrap once any Super Admin or Administrator has been created
    if (dbEngine.hasAnySuperAdmin() || dbEngine.hasAnyAdministrator()) {
      res.status(403).json({
        error:
          'Initial administrator setup is complete and permanently locked. Sign in as Super Admin to manage administrators.',
      });
      return;
    }

    const isProd = process.env.NODE_ENV === 'production';
    const secretRequired = isProd || configuredSecret.length > 0;

    if (secretRequired) {
      if (configuredSecret.length < 32) {
        res.status(503).json({
          error:
            'Administrator bootstrap is disabled until INITIAL_ADMIN_BOOTSTRAP_SECRET (at least 32 characters) is configured on the server.',
        });
        return;
      }
      if (!suppliedSecret || suppliedSecret.length < 32) {
        res.status(403).json({
          error: 'A valid INITIAL_ADMIN_BOOTSTRAP_SECRET of at least 32 characters is required.',
        });
        return;
      }
      const a = Buffer.from(suppliedSecret, 'utf8');
      const b = Buffer.from(configuredSecret, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(403).json({
          error: 'Invalid INITIAL_ADMIN_BOOTSTRAP_SECRET provided.',
        });
        return;
      }
    }

    if (configuredEmail && email !== configuredEmail) {
      res.status(403).json({
        error: 'Administrator email does not match the configured INITIAL_ADMIN_EMAIL.',
      });
      return;
    }

    if (!fullName || !email || !email.includes('@')) {
      res.status(400).json({ error: 'Please provide a valid full name and administrator email.' });
      return;
    }

    if (password.length < 8) {
      res.status(400).json({ error: 'Administrator password must be at least 8 characters.' });
      return;
    }

    let validatedUsername: string | null = null;
    if (rawUsername) {
      const check = validateUsername(rawUsername);
      if (!check.valid) {
        res.status(400).json({ error: check.error });
        return;
      }
      validatedUsername = check.normalized;
    }

    const now = new Date().toISOString();
    let user = state.users.find((u) => u.email === email);

    if (validatedUsername && !dbEngine.isUsernameAvailable(validatedUsername, user?.id)) {
      res.status(409).json({ error: 'This username is already taken.' });
      return;
    }

    if (user) {
      user.fullName = fullName;
      if (validatedUsername) user.username = validatedUsername;
      user.passwordHash = hashPassword(password);
      user.roleId = 'role_super_admin';
      user.roleName = 'SUPER_ADMIN';
      user.isActive = true;
      user.loginCount = (user.loginCount ?? 0) + 1;
      user.profileCompleted = true;
      user.updatedAt = now;
    } else {
      user = {
        id: dbEngine.generateId('usr'),
        email,
        fullName,
        username: validatedUsername,
        googleSub: null,
        passwordHash: hashPassword(password),
        roleId: 'role_super_admin',
        roleName: 'SUPER_ADMIN',
        isActive: true,
        bio: 'Platform Super Administrator',
        loginCount: 1,
        profileCompleted: true,
        createdAt: now,
        updatedAt: now,
      };
      state.users.push(user);
    }

    let perm = state.administrator_permissions.find((p) => p.userId === user.id);
    if (!perm) {
      perm = {
        id: dbEngine.generateId('perm'),
        userId: user.id,
        canManageCourses: true,
        canManageQuizzes: true,
        canManageStudents: true,
        canManageAdmins: true,
        canManageResources: true,
        updatedAt: now,
      };
      state.administrator_permissions.push(perm);
    } else {
      perm.canManageCourses = true;
      perm.canManageQuizzes = true;
      perm.canManageStudents = true;
      perm.canManageAdmins = true;
      perm.canManageResources = true;
      perm.updatedAt = now;
    }

    dbEngine.logActivity({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.roleName,
      action: 'INITIAL_ADMIN_BOOTSTRAP',
      entityType: 'USER',
      entityId: user.id,
      details: `Bootstrapped initial SUPER_ADMIN account for ${user.email}`,
    });
    await dbEngine.saveAsync();

    const token = issueAuthToken(user.id, user.email, user.roleName);
    setSessionCookie(req, res, token);
    res.status(201).json({
      token,
      user: dbEngine.toSafeUser(user),
      isFirstLogin: (user.loginCount ?? 1) === 1,
    });
  } catch (err: any) {
    console.error('Admin bootstrap error:', err);
    res.status(500).json({ error: 'Failed to complete administrator setup.' });
  }
});

app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const state = dbEngine.getState();
    const fullName = sanitizeText(req.body.fullName, 120);
    const email = sanitizeText(req.body.email, 200).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const usernameCheck = validateUsername(req.body.username);

    if (!fullName || fullName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!usernameCheck.valid) {
      res.status(400).json({ error: usernameCheck.error || 'Please choose a valid username.' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const existing = state.users.find((u) => u.email === email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email address already exists.' });
      return;
    }

    if (!dbEngine.isUsernameAvailable(usernameCheck.normalized)) {
      res.status(409).json({ error: 'This username is already taken. Please choose another.' });
      return;
    }

    const now = new Date().toISOString();
    const newUser: UserRecord = {
      id: dbEngine.generateId('usr'),
      email,
      fullName,
      username: usernameCheck.normalized,
      googleSub: null,
      passwordHash: hashPassword(password),
      roleId: 'role_student',
      roleName: 'STUDENT',
      isActive: true,
      bio: '',
      loginCount: 1,
      profileCompleted: true,
      createdAt: now,
      updatedAt: now,
    };

    state.users.push(newUser);
    dbEngine.logActivity({
      actorUserId: newUser.id,
      actorEmail: newUser.email,
      actorRole: 'STUDENT',
      action: 'STUDENT_REGISTERED',
      entityType: 'USER',
      entityId: newUser.id,
      details: `New student registered: ${newUser.fullName} (@${newUser.username})`,
    });
    await dbEngine.saveAsync();

    const token = issueAuthToken(newUser.id, newUser.email, newUser.roleName);
    setSessionCookie(req, res, token);
    res.status(201).json({
      token,
      user: dbEngine.toSafeUser(newUser),
      isFirstLogin: true,
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const state = dbEngine.getState();
    const identifier = sanitizeText(req.body.email, 200).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      res.status(400).json({ error: 'Email (or username) and password are required.' });
      return;
    }

    const normalizedHandle = normalizeUsername(identifier);
    const user = state.users.find(
      (u) =>
        u.email === identifier ||
        (u.username && u.username.toLowerCase() === normalizedHandle)
    );
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email/username or password.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        error: 'Your account access has been suspended by an administrator.',
      });
      return;
    }

    user.loginCount = (user.loginCount ?? 0) + 1;
    user.updatedAt = new Date().toISOString();
    const isFirstLogin = user.loginCount === 1;

    dbEngine.logActivity({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.roleName,
      action: 'USER_LOGIN',
      entityType: 'USER',
      entityId: user.id,
      details: `${user.roleName} login for ${user.email}`,
    });
    await dbEngine.saveAsync();

    const token = issueAuthToken(user.id, user.email, user.roleName);
    setSessionCookie(req, res, token);
    res.json({
      token,
      user: dbEngine.toSafeUser(user),
      isFirstLogin,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

app.post('/api/auth/logout', async (req: AuthenticatedRequest, res: Response) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    revokeAuthToken(authHeader.slice('Bearer '.length).trim());
  }
  const cookieToken = parseCookieHeader(req.headers.cookie, SESSION_COOKIE_NAME);
  if (cookieToken) {
    revokeAuthToken(cookieToken);
  }
  await dbEngine.saveAsync();
  clearSessionCookie(req, res);
  res.json({ success: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({
    user: dbEngine.toSafeUser(req.authUser!),
  });
});

app.post('/api/auth/complete-profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const user = req.authUser!;
  const fullName = sanitizeText(req.body.fullName, 120);
  const usernameCheck = validateUsername(req.body.username);

  if (!fullName || fullName.length < 2) {
    res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    return;
  }
  if (!usernameCheck.valid) {
    res.status(400).json({ error: usernameCheck.error || 'Please choose a valid username.' });
    return;
  }
  if (!dbEngine.isUsernameAvailable(usernameCheck.normalized, user.id)) {
    res.status(409).json({ error: 'This username is already taken. Please choose another.' });
    return;
  }

  user.fullName = fullName;
  user.username = usernameCheck.normalized;
  user.profileCompleted = true;
  user.updatedAt = new Date().toISOString();
  syncUserIdentityAcrossCommunity(user);

  dbEngine.logActivity({
    actorUserId: user.id,
    actorEmail: user.email,
    actorRole: user.roleName,
    action: 'PROFILE_COMPLETED',
    entityType: 'USER',
    entityId: user.id,
    details: `Completed CoinEdu profile as ${user.fullName} (@${user.username})`,
  });
  await dbEngine.saveAsync();

  res.json({
    user: dbEngine.toSafeUser(user),
  });
});

// Account Recovery: Self-service password reset request (never leaks account existence)
app.post('/api/auth/forgot-password', async (req: Request, res: Response) => {
  try {
    const rawIdentifier = sanitizeText(req.body?.identifier ?? req.body?.email, 200).toLowerCase();
    if (!rawIdentifier || rawIdentifier.length < 3) {
      res.status(400).json({ error: 'Please enter a valid registered email address or @username.' });
      return;
    }

    const isEmail = rawIdentifier.includes('@') && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawIdentifier);
    const cleanedUsername = rawIdentifier.replace(/^@+/, '');

    const state = dbEngine.getState();
    const user = state.users.find((u) => {
      if (!u.isActive) return false;
      if (isEmail) return u.email.toLowerCase() === rawIdentifier;
      return Boolean(u.username && u.username.toLowerCase() === cleanedUsername);
    });

    if (user) {
      if (!Array.isArray(state.password_reset_requests)) {
        state.password_reset_requests = [];
      }
      const existingPending = state.password_reset_requests.find(
        (r) => r.userId === user.id && r.status === 'PENDING'
      );
      if (!existingPending) {
        state.password_reset_requests.unshift({
          id: dbEngine.generateId('prr'),
          userId: user.id,
          email: user.email,
          fullName: user.fullName || user.email,
          status: 'PENDING',
          requestedAt: new Date().toISOString(),
          resolvedAt: null,
        });
      }
      dbEngine.logActivity({
        actorUserId: user.id,
        actorEmail: user.email,
        actorRole: user.roleName,
        action: 'PASSWORD_RESET_REQUESTED',
        entityType: 'USER',
        entityId: user.id,
        details: `Account recovery requested for ${user.email}`,
      });
      await dbEngine.saveAsync();
    }

    res.json({
      success: true,
      message:
        'If an active CoinEdu account matches that email or username, your recovery request has been logged. An administrator can issue a single-use password reset link, or if you already have a reset link, open it to set a new password.',
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Unable to submit recovery request right now.' });
  }
});

app.get('/api/auth/reset-password/verify', (req: Request, res: Response) => {
  const rawToken = typeof req.query.token === 'string' ? req.query.token.trim() : '';
  if (!rawToken || rawToken.length < 32) {
    res.status(400).json({ valid: false, error: 'Invalid or missing password reset token.' });
    return;
  }
  const tokenHash = hashResetToken(rawToken);
  const nowMs = Date.now();
  const record = (dbEngine.getState().password_reset_tokens || []).find(
    (t) => t.tokenHash === tokenHash && !t.usedAt && new Date(t.expiresAt).getTime() > nowMs
  );
  if (!record) {
    res.status(400).json({ valid: false, error: 'This password reset link is invalid or has expired.' });
    return;
  }
  const user = dbEngine.getState().users.find((u) => u.id === record.userId && u.isActive);
  if (!user) {
    res.status(400).json({ valid: false, error: 'Account associated with this reset link is unavailable.' });
    return;
  }
  res.json({
    valid: true,
    expiresAt: record.expiresAt,
  });
});

app.post('/api/auth/reset-password', async (req: Request, res: Response) => {
  try {
    const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!rawToken || rawToken.length < 32) {
      res.status(400).json({ error: 'Invalid or missing password reset token.' });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }

    const state = dbEngine.getState();
    const tokenHash = hashResetToken(rawToken);
    const now = new Date();
    const record = (state.password_reset_tokens || []).find(
      (t) => t.tokenHash === tokenHash && !t.usedAt && new Date(t.expiresAt).getTime() > now.getTime()
    );
    if (!record) {
      res.status(400).json({ error: 'This password reset link is invalid or has expired.' });
      return;
    }

    const user = state.users.find((u) => u.id === record.userId && u.isActive);
    if (!user) {
      res.status(404).json({ error: 'Account not found or inactive.' });
      return;
    }

    const nowIso = now.toISOString();
    user.passwordHash = hashPassword(newPassword);
    user.updatedAt = nowIso;
    record.usedAt = nowIso;

    // Resolve any pending reset requests for this user
    for (const reqItem of state.password_reset_requests || []) {
      if (reqItem.userId === user.id && reqItem.status === 'PENDING') {
        reqItem.status = 'RESOLVED';
        reqItem.resolvedAt = nowIso;
      }
    }

    dbEngine.logActivity({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.roleName,
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'USER',
      entityId: user.id,
      details: `Completed secure password reset for ${user.email}`,
    });
    await dbEngine.saveAsync();

    clearSessionCookie(req, res);
    res.json({
      success: true,
      message: 'Your password has been updated securely. You can now sign in with your new password.',
    });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Failed to reset password. Please try again.' });
  }
});

// Google OAuth 2.0 Popup Sign-In & Sign-Up (server-side code exchange only)
app.get('/api/auth/google/status', (req: Request, res: Response) => {
  res.json({
    configured: Boolean(getGoogleOAuthConfig()),
    redirectUri: resolveGoogleRedirectUri(req),
  });
});

app.get('/api/auth/google/url', (req: Request, res: Response) => {
  const config = getGoogleOAuthConfig();
  const redirectUri = resolveGoogleRedirectUri(req);
  if (!config) {
    res.status(200).json({
      configured: false,
      url: null,
      redirectUri,
      error:
        'Google sign-in is not yet configured on this server. Configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the server environment.',
    });
    return;
  }

  const mode = req.query.mode === 'register' ? 'register' : 'login';
  const openerOrigin = resolveAppOrigin(req);
  const stateToken = signEphemeralPayload(
    {
      nonce: crypto.randomBytes(12).toString('hex'),
      mode,
      redirectUri,
      openerOrigin,
    },
    600
  );

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state: stateToken,
    prompt: 'select_account',
  });

  res.json({
    configured: true,
    redirectUri,
    url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  });
});

const googleCallbackRoutes = [
  '/api/auth/google/callback',
  '/api/auth/google/callback/',
  '/auth/google/callback',
  '/auth/google/callback/',
  '/auth/callback',
  '/auth/callback/',
];

app.get(googleCallbackRoutes, async (req: Request, res: Response) => {
  let targetOrigin = resolveAppOrigin(req);
  const sendPopup = (payload: Record<string, unknown>, message: string) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(renderGooglePopupHtml(payload, message, targetOrigin));
  };

  try {
    await dbEngine.syncFromPostgresIfStale();

    if (req.query.error) {
      const errCode = String(req.query.error);
      if (errCode === 'access_denied') {
        sendPopup({ type: 'COINEDU_GOOGLE_AUTH_CANCELLED' }, 'Google sign-in was cancelled.');
        return;
      }
      sendPopup(
        {
          type: 'COINEDU_GOOGLE_AUTH_ERROR',
          error: `Google sign-in could not be completed (${errCode}).`,
        },
        'Google sign-in failed.'
      );
      return;
    }

    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const stateParam = typeof req.query.state === 'string' ? req.query.state : '';
    const config = getGoogleOAuthConfig();
    if (!config || !code || !stateParam) {
      sendPopup(
        { type: 'COINEDU_GOOGLE_AUTH_ERROR', error: 'Invalid Google sign-in callback request.' },
        'Invalid sign-in response.'
      );
      return;
    }

    const statePayload = verifyEphemeralPayload<{
      redirectUri?: string;
      mode?: string;
      openerOrigin?: string;
    }>(stateParam);
    if (!statePayload || typeof statePayload.redirectUri !== 'string') {
      sendPopup(
        { type: 'COINEDU_GOOGLE_AUTH_ERROR', error: 'Google sign-in session expired. Please try again.' },
        'Sign-in session expired.'
      );
      return;
    }

    if (typeof statePayload.openerOrigin === 'string' && statePayload.openerOrigin) {
      targetOrigin = statePayload.openerOrigin;
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: statePayload.redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });

    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    };
    if (!tokenRes.ok || !tokenData.access_token) {
      console.error(
        'Google OAuth token exchange failed:',
        tokenData.error || tokenRes.status,
        tokenData.error_description || ''
      );
      let friendlyError = 'Could not verify your Google account. Please try again.';
      if (tokenData.error === 'redirect_uri_mismatch') {
        friendlyError = `Google Redirect URI mismatch: please ensure ${statePayload.redirectUri} is listed under Authorized redirect URIs in Google Cloud Console.`;
      } else if (tokenData.error === 'invalid_client') {
        friendlyError =
          'Google OAuth client credentials rejected (invalid_client). Please verify GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in your server environment variables.';
      }
      sendPopup(
        {
          type: 'COINEDU_GOOGLE_AUTH_ERROR',
          error: friendlyError,
        },
        'Google verification failed.'
      );
      return;
    }

    const userinfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = (await userinfoRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
    };

    if (!userinfoRes.ok || !profile.sub || !profile.email || profile.email_verified !== true) {
      sendPopup(
        {
          type: 'COINEDU_GOOGLE_AUTH_ERROR',
          error: 'A verified Google email address is required to continue.',
        },
        'Verified Google email required.'
      );
      return;
    }

    const state = dbEngine.getState();
    const normalizedEmail = profile.email.trim().toLowerCase();
    const now = new Date().toISOString();

    let user = state.users.find(
      (u) => (u.googleSub && u.googleSub === profile.sub) || u.email === normalizedEmail
    );

    let isFirstLogin = false;
    let needsProfileCompletion = false;

    if (user) {
      if (!user.isActive) {
        sendPopup(
          {
            type: 'COINEDU_GOOGLE_AUTH_ERROR',
            error: 'Your account access has been suspended by an administrator.',
          },
          'Account suspended.'
        );
        return;
      }
      // Preserve existing role, fullName, and username; only link googleSub & increment loginCount
      if (!user.googleSub) {
        user.googleSub = profile.sub;
      }
      user.loginCount = (user.loginCount ?? 0) + 1;
      user.updatedAt = now;
      isFirstLogin = user.loginCount === 1;
      needsProfileCompletion =
        user.roleName === 'STUDENT' &&
        (!user.profileCompleted || !user.fullName || !user.username);
    } else {
      // New Google user: ALWAYS STUDENT (never Admin), NEVER auto-copy Google's display name
      user = {
        id: dbEngine.generateId('usr'),
        email: normalizedEmail,
        fullName: '',
        username: null,
        googleSub: profile.sub,
        passwordHash: hashPassword(crypto.randomBytes(32).toString('hex')),
        roleId: 'role_student',
        roleName: 'STUDENT',
        isActive: true,
        bio: '',
        loginCount: 1,
        profileCompleted: false,
        createdAt: now,
        updatedAt: now,
      };
      state.users.push(user);
      isFirstLogin = true;
      needsProfileCompletion = true;
    }

    dbEngine.logActivity({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.roleName,
      action: isFirstLogin ? 'GOOGLE_STUDENT_REGISTERED' : 'GOOGLE_USER_LOGIN',
      entityType: 'USER',
      entityId: user.id,
      details: `Google OAuth sign-in for ${user.email}`,
    });
    await dbEngine.saveAsync();

    // Layer 3: Set HttpOnly session cookie directly on the callback response so the session
    // is established even if Google COOP severs window.opener in the popup
    const sessionToken = issueAuthToken(user.id, user.email, user.roleName);
    setSessionCookie(req, res, sessionToken);

    pruneExpiredGoogleTickets();
    const ticketJti = crypto.randomBytes(16).toString('hex');
    const statelessTicket = signEphemeralPayload(
      {
        purpose: 'coinedu_google_ticket',
        jti: ticketJti,
        userId: user.id,
        isFirstLogin,
        needsProfileCompletion,
      },
      180
    );
    googleAuthTickets.set(statelessTicket, {
      userId: user.id,
      isFirstLogin,
      needsProfileCompletion,
      expiresAt: Date.now() + 180_000,
    });

    sendPopup(
      { type: 'COINEDU_GOOGLE_AUTH_TICKET', ticket: statelessTicket },
      'Google account verified. Returning to CoinEdu...'
    );
  } catch (err) {
    console.error('Google OAuth callback error:', err);
    sendPopup(
      {
        type: 'COINEDU_GOOGLE_AUTH_ERROR',
        error: 'Unable to complete Google sign-in right now. Please try again.',
      },
      'Google sign-in error.'
    );
  }
});

app.post('/api/auth/google/exchange', async (req: Request, res: Response) => {
  await dbEngine.syncFromPostgresIfStale();
  pruneExpiredGoogleTickets();
  const ticket = typeof req.body?.ticket === 'string' ? req.body.ticket.trim() : '';
  if (!ticket) {
    res.status(400).json({ error: 'Missing Google authentication ticket.' });
    return;
  }

  let resolvedUserId = '';
  let isFirstLogin = false;
  let needsProfileCompletion = false;

  // 1. Check stateless HMAC-signed ticket (works across multi-worker Phusion Passenger processes)
  const verifiedPayload = verifyEphemeralPayload<{
    purpose?: string;
    jti?: string;
    userId?: string;
    isFirstLogin?: boolean;
    needsProfileCompletion?: boolean;
  }>(ticket);

  if (
    verifiedPayload &&
    verifiedPayload.purpose === 'coinedu_google_ticket' &&
    typeof verifiedPayload.userId === 'string' &&
    typeof verifiedPayload.jti === 'string'
  ) {
    if (consumedGoogleTicketJtis.has(verifiedPayload.jti)) {
      res.status(401).json({ error: 'Google sign-in ticket has already been used.' });
      return;
    }
    consumedGoogleTicketJtis.set(verifiedPayload.jti, Date.now() + 180_000);
    googleAuthTickets.delete(ticket);
    resolvedUserId = verifiedPayload.userId;
    isFirstLogin = Boolean(verifiedPayload.isFirstLogin);
    needsProfileCompletion = Boolean(verifiedPayload.needsProfileCompletion);
  } else {
    // 2. Fallback to in-memory ticket map
    const entry = googleAuthTickets.get(ticket);
    googleAuthTickets.delete(ticket);
    if (!entry || entry.expiresAt < Date.now()) {
      res.status(401).json({ error: 'Google sign-in ticket expired. Please try again.' });
      return;
    }
    resolvedUserId = entry.userId;
    isFirstLogin = entry.isFirstLogin;
    needsProfileCompletion = entry.needsProfileCompletion;
  }

  const user = dbEngine.getState().users.find((u) => u.id === resolvedUserId);
  if (!user || !user.isActive) {
    res.status(403).json({ error: 'Account is inactive or unavailable.' });
    return;
  }

  const token = issueAuthToken(user.id, user.email, user.roleName);
  setSessionCookie(req, res, token);
  res.json({
    token,
    user: dbEngine.toSafeUser(user),
    isFirstLogin,
    needsProfileCompletion,
  });
});

// ============================================================================
// 2. PUBLIC PORTAL ENDPOINTS (No registration or login required)
// ============================================================================

app.get('/api/public/overview', (_req: Request, res: Response) => {
  const state = dbEngine.getState();
  const categories = [...state.course_categories].sort((a, b) => a.displayOrder - b.displayOrder);

  const publishedCourses = state.courses
    .filter((c) => c.isPublished && !c.isArchived)
    .map((course) => {
      const category = state.course_categories.find((cat) => cat.id === course.categoryId);
      const chapters = state.chapters
        .filter((ch) => ch.courseId === course.id)
        .sort((a, b) => a.displayOrder - b.displayOrder);
      const contentItems = state.learning_content.filter((cnt) => cnt.courseId === course.id);
      const quizzes = state.quizzes.filter((q) => q.courseId === course.id);
      const flashcards = state.flashcards.filter((f) => f.courseId === course.id);
      const totalMinutes = contentItems.reduce((acc, item) => acc + (item.durationMinutes || 10), 0);

      return {
        ...course,
        categoryName: category?.name || 'Financial Education',
        chapterCount: chapters.length,
        contentCount: contentItems.length,
        quizCount: quizzes.length,
        flashcardCount: flashcards.length,
        totalMinutes,
      };
    });

  const resources = state.educational_resources.filter((r) => r.isPublished);
  const glossary = [...state.glossary_terms].sort((a, b) => a.term.localeCompare(b.term));
  const events = state.learning_events.filter((ev) => ev.isActive);

  res.json({
    branding: state.branding,
    categories,
    courses: publishedCourses,
    resources,
    glossary,
    events,
    adminBootstrapped: dbEngine.hasAnyAdministrator(),
  });
});

app.get('/api/public/courses/:slugOrId', (req: Request, res: Response) => {
  const state = dbEngine.getState();
  const param = req.params.slugOrId;
  const course = state.courses.find(
    (c) => (c.slug === param || c.id === param) && c.isPublished && !c.isArchived
  );

  if (!course) {
    res.status(404).json({ error: 'Course not found or currently unpublished.' });
    return;
  }

  const category = state.course_categories.find((cat) => cat.id === course.categoryId);
  const chapters = state.chapters
    .filter((ch) => ch.courseId === course.id)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((ch) => {
      const contents = state.learning_content
        .filter((cnt) => cnt.chapterId === ch.id)
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((cnt) => ({
          id: cnt.id,
          title: cnt.title,
          contentType: cnt.contentType,
          durationMinutes: cnt.durationMinutes,
          displayOrder: cnt.displayOrder,
        }));
      return {
        ...ch,
        contents,
      };
    });

  const quizzesCount = state.quizzes.filter((q) => q.courseId === course.id).length;
  const flashcardsCount = state.flashcards.filter((f) => f.courseId === course.id).length;

  res.json({
    course: {
      ...course,
      categoryName: category?.name || 'Financial Education',
    },
    chapters,
    quizzesCount,
    flashcardsCount,
  });
});

// ============================================================================
// 3. STUDENT PORTAL ENDPOINTS (Strictly scoped to req.authUser.id)
// ============================================================================

app.get('/api/student/dashboard', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const state = dbEngine.getState();
  const userId = req.authUser!.id;

  const myEnrolments = state.course_enrolments.filter((e) => e.userId === userId);
  const myProgress = state.student_progress.filter((p) => p.userId === userId);
  const myAttempts = state.quiz_attempts
    .filter((a) => a.userId === userId)
    .sort((a, b) => b.attemptedAt.localeCompare(a.attemptedAt));
  const mySavedCourses = state.saved_courses.filter((s) => s.userId === userId);
  const mySavedResources = state.saved_resources.filter((s) => s.userId === userId);

  const enrolledCourseDetails = myEnrolments
    .map((enrolment) => {
      const course = state.courses.find((c) => c.id === enrolment.courseId);
      if (!course) return null;
      const category = state.course_categories.find((cat) => cat.id === course.categoryId);
      const allContentIds = state.learning_content
        .filter((cnt) => cnt.courseId === course.id)
        .map((cnt) => cnt.id);
      const completedContentIds = myProgress
        .filter((p) => p.courseId === course.id)
        .map((p) => p.contentId);
      const progressPercentage = calculateCourseProgress(completedContentIds, allContentIds);

      return {
        enrolment,
        course: {
          ...course,
          categoryName: category?.name || 'Financial Education',
        },
        progressPercentage,
        completedCount: completedContentIds.length,
        totalContentCount: allContentIds.length,
      };
    })
    .filter(Boolean);

  // Learning recommendations based on actual student activity
  const enrolledCourseIds = new Set(myEnrolments.map((e) => e.courseId));
  const activeCategoryIds = new Set(
    enrolledCourseDetails.map((item: any) => item.course.categoryId)
  );

  const recommendations = state.courses
    .filter((c) => c.isPublished && !c.isArchived && !enrolledCourseIds.has(c.id))
    .map((course) => {
      const category = state.course_categories.find((cat) => cat.id === course.categoryId);
      const sameCategory = activeCategoryIds.has(course.categoryId);
      const reason =
        myEnrolments.length === 0
          ? 'Recommended foundational course to start your financial education journey'
          : sameCategory
          ? `Recommended based on your active progress in ${category?.name || 'this category'}`
          : `Next structured track to broaden your financial literacy across ${category?.name || 'core topics'}`;
      return {
        ...course,
        categoryName: category?.name || 'Financial Education',
        recommendationReason: reason,
      };
    });

  const hydratedQuizAttempts = myAttempts.map((attempt) => {
    const quiz = state.quizzes.find((q) => q.id === attempt.quizId);
    const course = state.courses.find((c) => c.id === attempt.courseId);
    return {
      ...attempt,
      quizTitle: quiz?.title || 'Course Quiz',
      courseTitle: course?.title || 'Financial Course',
    };
  });

  res.json({
    user: dbEngine.toSafeUser(req.authUser!),
    enrolledCourses: enrolledCourseDetails,
    quizAttempts: hydratedQuizAttempts,
    savedCourseIds: mySavedCourses.map((s) => s.courseId),
    savedResourceIds: mySavedResources.map((s) => s.resourceId),
    recommendations,
  });
});

app.post('/api/student/enrol/:courseId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const state = dbEngine.getState();
  const userId = req.authUser!.id;
  const { courseId } = req.params;

  const course = state.courses.find((c) => c.id === courseId && c.isPublished && !c.isArchived);
  if (!course) {
    res.status(404).json({ error: 'Course not found or unavailable for enrolment.' });
    return;
  }

  const existing = state.course_enrolments.find(
    (e) => e.userId === userId && e.courseId === courseId
  );
  if (existing) {
    res.json({ enrolment: existing, alreadyEnrolled: true });
    return;
  }

  const enrolment = {
    id: dbEngine.generateId('enr'),
    userId,
    courseId,
    status: 'ACTIVE' as const,
    enrolledAt: new Date().toISOString(),
    completedAt: null,
  };

  state.course_enrolments.push(enrolment);
  dbEngine.logActivity({
    actorUserId: userId,
    actorEmail: req.authUser!.email,
    actorRole: req.authUser!.roleName,
    action: 'COURSE_ENROLLED',
    entityType: 'COURSE',
    entityId: courseId,
    details: `Enrolled in course: ${course.title}`,
  });
  await dbEngine.saveAsync();

  res.status(201).json({ enrolment, alreadyEnrolled: false });
});

app.get('/api/student/courses/:courseId/player', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const state = dbEngine.getState();
  const userId = req.authUser!.id;
  const { courseId } = req.params;

  const course = state.courses.find((c) => c.id === courseId || c.slug === courseId);
  if (!course || (course.isArchived && req.authUser!.roleName === 'STUDENT')) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  // Ensure student is enrolled automatically or has an enrolment record
  let enrolment = state.course_enrolments.find(
    (e) => e.userId === userId && e.courseId === course.id
  );
  if (!enrolment) {
    enrolment = {
      id: dbEngine.generateId('enr'),
      userId,
      courseId: course.id,
      status: 'ACTIVE',
      enrolledAt: new Date().toISOString(),
      completedAt: null,
    };
    state.course_enrolments.push(enrolment);
    await dbEngine.saveAsync();
  }

  const category = state.course_categories.find((cat) => cat.id === course.categoryId);
  const chapters = state.chapters
    .filter((ch) => ch.courseId === course.id)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((ch) => {
      const contents = state.learning_content
        .filter((cnt) => cnt.chapterId === ch.id)
        .sort((a, b) => a.displayOrder - b.displayOrder);
      return {
        ...ch,
        contents,
      };
    });

  const completedContentIds = state.student_progress
    .filter((p) => p.userId === userId && p.courseId === course.id)
    .map((p) => p.contentId);

  const allCourseContentIds = state.learning_content
    .filter((cnt) => cnt.courseId === course.id)
    .map((cnt) => cnt.id);

  const progressPercentage = calculateCourseProgress(completedContentIds, allCourseContentIds);

  const quizzes = dbEngine.getHydratedQuizzesForCourse(course.id, false);
  const flashcards = state.flashcards
    .filter((f) => f.courseId === course.id)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const flashcardMastery: Record<string, FlashcardMasteryStatus> = {};
  for (const m of state.flashcard_mastery || []) {
    if (m.userId === userId && m.courseId === course.id) {
      flashcardMastery[m.flashcardId] = m.status;
    }
  }

  const myCourseAttempts = state.quiz_attempts
    .filter((a) => a.userId === userId && a.courseId === course.id)
    .sort((a, b) => b.attemptedAt.localeCompare(a.attemptedAt));

  res.json({
    course: {
      ...course,
      categoryName: category?.name || 'Financial Education',
    },
    enrolment,
    chapters,
    completedContentIds,
    progressPercentage,
    quizzes,
    flashcards,
    flashcardMastery,
    quizAttempts: myCourseAttempts,
  });
});

app.post('/api/student/progress/toggle', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const state = dbEngine.getState();
  const userId = req.authUser!.id;
  const courseId = sanitizeText(req.body.courseId, 80);
  const contentId = sanitizeText(req.body.contentId, 80);

  const content = state.learning_content.find(
    (cnt) => cnt.id === contentId && cnt.courseId === courseId
  );
  if (!content) {
    res.status(404).json({ error: 'Learning content item not found.' });
    return;
  }

  const existingIndex = state.student_progress.findIndex(
    (p) => p.userId === userId && p.contentId === contentId
  );

  let completed = false;
  if (existingIndex >= 0) {
    state.student_progress.splice(existingIndex, 1);
    completed = false;
  } else {
    state.student_progress.push({
      id: dbEngine.generateId('prog'),
      userId,
      courseId,
      contentId,
      completedAt: new Date().toISOString(),
    });
    completed = true;
  }

  const completedContentIds = state.student_progress
    .filter((p) => p.userId === userId && p.courseId === courseId)
    .map((p) => p.contentId);

  const allCourseContentIds = state.learning_content
    .filter((cnt) => cnt.courseId === courseId)
    .map((cnt) => cnt.id);

  const progressPercentage = calculateCourseProgress(completedContentIds, allCourseContentIds);

  const enrolment = state.course_enrolments.find(
    (e) => e.userId === userId && e.courseId === courseId
  );
  if (enrolment) {
    if (progressPercentage === 100 && allCourseContentIds.length > 0) {
      enrolment.status = 'COMPLETED';
      enrolment.completedAt = enrolment.completedAt || new Date().toISOString();
    } else {
      enrolment.status = 'ACTIVE';
      enrolment.completedAt = null;
    }
  }

  await dbEngine.saveAsync();
  res.json({
    completed,
    completedContentIds,
    progressPercentage,
    enrolmentStatus: enrolment?.status || 'ACTIVE',
  });
});

app.post('/api/student/quizzes/:quizId/attempt', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const state = dbEngine.getState();
  const userId = req.authUser!.id;
  const { quizId } = req.params;
  const submittedAnswers =
    req.body.answers && typeof req.body.answers === 'object' ? (req.body.answers as Record<string, string>) : {};

  const quiz = state.quizzes.find((q) => q.id === quizId);
  if (!quiz) {
    res.status(404).json({ error: 'Quiz not found.' });
    return;
  }

  const questions = state.quiz_questions
    .filter((qq) => qq.quizId === quiz.id)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  let earnedMarks = 0;
  let totalMarks = 0;

  const questionBreakdown = questions.map((qq) => {
    const answers = state.quiz_answers.filter((qa) => qa.questionId === qq.id);
    const correctAnswer = answers.find((qa) => qa.isCorrect);
    const selectedAnswerId = submittedAnswers[qq.id] || '';
    const isCorrect = Boolean(correctAnswer && selectedAnswerId === correctAnswer.id);

    totalMarks += qq.marks;
    if (isCorrect) {
      earnedMarks += qq.marks;
    }

    return {
      questionId: qq.id,
      questionText: qq.questionText,
      marks: qq.marks,
      selectedAnswerId,
      correctAnswerId: correctAnswer?.id || '',
      isCorrect,
      explanation: qq.explanation,
    };
  });

  const scorePercentage =
    totalMarks > 0 ? Number(((earnedMarks / totalMarks) * 100).toFixed(1)) : 0;

  const attempt = {
    id: dbEngine.generateId('att'),
    quizId: quiz.id,
    userId,
    courseId: quiz.courseId,
    earnedMarks,
    totalMarks,
    scorePercentage,
    answers: submittedAnswers,
    attemptedAt: new Date().toISOString(),
  };

  state.quiz_attempts.push(attempt);
  dbEngine.logActivity({
    actorUserId: userId,
    actorEmail: req.authUser!.email,
    actorRole: req.authUser!.roleName,
    action: 'QUIZ_ATTEMPTED',
    entityType: 'QUIZ',
    entityId: quiz.id,
    details: `Attempted "${quiz.title}" — Score: ${earnedMarks}/${totalMarks} (${scorePercentage}%)`,
  });
  await dbEngine.saveAsync();

  res.status(201).json({
    attempt,
    passed: scorePercentage >= quiz.passingPercentage,
    passingPercentage: quiz.passingPercentage,
    questionBreakdown,
  });
});

app.post(
  '/api/student/quizzes/:quizId/check-answer',
  requireAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const { quizId } = req.params;
    const questionId = sanitizeText(req.body?.questionId, 80);
    const answerId = sanitizeText(req.body?.answerId, 80);

    const quiz = state.quizzes.find((q) => q.id === quizId);
    if (!quiz) {
      res.status(404).json({ error: 'Quiz not found.' });
      return;
    }

    const question = state.quiz_questions.find(
      (qq) => qq.id === questionId && qq.quizId === quiz.id
    );
    if (!question) {
      res.status(404).json({ error: 'Question not found.' });
      return;
    }

    const answers = state.quiz_answers.filter((qa) => qa.questionId === question.id);
    const selectedExists = answers.some((qa) => qa.id === answerId);
    if (!selectedExists) {
      res.status(400).json({ error: 'Please select a valid answer option.' });
      return;
    }

    const correctAnswer = answers.find((qa) => qa.isCorrect);
    const isCorrect = Boolean(correctAnswer && correctAnswer.id === answerId);

    res.json({
      questionId: question.id,
      selectedAnswerId: answerId,
      correctAnswerId: correctAnswer?.id || '',
      isCorrect,
      explanation: question.explanation,
    });
  }
);

app.post(
  '/api/student/flashcards/:flashcardId/mastery',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const userId = req.authUser!.id;
    const { flashcardId } = req.params;
    const rawStatus = typeof req.body?.status === 'string' ? req.body.status.trim().toUpperCase() : '';

    if (rawStatus !== 'KNOWN' && rawStatus !== 'NEED_PRACTICE') {
      res.status(400).json({ error: 'Status must be KNOWN or NEED_PRACTICE.' });
      return;
    }

    const flashcard = state.flashcards.find((f) => f.id === flashcardId);
    if (!flashcard) {
      res.status(404).json({ error: 'Flashcard not found.' });
      return;
    }

    if (!Array.isArray(state.flashcard_mastery)) {
      state.flashcard_mastery = [];
    }

    const now = new Date().toISOString();
    const existing = state.flashcard_mastery.find(
      (m) => m.userId === userId && m.flashcardId === flashcard.id
    );
    if (existing) {
      existing.status = rawStatus as FlashcardMasteryStatus;
      existing.updatedAt = now;
    } else {
      state.flashcard_mastery.push({
        id: dbEngine.generateId('fmast'),
        userId,
        courseId: flashcard.courseId,
        flashcardId: flashcard.id,
        status: rawStatus as FlashcardMasteryStatus,
        updatedAt: now,
      });
    }

    await dbEngine.saveAsync();

    const flashcardMastery: Record<string, FlashcardMasteryStatus> = {};
    for (const m of state.flashcard_mastery) {
      if (m.userId === userId && m.courseId === flashcard.courseId) {
        flashcardMastery[m.flashcardId] = m.status;
      }
    }

    res.json({
      flashcardId: flashcard.id,
      status: rawStatus as FlashcardMasteryStatus,
      flashcardMastery,
    });
  }
);

app.post('/api/student/saved-courses/:courseId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const state = dbEngine.getState();
  const userId = req.authUser!.id;
  const { courseId } = req.params;

  const idx = state.saved_courses.findIndex((s) => s.userId === userId && s.courseId === courseId);
  let saved = false;
  if (idx >= 0) {
    state.saved_courses.splice(idx, 1);
    saved = false;
  } else {
    state.saved_courses.push({
      id: dbEngine.generateId('savc'),
      userId,
      courseId,
      savedAt: new Date().toISOString(),
    });
    saved = true;
  }
  await dbEngine.saveAsync();
  res.json({
    saved,
    savedCourseIds: state.saved_courses.filter((s) => s.userId === userId).map((s) => s.courseId),
  });
});

app.post('/api/student/saved-resources/:resourceId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const state = dbEngine.getState();
  const userId = req.authUser!.id;
  const { resourceId } = req.params;

  const idx = state.saved_resources.findIndex(
    (s) => s.userId === userId && s.resourceId === resourceId
  );
  let saved = false;
  if (idx >= 0) {
    state.saved_resources.splice(idx, 1);
    saved = false;
  } else {
    state.saved_resources.push({
      id: dbEngine.generateId('savr'),
      userId,
      resourceId,
      savedAt: new Date().toISOString(),
    });
    saved = true;
  }
  await dbEngine.saveAsync();
  res.json({
    saved,
    savedResourceIds: state.saved_resources
      .filter((s) => s.userId === userId)
      .map((s) => s.resourceId),
  });
});

app.put('/api/student/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const user = req.authUser!;
  const fullName = sanitizeText(req.body.fullName, 120);
  const bio = sanitizeText(req.body.bio, 500);
  const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
  const hasUsernameField = typeof req.body.username === 'string';
  const rawUsername = hasUsernameField ? req.body.username.trim() : '';

  if (!fullName || fullName.length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    return;
  }

  if (hasUsernameField && rawUsername.length > 0) {
    const check = validateUsername(rawUsername);
    if (!check.valid) {
      res.status(400).json({ error: check.error || 'Please choose a valid username.' });
      return;
    }
    if (!dbEngine.isUsernameAvailable(check.normalized, user.id)) {
      res.status(409).json({ error: 'This username is already taken. Please choose another.' });
      return;
    }
    user.username = check.normalized;
    user.profileCompleted = true;
  }

  if (newPassword) {
    if (!currentPassword || !verifyPassword(currentPassword, user.passwordHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
  }

  user.fullName = fullName;
  user.bio = bio;
  user.updatedAt = new Date().toISOString();
  syncUserIdentityAcrossCommunity(user);
  await dbEngine.saveAsync();

  res.json({
    user: dbEngine.toSafeUser(user),
  });
});

// ============================================================================
// 4. ADMIN PORTAL ENDPOINTS (Strict backend role & permission verification)
// ============================================================================

app.get('/api/admin/dashboard', requireAuth, requireAdmin(), (_req: AuthenticatedRequest, res: Response) => {
  const state = dbEngine.getState();

  const students = state.users.filter((u) => u.roleName === 'STUDENT');
  const admins = state.users.filter((u) => u.roleName === 'ADMIN' || u.roleName === 'SUPER_ADMIN');
  const totalEnrolments = state.course_enrolments.length;
  const completedEnrolments = state.course_enrolments.filter((e) => e.status === 'COMPLETED').length;
  const completionRate =
    totalEnrolments > 0 ? Number(((completedEnrolments / totalEnrolments) * 100).toFixed(1)) : 0;

  const totalQuizAttempts = state.quiz_attempts.length;
  const averageQuizScore =
    totalQuizAttempts > 0
      ? Number(
          (
            state.quiz_attempts.reduce((acc, a) => acc + a.scorePercentage, 0) /
            totalQuizAttempts
          ).toFixed(1)
        )
      : 0;

  const courseStats = state.courses.map((course) => {
    const category = state.course_categories.find((c) => c.id === course.categoryId);
    const enrolments = state.course_enrolments.filter((e) => e.courseId === course.id);
    const completed = enrolments.filter((e) => e.status === 'COMPLETED').length;
    const attempts = state.quiz_attempts.filter((a) => a.courseId === course.id);
    const avgScore =
      attempts.length > 0
        ? Number(
            (attempts.reduce((acc, a) => acc + a.scorePercentage, 0) / attempts.length).toFixed(1)
          )
        : 0;

    return {
      courseId: course.id,
      title: course.title,
      categoryName: category?.name || 'Uncategorized',
      isPublished: course.isPublished,
      isArchived: course.isArchived,
      enrolmentsCount: enrolments.length,
      completedCount: completed,
      quizAttemptsCount: attempts.length,
      averageQuizScore: avgScore,
    };
  });

  const hydratedCourses = state.courses.map((course) => {
    const chapters = state.chapters
      .filter((ch) => ch.courseId === course.id)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((ch) => ({
        ...ch,
        contents: state.learning_content
          .filter((cnt) => cnt.chapterId === ch.id)
          .sort((a, b) => a.displayOrder - b.displayOrder),
      }));
    const quizzes = dbEngine.getHydratedQuizzesForCourse(course.id, true);
    const flashcards = state.flashcards
      .filter((f) => f.courseId === course.id)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    return {
      ...course,
      chapters,
      quizzes,
      flashcards,
    };
  });

  const quizResultsHistory = state.quiz_attempts.slice(0, 100).map((att) => {
    const student = state.users.find((u) => u.id === att.userId);
    const quiz = state.quizzes.find((q) => q.id === att.quizId);
    const course = state.courses.find((c) => c.id === att.courseId);
    return {
      ...att,
      studentName: student?.fullName || 'Student',
      studentEmail: student?.email || '',
      quizTitle: quiz?.title || 'Quiz',
      courseTitle: course?.title || 'Course',
    };
  });

  res.json({
    metrics: {
      totalRegisteredStudents: students.length,
      totalAdministrators: admins.length,
      totalCategories: state.course_categories.length,
      totalCourses: state.courses.length,
      publishedCourses: state.courses.filter((c) => c.isPublished && !c.isArchived).length,
      totalEnrolments,
      completedEnrolments,
      completionRate,
      totalQuizAttempts,
      averageQuizScore,
      totalFlashcards: state.flashcards.length,
    },
    courseStats,
    categories: [...state.course_categories].sort((a, b) => a.displayOrder - b.displayOrder),
    courses: hydratedCourses,
    quizResultsHistory,
    resources: state.educational_resources,
    glossary: [...state.glossary_terms].sort((a, b) => a.term.localeCompare(b.term)),
    events: state.learning_events,
    reportedPostsCount: (state.community_reports || []).length,
    pendingPasswordResetsCount: (state.password_reset_requests || []).filter(
      (r) => r.status === 'PENDING'
    ).length,
    branding: state.branding,
    activityLogs: state.activity_logs.slice(0, 100),
  });
});

// Category Management
app.post(
  '/api/admin/categories',
  requireAuth,
  requireAdmin('canManageCourses'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const name = sanitizeText(req.body.name, 120);
    const description = sanitizeText(req.body.description, 600);
    const topicsRaw = Array.isArray(req.body.topics) ? req.body.topics : [];
    const topics = topicsRaw.map((t: unknown) => sanitizeText(t, 120)).filter(Boolean);

    if (!name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const category = {
      id: dbEngine.generateId('cat'),
      slug: `${slug}-${Date.now().toString(36)}`,
      name,
      description: description || `${name} financial education category.`,
      displayOrder: state.course_categories.length + 1,
      topics,
      createdAt: new Date().toISOString(),
    };

    state.course_categories.push(category);
    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'CATEGORY_CREATED',
      entityType: 'CATEGORY',
      entityId: category.id,
      details: `Created category "${category.name}"`,
    });
    await dbEngine.saveAsync();

    res.status(201).json({ category });
  }
);

app.put(
  '/api/admin/categories/:id',
  requireAuth,
  requireAdmin('canManageCourses'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const category = state.course_categories.find((c) => c.id === req.params.id);
    if (!category) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }

    const name = sanitizeText(req.body.name, 120);
    const description = sanitizeText(req.body.description, 600);
    if (name) category.name = name;
    if (description) category.description = description;
    if (Array.isArray(req.body.topics)) {
      category.topics = req.body.topics.map((t: unknown) => sanitizeText(t, 120)).filter(Boolean);
    }
    if (typeof req.body.displayOrder === 'number') {
      category.displayOrder = req.body.displayOrder;
    }

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'CATEGORY_UPDATED',
      entityType: 'CATEGORY',
      entityId: category.id,
      details: `Updated category "${category.name}"`,
    });
    await dbEngine.saveAsync();
    res.json({ category });
  }
);

app.delete(
  '/api/admin/categories/:id',
  requireAuth,
  requireAdmin('canManageCourses'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const categoryId = req.params.id;
    const idx = state.course_categories.findIndex((c) => c.id === categoryId);
    if (idx === -1) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    const inUse = state.courses.some((c) => c.categoryId === categoryId);
    if (inUse) {
      res.status(409).json({
        error: 'Cannot delete a category that still has courses assigned. Reassign or delete those courses first.',
      });
      return;
    }
    const [removed] = state.course_categories.splice(idx, 1);
    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'CATEGORY_DELETED',
      entityType: 'CATEGORY',
      entityId: categoryId,
      details: `Deleted category "${removed.name}"`,
    });
    await dbEngine.saveAsync();
    res.json({ success: true });
  }
);

// Course Management
app.post(
  '/api/admin/courses',
  requireAuth,
  requireAdmin('canManageCourses'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const state = dbEngine.getState();
      const title = sanitizeText(req.body.title, 180);
      const categoryId = sanitizeText(req.body.categoryId, 80);
      const summary = sanitizeText(req.body.summary, 400);
      const description = sanitizeText(req.body.description, 3000);
      const level = (['Foundational', 'Intermediate', 'Advanced'].includes(req.body.level)
        ? req.body.level
        : 'Foundational') as 'Foundational' | 'Intermediate' | 'Advanced';
      const thumbnailUrl = validateDataThumbnailOrUrl(req.body.thumbnailUrl);
      const isPublished = req.body.isPublished !== false;

      if (!title || !categoryId) {
        res.status(400).json({ error: 'Course title and category are required.' });
        return;
      }

      const category = state.course_categories.find((c) => c.id === categoryId);
      if (!category) {
        res.status(400).json({ error: 'Selected course category does not exist.' });
        return;
      }

      const baseSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const now = new Date().toISOString();

      const course = {
        id: dbEngine.generateId('crs'),
        categoryId,
        slug: `${baseSlug}-${Date.now().toString(36)}`,
        title,
        summary: summary || description.slice(0, 160) || title,
        description: description || summary || title,
        level,
        thumbnailUrl,
        isPublished,
        isArchived: false,
        isFree: true,
        priceInr: 0,
        createdAt: now,
        updatedAt: now,
      };

      state.courses.push(course);
      dbEngine.logActivity({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorRole: req.authUser!.roleName,
        action: 'COURSE_CREATED',
        entityType: 'COURSE',
        entityId: course.id,
        details: `Created course "${course.title}" in category "${category.name}"`,
      });
      await dbEngine.saveAsync();

      res.status(201).json({ course });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to create course.' });
    }
  }
);

app.put(
  '/api/admin/courses/:id',
  requireAuth,
  requireAdmin('canManageCourses'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const state = dbEngine.getState();
      const course = state.courses.find((c) => c.id === req.params.id);
      if (!course) {
        res.status(404).json({ error: 'Course not found.' });
        return;
      }

      if (typeof req.body.title === 'string' && req.body.title.trim()) {
        course.title = sanitizeText(req.body.title, 180);
      }
      if (typeof req.body.categoryId === 'string' && req.body.categoryId.trim()) {
        const categoryId = sanitizeText(req.body.categoryId, 80);
        if (!state.course_categories.some((c) => c.id === categoryId)) {
          res.status(400).json({ error: 'Selected course category does not exist.' });
          return;
        }
        course.categoryId = categoryId;
      }
      if (typeof req.body.summary === 'string') {
        course.summary = sanitizeText(req.body.summary, 400);
      }
      if (typeof req.body.description === 'string') {
        course.description = sanitizeText(req.body.description, 3000);
      }
      if (['Foundational', 'Intermediate', 'Advanced'].includes(req.body.level)) {
        course.level = req.body.level;
      }
      if (req.body.thumbnailUrl !== undefined) {
        course.thumbnailUrl = validateDataThumbnailOrUrl(req.body.thumbnailUrl);
      }
      if (typeof req.body.isPublished === 'boolean') {
        course.isPublished = req.body.isPublished;
      }
      if (typeof req.body.isArchived === 'boolean') {
        course.isArchived = req.body.isArchived;
      }

      course.updatedAt = new Date().toISOString();
      dbEngine.logActivity({
        actorUserId: req.authUser!.id,
        actorEmail: req.authUser!.email,
        actorRole: req.authUser!.roleName,
        action: 'COURSE_UPDATED',
        entityType: 'COURSE',
        entityId: course.id,
        details: `Updated course "${course.title}" (published=${course.isPublished}, archived=${course.isArchived})`,
      });
      await dbEngine.saveAsync();

      res.json({ course });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to update course.' });
    }
  }
);

app.delete(
  '/api/admin/courses/:id',
  requireAuth,
  requireAdmin('canManageCourses'),
  async (req: AuthenticatedRequest, res: Response) => {
    const courseId = req.params.id;
    const removed = dbEngine.deleteCourseCascade(courseId);
    if (!removed) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'COURSE_DELETED',
      entityType: 'COURSE',
      entityId: courseId,
      details: `Deleted course "${removed.title}" and all associated chapters, lessons, quizzes, flashcards, and progress records`,
    });
    await dbEngine.saveAsync();

    res.json({ success: true });
  }
);

// Chapter Management (Courses -> Chapters -> Content)
app.post(
  '/api/admin/chapters',
  requireAuth,
  requireAdmin('canManageCourses'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const courseId = sanitizeText(req.body.courseId, 80);
    const title = sanitizeText(req.body.title, 180);
    const summary = sanitizeText(req.body.summary, 400);

    const course = state.courses.find((c) => c.id === courseId);
    if (!course || !title) {
      res.status(400).json({ error: 'Valid course ID and chapter title are required.' });
      return;
    }

    const existingChapters = state.chapters.filter((ch) => ch.courseId === courseId);
    const chapter = {
      id: dbEngine.generateId('chap'),
      courseId,
      title,
      summary: summary || title,
      displayOrder: existingChapters.length + 1,
      createdAt: new Date().toISOString(),
    };

    state.chapters.push(chapter);
    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'CHAPTER_CREATED',
      entityType: 'CHAPTER',
      entityId: chapter.id,
      details: `Added chapter "${chapter.title}" to course "${course.title}"`,
    });
    await dbEngine.saveAsync();

    res.status(201).json({ chapter });
  }
);

app.put(
  '/api/admin/chapters/:id',
  requireAuth,
  requireAdmin('canManageCourses'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const chapter = state.chapters.find((ch) => ch.id === req.params.id);
    if (!chapter) {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }

    const title = sanitizeText(req.body.title, 180);
    const summary = sanitizeText(req.body.summary, 400);
    if (title) chapter.title = title;
    if (typeof req.body.summary === 'string') chapter.summary = summary || chapter.title;
    if (req.body.displayOrder !== undefined && Number.isFinite(Number(req.body.displayOrder))) {
      chapter.displayOrder = Math.max(1, Number(req.body.displayOrder));
    }

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'CHAPTER_UPDATED',
      entityType: 'CHAPTER',
      entityId: chapter.id,
      details: `Updated chapter "${chapter.title}"`,
    });
    await dbEngine.saveAsync();

    res.json({ chapter });
  }
);

app.delete(
  '/api/admin/chapters/:id',
  requireAuth,
  requireAdmin('canManageCourses'),
  async (req: AuthenticatedRequest, res: Response) => {
    const chapterId = req.params.id;
    const removed = dbEngine.deleteChapterCascade(chapterId);
    if (!removed) {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'CHAPTER_DELETED',
      entityType: 'CHAPTER',
      entityId: chapterId,
      details: `Removed chapter "${removed.title}" and associated lesson content`,
    });
    await dbEngine.saveAsync();

    res.json({ success: true });
  }
);

// Learning Content Management (Written, Video, PDF, Presentation, Other Resource)
app.post(
  '/api/admin/content',
  requireAuth,
  requireAdmin('canManageCourses'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const chapterId = sanitizeText(req.body.chapterId, 80);
    const courseId = sanitizeText(req.body.courseId, 80);
    const title = sanitizeText(req.body.title, 180);
    const allowedTypes: LearningContentType[] = ['WRITTEN', 'VIDEO', 'PDF', 'PRESENTATION', 'RESOURCE'];
    const contentType: LearningContentType = allowedTypes.includes(req.body.contentType)
      ? req.body.contentType
      : 'WRITTEN';
    const bodyText = sanitizeText(req.body.bodyText, 12000);
    const mediaUrl = validateSafeUrl(req.body.mediaUrl);
    const resourceNotes = sanitizeText(req.body.resourceNotes, 1000);
    const durationMinutes = Math.max(1, Number(req.body.durationMinutes) || 10);

    const chapter = state.chapters.find((ch) => ch.id === chapterId && ch.courseId === courseId);
    if (!chapter || !title || !bodyText) {
      res.status(400).json({ error: 'Chapter, content title, and learning content body are required.' });
      return;
    }

    const chapterContents = state.learning_content.filter((cnt) => cnt.chapterId === chapterId);
    const contentItem = {
      id: dbEngine.generateId('cnt'),
      chapterId,
      courseId,
      title,
      contentType,
      bodyText,
      mediaUrl,
      resourceNotes,
      durationMinutes,
      displayOrder: chapterContents.length + 1,
      createdAt: new Date().toISOString(),
    };

    state.learning_content.push(contentItem);
    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'CONTENT_CREATED',
      entityType: 'CONTENT',
      entityId: contentItem.id,
      details: `Added ${contentType} lesson "${contentItem.title}" to "${chapter.title}"`,
    });
    await dbEngine.saveAsync();

    res.status(201).json({ content: contentItem });
  }
);

app.put(
  '/api/admin/content/:id',
  requireAuth,
  requireAdmin('canManageCourses'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const contentItem = state.learning_content.find((cnt) => cnt.id === req.params.id);
    if (!contentItem) {
      res.status(404).json({ error: 'Content item not found.' });
      return;
    }

    const allowedTypes: LearningContentType[] = ['WRITTEN', 'VIDEO', 'PDF', 'PRESENTATION', 'RESOURCE'];
    if (typeof req.body.title === 'string' && req.body.title.trim()) {
      contentItem.title = sanitizeText(req.body.title, 180);
    }
    if (allowedTypes.includes(req.body.contentType)) {
      contentItem.contentType = req.body.contentType;
    }
    if (typeof req.body.bodyText === 'string' && req.body.bodyText.trim()) {
      contentItem.bodyText = sanitizeText(req.body.bodyText, 12000);
    }
    if (req.body.mediaUrl !== undefined) {
      contentItem.mediaUrl = validateSafeUrl(req.body.mediaUrl);
    }
    if (typeof req.body.resourceNotes === 'string') {
      contentItem.resourceNotes = sanitizeText(req.body.resourceNotes, 1000);
    }
    if (req.body.durationMinutes !== undefined && Number.isFinite(Number(req.body.durationMinutes))) {
      contentItem.durationMinutes = Math.max(1, Number(req.body.durationMinutes));
    }

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'CONTENT_UPDATED',
      entityType: 'CONTENT',
      entityId: contentItem.id,
      details: `Updated lesson "${contentItem.title}"`,
    });
    await dbEngine.saveAsync();

    res.json({ content: contentItem });
  }
);

app.delete(
  '/api/admin/content/:id',
  requireAuth,
  requireAdmin('canManageCourses'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const contentId = req.params.id;
    const idx = state.learning_content.findIndex((cnt) => cnt.id === contentId);
    if (idx === -1) {
      res.status(404).json({ error: 'Content item not found.' });
      return;
    }

    const [removed] = state.learning_content.splice(idx, 1);
    state.student_progress = state.student_progress.filter((p) => p.contentId !== contentId);
    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'CONTENT_DELETED',
      entityType: 'CONTENT',
      entityId: contentId,
      details: `Removed content "${removed.title}"`,
    });
    await dbEngine.saveAsync();

    res.json({ success: true });
  }
);

// Quiz Management
app.post(
  '/api/admin/quizzes',
  requireAuth,
  requireAdmin('canManageQuizzes'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const courseId = sanitizeText(req.body.courseId, 80);
    const title = sanitizeText(req.body.title, 180);
    const description = sanitizeText(req.body.description, 600);
    const passingPercentage = Math.min(100, Math.max(10, Number(req.body.passingPercentage) || 60));

    const course = state.courses.find((c) => c.id === courseId);
    if (!course || !title) {
      res.status(400).json({ error: 'Course and quiz title are required.' });
      return;
    }

    const quiz = {
      id: dbEngine.generateId('quiz'),
      courseId,
      chapterId: null,
      title,
      description: description || `Assessment for ${course.title}`,
      passingPercentage,
      createdAt: new Date().toISOString(),
      questions: [],
    };

    state.quizzes.push(quiz);
    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'QUIZ_CREATED',
      entityType: 'QUIZ',
      entityId: quiz.id,
      details: `Created quiz "${quiz.title}" for course "${course.title}"`,
    });
    await dbEngine.saveAsync();

    res.status(201).json({ quiz: { ...quiz, questions: [] } });
  }
);

app.put(
  '/api/admin/quizzes/:id',
  requireAuth,
  requireAdmin('canManageQuizzes'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const quiz = state.quizzes.find((q) => q.id === req.params.id);
    if (!quiz) {
      res.status(404).json({ error: 'Quiz not found.' });
      return;
    }

    const title = sanitizeText(req.body.title, 180);
    const description = sanitizeText(req.body.description, 600);
    if (title) quiz.title = title;
    if (typeof req.body.description === 'string') quiz.description = description || quiz.description;
    if (req.body.passingPercentage !== undefined && Number.isFinite(Number(req.body.passingPercentage))) {
      quiz.passingPercentage = Math.min(100, Math.max(10, Number(req.body.passingPercentage)));
    }

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'QUIZ_UPDATED',
      entityType: 'QUIZ',
      entityId: quiz.id,
      details: `Updated quiz "${quiz.title}"`,
    });
    await dbEngine.saveAsync();

    res.json({ quiz });
  }
);

app.delete(
  '/api/admin/quizzes/:id',
  requireAuth,
  requireAdmin('canManageQuizzes'),
  async (req: AuthenticatedRequest, res: Response) => {
    const removed = dbEngine.deleteQuizCascade(req.params.id);
    if (!removed) {
      res.status(404).json({ error: 'Quiz not found.' });
      return;
    }

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'QUIZ_DELETED',
      entityType: 'QUIZ',
      entityId: removed.id,
      details: `Deleted quiz "${removed.title}" and associated questions/attempts`,
    });
    await dbEngine.saveAsync();

    res.json({ success: true });
  }
);

app.post(
  '/api/admin/quizzes/:quizId/questions',
  requireAuth,
  requireAdmin('canManageQuizzes'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const { quizId } = req.params;
    const quiz = state.quizzes.find((q) => q.id === quizId);
    if (!quiz) {
      res.status(404).json({ error: 'Quiz not found.' });
      return;
    }

    const questionText = sanitizeText(req.body.questionText, 1000);
    const explanation = sanitizeText(req.body.explanation, 1000);
    const marks = Math.max(1, Number(req.body.marks) || 5);
    const optionsRaw = Array.isArray(req.body.options) ? req.body.options : [];
    const correctIndex = Math.max(0, Math.min(optionsRaw.length - 1, Number(req.body.correctIndex) || 0));

    if (!questionText || optionsRaw.length < 2) {
      res.status(400).json({ error: 'Question text and at least 2 multiple-choice options are required.' });
      return;
    }

    const existingQuestions = state.quiz_questions.filter((q) => q.quizId === quizId);
    const questionId = dbEngine.generateId('qq');
    const newQuestion = {
      id: questionId,
      quizId,
      questionText,
      explanation: explanation || 'Review the corresponding chapter lesson for full conceptual context.',
      marks,
      displayOrder: existingQuestions.length + 1,
    };

    state.quiz_questions.push(newQuestion);

    const createdAnswers = optionsRaw.map((optText: unknown, idx: number) => {
      const ans = {
        id: dbEngine.generateId('qa'),
        questionId,
        answerText: sanitizeText(optText, 400) || `Option ${idx + 1}`,
        isCorrect: idx === correctIndex,
        displayOrder: idx + 1,
      };
      state.quiz_answers.push(ans);
      return ans;
    });

    await dbEngine.saveAsync();
    res.status(201).json({
      question: {
        ...newQuestion,
        answers: createdAnswers,
      },
    });
  }
);

app.put(
  '/api/admin/questions/:questionId',
  requireAuth,
  requireAdmin('canManageQuizzes'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const { questionId } = req.params;
    const question = state.quiz_questions.find((q) => q.id === questionId);
    if (!question) {
      res.status(404).json({ error: 'Quiz question not found.' });
      return;
    }

    const questionText = sanitizeText(req.body.questionText, 1000);
    const explanation = sanitizeText(req.body.explanation, 1000);
    if (questionText) question.questionText = questionText;
    if (typeof req.body.explanation === 'string' && explanation) {
      question.explanation = explanation;
    }
    if (req.body.marks !== undefined && Number.isFinite(Number(req.body.marks))) {
      question.marks = Math.max(1, Number(req.body.marks));
    }

    let updatedAnswers = state.quiz_answers
      .filter((a) => a.questionId === questionId)
      .sort((a, b) => a.displayOrder - b.displayOrder);

    if (Array.isArray(req.body.options) && req.body.options.length >= 2) {
      const optionsRaw = req.body.options as unknown[];
      const correctIndex = Math.max(0, Math.min(optionsRaw.length - 1, Number(req.body.correctIndex) || 0));
      state.quiz_answers = state.quiz_answers.filter((a) => a.questionId !== questionId);
      updatedAnswers = optionsRaw.map((optText: unknown, idx: number) => {
        const ans = {
          id: dbEngine.generateId('qa'),
          questionId,
          answerText: sanitizeText(optText, 400) || `Option ${idx + 1}`,
          isCorrect: idx === correctIndex,
          displayOrder: idx + 1,
        };
        state.quiz_answers.push(ans);
        return ans;
      });
    }

    await dbEngine.saveAsync();
    res.json({
      question: {
        ...question,
        answers: updatedAnswers,
      },
    });
  }
);

app.delete(
  '/api/admin/questions/:questionId',
  requireAuth,
  requireAdmin('canManageQuizzes'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const { questionId } = req.params;
    const exists = state.quiz_questions.some((q) => q.id === questionId);
    if (!exists) {
      res.status(404).json({ error: 'Quiz question not found.' });
      return;
    }
    state.quiz_questions = state.quiz_questions.filter((q) => q.id !== questionId);
    state.quiz_answers = state.quiz_answers.filter((a) => a.questionId !== questionId);
    await dbEngine.saveAsync();
    res.json({ success: true });
  }
);

// Flashcard Management
app.post(
  '/api/admin/flashcards',
  requireAuth,
  requireAdmin('canManageQuizzes'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const courseId = sanitizeText(req.body.courseId, 80);
    const frontQuestion = sanitizeText(req.body.frontQuestion, 500);
    const backAnswer = sanitizeText(req.body.backAnswer, 1000);
    const topicTag = sanitizeText(req.body.topicTag, 80) || 'Core Concept';

    const course = state.courses.find((c) => c.id === courseId);
    if (!course || !frontQuestion || !backAnswer) {
      res.status(400).json({ error: 'Course, front question, and back answer are required.' });
      return;
    }

    const existing = state.flashcards.filter((f) => f.courseId === courseId);
    const flashcard = {
      id: dbEngine.generateId('fc'),
      courseId,
      frontQuestion,
      backAnswer,
      topicTag,
      displayOrder: existing.length + 1,
      createdAt: new Date().toISOString(),
    };

    state.flashcards.push(flashcard);
    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'FLASHCARD_CREATED',
      entityType: 'FLASHCARD',
      entityId: flashcard.id,
      details: `Added flashcard to course "${course.title}"`,
    });
    await dbEngine.saveAsync();

    res.status(201).json({ flashcard });
  }
);

app.put(
  '/api/admin/flashcards/:id',
  requireAuth,
  requireAdmin('canManageQuizzes'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const card = state.flashcards.find((f) => f.id === req.params.id);
    if (!card) {
      res.status(404).json({ error: 'Flashcard not found.' });
      return;
    }

    const frontQuestion = sanitizeText(req.body.frontQuestion, 500);
    const backAnswer = sanitizeText(req.body.backAnswer, 1000);
    const topicTag = sanitizeText(req.body.topicTag, 80);
    if (frontQuestion) card.frontQuestion = frontQuestion;
    if (backAnswer) card.backAnswer = backAnswer;
    if (topicTag) card.topicTag = topicTag;

    await dbEngine.saveAsync();
    res.json({ flashcard: card });
  }
);

app.delete(
  '/api/admin/flashcards/:id',
  requireAuth,
  requireAdmin('canManageQuizzes'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const cardId = req.params.id;
    state.flashcards = state.flashcards.filter((f) => f.id !== cardId);
    state.flashcard_mastery = state.flashcard_mastery.filter((m) => m.flashcardId !== cardId);
    await dbEngine.saveAsync();
    res.json({ success: true });
  }
);

// Student Management & Account Recovery
app.get(
  '/api/admin/students',
  requireAuth,
  requireAdmin('canManageStudents'),
  (_req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const pendingResetUserIds = new Set(
      (state.password_reset_requests || [])
        .filter((r) => r.status === 'PENDING' && r.userId)
        .map((r) => r.userId!)
    );

    const students = state.users
      .filter((u) => u.roleName === 'STUDENT')
      .map((student) => {
        const enrolments = state.course_enrolments.filter((e) => e.userId === student.id);
        const attempts = state.quiz_attempts.filter((a) => a.userId === student.id);
        const avgQuizScore =
          attempts.length > 0
            ? Number(
                (
                  attempts.reduce((acc, a) => acc + a.scorePercentage, 0) / attempts.length
                ).toFixed(1)
              )
            : 0;

        const enrolledCourseSummaries = enrolments.map((enr) => {
          const course = state.courses.find((c) => c.id === enr.courseId);
          const allCourseContentIds = state.learning_content
            .filter((cnt) => cnt.courseId === enr.courseId)
            .map((cnt) => cnt.id);
          const completedIds = state.student_progress
            .filter((p) => p.userId === student.id && p.courseId === enr.courseId)
            .map((p) => p.contentId);
          return {
            courseId: enr.courseId,
            courseTitle: course?.title || 'Course',
            status: enr.status,
            progressPercentage: calculateCourseProgress(completedIds, allCourseContentIds),
            enrolledAt: enr.enrolledAt,
          };
        });

        return {
          ...dbEngine.toSafeUser(student),
          enrolmentsCount: enrolments.length,
          completedCoursesCount: enrolments.filter((e) => e.status === 'COMPLETED').length,
          quizAttemptsCount: attempts.length,
          averageQuizScore: avgQuizScore,
          enrolledCourses: enrolledCourseSummaries,
          hasPendingReset: pendingResetUserIds.has(student.id),
        };
      });

    res.json({ students });
  }
);

app.patch(
  '/api/admin/students/:id/access',
  requireAuth,
  requireAdmin('canManageStudents'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const student = state.users.find((u) => u.id === req.params.id && u.roleName === 'STUDENT');
    if (!student) {
      res.status(404).json({ error: 'Student account not found.' });
      return;
    }

    student.isActive = Boolean(req.body.isActive);
    student.updatedAt = new Date().toISOString();

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: student.isActive ? 'STUDENT_ACCESS_RESTORED' : 'STUDENT_ACCESS_SUSPENDED',
      entityType: 'USER',
      entityId: student.id,
      details: `${student.isActive ? 'Restored' : 'Suspended'} access for student ${student.email}`,
    });
    await dbEngine.saveAsync();

    res.json({ student: dbEngine.toSafeUser(student) });
  }
);

app.get(
  '/api/admin/password-reset-requests',
  requireAuth,
  requireAdmin('canManageStudents'),
  (_req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const requests = [...(state.password_reset_requests || [])]
      .filter((r) => r.status === 'PENDING')
      .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime())
      .map((r) => {
        const user = r.userId ? state.users.find((u) => u.id === r.userId) : undefined;
        return {
          ...r,
          fullName: user?.fullName || r.fullName || null,
          username: user?.username || null,
          roleName: user?.roleName || null,
        };
      });

    res.json({ requests });
  }
);

app.post(
  '/api/admin/users/:id/password-reset-link',
  requireAuth,
  requireAdmin('canManageStudents'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const targetUser = state.users.find((u) => u.id === req.params.id);
    if (!targetUser) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }

    if (targetUser.roleName === 'SUPER_ADMIN' && req.authUser!.roleName !== 'SUPER_ADMIN') {
      res.status(403).json({
        error: 'Only a Super Administrator can generate a password reset link for a Super Administrator.',
      });
      return;
    }

    if (
      targetUser.roleName === 'ADMIN' &&
      req.authUser!.roleName !== 'SUPER_ADMIN' &&
      !dbEngine.getAdminPermissions(req.authUser!.id)?.canManageAdmins
    ) {
      res.status(403).json({
        error: 'Administrator management permission is required to reset another administrator password.',
      });
      return;
    }

    const { rawToken, tokenHash } = generateSecureResetToken();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 30 * 60 * 1000).toISOString();

    if (!Array.isArray(state.password_reset_tokens)) {
      state.password_reset_tokens = [];
    }
    // Invalidate any prior unused reset tokens for this user
    state.password_reset_tokens = state.password_reset_tokens.filter(
      (t) => t.userId !== targetUser.id || t.usedAt !== null
    );

    state.password_reset_tokens.push({
      id: dbEngine.generateId('prst'),
      userId: targetUser.id,
      tokenHash,
      createdByUserId: req.authUser!.id,
      expiresAt,
      usedAt: null,
      createdAt: now.toISOString(),
    });

    const configuredAppUrl = (process.env.APP_URL || '').trim().replace(/\/$/, '');
    const protoHeader = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
    const hostHeader = (req.headers['x-forwarded-host'] as string) || req.get('host') || `localhost:${PORT}`;
    const baseOrigin = configuredAppUrl || `${protoHeader.split(',')[0].trim()}://${hostHeader.split(',')[0].trim()}`;
    const resetPath = `/reset-password?token=${encodeURIComponent(rawToken)}`;
    const resetUrl = `${baseOrigin}${resetPath}`;

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'PASSWORD_RESET_LINK_GENERATED',
      entityType: 'USER',
      entityId: targetUser.id,
      details: `Generated one-time 30-minute password reset link for ${targetUser.email}`,
    });
    await dbEngine.saveAsync();

    res.status(201).json({
      resetUrl,
      resetPath,
      expiresAt,
      userEmail: targetUser.email,
      userFullName: targetUser.fullName,
    });
  }
);

// Administrator & Permissions Management
app.get(
  '/api/admin/administrators',
  requireAuth,
  requireAdmin('canManageAdmins'),
  (_req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const administrators = state.users
      .filter((u) => u.roleName === 'ADMIN' || u.roleName === 'SUPER_ADMIN')
      .map((admin) => dbEngine.toSafeUser(admin));

    res.json({ administrators });
  }
);

app.post(
  '/api/admin/administrators',
  requireAuth,
  requireAdmin('canManageAdmins'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const fullName = sanitizeText(req.body.fullName, 120);
    const email = sanitizeText(req.body.email, 200).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!fullName || !email || !email.includes('@') || password.length < 8) {
      res.status(400).json({
        error: 'Valid full name, email, and a password of at least 8 characters are required.',
      });
      return;
    }

    const existing = state.users.find((u) => u.email === email);
    if (existing) {
      res.status(409).json({ error: 'A user with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const newAdmin: UserRecord = {
      id: dbEngine.generateId('usr'),
      email,
      fullName,
      passwordHash: hashPassword(password),
      roleId: 'role_admin',
      roleName: 'ADMIN',
      isActive: true,
      bio: 'CoinEdu Platform Administrator',
      profileCompleted: true,
      createdAt: now,
      updatedAt: now,
    };

    const permissions: AdministratorPermission = {
      id: dbEngine.generateId('perm'),
      userId: newAdmin.id,
      canManageCourses: req.body.canManageCourses !== false,
      canManageQuizzes: req.body.canManageQuizzes !== false,
      canManageStudents: req.body.canManageStudents !== false,
      canManageAdmins: Boolean(req.body.canManageAdmins),
      canManageResources: req.body.canManageResources !== false,
      updatedAt: now,
    };

    state.users.push(newAdmin);
    state.administrator_permissions.push(permissions);

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'ADMIN_ADDED',
      entityType: 'USER',
      entityId: newAdmin.id,
      details: `Added administrator ${newAdmin.fullName} (${newAdmin.email})`,
    });
    await dbEngine.saveAsync();

    res.status(201).json({ administrator: dbEngine.toSafeUser(newAdmin) });
  }
);

app.put(
  '/api/admin/administrators/:id/permissions',
  requireAuth,
  requireAdmin('canManageAdmins'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const targetUser = state.users.find(
      (u) => u.id === req.params.id && (u.roleName === 'ADMIN' || u.roleName === 'SUPER_ADMIN')
    );
    if (!targetUser) {
      res.status(404).json({ error: 'Administrator not found.' });
      return;
    }

    if (targetUser.roleName === 'SUPER_ADMIN') {
      res.status(403).json({
        error: 'Super Administrator accounts hold full platform privileges and cannot have permissions restricted.',
      });
      return;
    }

    let perms = state.administrator_permissions.find((p) => p.userId === targetUser.id);
    const now = new Date().toISOString();
    if (!perms) {
      perms = {
        id: dbEngine.generateId('perm'),
        userId: targetUser.id,
        canManageCourses: true,
        canManageQuizzes: true,
        canManageStudents: true,
        canManageAdmins: false,
        canManageResources: true,
        updatedAt: now,
      };
      state.administrator_permissions.push(perms);
    }

    perms.canManageCourses = Boolean(req.body.canManageCourses);
    perms.canManageQuizzes = Boolean(req.body.canManageQuizzes);
    perms.canManageStudents = Boolean(req.body.canManageStudents);
    perms.canManageAdmins = Boolean(req.body.canManageAdmins);
    perms.canManageResources = Boolean(req.body.canManageResources);
    perms.updatedAt = now;

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'ADMIN_PERMISSIONS_UPDATED',
      entityType: 'USER',
      entityId: targetUser.id,
      details: `Updated permissions for administrator ${targetUser.email}`,
    });
    await dbEngine.saveAsync();

    res.json({ administrator: dbEngine.toSafeUser(targetUser) });
  }
);

app.delete(
  '/api/admin/administrators/:id',
  requireAuth,
  requireAdmin('canManageAdmins'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const targetId = req.params.id;
    if (targetId === req.authUser!.id) {
      res.status(400).json({ error: 'You cannot revoke your own active administrator account.' });
      return;
    }

    const targetUser = state.users.find(
      (u) => u.id === targetId && (u.roleName === 'ADMIN' || u.roleName === 'SUPER_ADMIN')
    );
    if (!targetUser) {
      res.status(404).json({ error: 'Administrator not found.' });
      return;
    }

    if (targetUser.roleName === 'SUPER_ADMIN') {
      if (req.authUser!.roleName !== 'SUPER_ADMIN') {
        res.status(403).json({
          error: 'Only a Super Administrator can modify or revoke another Super Administrator account.',
        });
        return;
      }
      const remainingSuperAdmins = state.users.filter(
        (u) => u.roleName === 'SUPER_ADMIN' && u.isActive && u.id !== targetId
      );
      if (remainingSuperAdmins.length === 0) {
        res.status(400).json({
          error: 'Cannot revoke the last remaining active Super Administrator account.',
        });
        return;
      }
    }

    targetUser.roleId = 'role_student';
    targetUser.roleName = 'STUDENT';
    targetUser.updatedAt = new Date().toISOString();
    state.administrator_permissions = state.administrator_permissions.filter(
      (p) => p.userId !== targetId
    );

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'ADMIN_ACCESS_REVOKED',
      entityType: 'USER',
      entityId: targetId,
      details: `Revoked administrator privileges for ${targetUser.email}`,
    });
    await dbEngine.saveAsync();

    res.json({ success: true });
  }
);

// Live Events & Configurable Platform Settings
app.post(
  '/api/admin/events',
  requireAuth,
  requireAdmin('canManageResources'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const title = sanitizeText(req.body.title, 180);
    const description = sanitizeText(req.body.description, 600);
    const scheduledDate = sanitizeText(req.body.scheduledDate, 60);
    const durationMinutes = Math.max(15, Number(req.body.durationMinutes) || 60);
    const joinUrl = validateSafeUrl(req.body.joinUrl);

    if (!title || !scheduledDate) {
      res.status(400).json({ error: 'Event title and scheduled date are required.' });
      return;
    }

    const ev = {
      id: dbEngine.generateId('evt'),
      title,
      description: description || title,
      eventType: (['LIVE_CLASS', 'WORKSHOP', 'QNA_SESSION'].includes(req.body.eventType)
        ? req.body.eventType
        : 'LIVE_CLASS') as 'LIVE_CLASS' | 'WORKSHOP' | 'QNA_SESSION',
      scheduledDate,
      durationMinutes,
      joinUrl,
      isActive: req.body.isActive !== false,
    };

    state.learning_events.push(ev);
    state.branding.liveClassesConfigured = state.learning_events.some((e) => e.isActive);

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'LEARNING_EVENT_CONFIGURED',
      entityType: 'EVENT',
      entityId: ev.id,
      details: `Configured learning event "${ev.title}"`,
    });
    await dbEngine.saveAsync();

    res.status(201).json({ event: ev });
  }
);

app.put(
  '/api/admin/events/:id',
  requireAuth,
  requireAdmin('canManageResources'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const ev = state.learning_events.find((e) => e.id === req.params.id);
    if (!ev) {
      res.status(404).json({ error: 'Learning event not found.' });
      return;
    }

    const title = sanitizeText(req.body.title, 180);
    if (title) ev.title = title;
    if (typeof req.body.description === 'string') {
      ev.description = sanitizeText(req.body.description, 600) || ev.title;
    }
    if (['LIVE_CLASS', 'WORKSHOP', 'QNA_SESSION'].includes(req.body.eventType)) {
      ev.eventType = req.body.eventType;
    }
    if (typeof req.body.scheduledDate === 'string' && req.body.scheduledDate.trim()) {
      ev.scheduledDate = sanitizeText(req.body.scheduledDate, 60);
    }
    if (req.body.durationMinutes !== undefined && Number.isFinite(Number(req.body.durationMinutes))) {
      ev.durationMinutes = Math.max(15, Number(req.body.durationMinutes));
    }
    if (req.body.joinUrl !== undefined) {
      ev.joinUrl = validateSafeUrl(req.body.joinUrl);
    }
    if (typeof req.body.isActive === 'boolean') {
      ev.isActive = req.body.isActive;
    }

    state.branding.liveClassesConfigured = state.learning_events.some((e) => e.isActive);

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'LEARNING_EVENT_UPDATED',
      entityType: 'EVENT',
      entityId: ev.id,
      details: `Updated learning event "${ev.title}"`,
    });
    await dbEngine.saveAsync();

    res.json({ event: ev });
  }
);

app.delete(
  '/api/admin/events/:id',
  requireAuth,
  requireAdmin('canManageResources'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const idx = state.learning_events.findIndex((e) => e.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Learning event not found.' });
      return;
    }
    const [removed] = state.learning_events.splice(idx, 1);
    state.branding.liveClassesConfigured = state.learning_events.some((e) => e.isActive);

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'LEARNING_EVENT_DELETED',
      entityType: 'EVENT',
      entityId: removed.id,
      details: `Deleted learning event "${removed.title}"`,
    });
    await dbEngine.saveAsync();
    res.json({ success: true });
  }
);

// Educational Resources Management
app.post(
  '/api/admin/resources',
  requireAuth,
  requireAdmin('canManageResources'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const title = sanitizeText(req.body.title, 180);
    const categoryId =
      sanitizeText(req.body.categoryId, 80) || state.course_categories[0]?.id || 'cat_personal_finance';
    const type = (['ARTICLE', 'GUIDE', 'WORKSHEET'].includes(req.body.type)
      ? req.body.type
      : 'ARTICLE') as 'ARTICLE' | 'GUIDE' | 'WORKSHEET';
    const summary = sanitizeText(req.body.summary, 400);
    const contentBody = sanitizeText(req.body.contentBody ?? req.body.body, 12000);
    const readingTimeMinutes = Math.max(
      1,
      Number(req.body.readingTimeMinutes ?? req.body.readTimeMinutes) || 5
    );
    const isPublished = req.body.isPublished !== false;

    if (!title || !contentBody) {
      res.status(400).json({ error: 'Resource title and article body are required.' });
      return;
    }

    const now = new Date().toISOString();
    const resource = {
      id: dbEngine.generateId('res'),
      categoryId,
      title,
      type,
      summary: summary || contentBody.slice(0, 160),
      contentBody,
      readingTimeMinutes,
      isPublished,
      createdAt: now,
    };

    state.educational_resources.push(resource);
    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'RESOURCE_CREATED',
      entityType: 'RESOURCE',
      entityId: resource.id,
      details: `Created educational resource "${resource.title}"`,
    });
    await dbEngine.saveAsync();

    res.status(201).json({ resource });
  }
);

app.put(
  '/api/admin/resources/:id',
  requireAuth,
  requireAdmin('canManageResources'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const resource = state.educational_resources.find((r) => r.id === req.params.id);
    if (!resource) {
      res.status(404).json({ error: 'Educational resource not found.' });
      return;
    }

    if (typeof req.body.title === 'string' && req.body.title.trim()) {
      resource.title = sanitizeText(req.body.title, 180);
    }
    if (typeof req.body.categoryId === 'string' && req.body.categoryId.trim()) {
      resource.categoryId = sanitizeText(req.body.categoryId, 80);
    }
    if (['ARTICLE', 'GUIDE', 'WORKSHEET'].includes(req.body.type)) {
      resource.type = req.body.type;
    }
    if (typeof req.body.summary === 'string') {
      resource.summary = sanitizeText(req.body.summary, 400);
    }
    const nextBody = req.body.contentBody ?? req.body.body;
    if (typeof nextBody === 'string' && nextBody.trim()) {
      resource.contentBody = sanitizeText(nextBody, 12000);
    }
    const nextReadTime = req.body.readingTimeMinutes ?? req.body.readTimeMinutes;
    if (nextReadTime !== undefined && Number.isFinite(Number(nextReadTime))) {
      resource.readingTimeMinutes = Math.max(1, Number(nextReadTime));
    }
    if (typeof req.body.isPublished === 'boolean') {
      resource.isPublished = req.body.isPublished;
    }

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'RESOURCE_UPDATED',
      entityType: 'RESOURCE',
      entityId: resource.id,
      details: `Updated educational resource "${resource.title}"`,
    });
    await dbEngine.saveAsync();

    res.json({ resource });
  }
);

app.delete(
  '/api/admin/resources/:id',
  requireAuth,
  requireAdmin('canManageResources'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const idx = state.educational_resources.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Educational resource not found.' });
      return;
    }
    const [removed] = state.educational_resources.splice(idx, 1);
    state.saved_resources = state.saved_resources.filter((sr) => sr.resourceId !== removed.id);

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'RESOURCE_DELETED',
      entityType: 'RESOURCE',
      entityId: removed.id,
      details: `Deleted educational resource "${removed.title}"`,
    });
    await dbEngine.saveAsync();
    res.json({ success: true });
  }
);

// Financial Glossary Terms Management
app.post(
  '/api/admin/glossary',
  requireAuth,
  requireAdmin('canManageResources'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const term = sanitizeText(req.body.term, 140);
    const category = sanitizeText(req.body.category, 80) || 'General Finance';
    const definition = sanitizeText(req.body.definition, 1200);
    const example = sanitizeText(req.body.example, 600);

    if (!term || !definition) {
      res.status(400).json({ error: 'Glossary term and definition are required.' });
      return;
    }

    const item = {
      id: dbEngine.generateId('glos'),
      term,
      category,
      definition,
      example: example || '',
    };

    state.glossary_terms.push(item);
    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'GLOSSARY_CREATED',
      entityType: 'GLOSSARY',
      entityId: item.id,
      details: `Added glossary term "${item.term}"`,
    });
    await dbEngine.saveAsync();

    res.status(201).json({ term: item });
  }
);

app.put(
  '/api/admin/glossary/:id',
  requireAuth,
  requireAdmin('canManageResources'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const item = state.glossary_terms.find((g) => g.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Glossary term not found.' });
      return;
    }

    if (typeof req.body.term === 'string' && req.body.term.trim()) {
      item.term = sanitizeText(req.body.term, 140);
    }
    if (typeof req.body.category === 'string' && req.body.category.trim()) {
      item.category = sanitizeText(req.body.category, 80);
    }
    if (typeof req.body.definition === 'string' && req.body.definition.trim()) {
      item.definition = sanitizeText(req.body.definition, 1200);
    }
    if (typeof req.body.example === 'string') {
      item.example = sanitizeText(req.body.example, 600);
    }

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'GLOSSARY_UPDATED',
      entityType: 'GLOSSARY',
      entityId: item.id,
      details: `Updated glossary term "${item.term}"`,
    });
    await dbEngine.saveAsync();

    res.json({ term: item });
  }
);

app.delete(
  '/api/admin/glossary/:id',
  requireAuth,
  requireAdmin('canManageResources'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const idx = state.glossary_terms.findIndex((g) => g.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Glossary term not found.' });
      return;
    }
    const [removed] = state.glossary_terms.splice(idx, 1);

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'GLOSSARY_DELETED',
      entityType: 'GLOSSARY',
      entityId: removed.id,
      details: `Deleted glossary term "${removed.term}"`,
    });
    await dbEngine.saveAsync();
    res.json({ success: true });
  }
);

// Community Report Moderation Queue
app.get(
  '/api/admin/community/reports',
  requireAuth,
  requireAdmin('canManageStudents'),
  (_req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const userById = new Map(state.users.map((u) => [u.id, u]));
    const postById = new Map((state.community_posts || []).map((p) => [p.id, p]));

    const reports = [...(state.community_reports || [])]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((rpt) => {
        const reporter = userById.get(rpt.reporterUserId);
        const post = postById.get(rpt.postId);
        return {
          id: rpt.id,
          postId: rpt.postId,
          reason: rpt.reason,
          createdAt: rpt.createdAt,
          reporterName: reporter?.fullName || 'CoinEdu Member',
          reporterEmail: reporter?.email || '',
          reporterUsername: reporter?.username || null,
          post: post
            ? {
                id: post.id,
                title: post.title,
                body: post.body,
                authorName: post.authorName,
                authorUsername: post.authorUsername ?? null,
                authorRole: post.authorRole,
                courseTitle: post.courseTitle ?? null,
                repliesCount: (post.replies || []).length,
                reportsCount: post.reportsCount ?? 0,
                createdAt: post.createdAt,
              }
            : null,
        };
      });

    res.json({ reports });
  }
);

app.post(
  '/api/admin/community/reports/:reportId/dismiss',
  requireAuth,
  requireAdmin('canManageStudents'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const idx = (state.community_reports || []).findIndex((r) => r.id === req.params.reportId);
    if (idx === -1) {
      res.status(404).json({ error: 'Community report not found.' });
      return;
    }

    const [removed] = state.community_reports.splice(idx, 1);
    const post = (state.community_posts || []).find((p) => p.id === removed.postId);
    if (post) {
      post.reportsCount = (state.community_reports || []).filter((r) => r.postId === post.id).length;
    }

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'COMMUNITY_REPORT_DISMISSED',
      entityType: 'COMMUNITY_POST',
      entityId: removed.postId,
      details: `Dismissed report (${removed.id}) on post ${removed.postId}`,
    });
    await dbEngine.saveAsync();

    res.json({ success: true });
  }
);

app.delete(
  '/api/admin/community/posts/:postId',
  requireAuth,
  requireAdmin('canManageStudents'),
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const idx = (state.community_posts || []).findIndex((p) => p.id === req.params.postId);
    if (idx === -1) {
      res.status(404).json({ error: 'Community post not found.' });
      return;
    }

    const [removed] = state.community_posts.splice(idx, 1);
    state.community_reports = (state.community_reports || []).filter((r) => r.postId !== removed.id);

    dbEngine.logActivity({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.roleName,
      action: 'COMMUNITY_POST_MODERATED_DELETE',
      entityType: 'COMMUNITY_POST',
      entityId: removed.id,
      details: `Removed reported community post "${removed.title}"`,
    });
    await dbEngine.saveAsync();

    res.json({ success: true });
  }
);

// ============================================================================
// 4B. COMMUNITY Q&A ENDPOINTS (Strictly Students, Admins & Super Admins only)
// ============================================================================

function requireCommunityMember(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const user = req.authUser;
  if (
    !user ||
    (user.roleName !== 'STUDENT' &&
      user.roleName !== 'ADMIN' &&
      user.roleName !== 'SUPER_ADMIN')
  ) {
    res.status(403).json({
      error: 'Community discussions are restricted to registered students and administrators.',
    });
    return;
  }
  next();
}

app.get(
  '/api/community/members',
  requireAuth,
  requireCommunityMember,
  (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase().replace(/^@+/, '') : '';

    const members = state.users
      .filter((u) => u.isActive && Boolean(u.username))
      .filter((u) => {
        if (!rawQuery) return true;
        return (
          (u.username || '').toLowerCase().includes(rawQuery) ||
          u.fullName.toLowerCase().includes(rawQuery)
        );
      })
      .slice(0, 12)
      .map((u) => ({
        id: u.id,
        fullName: u.fullName,
        username: u.username!,
        roleName: u.roleName,
      }));

    res.json({ members });
  }
);

app.get(
  '/api/community/posts',
  requireAuth,
  requireCommunityMember,
  (_req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const userById = new Map(state.users.map((u) => [u.id, u]));
    const posts = [...(state.community_posts || [])]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((post) => {
        const postAuthor = userById.get(post.authorUserId);
        return {
          ...post,
          authorUsername: post.authorUsername ?? postAuthor?.username ?? null,
          targetUsername: post.targetUsername ?? null,
          reportsCount: post.reportsCount ?? 0,
          replies: [...(post.replies || [])]
            .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
            .map((reply) => {
              const replyAuthor = userById.get(reply.authorUserId);
              return {
                ...reply,
                authorUsername: reply.authorUsername ?? replyAuthor?.username ?? null,
              };
            }),
        };
      });
    res.json({ posts });
  }
);

app.post(
  '/api/community/posts',
  requireAuth,
  requireCommunityMember,
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const title = sanitizeText(req.body?.title, 180);
    const body = sanitizeText(req.body?.body, 3000);
    const rawCourseId = typeof req.body?.courseId === 'string' ? req.body.courseId.trim() : '';
    const rawTarget = typeof req.body?.targetUsername === 'string' ? req.body.targetUsername.trim() : '';

    if (title.length < 3) {
      res.status(400).json({ error: 'Question title must be at least 3 characters.' });
      return;
    }
    if (body.length < 5) {
      res.status(400).json({ error: 'Question details must be at least 5 characters.' });
      return;
    }

    let matchedTargetUsername: string | null = null;
    if (rawTarget) {
      const normalizedTarget = normalizeUsername(rawTarget);
      const recipient = state.users.find(
        (u) => u.isActive && u.username && u.username.toLowerCase() === normalizedTarget
      );
      if (!recipient || !recipient.username) {
        res.status(400).json({ error: `No active CoinEdu member found with username @${normalizedTarget}.` });
        return;
      }
      matchedTargetUsername = recipient.username;
    }

    let matchedCourseId: string | null = null;
    let matchedCourseTitle: string | null = null;
    if (rawCourseId) {
      const course = state.courses.find(
        (c) => c.id === rawCourseId && c.isPublished && !c.isArchived
      );
      if (course) {
        matchedCourseId = course.id;
        matchedCourseTitle = course.title;
      }
    }

    const now = new Date().toISOString();
    const newPost = {
      id: dbEngine.generateId('cpost'),
      authorUserId: actor.id,
      authorName: actor.fullName || 'CoinEdu Member',
      authorUsername: actor.username ?? null,
      authorRole: actor.roleName,
      targetUsername: matchedTargetUsername,
      courseId: matchedCourseId,
      courseTitle: matchedCourseTitle,
      title,
      body,
      reportsCount: 0,
      createdAt: now,
      updatedAt: now,
      replies: [],
    };

    if (!Array.isArray(state.community_posts)) {
      state.community_posts = [];
    }
    state.community_posts.unshift(newPost);

    dbEngine.logActivity({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.roleName,
      action: 'COMMUNITY_POST_CREATED',
      entityType: 'COMMUNITY_POST',
      entityId: newPost.id,
      details: matchedTargetUsername
        ? `Posted community question "${title}" directed to @${matchedTargetUsername}`
        : `Posted community question "${title}"`,
    });
    await dbEngine.saveAsync();

    res.status(201).json({ post: newPost });
  }
);

app.post(
  '/api/community/posts/:postId/replies',
  requireAuth,
  requireCommunityMember,
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const post = (state.community_posts || []).find((p) => p.id === req.params.postId);

    if (!post) {
      res.status(404).json({ error: 'Community question not found.' });
      return;
    }

    const body = sanitizeText(req.body?.body, 2000);
    if (body.length < 2) {
      res.status(400).json({ error: 'Reply must be at least 2 characters.' });
      return;
    }

    const now = new Date().toISOString();
    const reply = {
      id: dbEngine.generateId('crep'),
      postId: post.id,
      authorUserId: actor.id,
      authorName: actor.fullName || 'CoinEdu Member',
      authorUsername: actor.username ?? null,
      authorRole: actor.roleName,
      body,
      createdAt: now,
    };

    post.replies = [...(post.replies || []), reply];
    post.updatedAt = now;
    await dbEngine.saveAsync();

    res.status(201).json({ reply, post });
  }
);

app.post(
  '/api/community/posts/:postId/report',
  requireAuth,
  requireCommunityMember,
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const post = (state.community_posts || []).find((p) => p.id === req.params.postId);

    if (!post) {
      res.status(404).json({ error: 'Community question not found.' });
      return;
    }

    const reason = sanitizeText(req.body?.reason, 300);
    if (reason.length < 3) {
      res.status(400).json({ error: 'Please provide a brief reason for reporting this post.' });
      return;
    }

    if (!Array.isArray(state.community_reports)) {
      state.community_reports = [];
    }

    const alreadyReported = state.community_reports.some(
      (r) => r.postId === post.id && r.reporterUserId === actor.id
    );
    if (alreadyReported) {
      res.status(409).json({ error: 'You have already reported this post.' });
      return;
    }

    state.community_reports.push({
      id: dbEngine.generateId('crep_rpt'),
      postId: post.id,
      reporterUserId: actor.id,
      reason,
      createdAt: new Date().toISOString(),
    });
    post.reportsCount = (post.reportsCount ?? 0) + 1;

    dbEngine.logActivity({
      actorUserId: actor.id,
      actorEmail: actor.email,
      actorRole: actor.roleName,
      action: 'COMMUNITY_POST_REPORTED',
      entityType: 'COMMUNITY_POST',
      entityId: post.id,
      details: `Reported community post "${post.title}" (${reason})`,
    });
    await dbEngine.saveAsync();

    res.status(201).json({ success: true, reportsCount: post.reportsCount });
  }
);

app.delete(
  '/api/community/posts/:postId',
  requireAuth,
  requireCommunityMember,
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const idx = (state.community_posts || []).findIndex((p) => p.id === req.params.postId);

    if (idx === -1) {
      res.status(404).json({ error: 'Community question not found.' });
      return;
    }

    const post = state.community_posts[idx];
    const isAdmin = actor.roleName === 'ADMIN' || actor.roleName === 'SUPER_ADMIN';
    if (!isAdmin && post.authorUserId !== actor.id) {
      res.status(403).json({ error: 'You can only delete your own questions.' });
      return;
    }

    state.community_posts.splice(idx, 1);
    state.community_reports = (state.community_reports || []).filter((r) => r.postId !== post.id);
    await dbEngine.saveAsync();
    res.json({ success: true });
  }
);

app.delete(
  '/api/community/posts/:postId/replies/:replyId',
  requireAuth,
  requireCommunityMember,
  async (req: AuthenticatedRequest, res: Response) => {
    const state = dbEngine.getState();
    const actor = req.authUser!;
    const post = (state.community_posts || []).find((p) => p.id === req.params.postId);

    if (!post) {
      res.status(404).json({ error: 'Community question not found.' });
      return;
    }

    const replyIdx = (post.replies || []).findIndex((r) => r.id === req.params.replyId);
    if (replyIdx === -1) {
      res.status(404).json({ error: 'Reply not found.' });
      return;
    }

    const reply = post.replies[replyIdx];
    const isAdmin = actor.roleName === 'ADMIN' || actor.roleName === 'SUPER_ADMIN';
    if (!isAdmin && reply.authorUserId !== actor.id) {
      res.status(403).json({ error: 'You can only delete your own replies.' });
      return;
    }

    post.replies.splice(replyIdx, 1);
    post.updatedAt = new Date().toISOString();
    await dbEngine.saveAsync();
    res.json({ success: true });
  }
);

// Helper to optionally resolve authenticated user on public/hybrid endpoints
function tryResolveUser(req: Request): UserRecord | null {
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length).trim()
      : '';
  const cookieToken = parseCookieHeader(req.headers.cookie, SESSION_COOKIE_NAME) || '';
  const token = bearerToken || cookieToken;
  if (!token) return null;
  const payload = verifyAuthToken(token);
  if (!payload) return null;
  const user = dbEngine.getState().users.find((u) => u.id === payload.sub);
  return user && user.isActive ? user : null;
}

// Mount CoinEdu Financial Dictionary, Notes, Multi-Format Assessments, Mastery, Specialist & Admin APIs
app.use(
  '/api',
  createDictionaryRouter({
    requireAuth,
    requireAdmin,
    tryResolveUser,
  })
);

// Explicit JSON 404 handler for any unmatched /api/* route
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// ============================================================================
// 5. VITE DEV MIDDLEWARE / PRODUCTION STATIC BUNDLE SERVING
// ============================================================================

async function startServer() {
  validateProductionSecurityConfig();
  await dbEngine.initialize();

  const httpServer = http.createServer(app);
  const distPath = path.resolve(process.cwd(), 'dist');
  const isProdEnv = process.env.NODE_ENV === 'production';

  if (isProdEnv) {
    if (!fs.existsSync(path.join(distPath, 'index.html'))) {
      console.error(
        'Production build output (dist/index.html) not found. Run "npm run build" before starting in production.'
      );
      process.exit(1);
    }
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  let shuttingDown = false;
  const gracefulShutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}; flushing database writes and shutting down CoinEdu server...`);
    httpServer.close();
    await dbEngine.shutdown();
    process.exit(0);
  };

  process.on('SIGTERM', () => {
    void gracefulShutdown('SIGTERM');
  });
  process.on('SIGINT', () => {
    void gracefulShutdown('SIGINT');
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`CoinEdu platform server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal error during CoinEdu server startup:', err);
  process.exit(1);
});
