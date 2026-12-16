/* shell.js — vỏ ngoài: 2 tab ↔ 2 iframe cùng nguồn, toàn màn hình, chất lượng, phiên bản mới.
   Giao thức postMessage: docs/spec/notes.md#protocol (mọi thông điệp {lcd: <loại>, ...}). */
(function () {
  'use strict';
  var BUILD = window.__BUILD || 'dev';
  var APPS = { 'luc-can': 'apps/luc-can/index.html', 'khi-dong': 'apps/khi-dong/index.html' };
  var TITLES = { 'luc-can': 'Mô phỏng lực cản không khí', 'khi-dong': 'Ống khí động 3D' };
  var CHECK_MS = 5 * 60 * 1000;
  var $ = function (id) { return document.getElementById(id); };
  var doc = document, root = doc.documentElement;

  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }

  var frames = {};          // app -> {panel, iframe, ready}
  var active = null;
  var tier = store('lcd.tier');
  if (['auto', 'low', 'medium', 'high'].indexOf(tier) < 0) tier = 'auto';
  var newVersion = null;

  /* ---------- gửi / nhận ---------- */
  function send(app, msg) {
    var f = frames[app];
    if (!f || !f.ready) return;
    try { f.iframe.contentWindow.postMessage(msg, location.origin); } catch (e) {}
  }
  function syncApp(app) {
    send(app, { lcd: 'tier', tier: tier });
    send(app, { lcd: app === active ? 'show' : 'hide' });
  }
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin) return;
    var d = e.data;
    if (!d || typeof d.lcd !== 'string') return;
    var app = null;
    for (var k in frames) if (frames[k].iframe.contentWindow === e.source) app = k;
    if (!app) return;
    if (d.lcd === 'ready') {
      var f = frames[app];
      f.ready = true;
      if (f.loading) { f.loading.remove(); f.loading = null; }
      syncApp(app);
      if (app === active) focusApp(app);
    } else if (d.lcd === 'key' && d.key === 'f') toggleFull();
  });

  /* ---------- tab ↔ iframe ---------- */
  function ensureFrame(app) {
    if (frames[app]) return frames[app];
    var panel = doc.createElement('div');
    panel.className = 'panel'; panel.id = 'panel-' + app; panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', 'tab-' + app);
    var iframe = doc.createElement('iframe');
    iframe.title = TITLES[app]; iframe.setAttribute('allow', 'fullscreen');
    iframe.src = APPS[app] + '?embed=1&v=' + encodeURIComponent(BUILD);
    var loading = doc.createElement('div');
    loading.className = 'loading'; loading.setAttribute('role', 'status'); loading.textContent = 'Đang tải ' + TITLES[app].toLowerCase() + '…';
    panel.append(iframe, loading);
    $('host').append(panel);
    frames[app] = { panel: panel, iframe: iframe, ready: false, loading: loading };
    setTimeout(function () { if (frames[app] && frames[app].loading) { frames[app].loading.remove(); frames[app].loading = null; } }, 20000);
    return frames[app];
  }
  function focusApp(app) { try { frames[app].iframe.contentWindow.focus(); } catch (e) {} }

  function select(app, opts) {
    if (!APPS[app]) app = 'luc-can';
    var focus = !opts || opts.focus !== false;
    active = app;
    ensureFrame(app);
    for (var k in frames) { frames[k].panel.hidden = k !== app; }
    $('tabs').setAttribute('data-active', app);
    document.querySelectorAll('.tab').forEach(function (b) {
      var on = b.dataset.app === app;
      b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    });
    store('lcd.tab', app);
    for (var j in frames) syncApp(j);
    if (focus) focusApp(app);
  }
  document.querySelectorAll('.tab').forEach(function (b) {
    b.addEventListener('click', function () { select(b.dataset.app); });
    b.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault();
      var next = e.key === 'ArrowLeft' || e.key === 'Home' ? 'luc-can' : 'khi-dong';
      select(next, { focus: false }); $('tab-' + next).focus();
    });
  });

  /* ---------- toàn màn hình (iPhone: chế độ tập trung) ---------- */
  var fsEl = function () { return doc.fullscreenElement || doc.webkitFullscreenElement; };
  var hasFsApi = !!(root.requestFullscreen || root.webkitRequestFullscreen);
  function paintFull() {
    var on = !!fsEl() || root.classList.contains('focus-mode');
    $('fsUse').setAttribute('href', on ? '#sh-exitfull' : '#sh-full');
    var label = on ? 'Thoát toàn màn hình' : 'Toàn màn hình';
    $('btnFull').setAttribute('aria-label', label); $('btnFull').title = label;
  }
  function toggleFull() {
    if (!hasFsApi) { root.classList.toggle('focus-mode'); paintFull(); return; }
    try {
      if (fsEl()) { (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc); return; }
      var p = (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
      var lock = function () { try { var o = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (o && o.catch) o.catch(function () {}); } catch (e) {} };
      if (p && p.then) p.then(lock, function () {}); else lock();
    } catch (e) {}
  }
  $('btnFull').addEventListener('click', toggleFull);
  doc.addEventListener('fullscreenchange', paintFull);
  doc.addEventListener('webkitfullscreenchange', paintFull);

  /* ---------- chất lượng ---------- */
  var menu = $('tierMenu'), btnTier = $('btnTier');
  function paintTier() {
    menu.querySelectorAll('[data-tier]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.tier === tier)); });
    var cur = menu.querySelector('[data-tier="' + tier + '"]'); if (cur) $('tierLbl').textContent = cur.textContent;
  }
  function openMenu(on) {
    menu.hidden = !on; btnTier.setAttribute('aria-expanded', String(on));
    if (on) { var c = menu.querySelector('[aria-checked="true"]'); if (c) c.focus(); }
  }
  btnTier.addEventListener('click', function () { openMenu(menu.hidden); });
  menu.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tier]'); if (!b) return;
    tier = b.dataset.tier; store('lcd.tier', tier); paintTier(); openMenu(false); btnTier.focus();
    for (var k in frames) send(k, { lcd: 'tier', tier: tier });
    announce('Chất lượng hình ảnh: ' + b.textContent);
  });
  menu.addEventListener('keydown', function (e) {
    var items = Array.prototype.slice.call(menu.querySelectorAll('[data-tier]')), i = items.indexOf(doc.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i + items.length - 1) % items.length].focus(); }
    else if (e.key === 'Escape') { openMenu(false); btnTier.focus(); }
  });
  doc.addEventListener('pointerdown', function (e) { if (!menu.hidden && !e.target.closest('.menu-wrap')) openMenu(false); });
  paintTier();

  /* ---------- phiên bản mới ---------- */
  function announce(t) { var l = $('live'); l.textContent = ''; setTimeout(function () { l.textContent = t; }, 30); }
  function fetchVersion() {
    return fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j && j.v ? String(j.v) : null; })
      .catch(function () { return null; });
  }
  function checkVersion() {
    return fetchVersion().then(function (v) {
      if (v && v !== BUILD && v !== newVersion) {
        newVersion = v;
        $('btnReload').querySelector('.dot').hidden = false;
        var t = 'Tải lại bản mới — Có bản mới';
        $('btnReload').title = t; $('btnReload').setAttribute('aria-label', t);
        announce('Có bản mới. Nhấn nút Tải lại để cập nhật.');
      }
      return newVersion;
    });
  }
  function reloadNew() {
    var go = function (v) {
      var u = new URL(location.href); u.searchParams.set('v', v || String(Date.now()));
      location.replace(u.toString());
    };
    var work = [];
    try { if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) work.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); })); } catch (e) {}
    try { if (window.caches && caches.keys) work.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); })); } catch (e) {}
    Promise.all(work).catch(function () {}).then(fetchVersion).then(go, function () { go(); });
  }
  $('btnReload').addEventListener('click', reloadNew);
  setInterval(checkVersion, CHECK_MS);
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden) checkVersion(); });

  /* ---------- khởi động ---------- */
  var first = store('lcd.tab');
  select(first === 'khi-dong' ? 'khi-dong' : 'luc-can', { focus: false });
  paintFull();
  checkVersion();

  window.__shell = { build: BUILD, checkVersion: checkVersion, get active() { return active; }, get tier() { return tier; }, get newVersion() { return newVersion; }, frames: frames };
})();
