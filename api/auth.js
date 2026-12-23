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

    return res.status(400).json({ error: 'Unknown auth action.' });
  } catch (err) {
    console.error('/api/auth error:', err);
    return res.status(500).json({ error: err?.message || 'Internal server error.' });
  }
}
