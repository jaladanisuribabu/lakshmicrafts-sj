/* lakshmicrafts.sj — Shared Admin Studio Auth Guard
 * Uses the EXACT SAME Admin JWT token (`lc_admin_jwt`) as /admin-login and /db-console.
 */
(function () {
  'use strict';
  var TOKEN_KEY = 'lc_admin_jwt';
  var SESSION_KEY = 'lc_admin_session';

  function redirectToAdminLogin() {
    var next = encodeURIComponent(window.location.pathname);
    window.location.replace('/admin-login/index.html?next=' + next);
  }

  function injectAdminAuthBar(sess) {
    var hdr = document.querySelector('header .flex.items-center.gap-2');
    if (!hdr || document.getElementById('lc-admin-logout-btn')) return;
    // Logged in -> ONLY show Logout button at top right (no Login button)
    var oldLogin = document.getElementById('lc-admin-login-btn');
    if (oldLogin) oldLogin.remove();

    var btn = document.createElement('button');
    btn.id = 'lc-admin-logout-btn';
    btn.type = 'button';
    btn.title = 'Signed in as ' + (sess.email || 'Admin') + ' — Logout';
    btn.className = 'inline-flex items-center justify-center h-9 px-3.5 rounded-full border border-error/50 bg-surface-container-low text-error font-label text-[11.5px] font-medium whitespace-nowrap hover:bg-crimson/40 cursor-pointer';
    btn.textContent = 'Logout';
    btn.addEventListener('click', async function () {
      var t = localStorage.getItem(TOKEN_KEY) || '';
      if (t) { try { await fetch('/api/auth?action=logout', { method: 'POST', headers: { Authorization: 'Bearer ' + t } }); } catch (e) {} }
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(SESSION_KEY);
      redirectToAdminLogin();
    });
    var menuBtn = document.getElementById('lc-hdr-menu-btn');
    if (menuBtn) hdr.insertBefore(btn, menuBtn);
    else hdr.appendChild(btn);
  }

  // Allow local file:// preview, enforce JWT strictly on http/https
  if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') return;

  var tok = '';
  try { tok = localStorage.getItem(TOKEN_KEY) || ''; } catch (e) {}
  if (!tok) {
    redirectToAdminLogin();
    return;
  }

  fetch('/api/auth?action=me', { headers: { Authorization: 'Bearer ' + tok }, cache: 'no-store' })
    .then(function (r) {
      if (!r.ok) throw new Error('Unauthorized');
      return r.json();
    })
    .then(function (sess) {
      if (sess.role !== 'admin') throw new Error('Forbidden');
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { injectAdminAuthBar(sess); });
      } else {
        injectAdminAuthBar(sess);
      }
    })
    .catch(function () {
      try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(SESSION_KEY); } catch (e) {}
      redirectToAdminLogin();
    });
})();
