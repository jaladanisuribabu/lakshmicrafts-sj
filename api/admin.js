import crypto from 'node:crypto';
import { isValidCollection, readBody, readCollection, writeCollection, setNoCache } from './_lib/db.js';
import { requireAdmin, revokeSession } from './_lib/auth.js';

function maskSecret(val) {
  const s = String(val || '');
  if (!s) return '';
  if (s.length <= 6) return '••••••';
  return `${s.slice(0, 4)}••••${s.slice(-4)}`;
}

export default async function handler(req, res) {
  setNoCache(res);
  try {
    // STRICT ADMIN JWT CHECK — rejects missing/invalid/expired/revoked JWTs with 401
    const session = await requireAdmin(req, res);
    if (!session) return;

    const collection = String(req.query?.collection || 'overview').toLowerCase();

    if (collection === 'overview' && req.method === 'GET') {
      const names = ['pricing', 'samples', 'orders', 'payments', 'reviews', 'clients', 'client_sessions', 'admin_users', 'api_keys', 'sessions'];
      const results = await Promise.all(names.map((n) => readCollection(n)));
      const counts = {};
      names.forEach((n, i) => {
        counts[n] = { count: results[i].items.length, updatedAt: results[i].updatedAt };
      });
      return res.status(200).json({ ok: true, admin: session.email, jti: session.jti, counts });
    }

    if (!isValidCollection(collection)) {
      return res.status(400).json({ error: `Unknown collection: ${collection}` });
    }

    // READ collection
    if (req.method === 'GET') {
      const doc = await readCollection(collection);
      if (collection === 'admin_users' || collection === 'clients') {
        return res.status(200).json({
          updatedAt: doc.updatedAt,
          items: doc.items.map(({ passwordHash, ...safe }) => safe)
        });
      }
      if (collection === 'api_keys' && req.query?.reveal !== '1') {
        return res.status(200).json({
          updatedAt: doc.updatedAt,
          items: doc.items.map((k) => ({
            ...k,
            hasValue: Boolean(k.value),
            value: k.secret ? maskSecret(k.value) : k.value
          }))
        });
      }
      return res.status(200).json(doc);
    }

    // CREATE single item
    if (req.method === 'POST') {
      if (collection === 'admin_users' || collection === 'sessions') {
        return res.status(403).json({ error: 'Use /api/auth endpoints to manage admin users or login sessions.' });
      }
      const body = await readBody(req);
      const doc = await readCollection(collection);
      const item = {
        ...body,
        id: body.id ? String(body.id).trim() : `${collection.slice(0, 3)}-${crypto.randomUUID().slice(0, 8)}`,
        createdAt: body.createdAt || new Date().toISOString()
      };
      doc.items.unshift(item);
      const saved = await writeCollection(collection, doc);
      return res.status(201).json({ ok: true, item, updatedAt: saved.updatedAt });
    }

    // UPDATE single item or replace full collection items[]
    if (req.method === 'PUT') {
      if (collection === 'admin_users') {
        const body = await readBody(req);
        const doc = await readCollection('admin_users');
        const id = String(body.id || '').trim();
        if (!id || !body.approve) {
          return res.status(403).json({ error: 'Use /api/auth?action=change-password to change password, or send { id, approve: true }.' });
        }
        const idx = doc.items.findIndex((u) => u.id === id);
        if (idx === -1) return res.status(404).json({ error: 'Admin user not found.' });
        doc.items[idx].role = 'admin';
        doc.items[idx].status = 'Active';
        doc.items[idx].approvedAt = new Date().toISOString();
        const saved = await writeCollection('admin_users', doc);
        const { passwordHash, ...safe } = doc.items[idx];
        return res.status(200).json({ ok: true, item: safe, updatedAt: saved.updatedAt });
      }
      const body = await readBody(req);
      const doc = await readCollection(collection);

      if (Array.isArray(body.items)) {
        // Full collection replace (preserve masked secret values if client sends back mask)
        if (collection === 'api_keys') {
          const oldMap = new Map(doc.items.map((k) => [k.id, k]));
          doc.items = body.items.map((k) => {
            const prev = oldMap.get(k.id);
            const val = String(k.value || '');
            const keepOld = k.secret && prev && (val.includes('••••') || val === '__KEEP__');
            return { ...prev, ...k, value: keepOld ? prev.value : val };
          });
        } else {
          doc.items = body.items;
        }
        const saved = await writeCollection(collection, doc);
        return res.status(200).json({ ok: true, count: saved.items.length, updatedAt: saved.updatedAt });
      }

      const id = String(body.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Item id is required.' });
      const idx = doc.items.findIndex((x) => x.id === id);
      if (idx === -1) return res.status(404).json({ error: `Item ${id} not found in ${collection}.` });

      if (collection === 'api_keys' && doc.items[idx].secret && String(body.value || '').includes('••••')) {
        // Do not overwrite secret with its own mask
        const { value, ...rest } = body;
        doc.items[idx] = { ...doc.items[idx], ...rest };
      } else {
        doc.items[idx] = { ...doc.items[idx], ...body, updatedAt: new Date().toISOString() };
      }
      const saved = await writeCollection(collection, doc);
      return res.status(200).json({ ok: true, item: doc.items[idx], updatedAt: saved.updatedAt });
    }

    // DELETE item (or revoke JWT session)
    if (req.method === 'DELETE') {
      const id = String(req.query?.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Query parameter ?id=... is required.' });

      if (collection === 'sessions' || collection === 'client_sessions') {
        if (collection === 'sessions') {
          const ok = await revokeSession(id);
          return res.status(200).json({ ok, revokedJti: id });
        }
        const csDoc = await readCollection('client_sessions');
        let found = false;
        csDoc.items = csDoc.items.map((s) => {
          if (s.jti === id || s.id === id) { found = true; return { ...s, revoked: true, revokedAt: new Date().toISOString() }; }
          return s;
        });
        if (found) await writeCollection('client_sessions', csDoc);
        return res.status(200).json({ ok: found, revokedJti: id });
      }
      if (collection === 'admin_users') {
        return res.status(403).json({ error: 'Cannot delete admin account directly.' });
      }

      const doc = await readCollection(collection);
      const before = doc.items.length;
      doc.items = doc.items.filter((x) => x.id !== id);
      if (doc.items.length === before) {
        return res.status(404).json({ error: `Item ${id} not found.` });
      }
      const saved = await writeCollection(collection, doc);
      return res.status(200).json({ ok: true, deletedId: id, updatedAt: saved.updatedAt });
    }

    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    console.error('/api/admin error:', err);
    return res.status(500).json({ error: err?.message || 'Internal server error.' });
  }
}
