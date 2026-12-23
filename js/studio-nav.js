/* lakshmicrafts.sj — Non-intrusive All-Pages Directory & localStorage State Bridge
 * Does NOT modify any page's 3D canvas effects, .card-3d transforms, Tailwind config,
 * typography, colors, or existing inline scripts.
 */
(function () {
  'use strict';
  if (window.__LC_STUDIO_NAV_LOADED__) return;
  window.__LC_STUDIO_NAV_LOADED__ = true;

  var SCREENS = {
    client: [
      { key: 'studio-home', name: 'Studio Home (3D Hero)', icon: 'home', d: '../studio-home/StudioHome.html', m: '../studio-home-mobile/StudioHomeMobile.html' },
      { key: 'editing-showcase', name: 'Wedding & Editing Showcase', icon: 'photo_library', d: '../editing-showcase/EditingShowcase.html', m: '../editing-showcase-mobile/EditingShowcaseMobile.html' },
      { key: 'services-pricing', name: 'Services & INR Pricing', icon: 'payments', d: '../services-pricing/ServicesPricing.html', m: '../services-pricing-mobile/ServicesPricingMobile.html' },
      { key: 'order-proofing', name: 'Order & Client Proofing', icon: 'rate_review', d: '../order-proofing/OrderProofing.html', m: '../order-proofing-mobile/OrderProofingMobile.html' },
      { key: 'auth-portal', name: 'Client Login & Sign Up (OTP)', icon: 'verified_user', d: '../auth-portal/AuthPortal.html', m: '../auth-portal-mobile/AuthPortalMobile.html' },
      { key: 'client-reviews', name: 'Client Reviews & Instagram', icon: 'reviews', d: '../client-reviews/ClientReviews.html', m: '../client-reviews-mobile/ClientReviewsMobile.html' },
      { key: 'order-cart', name: 'Order Cart', icon: 'shopping_bag', d: '../order-cart/OrderCart.html', m: '../order-cart-mobile/OrderCartMobile.html' },
      { key: 'payments', name: 'Razorpay & UPI Payments', icon: 'account_balance_wallet', d: '../payments/Payments.html', m: '../payments-mobile/PaymentsMobile.html' }
    ],
    admin: [
      { key: 'admin-dashboard', name: 'Admin Overview', icon: 'dashboard', d: '../admin-dashboard/AdminDashboard.html', m: '../admin-dashboard-mobile/AdminDashboardMobile.html' },
      { key: 'admin-orders', name: 'Admin Orders', icon: 'receipt_long', d: '../admin-orders/AdminOrders.html', m: '../admin-orders-mobile/AdminOrdersMobile.html' },
      { key: 'admin-workflow', name: 'Admin Workflow', icon: 'view_kanban', d: '../admin-workflow/AdminWorkflow.html', m: '../admin-workflow-mobile/AdminWorkflowMobile.html' },
      { key: 'admin-clients', name: 'Clients Data Storage', icon: 'folder_shared', d: '../admin-clients/AdminClients.html', m: '../admin-clients-mobile/AdminClientsMobile.html' },
      { key: 'admin-crm', name: 'Admin CRM', icon: 'groups', d: '../admin-crm/AdminCrm.html', m: '../admin-crm-mobile/AdminCrmMobile.html' },
      { key: 'admin-database', name: 'Studio Database', icon: 'database', d: '../admin-database/AdminDatabase.html', m: '../admin-database-mobile/AdminDatabaseMobile.html' },
      { key: 'admin-whatsapp', name: 'WhatsApp Integration', icon: 'chat', d: '../admin-whatsapp/AdminWhatsapp.html', m: '../admin-whatsapp-mobile/AdminWhatsappMobile.html' }
    ]
  };

  var ALL = SCREENS.client.concat(SCREENS.admin);
  var path = (window.location.pathname || '').replace(/\\/g, '/');
  var isMobilePage = /-mobile\//i.test(path);
  var currentScreen = null;
  ALL.forEach(function (s) {
    if (path.indexOf('/' + s.key + '/') !== -1 || path.indexOf('/' + s.key + '-mobile/') !== -1) {
      currentScreen = s;
    }
  });

  // ---- Lightweight localStorage State Bridge ----
  function readStore(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function writeStore(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
  }

  // Expose tiny global API for integration/testing
  window.LCStudioStore = {
    getUser: function () { return readStore('lc_user', null); },
    setUser: function (u) { writeStore('lc_user', u); refreshStatus(); },
    clearUser: function () { try { localStorage.removeItem('lc_user'); } catch (e) {} refreshStatus(); },
    getOrders: function () { return readStore('lc_orders', []); },
    addOrder: function (o) {
      var list = readStore('lc_orders', []);
      list.unshift(o);
      writeStore('lc_orders', list.slice(0, 50));
      refreshStatus();
    },
    getLastCart: function () { return readStore('lc_cart_state', null); }
  };

  // Capture Auth sign-in/sign-up events safely without blocking inline logic
  function wireStateListeners() {
    var signupForm = document.getElementById('panel-signup');
    if (signupForm) {
      signupForm.addEventListener('submit', function () {
        setTimeout(function () {
          var status = document.getElementById('signup-status');
          if (status && /verified/i.test(status.textContent || '')) {
            var nameEl = document.getElementById('signup-name');
            var idEl = document.getElementById('signup-identifier');
            window.LCStudioStore.setUser({
              name: (nameEl && nameEl.value.trim()) || 'Studio Client',
              identifier: (idEl && idEl.value.trim()) || '',
              verifiedAt: new Date().toISOString()
            });
          }
        }, 60);
      });
    }

    var loginForm = document.getElementById('panel-login');
    if (loginForm) {
      loginForm.addEventListener('submit', function () {
        setTimeout(function () {
          var idEl = loginForm.querySelector('input[type="email"], input[type="tel"], input[type="text"]');
          var val = idEl && idEl.value.trim();
          if (val) {
            window.LCStudioStore.setUser({
              name: val.split('@')[0],
              identifier: val,
              verifiedAt: new Date().toISOString()
            });
          }
        }, 60);
      });
    }

    // Capture Razorpay/UPI payment completion
    var payBtn = document.getElementById('pay-now-btn');
    if (payBtn) {
      payBtn.addEventListener('click', function () {
        setTimeout(function () {
          var rcptPanel = document.getElementById('receipt-panel');
          if (rcptPanel && !rcptPanel.hidden) {
            var methodEl = document.getElementById('rcpt-method');
            var waEl = document.getElementById('rcpt-wa');
            var emailEl = document.getElementById('rcpt-email');
            var receiptId = '#RCPT-' + (2045 + window.LCStudioStore.getOrders().length);
            window.LCStudioStore.addOrder({
              receiptId: receiptId,
              orderId: '#LC-2045',
              method: (methodEl && methodEl.textContent.trim()) || 'UPI',
              whatsapp: (waEl && waEl.value.trim()) || '',
              email: (emailEl && emailEl.value.trim()) || '',
              amount: 9625,
              status: 'Paid',
              paidAt: new Date().toISOString()
            });
            showToast('Payment saved · ' + receiptId + ' logged to Studio Store');
          }
        }, 80);
      });
    }

    // Capture cart totals whenever user clicks inside cart controls
    if (currentScreen && currentScreen.key === 'order-cart') {
      document.addEventListener('click', function (e) {
        if (e.target && e.target.closest && (e.target.closest('.cart-item') || e.target.closest('button'))) {
          setTimeout(function () {
            var items = [];
            document.querySelectorAll('.cart-item').forEach(function (el) {
              var qtyEl = el.querySelector('.qty-val');
              var titleEl = el.querySelector('h3, h2, .font-headline');
              items.push({
                title: titleEl ? titleEl.textContent.trim() : 'Studio Service',
                unit: Number(el.dataset.unit || 0),
                qty: qtyEl ? Number(qtyEl.textContent || 1) : 1
              });
            });
            if (items.length) writeStore('lc_cart_state', { items: items, updatedAt: new Date().toISOString() });
          }, 50);
        }
      });
    }
  }

  // ---- Inject Scoped Styles for Floating All-Pages Switcher ----
  var style = document.createElement('style');
  style.textContent = [
    '.lc-dock-btn{position:fixed;right:18px;bottom:18px;z-index:9990;display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 15px;border-radius:9999px;border:1px solid rgba(255,110,53,.45);background:rgba(20,7,6,.92);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#EDE7DF;font:500 12px/1 Inter,system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;box-shadow:0 10px 28px rgba(0,0,0,.55);transition:transform .18s cubic-bezier(.22,1,.36,1),border-color .18s ease,background .18s ease}',
    '.lc-dock-btn:hover{transform:translateY(-2px);border-color:#FF6E35;background:rgba(36,13,11,.96)}',
    '.lc-dock-btn.is-mobile{bottom:78px;right:14px;height:36px;padding:0 12px}',
    '.lc-dock-dot{width:7px;height:7px;border-radius:9999px;background:#FF6E35;box-shadow:0 0 8px rgba(255,110,53,.8)}',
    '.lc-dock-backdrop{position:fixed;inset:0;z-index:9995;background:rgba(6,2,2,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px}',
    '.lc-dock-backdrop[hidden]{display:none!important}',
    '.lc-dock-panel{width:100%;max-width:780px;max-height:86vh;overflow-y:auto;border-radius:20px;border:1px solid #4A2A27;background:#140706;color:#EDE7DF;padding:24px;box-shadow:0 24px 70px rgba(0,0,0,.75);font-family:Inter,system-ui,sans-serif}',
    '.lc-dock-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding-bottom:16px;border-bottom:1px solid #4A2A27}',
    '.lc-dock-title{margin:0;font:500 22px/1.2 Newsreader,Georgia,serif;color:#EDE7DF}',
    '.lc-dock-sub{margin:4px 0 0;font:400 12px/1.4 Inter,system-ui,sans-serif;color:#D2C7BE}',
    '.lc-dock-close{width:34px;height:34px;border-radius:9999px;border:1px solid #4A2A27;background:#240D0B;color:#EDE7DF;font-size:18px;line-height:1;cursor:pointer;flex-shrink:0}',
    '.lc-dock-close:hover{border-color:#FF6E35;color:#FF6E35}',
    '.lc-dock-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:12px 0 16px}',
    '.lc-dock-pills{display:flex;flex-wrap:wrap;gap:8px;align-items:center}',
    '.lc-dock-pill{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:9999px;border:1px solid #4A2A27;background:#1A0908;color:#D2C7BE;font:500 12px/1 Inter,system-ui,sans-serif;text-decoration:none;cursor:pointer}',
    '.lc-dock-pill:hover,.lc-dock-pill.is-active{border-color:#FF6E35;color:#EDE7DF;background:#240D0B}',
    '.lc-dock-sec-label{margin:14px 0 8px;font:600 11px/1 Inter,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.1em;color:#FF6E35}',
    '.lc-dock-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px}',
    '.lc-dock-link{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:12px;border:1px solid #4A2A27;background:#1A0908;color:#EDE7DF;text-decoration:none;font:500 13px/1.3 Inter,system-ui,sans-serif;transition:border-color .15s ease,background .15s ease}',
    '.lc-dock-link:hover{border-color:#FF6E35;background:#240D0B}',
    '.lc-dock-link.is-current{border-color:#FF6E35;background:#301310}',
    '.lc-dock-link small{font:500 10px/1 Inter,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.08em;color:#A88A80}',
    '.lc-dock-status{margin-top:16px;padding-top:12px;border-top:1px solid #4A2A27;display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;font-size:12px;color:#D2C7BE}',
    '.lc-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:10000;padding:10px 16px;border-radius:9999px;border:1px solid #FF6E35;background:#240D0B;color:#EDE7DF;font:500 12px/1.2 Inter,system-ui,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,.6)}'
  ].join('\n');
  document.head.appendChild(style);

  function showToast(msg) {
    var t = document.createElement('div');
    t.className = 'lc-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3600);
  }

  // ---- Build Floating Button & Directory Modal ----
  var viewMode = isMobilePage ? 'm' : 'd';

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'lc-dock-btn' + (isMobilePage ? ' is-mobile' : '');
  btn.setAttribute('aria-label', 'Open all studio pages');
  btn.title = 'Browse all 30 screens (Alt+G)';
  btn.innerHTML = '<span class="lc-dock-dot" aria-hidden="true"></span><span>All Pages (30)</span>';

  var backdrop = document.createElement('div');
  backdrop.className = 'lc-dock-backdrop';
  backdrop.hidden = true;
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'lakshmicrafts.sj page directory');

  var panel = document.createElement('div');
  panel.className = 'lc-dock-panel';
  backdrop.appendChild(panel);

  function renderPanel() {
    var user = window.LCStudioStore.getUser();
    var orders = window.LCStudioStore.getOrders();
    var altHref = currentScreen ? (isMobilePage ? currentScreen.d : currentScreen.m) : (isMobilePage ? '../studio-home/StudioHome.html' : '../studio-home-mobile/StudioHomeMobile.html');

    function cards(list) {
      return list.map(function (s) {
        var href = viewMode === 'm' ? s.m : s.d;
        var isCur = currentScreen && currentScreen.key === s.key && ((viewMode === 'm') === isMobilePage);
        return '<a class="lc-dock-link' + (isCur ? ' is-current' : '') + '" href="' + href + '">' +
          '<span>' + s.name + '</span>' +
          '<small>' + (viewMode === 'm' ? 'MOB' : 'DSK') + '</small>' +
          '</a>';
      }).join('');
    }

    panel.innerHTML =
      '<div class="lc-dock-head">' +
        '<div>' +
          '<h2 class="lc-dock-title">lakshmicrafts.sj — All 30 Screens</h2>' +
          '<p class="lc-dock-sub">Jump directly to any client or admin screen. Shortcut: <strong>Alt + G</strong></p>' +
        '</div>' +
        '<button type="button" class="lc-dock-close" id="lc-dock-close" aria-label="Close directory">&times;</button>' +
      '</div>' +
      '<div class="lc-dock-bar">' +
        '<div class="lc-dock-pills">' +
          '<button type="button" class="lc-dock-pill' + (viewMode === 'd' ? ' is-active' : '') + '" id="lc-mode-d">Desktop (15)</button>' +
          '<button type="button" class="lc-dock-pill' + (viewMode === 'm' ? ' is-active' : '') + '" id="lc-mode-m">Mobile (15)</button>' +
          '<a class="lc-dock-pill" href="../../index.html?directory=1">Full Sitemap</a>' +
          '<a class="lc-dock-pill" href="../../hero-standalone/index.html">Standalone Hero</a>' +
        '</div>' +
        '<a class="lc-dock-pill" href="' + altHref + '">Switch this page to ' + (isMobilePage ? 'Desktop' : 'Mobile') + ' &rarr;</a>' +
      '</div>' +
      '<div class="lc-dock-sec-label">Client-Facing Screens</div>' +
      '<div class="lc-dock-grid">' + cards(SCREENS.client) + '</div>' +
      '<div class="lc-dock-sec-label">Admin Studio Suite</div>' +
      '<div class="lc-dock-grid">' + cards(SCREENS.admin) + '</div>' +
      '<div class="lc-dock-status">' +
        '<span>Session: <strong>' + (user ? (user.name + ' (' + (user.identifier || 'Verified') + ')') : 'Guest') + '</strong></span>' +
        '<span>Saved Receipts: <strong>' + orders.length + '</strong>' + (orders[0] ? ' (latest ' + orders[0].receiptId + ')' : '') + '</span>' +
      '</div>';

    panel.querySelector('#lc-dock-close').addEventListener('click', close);
    panel.querySelector('#lc-mode-d').addEventListener('click', function () { viewMode = 'd'; renderPanel(); });
    panel.querySelector('#lc-mode-m').addEventListener('click', function () { viewMode = 'm'; renderPanel(); });
  }

  function refreshStatus() {
    if (!backdrop.hidden) renderPanel();
  }
  function open() {
    renderPanel();
    backdrop.hidden = false;
  }
  function close() {
    backdrop.hidden = true;
  }

  btn.addEventListener('click', open);
  backdrop.addEventListener('click', function (e) { if (e.target === backdrop) close(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !backdrop.hidden) close();
    if (e.altKey && (e.key === 'g' || e.key === 'G')) {
      e.preventDefault();
      if (backdrop.hidden) open(); else close();
    }
  });

  function mount() {
    document.body.appendChild(btn);
    document.body.appendChild(backdrop);
    wireStateListeners();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
