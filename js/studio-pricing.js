/* lakshmicrafts.sj — Live Admin-to-Client Pricing Engine
 * Shared source of truth for Track 1 (Project & Batch Packages) and Track 2 (Monthly Retainers).
 * Admin edits save to localStorage ('lc_pricing_v1') and immediately reflect across
 * ServicesPricing.html, ServicesPricingMobile.html, and embedded Services.html hubs.
 */
(function () {
  'use strict';
  var KEY = 'lc_pricing_v1';

  var DEFAULT_PRICING = {
    updatedAt: null,
    items: [
      { id: 'wa-20',  track: 1, category: 'Wedding Album', name: '20-Spread Editorial Layout', price: 6500, unit: '', turnaround: '5–7 days' },
      { id: 'wa-35',  track: 1, category: 'Wedding Album', name: '35-Spread Luxury Coffee-Table', price: 12000, unit: '', turnaround: '7–10 days' },
      { id: 'wa-full',track: 1, category: 'Wedding Album', name: 'Full Wedding Suite + Parent Books', price: 18000, unit: '', turnaround: '10–12 days' },
      { id: 'pe-clip',track: 1, category: 'Photo Editing', name: 'Basic Clipping & Background Removal', price: 40, unit: '/ img', turnaround: '24 hours' },
      { id: 'pe-ecom',track: 1, category: 'Photo Editing', name: 'Standard E-Commerce Retouch', price: 120, unit: '/ img', turnaround: '24–48 hours' },
      { id: 'pe-high',track: 1, category: 'Photo Editing', name: 'High-End Portrait Retouch', price: 350, unit: '/ img', turnaround: '48 hours' },
      { id: 'pe-50',  track: 1, category: 'Photo Editing', name: '50-Image Batch Pack (No Subscription)', price: 4500, unit: '', turnaround: '3–4 days' },
      { id: 'ps-1',   track: 1, category: 'Poster Design', name: 'Single Event / Promo Poster', price: 2500, unit: '', turnaround: '48 hours' },
      { id: 'ps-4',   track: 1, category: 'Poster Design', name: '4-Variation Brand Campaign Pack', price: 7500, unit: '', turnaround: '4–5 days' },
      { id: 'lg-ess', track: 1, category: 'Brand Logo', name: 'Human-Authored Logo Essentials', price: 12000, unit: '', turnaround: '5–7 days' },
      { id: 'lg-kit', track: 1, category: 'Brand Logo', name: 'Complete Brand Launch Kit (Logo + Posters)', price: 28000, unit: '', turnaround: '10–14 days' },
      { id: 'ret-gr', track: 2, category: 'Growth Brand Retainer · 1 Active Task', name: 'Start Growth Retainer', price: 25000, unit: '/ month', turnaround: '48h avg', desc: 'Unlimited revisions, 48-hour average updates, native source files, and a 15-day satisfaction guarantee.', featured: false },
      { id: 'ret-ag', track: 2, category: 'Agency & Studio Partner · 2 Active Tasks', name: 'Start Studio Partner', price: 45000, unit: '/ month', turnaround: 'Priority', desc: 'Priority queue for parallel wedding album spreads, campaign posters, and batch photo retouching.', featured: true }
    ]
  };

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_PRICING));
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return cloneDefaults();
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.items) || !parsed.items.length) return cloneDefaults();
      return parsed;
    } catch (e) {
      return cloneDefaults();
    }
  }

  function save(data) {
    data.updatedAt = new Date().toISOString();
    localStorage.setItem(KEY, JSON.stringify(data));
    applyToClientPage();
    return data;
  }

  function reset() {
    try { localStorage.removeItem(KEY); } catch (e) {}
    applyToClientPage();
    return cloneDefaults();
  }

  function fmtINR(num, unit) {
    var val = Math.round(Number(num) || 0);
    var s = '₹' + val.toLocaleString('en-IN');
    return unit ? (s + ' ' + unit) : s;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function applyToClientPage() {
    var data = load();
    var track1 = data.items.filter(function (i) { return Number(i.track) !== 2; });
    var track2 = data.items.filter(function (i) { return Number(i.track) === 2; });

    // 1. Desktop ServicesPricing.html — Track 1 table body
    var tbody = document.querySelector('#pricing-table tbody');
    if (tbody) {
      tbody.innerHTML = track1.map(function (it) {
        var std = Number(it.price) || 0;
        var dep = Math.round(std * 0.5);
        var rush = Math.round(std * 1.25);
        var isAlbum = /wedding/i.test(it.category || '');
        var rowCls = isAlbum
          ? 'bg-surface-container hover:bg-surface-container-high transition-colors duration-state-change'
          : 'hover:bg-surface-container transition-colors duration-state-change';
        var catCls = isAlbum ? 'text-ember' : 'text-on-surface-variant';
        return '<tr class="' + rowCls + '">' +
          '<td class="py-4 px-5"><span data-design-text-token="label-sm" class="font-label text-label-sm uppercase ' + catCls + '">' + esc(it.category) + '</span></td>' +
          '<td class="py-4 px-5"><span data-design-text-token="body-md" class="font-body text-body-md text-on-surface">' + esc(it.name) + '</span></td>' +
          '<td class="py-4 px-5 tabular-nums"><span data-design-text-token="body-md" class="font-body text-body-md text-on-surface">' + fmtINR(std, it.unit) + '</span></td>' +
          '<td class="py-4 px-5 tabular-nums"><span data-design-text-token="body-md" class="font-body text-body-md text-on-surface-variant">' + fmtINR(dep, it.unit) + '</span></td>' +
          '<td class="py-4 px-5 tabular-nums"><span data-design-text-token="body-md" class="font-body text-body-md text-on-surface-variant">' + fmtINR(rush, it.unit) + '</span></td>' +
          '<td class="py-4 px-5 tabular-nums"><span data-design-text-token="body-md" class="font-body text-body-md text-on-surface-variant">' + esc(it.turnaround) + '</span></td>' +
          '<td class="py-4 px-5"><a href="../order-proofing/OrderProofing.html" class="font-label text-label-md text-ember hover:underline">Select →</a></td>' +
          '</tr>';
      }).join('');
    }

    // 2. Desktop ServicesPricing.html — Track 2 retainer cards
    var retSection = document.getElementById('retainers');
    if (retSection) {
      var retGrid = retSection.querySelector('.grid');
      if (retGrid && track2.length) {
        retGrid.innerHTML = track2.map(function (it) {
          var isFeat = !!it.featured;
          var cardCls = isFeat
            ? 'card-3d rounded-xl bg-surface-container border border-ember p-6 flex flex-col justify-between gap-6'
            : 'card-3d rounded-xl bg-surface-container-low border border-outline-variant p-6 flex flex-col justify-between gap-6';
          var btnCls = isFeat
            ? 'inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-primary text-on-primary font-label text-label-lg transition-transform duration-state-change hover:-translate-y-0.5 w-fit whitespace-nowrap'
            : 'inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-surface-container text-on-surface border border-outline-variant font-label text-label-lg hover:border-ember transition-colors duration-state-change w-fit whitespace-nowrap';
          return '<article class="' + cardCls + '">' +
            '<div class="flex flex-col gap-3">' +
              '<span class="font-label text-label-sm uppercase text-ember">' + esc(it.category) + '</span>' +
              '<div class="flex items-center gap-2">' +
                '<span class="font-display text-display-md-mobile lg:text-display-md text-on-surface tabular-nums">' + fmtINR(it.price, '') + '</span>' +
                '<span class="font-body text-body-md text-on-surface-variant">' + esc(it.unit || '/ month') + '</span>' +
              '</div>' +
              '<p class="font-body text-body-md text-on-surface-variant">' + esc(it.desc || 'Priority creative delivery with native source files.') + '</p>' +
            '</div>' +
            '<a href="../order-proofing/OrderProofing.html" class="' + btnCls + '">' +
              '<span>' + esc(it.name || 'Start Retainer') + '</span>' +
              '<span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>' +
            '</a></article>';
        }).join('');
      }
    }

    // 3. Mobile ServicesPricingMobile.html — Dynamic hook container if present
    var mobHost = document.getElementById('lc-mobile-pricing-host');
    if (mobHost) {
      var groups = {};
      track1.forEach(function (it) {
        var g = it.category || 'Services';
        if (!groups[g]) groups[g] = [];
        groups[g].push(it);
      });
      var html = Object.keys(groups).map(function (gName) {
        var cards = groups[gName].map(function (it) {
          var std = Number(it.price) || 0;
          var dep = Math.round(std * 0.5);
          var rush = Math.round(std * 1.25);
          return '<div class="rounded-xl border border-outline-variant bg-surface-container-low p-4 flex flex-col gap-1.5">' +
            '<div class="flex items-start justify-between gap-2">' +
              '<span class="font-title text-title-md text-on-surface">' + esc(it.name) + '</span>' +
              '<span class="font-headline text-headline-sm text-on-surface tabular-nums shrink-0">' + fmtINR(std, it.unit) + '</span>' +
            '</div>' +
            '<span class="font-body text-body-sm text-on-surface-variant">50% deposit ' + fmtINR(dep, it.unit) + ' · Rush ' + fmtINR(rush, it.unit) + ' · ' + esc(it.turnaround) + '</span>' +
          '</div>';
        }).join('');
        return '<div class="flex flex-col gap-2.5"><h2 class="font-label text-label-sm uppercase text-ember pt-2">' + esc(gName) + '</h2>' + cards + '</div>';
      }).join('');
      var retHtml = track2.map(function (it) {
        return '<div class="rounded-xl border ' + (it.featured ? 'border-ember bg-surface-container' : 'border-outline-variant bg-surface-container-low') + ' p-4 flex items-center justify-between gap-3">' +
          '<div class="flex flex-col gap-0.5"><span class="font-label text-[10px] uppercase text-ember">' + esc(it.category) + '</span><span class="font-body text-body-sm text-on-surface-variant">' + esc(it.desc || '') + '</span></div>' +
          '<span class="font-headline text-headline-sm text-on-surface tabular-nums shrink-0">' + fmtINR(it.price, '/mo') + '</span></div>';
      }).join('');
      mobHost.innerHTML = html + '<div class="flex flex-col gap-2.5"><h2 class="font-label text-label-sm uppercase text-ember pt-2">Monthly Design Retainers</h2>' + retHtml + '</div>';
    }
  }

  window.LCStudioPricing = {
    KEY: KEY,
    DEFAULT_PRICING: DEFAULT_PRICING,
    load: load,
    save: save,
    reset: reset,
    fmtINR: fmtINR,
    applyToClientPage: applyToClientPage
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyToClientPage);
  } else {
    applyToClientPage();
  }
  // Auto-update open client tabs immediately when Admin saves new prices
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) applyToClientPage();
  });
})();
