import crypto from 'node:crypto';
import { readBody, readCollection, writeCollection, setNoCache } from './_lib/db.js';
import {
  hashPassword,
  verifyPassword,
  signJwt,
  verifyJwtSignature,
  extractBearerToken
} from './_lib/auth.js';

async function recordClientSession({ payload, req }) {
  const doc = await readCollection('client_sessions');
  const ua = String(req.headers?.['user-agent'] || '').slice(0, 140);
  doc.items.unshift({
    id: payload.jti,
    jti: payload.jti,
    userId: payload.sub,
    email: payload.email,
    role: 'client',
    userAgent: ua,
    issuedAt: new Date(payload.iat * 1000).toISOString(),
    expiresAt: new Date(payload.exp * 1000).toISOString(),
    revoked: false
  });
  doc.items = doc.items.slice(0, 200);
  await writeCollection('client_sessions', doc);
}

async function revokeClientSession(jti) {
  const doc = await readCollection('client_sessions');
  let found = false;
  doc.items = doc.items.map((s) => {
    if (s.jti === jti || s.id === jti) {
      found = true;
      return { ...s, revoked: true, revokedAt: new Date().toISOString() };
    }
    return s;
  });
  if (found) await writeCollection('client_sessions', doc);
  return found;
}

async function requireClient(req, res) {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Client sign in required.' });
    return null;
  }
  const payload = verifyJwtSignature(token);
  if (!payload || payload.role !== 'client') {
    res.status(401).json({ error: 'Invalid or expired client session.' });
    return null;
  }
  const csDoc = await readCollection('client_sessions');
  const sess = csDoc.items.find((s) => s.jti === payload.jti);
  if (sess && sess.revoked) {
    res.status(401).json({ error: 'Session was revoked. Please sign in again.' });
    return null;
  }
  return payload;
}

export default async function handler(req, res) {
  setNoCache(res);
  try {
    const action = String(req.query?.action || '').toLowerCase();

    // REGISTER new client account (saved to db/clients.json)
    if (action === 'register' && req.method === 'POST') {
      const body = await readBody(req);
      const name = String(body.name || '').trim().slice(0, 100);
      const email = String(body.email || '').trim().toLowerCase().slice(0, 140);
      const phone = String(body.phone || '').trim().slice(0, 30);
      const password = String(body.password || '');

      if (!name || !email || !email.includes('@')) {
        return res.status(400).json({ error: 'Valid name and email address are required.' });
      }
      if (password.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters.' });
      }

      const clientsDoc = await readCollection('clients');
      if (clientsDoc.items.some((c) => String(c.email || '').toLowerCase() === email)) {
        return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      }

      const clientId = 'cli-' + crypto.randomUUID().slice(0, 8);
      const now = new Date().toISOString();
      const record = {
        id: clientId,
        name,
        email,
        phone,
        address: '',
        role: 'client',
        passwordHash: hashPassword(password),
        createdAt: now,
        updatedAt: now
      };
      clientsDoc.items.unshift(record);
      await writeCollection('clients', clientsDoc);

      const { token, payload, expiresAt } = signJwt({ email, role: 'client', userId: clientId });
      await recordClientSession({ payload, req });
      return res.status(201).json({
        token,
        jti: payload.jti,
        id: clientId,
        name,
        email,
        phone,
        role: 'client',
        expiresAt
      });
    }

    // CLIENT LOGIN (fresh HS256 JWT with role:'client')
    if (action === 'login' && req.method === 'POST') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required.' });
      }

      const clientsDoc = await readCollection('clients');
      const user = clientsDoc.items.find((c) => String(c.email || '').toLowerCase() === email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return res.status(401).json({ error: 'Invalid client email or password.' });
      }

      const { token, payload, expiresAt } = signJwt({ email: user.email, role: 'client', userId: user.id });
      await recordClientSession({ payload, req });
      return res.status(200).json({
        token,
        jti: payload.jti,
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        address: user.address || '',
        role: 'client',
        expiresAt
      });
    }

    // GET current client session + client's own orders/payments
    if (action === 'me' && req.method === 'GET') {
      const session = await requireClient(req, res);
      if (!session) return;
      const [clientsDoc, ordersDoc, paymentsDoc] = await Promise.all([
        readCollection('clients'),
        readCollection('orders'),
        readCollection('payments')
      ]);
      const user = clientsDoc.items.find((c) => c.id === session.sub || String(c.email).toLowerCase() === String(session.email).toLowerCase());
      const safeUser = user ? (({ passwordHash, ...rest }) => rest)(user) : { id: session.sub, email: session.email, role: 'client' };
      const myOrders = ordersDoc.items.filter((o) => String(o.email || '').toLowerCase() === String(session.email).toLowerCase());
      const myOrderIds = new Set(myOrders.map((o) => o.id));
      const myPayments = paymentsDoc.items.filter((p) => myOrderIds.has(p.orderId) || String(p.client || '').toLowerCase() === String(session.email).toLowerCase());
      return res.status(200).json({
        authenticated: true,
        user: safeUser,
        jti: session.jti,
        expiresAt: new Date(session.exp * 1000).toISOString(),
        orders: myOrders,
        payments: myPayments
      });
    }

    // UPDATE client profile (saved to db/clients.json)
    if (action === 'profile' && req.method === 'PUT') {
      const session = await requireClient(req, res);
      if (!session) return;
      const body = await readBody(req);
      const clientsDoc = await readCollection('clients');
      const idx = clientsDoc.items.findIndex((c) => c.id === session.sub || String(c.email).toLowerCase() === String(session.email).toLowerCase());
      if (idx === -1) return res.status(404).json({ error: 'Client account not found.' });
      if (body.name) clientsDoc.items[idx].name = String(body.name).trim().slice(0, 100);
      if (typeof body.phone === 'string') clientsDoc.items[idx].phone = body.phone.trim().slice(0, 30);
      if (typeof body.address === 'string') clientsDoc.items[idx].address = body.address.trim().slice(0, 260);
      if (typeof body.preferences === 'object' && body.preferences) clientsDoc.items[idx].preferences = body.preferences;
      clientsDoc.items[idx].updatedAt = new Date().toISOString();
      await writeCollection('clients', clientsDoc);
      const { passwordHash, ...safe } = clientsDoc.items[idx];
      return res.status(200).json({ ok: true, user: safe });
    }

    // CLIENT LOGOUT (revokes client JWT)
    if (action === 'logout' && req.method === 'POST') {
      const session = await requireClient(req, res);
      if (!session) return;
      await revokeClientSession(session.jti);
      return res.status(200).json({ ok: true, revokedJti: session.jti });
    }

    return res.status(400).json({ error: 'Unknown client auth action.' });
  } catch (err) {
    console.error('/api/client-auth error:', err);
    return res.status(500).json({ error: err?.message || 'Internal server error.' });
  }
}
