import { get, put } from '@vercel/blob';

const ALLOWED_COLLECTIONS = new Set([
  'pricing',
  'samples',
  'orders',
  'payments',
  'reviews',
  'clients',
  'client_sessions',
  'api_keys',
  'admin_users',
  'sessions'
]);

export function isValidCollection(name) {
  return ALLOWED_COLLECTIONS.has(String(name || ''));
}

export function getDefaultCollectionData(name) {
  switch (name) {
    case 'pricing':
      return {
        updatedAt: new Date().toISOString(),
        items: [
          { id: 'wa-20',   track: 1, category: 'Wedding Album', name: '20-Spread Editorial Layout', price: 6500, unit: '', turnaround: '5–7 days' },
          { id: 'wa-35',   track: 1, category: 'Wedding Album', name: '35-Spread Luxury Coffee-Table', price: 12000, unit: '', turnaround: '7–10 days' },
          { id: 'wa-full', track: 1, category: 'Wedding Album', name: 'Full Wedding Suite + Parent Books', price: 18000, unit: '', turnaround: '10–12 days' },
          { id: 'pe-clip', track: 1, category: 'Photo Editing', name: 'Basic Clipping & Background Removal', price: 40, unit: '/ img', turnaround: '24 hours' },
          { id: 'pe-ecom', track: 1, category: 'Photo Editing', name: 'Standard E-Commerce Retouch', price: 120, unit: '/ img', turnaround: '24–48 hours' },
          { id: 'pe-high', track: 1, category: 'Photo Editing', name: 'High-End Portrait Retouch', price: 350, unit: '/ img', turnaround: '48 hours' },
          { id: 'pe-50',   track: 1, category: 'Photo Editing', name: '50-Image Batch Pack (No Subscription)', price: 4500, unit: '', turnaround: '3–4 days' },
          { id: 'ps-1',    track: 1, category: 'Poster Design', name: 'Single Event / Promo Poster', price: 2500, unit: '', turnaround: '48 hours' },
          { id: 'ps-4',    track: 1, category: 'Poster Design', name: '4-Variation Brand Campaign Pack', price: 7500, unit: '', turnaround: '4–5 days' },
          { id: 'lg-ess',  track: 1, category: 'Brand Logo', name: 'Human-Authored Logo Essentials', price: 12000, unit: '', turnaround: '5–7 days' },
          { id: 'lg-kit',  track: 1, category: 'Brand Logo', name: 'Complete Brand Launch Kit (Logo + Posters)', price: 28000, unit: '', turnaround: '10–14 days' },
          { id: 'ret-gr',  track: 2, category: 'Growth Brand Retainer · 1 Active Task', name: 'Start Growth Retainer', price: 25000, unit: '/ month', turnaround: '48h avg', desc: 'Unlimited revisions, 48-hour average updates, native source files, and a 15-day satisfaction guarantee.', featured: false },
          { id: 'ret-ag',  track: 2, category: 'Agency & Studio Partner · 2 Active Tasks', name: 'Start Studio Partner', price: 45000, unit: '/ month', turnaround: 'Priority', desc: 'Priority queue for parallel wedding album spreads, campaign posters, and batch photo retouching.', featured: true }
        ]
      };
    case 'samples':
      return {
        updatedAt: new Date().toISOString(),
        items: [
          { id: 'img-album-flatlay', slot: 'wedding-album-flatlay', title: 'Linen-Bound Wedding Album Flat-Lay', category: 'Wedding Album', url: '/assets/samples/wedding-album-flatlay.jpg', alt: 'Editorial wedding album spread flat-lay' },
          { id: 'img-jewelry',       slot: 'jewelry-retouch',       title: 'Bridal Gold & Diamond Jewelry Retouch', category: 'Photo Editing', url: '/assets/samples/jewelry-retouch.jpg', alt: 'Macro bridal gold and diamond jewelry retouching' },
          { id: 'img-poster',        slot: 'brand-poster',          title: 'Campaign Key Art & Brand Poster', category: 'Poster Design', url: '/assets/samples/brand-poster.jpg', alt: 'Editorial brand campaign poster series' },
          { id: 'img-logo',          slot: 'logo-stationery',       title: 'Obsidian Brand Logo Stationery Kit', category: 'Brand Logo', url: '/assets/samples/logo-stationery.jpg', alt: 'Embossed dark obsidian brand logo stationery kit' },
          { id: 'img-spread',        slot: 'wedding-spread-layout', title: 'Panoramic Wedding Spread Layout', category: 'Wedding Album', url: '/assets/samples/wedding-spread-layout.jpg', alt: 'Editorial wedding spread layout' },
          { id: 'img-cover',         slot: 'wedding-album-cover',   title: 'Burgundy Velvet Heirloom Album Cover', category: 'Wedding Album', url: '/assets/samples/wedding-album-cover.jpg', alt: 'Heirloom wedding album cover' }
        ]
      };
    case 'orders':
      return {
        updatedAt: new Date().toISOString(),
        items: [
          { id: 'LC-2045', client: 'Ananya & Vikram', phone: '+91 97041 65334', email: 'ananya.vikram@example.com', service: '35-Spread Luxury Coffee-Table', total: 12000, depositPaid: 6000, status: 'In Proofing', createdAt: '2026-12-20T09:15:00.000Z' },
          { id: 'LC-2046', client: 'Meera & Rohan', phone: '+91 98480 22114', email: 'meera.rohan@example.com', service: '20-Spread Editorial Layout', total: 6500, depositPaid: 3250, status: 'Editing', createdAt: '2026-12-21T14:20:00.000Z' },
          { id: 'LC-2047', client: 'Kala Jewellers', phone: '+91 99120 88441', email: 'brand@kalajewellers.in', service: '50-Image Batch Pack', total: 4500, depositPaid: 4500, status: 'Delivered', createdAt: '2026-12-22T11:05:00.000Z' }
        ]
      };
    case 'payments':
      return {
        updatedAt: new Date().toISOString(),
        items: [
          { id: 'RCPT-2045', orderId: 'LC-2045', client: 'Ananya & Vikram', method: 'Google Pay (UPI)', amount: 6000, status: 'Paid', paidAt: '2026-12-20T09:18:00.000Z' },
          { id: 'RCPT-2046', orderId: 'LC-2046', client: 'Meera & Rohan', method: 'PhonePe (UPI)', amount: 3250, status: 'Paid', paidAt: '2026-12-21T14:25:00.000Z' },
          { id: 'RCPT-2047', orderId: 'LC-2047', client: 'Kala Jewellers', method: 'Razorpay', amount: 4500, status: 'Paid', paidAt: '2026-12-22T11:10:00.000Z' }
        ]
      };
    case 'reviews':
      return {
        updatedAt: new Date().toISOString(),
        items: [
          { id: 'rev-1', name: 'Ananya & Vikram', category: 'Wedding Album', rating: 5, comment: 'Every spread felt like a movie frame. Got our first proof in 42 hours!', createdAt: '2026-12-18T10:00:00.000Z' },
          { id: 'rev-2', name: 'Kala Jewellers', category: 'Photo Editing', rating: 5, comment: 'Clean gold highlights and zero dust. Our catalogue conversions jumped immediately.', createdAt: '2026-12-19T12:30:00.000Z' },
          { id: 'rev-3', name: 'Rohan Studio', category: 'Brand Logo', rating: 5, comment: '100% custom typography and fast revisions via WhatsApp.', createdAt: '2026-12-21T16:45:00.000Z' }
        ]
      };
    case 'api_keys':
      return {
        updatedAt: new Date().toISOString(),
        publicContact: {
          phone: '+919704165334',
          whatsapp: '919704165334',
          instagram: '@lakshmicrafts.sj',
          email: 'hello@lakshmicrafts.sj'
        },
        items: [
          { id: 'razorpay_key_id', label: 'Razorpay Key ID', value: '', secret: false, note: 'Public checkout key (e.g. rzp_live_...)' },
          { id: 'razorpay_key_secret', label: 'Razorpay Key Secret', value: '', secret: true, note: 'Server-side verification secret' },
          { id: 'whatsapp_access_token', label: 'WhatsApp Cloud API Token', value: '', secret: true, note: 'Meta Graph API permanent token' },
          { id: 'whatsapp_phone_number_id', label: 'WhatsApp Phone Number ID', value: '', secret: false, note: 'Meta Business Phone ID' },
          { id: 'resend_api_key', label: 'Email Receipt API Key (Resend/SMTP)', value: '', secret: true, note: 'Used for PDF invoice emails' },
          { id: 'instagram_handle', label: 'Instagram Handle', value: '@lakshmicrafts.sj', secret: false, note: 'Public profile link' },
          { id: 'studio_phone', label: 'Call & WhatsApp Number', value: '9704165334', secret: false, note: 'Public studio contact number' }
        ]
      };
    case 'clients':
      return { updatedAt: new Date().toISOString(), items: [] };
    case 'client_sessions':
      return { updatedAt: new Date().toISOString(), items: [] };
    case 'admin_users':
      return { updatedAt: new Date().toISOString(), items: [] };
    case 'sessions':
      return { updatedAt: new Date().toISOString(), items: [] };
    default:
      return { updatedAt: new Date().toISOString(), items: [] };
  }
}

