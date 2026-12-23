/* lakshmicrafts.sj — Clean Navigation Enhancer, Embed Sync & localStorage State Bridge
 * Handles: live Cart badge, signed-in user name, 3-line menu drawer outside-click/Escape,
 * seamless ?embed=1 mode for combined hub pages, reduced-motion preference, and localStorage state.
 * Does NOT modify any page's 3D canvas effects, .card-3d transforms, Tailwind config,
 * typography, colors, or existing inline scripts.
 */
(function () {
  'use strict';
  if (window.__LC_STUDIO_NAV_LOADED__) return;
  window.__LC_STUDIO_NAV_LOADED__ = true;

  var path = (window.location.pathname || '').replace(/\\/g, '/');
  var params = new URLSearchParams(window.location.search || '');
  var isEmbed = params.get('embed') === '1';

  // ---- Seamless Embed Mode (used by combined Services, Proofs & Reviews, Cart & Pay pages) ----
  if (isEmbed) {
    var embedStyle = document.createElement('style');
    embedStyle.textContent = [
      'header, footer, nav[aria-label="Client Mobile Navigation"], [aria-label="Booking progress"], [aria-label="Next step"], [aria-label="How It Works"] { display: none !important; }',
      'html, body { background: transparent !important; overflow-y: hidden !important; min-height: 0 !important; }',
      '[data-stitch-vh] { min-height: 0 !important; padding-bottom: 0 !important; }',
      'main { padding-top: 20px !important; padding-bottom: 24px !important; }'
    ].join('\n');
    document.head.appendChild(embedStyle);

    function postHeight() {
      try {
        var h = Math.max(
          document.body ? document.body.scrollHeight : 0,
          document.documentElement ? document.documentElement.scrollHeight : 0
        );
        if (window.parent && window.parent !== window && h > 50) {
          window.parent.postMessage({
            type: 'lc-embed-height',
            src: window.location.pathname + window.location.search,
            height: h + 8
          }, '*');
        }
      } catch (e) {}
    }

    // Make internal navigation break out of iframe to the top window cleanly
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (!href || href.charAt(0) === '#' || /^javascript:/i.test(href) || /^mailto:/i.test(href) || /^tel:/i.test(href)) return;
      if (a.target === '_blank') return;
      a.setAttribute('target', '_top');
    });

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', postHeight);
    } else {
      postHeight();
    }
    window.addEventListener('load', function () {
      postHeight();
      setTimeout(postHeight, 300);
      setTimeout(postHeight, 1000);
    });
    if (window.ResizeObserver) {
      try {
        var ro = new ResizeObserver(postHeight);
        if (document.body) ro.observe(document.body);
        else document.addEventListener('DOMContentLoaded', function () { ro.observe(document.body); });
      } catch (e) {}
    }
    // Periodic check for dynamic accordions/tabs/receipt panels
    setInterval(postHeight, 700);
  }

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

  // Apply saved reduced-motion setting immediately
  try {
    var savedPrefs = readStore('lc_settings', {});
    if (savedPrefs && savedPrefs.reduced) window.__LC_REDUCED_MOTION__ = true;
  } catch (e) {}

  window.LCStudioStore = {
    getUser: function () { return readStore('lc_user', null); },
    setUser: function (u) { writeStore('lc_user', u); syncHeaderBadges(); },
    clearUser: function () { try { localStorage.removeItem('lc_user'); } catch (e) {} syncHeaderBadges(); },
    getOrders: function () { return readStore('lc_orders', []); },
    addOrder: function (o) {
      var list = readStore('lc_orders', []);
      list.unshift(o);
      writeStore('lc_orders', list.slice(0, 50));
    },
    getLastCart: function () { return readStore('lc_cart_state', null); }
  };

  function syncHeaderBadges() {
    var user = window.LCStudioStore.getUser();
    var cart = window.LCStudioStore.getLastCart();
    var cartCount = 0;
    if (cart && Array.isArray(cart.items)) {
      cart.items.forEach(function (it) { cartCount += Number(it.qty || 1); });
    }

    var clientUser = null;
    var clientTok = '';
    try { clientTok = localStorage.getItem('lc_client_jwt') || ''; clientUser = JSON.parse(localStorage.getItem('lc_client_user') || 'null'); } catch (e) {}
    var isClientAuthed = Boolean(clientTok && clientUser && clientUser.name);

    document.querySelectorAll('[data-lc-auth-label]').forEach(function (el) {
      if (isClientAuthed) {
        var shortName = clientUser.name.trim().split(/\s+/)[0];
        if (shortName.length > 14) shortName = shortName.slice(0, 14) + '…';
        el.textContent = shortName;
      } else {
        el.textContent = 'Login / Sign Up';
      }
    });

    document.querySelectorAll('[data-lc-auth-sub]').forEach(function (el) {
      if (isClientAuthed) {
        el.textContent = 'Signed in' + (clientUser.email ? ' · ' + clientUser.email : '');
      } else {
        el.textContent = 'Orders, proofs & account';
      }
    });

    var topLoginBtn = document.getElementById('lc-top-login-btn');
    if (topLoginBtn) {
      topLoginBtn.textContent = isClientAuthed ? 'My Account' : 'Login / Sign Up';
    }

    document.querySelectorAll('[data-lc-cart-badge]').forEach(function (el) {
      if (cartCount > 0) {
        el.textContent = String(cartCount);
        el.hidden = false;
      } else {
        el.hidden = true;
      }
    });
  }

  function wireMenuToggle() {
    var toggle = document.getElementById('lc-hdr-menu-btn');
    var drawer = document.getElementById('lc-hdr-mobile-drawer');
    if (!toggle || !drawer) return;
    function setOpen(openState) {
      if (openState) {
        drawer.removeAttribute('hidden');
        toggle.setAttribute('aria-expanded', 'true');
      } else {
        drawer.setAttribute('hidden', '');
        toggle.setAttribute('aria-expanded', 'false');
      }
    }
    drawer.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('a[href*="#"], [data-lc-drawer-close]')) {
        setOpen(false);
      }
    });
    document.addEventListener('click', function (e) {
      if (!drawer.hasAttribute('hidden') && !drawer.contains(e.target) && !toggle.contains(e.target)) {
        setOpen(false);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !drawer.hasAttribute('hidden')) setOpen(false);
    });
  }

  function showToast(msg) {
    var t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:10000;padding:10px 16px;border-radius:9999px;border:1px solid #FF6E35;background:#240D0B;color:#EDE7DF;font:500 12px/1.2 Inter,system-ui,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,.6)';
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3600);
  }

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

    var loginForm = document.getElementById('panel-signin') || document.getElementById('panel-login');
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
            showToast('Payment saved · ' + receiptId + ' — receipt sent on WhatsApp & Email');
          }
        }, 80);
      });
    }

    if (/\/order-cart(-mobile)?\//i.test(path)) {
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
            if (items.length) {
              writeStore('lc_cart_state', { items: items, updatedAt: new Date().toISOString() });
              syncHeaderBadges();
            }
          }, 50);
        }
      });
    }
  }

  var style = document.createElement('style');
  style.textContent = '.lc-no-scrollbar::-webkit-scrollbar{display:none!important;height:0!important;width:0!important}.lc-no-scrollbar{-ms-overflow-style:none;scrollbar-width:none}';
  document.head.appendChild(style);

  function mount() {
    if (!isEmbed) wireMenuToggle();
    wireStateListeners();
    syncHeaderBadges();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
