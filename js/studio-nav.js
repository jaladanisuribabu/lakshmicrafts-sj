/* lakshmicrafts.sj — Clean Navigation Enhancer, Mobile Menu & localStorage State Bridge
 * Handles: live Cart badge, signed-in user name, 3-line menu drawer toggle, reduced-motion
 * preference, and client-side localStorage persistence for Auth/Orders/Cart.
 * Does NOT modify any page's 3D canvas effects, .card-3d transforms, Tailwind config,
 * typography, colors, or existing inline scripts.
 */
(function () {
  'use strict';
  if (window.__LC_STUDIO_NAV_LOADED__) return;
  window.__LC_STUDIO_NAV_LOADED__ = true;

  var path = (window.location.pathname || '').replace(/\\/g, '/');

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

    document.querySelectorAll('[data-lc-auth-label]').forEach(function (el) {
      if (user && user.name) {
        var shortName = user.name.trim().split(/\s+/)[0];
        if (shortName.length > 10) shortName = shortName.slice(0, 10) + '…';
        el.textContent = shortName;
      } else {
        el.textContent = 'Sign In';
      }
    });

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
    // Primary click toggle is inline on #lc-hdr-menu-btn so it works even without JS cache refresh.
    // Here we only handle outside click, Escape key, and anchor link auto-close.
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

  // Inject clean scrollbar helper for horizontal tab bars
  var style = document.createElement('style');
  style.textContent = '.lc-no-scrollbar::-webkit-scrollbar{display:none}.lc-no-scrollbar{-ms-overflow-style:none;scrollbar-width:none}';
  document.head.appendChild(style);

  function mount() {
    wireMenuToggle();
    wireStateListeners();
    syncHeaderBadges();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
