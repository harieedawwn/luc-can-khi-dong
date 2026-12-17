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
    try { f.iframe.contentWindow.postMessage(msg, '*'); } catch (e) {}   // '*' + kiểm e.source: vài trình duyệt trong app báo origin lạ
  }
  function syncApp(app) {
    send(app, { lcd: 'tier', tier: tier });
    send(app, { lcd: app === active ? 'show' : 'hide' });
  }
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || typeof d.lcd !== 'string') return;
    var app = null;
    for (var k in frames) if (frames[k].iframe.contentWindow === e.source) app = k;
    if (!app) return;
    if (d.lcd === 'ready') {
      var f = frames[app];
      f.ready = true; f.lastBeat = Date.now();
      if (f.loading) { f.loading.remove(); f.loading = null; }
      syncApp(app);
      if (app === active) focusApp(app);
    } else if (d.lcd === 'beat') frames[app].lastBeat = Date.now();
    else if (d.lcd === 'goto' && APPS[d.app]) select(d.app);
    else if (d.lcd === 'key' && d.key === 'f') toggleFull();
  });

  /* ---------- tab ↔ iframe ---------- */
  var SLOW_TEXT = 'Tải chậm hoặc bị chặn. Thử «Tải lại bản mới» hoặc mở bằng trình duyệt (⋯ → Mở bằng trình duyệt).';
  function makeLoading(app, f) {
    var loading = doc.createElement('div');
    loading.className = 'loading'; loading.setAttribute('role', 'status');
    var t = doc.createElement('span'); t.className = 'loading__t'; t.textContent = 'Đang tải ' + TITLES[app].toLowerCase() + '…';
    loading.appendChild(t); f.loading = loading; f.panel.appendChild(loading);
    clearTimeout(f.watch);
    f.watch = setTimeout(function () {
      if (f.ready || f.loading !== loading) return;
      t.textContent = SLOW_TEXT; loading.className = 'loading slow';
      var b = doc.createElement('button'); b.type = 'button'; b.className = 'kit-btn'; b.textContent = 'Thử lại';
      b.addEventListener('click', function () { f.ready = false; loading.remove(); f.iframe.src = APPS[app] + '?embed=1&v=' + encodeURIComponent(BUILD) + '&r=' + Date.now(); makeLoading(app, f); });
      loading.appendChild(b);
    }, 8000);
  }
  function ensureFrame(app) {
    if (frames[app]) return frames[app];
    var panel = doc.createElement('div');
    panel.className = 'panel'; panel.id = 'panel-' + app; panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', 'tab-' + app);
    var iframe = doc.createElement('iframe');
    iframe.title = TITLES[app]; iframe.setAttribute('allow', 'fullscreen');
    iframe.src = APPS[app] + '?embed=1&v=' + encodeURIComponent(BUILD);
    panel.appendChild(iframe);
    $('host').appendChild(panel);
    var f = frames[app] = { panel: panel, iframe: iframe, ready: false, loading: null, lastBeat: Date.now(), watch: 0 };
    makeLoading(app, f);
    return f;
  }
  function focusApp(app) { try { frames[app].iframe.contentWindow.focus(); } catch (e) {} }

  function select(app, opts) {
    if (!APPS[app]) app = 'luc-can';
    var focus = !opts || opts.focus !== false;
    active = app;
    ensureFrame(app);
    for (var k in frames) { frames[k].panel.hidden = k !== app; }
    frames[app].lastBeat = Date.now(); stalled = false;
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
  var inapp = !!window.__lcdInApp;
  var hasFsApi = !inapp && !!(root.requestFullscreen || root.webkitRequestFullscreen);   // trong Zalo/Facebook: vào thẳng chế độ tập trung
  function paintFull() {
    var on = !!fsEl() || root.classList.contains('focus-mode');
    $('fsUse').setAttribute('href', 'assets/svg_ui/sprite.svg#' + (on ? 'ic-exit-fullscreen' : 'ic-fullscreen'));
    var label = on ? 'Thoát toàn màn hình' : 'Toàn màn hình';
    $('btnFull').setAttribute('aria-label', label); $('btnFull').title = label;
  }
  function toggleFull() {
    if (!hasFsApi) { root.classList.toggle('focus-mode'); paintFull(); return; }
    try {
      if (fsEl()) { (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc); return; }
      var p = (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
      var lock = function () { if (inapp) return; try { var o = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (o && o.catch) o.catch(function () {}); } catch (e) {} };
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
      var u = new URL(location.href), ver = v || String(Date.now());
      if (inapp) { u.search = ''; u.hash = '#v=' + ver; location.replace(u.toString()); setTimeout(function () { location.reload(); }, 30); return; }   // Zalo thêm ?zarsrc= và có thể bỏ query lạ
      u.searchParams.set('v', ver); location.replace(u.toString());
    };
    var work = [];
    try { if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) work.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); })); } catch (e) {}
    try { if (window.caches && caches.keys) work.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); })); } catch (e) {}
    Promise.all(work).catch(function () {}).then(fetchVersion).then(go, function () { go(); });
  }
  $('btnReload').addEventListener('click', reloadNew);
  setInterval(checkVersion, CHECK_MS);
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden) checkVersion(); });

  /* ---------- nhịp tim: app đang hiện mà im > 6 s → báo một lần ---------- */
  var stalled = false;
  setInterval(function () {
    var f = frames[active];
    if (!f || !f.ready || doc.hidden || stalled) return;
    if (Date.now() - f.lastBeat > 6000 && window.__lcdBanner) {
      stalled = true; window.__lcdBanner('Mô phỏng có vẻ đã dừng. Thử «Tải lại bản mới» hoặc mở bằng trình duyệt.', TITLES[active] + ' không phản hồi > 6 s');
    }
  }, 2000);

  /* ---------- thẻ bắt đầu toàn màn hình (điện thoại, 1 lần / phiên) ---------- */
  (function () {
    var card = $('start'); if (!card) return;
    var phone = false, standalone = false;
    try { phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600; } catch (e) {}
    try { standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) {}
    var seen = null;
    try { seen = sessionStorage.getItem('lcd.start'); } catch (e) {}
    if (!phone || standalone || fsEl() || seen) return;
    card.hidden = false;
    $('btnStart').addEventListener('click', function () {
      try { sessionStorage.setItem('lcd.start', '1'); } catch (e) {}
      card.hidden = true;
      if (inapp || !hasFsApi) { root.classList.add('focus-mode'); paintFull(); return; }
      toggleFull();
    });
  })();

  /* ---------- khởi động ---------- */
  var first = store('lcd.tab');
  select(first === 'khi-dong' ? 'khi-dong' : 'luc-can', { focus: false });
  paintFull();
  checkVersion();

  window.__shell = { build: BUILD, checkVersion: checkVersion, get active() { return active; }, get tier() { return tier; }, get newVersion() { return newVersion; }, frames: frames };
})();
