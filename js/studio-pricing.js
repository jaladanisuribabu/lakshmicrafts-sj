/* lakshmicrafts.sj — Live Cloud Database Sync (Client Catalog + Admin JWT API Client)
 * - Client pages read public catalog from GET /api/public?type=catalog (pricing, samples, contact).
 * - Admin edits require a valid per-login HS256 JWT token via /api/auth + /api/admin.
 * - Falls back smoothly to local defaults if opened offline via launch.bat.
 */
(function () {
  'use strict';
  var PRICING_KEY = 'lc_pricing_v1';
  var TOKEN_KEY = 'lc_admin_jwt';
  var SESSION_KEY = 'lc_admin_session';

  var DEFAULT_PRICING = {
    updatedAt: null,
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

  function cloneDefaults() { return JSON.parse(JSON.stringify(DEFAULT_PRICING)); }
  function esc(str) { return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmtINR(num, unit) {
    var s = '₹' + Math.round(Number(num) || 0).toLocaleString('en-IN');
    return unit ? (s + ' ' + unit) : s;
  }

  // ---- Local cache helpers ----
  function loadLocal() {
    try {
      var raw = localStorage.getItem(PRICING_KEY);
      if (!raw) return cloneDefaults();
      var p = JSON.parse(raw);
      return (p && Array.isArray(p.items) && p.items.length) ? p : cloneDefaults();
    } catch (e) { return cloneDefaults(); }
  }

  function applyPricing(data) {
    var items = (data && Array.isArray(data.items) && data.items.length) ? data.items : DEFAULT_PRICING.items;
    var track1 = items.filter(function (i) { return Number(i.track) !== 2; });
    var track2 = items.filter(function (i) { return Number(i.track) === 2; });

    var tbody = document.querySelector('#pricing-table tbody');
    if (tbody) {
      tbody.innerHTML = track1.map(function (it) {
        var std = Number(it.price) || 0;
        var dep = Math.round(std * 0.5);
        var rush = Math.round(std * 1.25);
        var isAlbum = /wedding/i.test(it.category || '');
        var rowCls = isAlbum ? 'bg-surface-container hover:bg-surface-container-high transition-colors' : 'hover:bg-surface-container transition-colors';
        var catCls = isAlbum ? 'text-ember' : 'text-on-surface-variant';
        return '<tr class="' + rowCls + '">' +
          '<td class="py-4 px-5"><span class="font-label text-label-sm uppercase ' + catCls + '">' + esc(it.category) + '</span></td>' +
          '<td class="py-4 px-5"><span class="font-body text-body-md text-on-surface">' + esc(it.name) + '</span></td>' +
          '<td class="py-4 px-5 tabular-nums"><span class="font-body text-body-md text-on-surface">' + fmtINR(std, it.unit) + '</span></td>' +
          '<td class="py-4 px-5 tabular-nums"><span class="font-body text-body-md text-on-surface-variant">' + fmtINR(dep, it.unit) + '</span></td>' +
          '<td class="py-4 px-5 tabular-nums"><span class="font-body text-body-md text-on-surface-variant">' + fmtINR(rush, it.unit) + '</span></td>' +
          '<td class="py-4 px-5 tabular-nums"><span class="font-body text-body-md text-on-surface-variant">' + esc(it.turnaround) + '</span></td>' +
          '<td class="py-4 px-5"><a href="../order-proofing/OrderProofing.html" class="font-label text-label-md text-ember hover:underline">Select →</a></td>' +
          '</tr>';
      }).join('');
    }

    var retSection = document.getElementById('retainers');
    if (retSection) {
      var retGrid = retSection.querySelector('.grid');
      if (retGrid && track2.length) {
        retGrid.innerHTML = track2.map(function (it) {
          var isFeat = !!it.featured;
          return '<article class="card-3d rounded-xl ' + (isFeat ? 'bg-surface-container border border-ember' : 'bg-surface-container-low border border-outline-variant') + ' p-6 flex flex-col justify-between gap-6">' +
            '<div class="flex flex-col gap-3">' +
              '<span class="font-label text-label-sm uppercase text-ember">' + esc(it.category) + '</span>' +
              '<div class="flex items-center gap-2"><span class="font-display text-display-md-mobile lg:text-display-md text-on-surface tabular-nums">' + fmtINR(it.price, '') + '</span><span class="font-body text-body-md text-on-surface-variant">' + esc(it.unit || '/ month') + '</span></div>' +
              '<p class="font-body text-body-md text-on-surface-variant">' + esc(it.desc || 'Priority creative delivery with native source files.') + '</p>' +
            '</div>' +
            '<a href="../order-proofing/OrderProofing.html" class="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full ' + (isFeat ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface border border-outline-variant hover:border-ember') + ' font-label text-label-lg w-fit whitespace-nowrap"><span>' + esc(it.name || 'Start Retainer') + '</span><span class="material-symbols-outlined text-title-md">arrow_forward</span></a></article>';
        }).join('');
      }
    }

    var mobHost = document.getElementById('lc-mobile-pricing-host');
    if (mobHost) {
      var groups = {};
      track1.forEach(function (it) { var g = it.category || 'Services'; if (!groups[g]) groups[g] = []; groups[g].push(it); });
      var html = Object.keys(groups).map(function (gName) {
        return '<div class="flex flex-col gap-2.5"><h2 class="font-label text-label-sm uppercase text-ember pt-2">' + esc(gName) + '</h2>' +
          groups[gName].map(function (it) {
            var std = Number(it.price) || 0;
            return '<div class="rounded-xl border border-outline-variant bg-surface-container-low p-4 flex flex-col gap-1.5">' +
              '<div class="flex items-start justify-between gap-2"><span class="font-title text-title-md text-on-surface">' + esc(it.name) + '</span><span class="font-headline text-headline-sm text-on-surface tabular-nums shrink-0">' + fmtINR(std, it.unit) + '</span></div>' +
              '<span class="font-body text-body-sm text-on-surface-variant">50% deposit ' + fmtINR(Math.round(std * 0.5), it.unit) + ' · Rush ' + fmtINR(Math.round(std * 1.25), it.unit) + ' · ' + esc(it.turnaround) + '</span></div>';
          }).join('') + '</div>';
      }).join('');
      var retHtml = track2.map(function (it) {
        return '<div class="rounded-xl border ' + (it.featured ? 'border-ember bg-surface-container' : 'border-outline-variant bg-surface-container-low') + ' p-4 flex items-center justify-between gap-3">' +
          '<div class="flex flex-col gap-0.5"><span class="font-label text-[10px] uppercase text-ember">' + esc(it.category) + '</span><span class="font-body text-body-sm text-on-surface-variant">' + esc(it.desc || '') + '</span></div>' +
          '<span class="font-headline text-headline-sm text-on-surface tabular-nums shrink-0">' + fmtINR(it.price, '/mo') + '</span></div>';
      }).join('');
      mobHost.innerHTML = html + '<div class="flex flex-col gap-2.5"><h2 class="font-label text-label-sm uppercase text-ember pt-2">Monthly Design Retainers</h2>' + retHtml + '</div>';
    }
  }

  function applySamples(samples) {
    if (!Array.isArray(samples) || !samples.length) return;
    samples.forEach(function (s) {
      if (!s.slot || !s.url) return;
      document.querySelectorAll('img[src*="/assets/samples/' + s.slot + '"]').forEach(function (img) {
        var target = /^https?:|^data:|^\/assets\//.test(s.url) ? s.url : ('../../' + s.url.replace(/^\//, ''));
        if (target.indexOf('/assets/') === 0) target = '../..' + target;
        img.src = target;
        if (s.alt) img.alt = s.alt;
      });
    });
  }

  function applyToClientPage() {
    applyPricing(loadLocal());
    // Fetch live cloud catalog from Vercel Blob Database
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      fetch('/api/public?type=catalog', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (cat) {
          if (!cat) return;
          if (Array.isArray(cat.pricing) && cat.pricing.length) {
            var doc = { updatedAt: cat.pricingUpdatedAt, items: cat.pricing };
            try { localStorage.setItem(PRICING_KEY, JSON.stringify(doc)); } catch (e) {}
            applyPricing(doc);
          }
          if (Array.isArray(cat.samples)) applySamples(cat.samples);
        })
        .catch(function () {});
    }
  }

  // ---- Admin JWT API Client ----
  function getToken() { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
  function getSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; } }
  function clearSession() { try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(SESSION_KEY); } catch (e) {} }

  async function apiReq(url, opts) {
    opts = opts || {};
    var headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    var tok = getToken();
    if (tok) headers.Authorization = 'Bearer ' + tok;
    var res = await fetch(url, Object.assign({}, opts, { headers: headers, cache: 'no-store' }));
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) {
      var err = new Error(data.error || ('HTTP ' + res.status));
      err.status = res.status;
      if (res.status === 401 && url.indexOf('/api/admin') === 0) clearSession();
      throw err;
    }
    return data;
  }

  window.LCAdminAPI = {
    getToken: getToken,
    getSession: getSession,
    clearSession: clearSession,
    login: async function (email, password) {
      var data = await apiReq('/api/auth?action=login', {
        method: 'POST',
        body: JSON.stringify({ email: email, password: password })
      });
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(SESSION_KEY, JSON.stringify(data));
      return data;
    },
    me: function () { return apiReq('/api/auth?action=me'); },
    logout: async function () {
      try { await apiReq('/api/auth?action=logout', { method: 'POST' }); } catch (e) {}
      clearSession();
    },
    changePassword: function (currentPassword, newPassword) {
      return apiReq('/api/auth?action=change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: currentPassword, newPassword: newPassword })
      });
    },
    getCollection: function (name, reveal) {
      return apiReq('/api/admin?collection=' + encodeURIComponent(name) + (reveal ? '&reveal=1' : ''));
    },
    addItem: function (name, item) {
      return apiReq('/api/admin?collection=' + encodeURIComponent(name), { method: 'POST', body: JSON.stringify(item) });
    },
    updateItem: function (name, item) {
      return apiReq('/api/admin?collection=' + encodeURIComponent(name), { method: 'PUT', body: JSON.stringify(item) });
    },
    replaceAll: function (name, items) {
      return apiReq('/api/admin?collection=' + encodeURIComponent(name), { method: 'PUT', body: JSON.stringify({ items: items }) });
    },
    deleteItem: function (name, id) {
      return apiReq('/api/admin?collection=' + encodeURIComponent(name) + '&id=' + encodeURIComponent(id), { method: 'DELETE' });
    }
  };

  window.LCClientAPI = (function () {
    var CTK = 'lc_client_jwt', CUSER = 'lc_client_user';
    function getToken() { try { return localStorage.getItem(CTK) || ''; } catch (e) { return ''; } }
    function getUser() { try { return JSON.parse(localStorage.getItem(CUSER) || 'null'); } catch (e) { return null; } }
    function clear() { try { localStorage.removeItem(CTK); localStorage.removeItem(CUSER); } catch (e) {} }
    async function req(url, opts) {
      opts = opts || {};
      var headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
      var t = getToken();
      if (t) headers.Authorization = 'Bearer ' + t;
      var r = await fetch(url, Object.assign({}, opts, { headers: headers, cache: 'no-store' }));
      var d = await r.json().catch(function () { return {}; });
      if (!r.ok) {
        var e = new Error(d.error || ('HTTP ' + r.status));
        e.status = r.status;
        if (r.status === 401) clear();
        throw e;
      }
      return d;
    }
    return {
      getToken: getToken,
      getUser: getUser,
      clear: clear,
      register: async function (name, email, phone, password) {
        var d = await req('/api/client-auth?action=register', { method: 'POST', body: JSON.stringify({ name: name, email: email, phone: phone, password: password }) });
        localStorage.setItem(CTK, d.token);
        localStorage.setItem(CUSER, JSON.stringify(d));
        return d;
      },
      login: async function (email, password) {
        var d = await req('/api/client-auth?action=login', { method: 'POST', body: JSON.stringify({ email: email, password: password }) });
        localStorage.setItem(CTK, d.token);
        localStorage.setItem(CUSER, JSON.stringify(d));
        return d;
      },
      me: function () { return req('/api/client-auth?action=me'); },
      updateProfile: function (patch) { return req('/api/client-auth?action=profile', { method: 'PUT', body: JSON.stringify(patch) }); },
      logout: async function () {
        try { await req('/api/client-auth?action=logout', { method: 'POST' }); } catch (e) {}
        clear();
      }
    };
  })();

  window.LCStudioPricing = {
    KEY: PRICING_KEY,
    DEFAULT_PRICING: DEFAULT_PRICING,
    load: loadLocal,
    save: function (data) {
      data.updatedAt = new Date().toISOString();
      try { localStorage.setItem(PRICING_KEY, JSON.stringify(data)); } catch (e) {}
      applyPricing(data);
      return data;
    },
    reset: function () {
      try { localStorage.removeItem(PRICING_KEY); } catch (e) {}
      var d = cloneDefaults(); applyPricing(d); return d;
    },
    fmtINR: fmtINR,
    applyToClientPage: applyToClientPage
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyToClientPage);
  } else {
    applyToClientPage();
  }
  window.addEventListener('storage', function (e) {
    if (e.key === PRICING_KEY) applyPricing(loadLocal());
  });
})();