function blobPath(name) {
  return `db/${name}.json`;
}

export async function readCollection(name) {
  if (!isValidCollection(name)) {
    throw new Error(`Invalid collection: ${name}`);
  }
  try {
    const result = await get(blobPath(name), { access: 'private', useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) {
      const seed = getDefaultCollectionData(name);
      await writeCollection(name, seed);
      return seed;
    }
    const text = await new Response(result.stream).text();
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') {
      const seed = getDefaultCollectionData(name);
      await writeCollection(name, seed);
      return seed;
    }
    if (!Array.isArray(parsed.items)) parsed.items = [];
    return parsed;
  } catch (err) {
    // Missing blob on first boot -> initialize with defaults
    if (String(err?.message || '').match(/not\s*found|404|BlobNotFound/i)) {
      const seed = getDefaultCollectionData(name);
      await writeCollection(name, seed);
      return seed;
    }
    console.error(`readCollection(${name}) error:`, err);
    throw err;
  }
}

export async function writeCollection(name, data) {
  if (!isValidCollection(name)) {
    throw new Error(`Invalid collection: ${name}`);
  }
  const payload = {
    ...data,
    updatedAt: new Date().toISOString()
  };
  await put(blobPath(name), JSON.stringify(payload, null, 2), {
    access: 'private',
    contentType: 'application/json',
    allowOverwrite: true,
    addRandomSuffix: false
  });
  return payload;
}

export async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}

export function setNoCache(res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
}
