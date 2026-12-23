import crypto from 'node:crypto';
import { readBody, readCollection, writeCollection, setNoCache } from './_lib/db.js';

export default async function handler(req, res) {
  setNoCache(res);
  try {
    const type = String(req.query?.type || 'catalog').toLowerCase();

    // Public read-only catalog for Client Portal (NEVER includes secrets/API keys/orders/payments/admin hashes)
    if (req.method === 'GET' && type === 'catalog') {
      const [pricing, samples, reviews, apiKeys] = await Promise.all([
        readCollection('pricing'),
        readCollection('samples'),
        readCollection('reviews'),
        readCollection('api_keys')
      ]);

      const contactEntry = (id, fallback) => {
        const found = (apiKeys.items || []).find((k) => k.id === id && !k.secret);
        return found && found.value ? String(found.value) : fallback;
      };

      const phone = contactEntry('studio_phone', '9704165334');
      const instagram = contactEntry('instagram_handle', '@lakshmicrafts.sj');

      return res.status(200).json({
        pricing: pricing.items,
        pricingUpdatedAt: pricing.updatedAt,
        samples: samples.items,
        samplesUpdatedAt: samples.updatedAt,
        reviews: reviews.items,
        contact: {
          phone,
          instagram,
          email: apiKeys.publicContact?.email || 'hello@lakshmicrafts.sj'
        }
      });
    }

    // Public client order + payment logging
    if (req.method === 'POST' && type === 'order') {
      const body = await readBody(req);
      const client = String(body.client || 'Guest Client').trim().slice(0, 120);
      const phone = String(body.phone || '').trim().slice(0, 40);
      const email = String(body.email || '').trim().slice(0, 120);
      const service = String(body.service || 'Studio Commission').trim().slice(0, 160);
      const amount = Math.max(0, Math.round(Number(body.amount) || 0));
      const method = String(body.method || 'UPI').trim().slice(0, 60);
      const orderId = 'LC-' + (2050 + crypto.randomInt(100, 899));
      const receiptId = 'RCPT-' + orderId.slice(3);
      const now = new Date().toISOString();

      const ordersDoc = await readCollection('orders');
      ordersDoc.items.unshift({
        id: orderId,
        client,
        phone,
        email,
        service,
        total: amount,
        depositPaid: body.paid ? amount : 0,
        status: body.paid ? 'Paid · In Queue' : 'Pending Deposit',
        createdAt: now
      });
      await writeCollection('orders', ordersDoc);

      if (body.paid) {
        const payDoc = await readCollection('payments');
        payDoc.items.unshift({
          id: receiptId,
          orderId,
          client,
          method,
          amount,
          status: 'Paid',
          paidAt: now
        });
        await writeCollection('payments', payDoc);
      }

      return res.status(201).json({ ok: true, orderId, receiptId });
    }

    // Public client review submission
    if (req.method === 'POST' && type === 'review') {
      const body = await readBody(req);
      const name = String(body.name || '').trim().slice(0, 80);
      const category = String(body.category || 'Wedding Album').trim().slice(0, 60);
      const comment = String(body.comment || '').trim().slice(0, 600);
      const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)));
      if (!name || !comment) {
        return res.status(400).json({ error: 'Name and review comment are required.' });
      }
      const reviewsDoc = await readCollection('reviews');
      const item = {
        id: 'rev-' + crypto.randomUUID().slice(0, 8),
        name,
        category,
        rating,
        comment,
        createdAt: new Date().toISOString()
      };
      reviewsDoc.items.unshift(item);
      await writeCollection('reviews', reviewsDoc);
      return res.status(201).json({ ok: true, item });
    }

    return res.status(400).json({ error: 'Unsupported public endpoint.' });
  } catch (err) {
    console.error('/api/public error:', err);
    return res.status(500).json({ error: err?.message || 'Internal server error.' });
  }
}
