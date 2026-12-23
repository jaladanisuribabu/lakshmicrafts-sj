import crypto from 'node:crypto';
import { readCollection, writeCollection } from './db.js';

const TOKEN_TTL_SECONDS = 8 * 60 * 60; // 8 hours per login token

function b64urlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function b64urlDecode(input) {
  const str = String(input || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  return Buffer.from(str + pad, 'base64').toString('utf8');
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('Server JWT_SECRET is not configured.');
  }
  return secret;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexHash] = parts;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(hexHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function signJwt({ email, role = 'admin', userId = 'admin-1' }) {
  const now = Math.floor(Date.now() / 1000);
  const jti = crypto.randomUUID();
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    sub: userId,
    email,
    role,
    jti,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS
  };
  const h = b64urlEncode(JSON.stringify(header));
  const p = b64urlEncode(JSON.stringify(payload));
  const sig = b64urlEncode(
    crypto.createHmac('sha256', getJwtSecret()).update(`${h}.${p}`).digest()
  );
  return {
    token: `${h}.${p}.${sig}`,
    payload,
    expiresAt: new Date(payload.exp * 1000).toISOString()
  };
}

export function verifyJwtSignature(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [h, p, sig] = parts;
  const expectedSig = b64urlEncode(
    crypto.createHmac('sha256', getJwtSecret()).update(`${h}.${p}`).digest()
  );
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  let payload;
  try {
    payload = JSON.parse(b64urlDecode(p));
  } catch {
    return null;
  }
  const now = Math.floor(Date.now() / 1000);
  if (!payload || !payload.exp || payload.exp <= now) return null;
  return payload;
}

export function extractBearerToken(req) {
  const auth = req.headers?.authorization || req.headers?.Authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim();
}

export async function ensureBootstrapAdmin() {
  const usersDoc = await readCollection('admin_users');
  if (usersDoc.items.length > 0) return usersDoc;

  const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const envPass = process.env.ADMIN_PASSWORD || '';
  if (!envEmail || !envPass) {
    throw new Error('Bootstrap ADMIN_EMAIL / ADMIN_PASSWORD env vars are missing.');
  }

  usersDoc.items = [
    {
      id: 'admin-1',
      email: envEmail,
      name: 'Studio Admin',
      role: 'admin',
      passwordHash: hashPassword(envPass),
      createdAt: new Date().toISOString()
    }
  ];
  await writeCollection('admin_users', usersDoc);
  return usersDoc;
}

export async function recordSession({ payload, req }) {
  const sessionsDoc = await readCollection('sessions');
  const ua = String(req.headers?.['user-agent'] || '').slice(0, 140);
  sessionsDoc.items.unshift({
    id: payload.jti,
    jti: payload.jti,
    email: payload.email,
    role: payload.role,
    userAgent: ua,
    issuedAt: new Date(payload.iat * 1000).toISOString(),
    expiresAt: new Date(payload.exp * 1000).toISOString(),
    revoked: false
  });
  // Keep latest 100 login tokens in audit log
  sessionsDoc.items = sessionsDoc.items.slice(0, 100);
  await writeCollection('sessions', sessionsDoc);
}

export async function revokeSession(jti) {
  const sessionsDoc = await readCollection('sessions');
  let found = false;
  sessionsDoc.items = sessionsDoc.items.map((s) => {
    if (s.jti === jti || s.id === jti) {
      found = true;
      return { ...s, revoked: true, revokedAt: new Date().toISOString() };
    }
    return s;
  });
  if (found) await writeCollection('sessions', sessionsDoc);
  return found;
}

export async function requireAdmin(req, res) {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Admin login required (missing JWT token).' });
    return null;
  }
  const payload = verifyJwtSignature(token);
  if (!payload || payload.role !== 'admin') {
    res.status(401).json({ error: 'Invalid or expired JWT token. Please log in again.' });
    return null;
  }
  const sessionsDoc = await readCollection('sessions');
  const sess = sessionsDoc.items.find((s) => s.jti === payload.jti);
  if (sess && sess.revoked) {
    res.status(401).json({ error: 'This JWT session was revoked. Please log in again.' });
    return null;
  }
  return payload;
}
