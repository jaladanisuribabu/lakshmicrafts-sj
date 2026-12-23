import crypto from 'node:crypto';
import { readBody, readCollection, writeCollection, setNoCache } from './_lib/db.js';
import {
  ensureBootstrapAdmin,
  hashPassword,
  verifyPassword,
  signJwt,
  recordSession,
  revokeSession,
  requireAdmin
} from './_lib/auth.js';

export default async function handler(req, res) {
  setNoCache(res);
  try {
    const action = String(req.query?.action || '').toLowerCase();

    // REGISTER account (saved in db/admin_users.json — requires primary Admin approval to prevent takeover)
    if (action === 'register' && req.method === 'POST') {
      const body = await readBody(req);
      const name = String(body.name || '').trim().slice(0, 100);
      const email = String(body.email || '').trim().toLowerCase().slice(0, 140);
      const password = String(body.password || '');
      if (!name || !email || !email.includes('@')) {
        return res.status(400).json({ error: 'Valid name and email address are required.' });
      }
      if (password.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters.' });
      }
      const usersDoc = await ensureBootstrapAdmin();
      if (usersDoc.items.some((u) => String(u.email || '').toLowerCase() === email)) {
        return res.status(409).json({ error: 'Account already exists. Please sign in.' });
      }
      const newUser = {
        id: 'adm-' + crypto.randomUUID().slice(0, 8),
        name,
        email,
        role: 'pending',
        status: 'Pending Approval',
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString()
      };
      usersDoc.items.push(newUser);
      await writeCollection('admin_users', usersDoc);
      return res.status(201).json({
        ok: true,
        pending: true,
        id: newUser.id,
        email: newUser.email,
        message: 'Account saved in database. Pending approval by the primary Admin before access is enabled.'
      });
    }

    if (action === 'login' && req.method === 'POST') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required.' });
      }
      const usersDoc = await ensureBootstrapAdmin();
      const user = usersDoc.items.find((u) => String(u.email || '').toLowerCase() === email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return res.status(401).json({ error: 'Invalid admin email or password.' });
      }
      if (user.role === 'pending') {
        return res.status(403).json({ error: 'Your signup is saved in the database and pending approval by the primary Admin.' });
      }
      const { token, payload, expiresAt } = signJwt({
        email: user.email,
        role: user.role || 'admin',
        userId: user.id
      });
      await recordSession({ payload, req });
      return res.status(200).json({
        token,
        jti: payload.jti,
        email: user.email,
        name: user.name || 'Studio Admin',
        role: user.role || 'admin',
        issuedAt: new Date(payload.iat * 1000).toISOString(),
        expiresAt
      });
    }

    if (action === 'me' && req.method === 'GET') {
      const session = await requireAdmin(req, res);
      if (!session) return;
      return res.status(200).json({
        authenticated: true,
        email: session.email,
        role: session.role,
        jti: session.jti,
        issuedAt: new Date(session.iat * 1000).toISOString(),
        expiresAt: new Date(session.exp * 1000).toISOString()
      });
    }

    if (action === 'logout' && req.method === 'POST') {
      const session = await requireAdmin(req, res);
      if (!session) return;
      await revokeSession(session.jti);
      return res.status(200).json({ ok: true, revokedJti: session.jti });
    }

    if (action === 'change-password' && req.method === 'POST') {
      const session = await requireAdmin(req, res);
      if (!session) return;
      const body = await readBody(req);
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 8) {
        return res.status(400).json({ error: 'New password must be at least 8 characters.' });
      }
      const usersDoc = await readCollection('admin_users');
      const idx = usersDoc.items.findIndex((u) => u.id === session.sub || u.email === session.email);
      if (idx === -1) {
        return res.status(404).json({ error: 'Admin user not found.' });
      }
      if (!verifyPassword(currentPassword, usersDoc.items[idx].passwordHash)) {
        return res.status(401).json({ error: 'Current password is incorrect.' });
      }
      usersDoc.items[idx].passwordHash = hashPassword(newPassword);
      usersDoc.items[idx].passwordChangedAt = new Date().toISOString();
      await writeCollection('admin_users', usersDoc);
      return res.status(200).json({ ok: true, message: 'Admin password updated securely.' });
    }

    if (action === 'sync-primary-admin' && req.method === 'POST') {
      const session = await requireAdmin(req, res);
      if (!session) return;
      const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
      const envPass = process.env.ADMIN_PASSWORD || '';
      if (!envEmail || !envPass) {
        return res.status(500).json({ error: 'ADMIN_EMAIL / ADMIN_PASSWORD env vars are missing.' });
      }
      const now = new Date().toISOString();
      const usersDoc = {
        updatedAt: now,
        items: [
          {
            id: 'admin-1',
            email: envEmail,
            name: 'Primary Admin',
            role: 'admin',
            status: 'Active',
            passwordHash: hashPassword(envPass),
            createdAt: now,
            updatedAt: now
          }
        ]
      };
      await writeCollection('admin_users', usersDoc);
      const sessDoc = await readCollection('sessions');
      sessDoc.items = sessDoc.items.map((s) => ({ ...s, revoked: true, revokedAt: now }));
      await writeCollection('sessions', sessDoc);
      return res.status(200).json({ ok: true, email: envEmail, note: 'Primary admin updated and all prior sessions revoked.' });
    }

    return res.status(400).json({ error: 'Unknown auth action.' });
  } catch (err) {
    console.error('/api/auth error:', err);
    return res.status(500).json({ error: err?.message || 'Internal server error.' });
  }
}
