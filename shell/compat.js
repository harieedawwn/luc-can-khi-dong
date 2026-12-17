/* compat.js — ES5, nạp đầu tiên ở vỏ và cả hai app: polyfill nhỏ cho WebView cũ (Zalo…), cờ .inapp, --vh100,
   băng báo lỗi «Sao chép lỗi» và nhịp tim (beat) gửi lên vỏ. Không phụ thuộc gì khác. */
(function () {
  'use strict';
  var w = window, doc = document, root = doc.documentElement, EP = w.Element && w.Element.prototype;
  function def(o, k, v) { if (o && !o[k]) { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true }); } catch (e) { o[k] = v; } } }

  /* ---------- polyfill ---------- */
  def(EP, 'replaceChildren', function () {
    while (this.firstChild) this.removeChild(this.firstChild);
    for (var i = 0; i < arguments.length; i++) { var a = arguments[i]; this.appendChild(typeof a === 'string' ? doc.createTextNode(a) : a); }
  });
  def(EP, 'matches', EP && (EP.msMatchesSelector || EP.webkitMatchesSelector));
  def(EP, 'closest', function (s) { var n = this; while (n && n.nodeType === 1) { if (n.matches(s)) return n; n = n.parentNode; } return null; });
  def(Array.prototype, 'flat', function (d) {
    d = d === undefined ? 1 : d; var out = [];
    (function f(a, k) { for (var i = 0; i < a.length; i++) { if (Array.isArray(a[i]) && k > 0) f(a[i], k - 1); else out.push(a[i]); } })(this, d);
    return out;
  });
  def(Array.prototype, 'flatMap', function (fn, t) { return Array.prototype.map.call(this, fn, t).flat(1); });
  def(Array.prototype, 'at', function (i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this[i]; });
  def(Object, 'fromEntries', function (it) { var o = {}; for (var i = 0, a = Array.prototype.slice.call(it); i < a.length; i++) o[a[i][0]] = a[i][1]; return o; });
  def(Object, 'hasOwn', function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); });
  def(String.prototype, 'replaceAll', function (a, b) { return a instanceof RegExp ? this.replace(a, b) : this.split(a).join(typeof b === 'function' ? b() : b); });
  def(w, 'structuredClone', function (v) { return JSON.parse(JSON.stringify(v)); });
  if (!w.ResizeObserver) {
    w.ResizeObserver = function (cb) {
      var els = [], run = function () { cb(els.map(function (t) { return { target: t, contentRect: t.getBoundingClientRect() }; }), this); };
      this.observe = function (t) { els.push(t); w.addEventListener('resize', run); setTimeout(run, 0); };
      this.unobserve = function (t) { els = els.filter(function (x) { return x !== t; }); };
      this.disconnect = function () { els = []; w.removeEventListener('resize', run); };
    };
  }
  if (w.matchMedia) {
    try {
      var mql = w.matchMedia('all'), mp = Object.getPrototypeOf(mql);
      if (mql.addEventListener === undefined && mql.addListener) {
        mp.addEventListener = function (t, f) { if (t === 'change') this.addListener(f); };
        mp.removeEventListener = function (t, f) { if (t === 'change') this.removeListener(f); };
      }
    } catch (e) {}
  }

  /* ---------- trình duyệt trong app ---------- */
  var ua = navigator.userAgent || '';
  var inapp = /Zalo|FBAN|FBAV|Messenger/.test(ua);
  if (inapp) root.className += (root.className ? ' ' : '') + 'inapp';
  w.__lcdInApp = inapp;

  /* ---------- --vh100 (px thật của vùng nhìn thấy) ---------- */
  function vh() {
    var vv = w.visualViewport, h = vv && vv.height ? vv.height : w.innerHeight;
    if (h) root.style.setProperty('--vh100', h + 'px');
  }
  vh(); w.addEventListener('resize', vh); w.addEventListener('orientationchange', function () { setTimeout(vh, 250); });
  if (w.visualViewport) w.visualViewport.addEventListener('resize', vh);

  /* ---------- băng báo lỗi ---------- */
  var FOREIGN = /zaloJSV2|ZaloJavaScriptInterface|zalo_h5|ZaloSDK|WeixinJSBridge|FB_IAB|fbq is not defined|__gCrWeb|webkit\.messageHandlers|ResizeObserver loop|^Script error\.?$|(chrome|moz|safari|safari-web)-extension:\/\//i;
  var shown = false;
  function copy(text, done) {
    var ok = function () { done(true); };
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(ok, function () { fb(); }); return; } } catch (e) {}
    fb();
    function fb() {
      try { var t = doc.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;top:0;opacity:0'; doc.body.appendChild(t); t.select(); var r = doc.execCommand('copy'); doc.body.removeChild(t); done(!!r); }
      catch (e) { done(false); }
    }
  }
  function banner(line, detail) {
    if (shown || !doc.body) return; shown = true;
    detail = String(detail || '').slice(0, 120);
    var b = doc.createElement('div'); b.className = 'lcd-banner'; b.setAttribute('role', 'alert');
    b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483000;display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:8px 12px;border-radius:12px;background:#1F2937;color:#fff;font:500 12px/1.35 "Be Vietnam Pro",system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.35)';
    var t = doc.createElement('span'); t.style.cssText = 'flex:1 1 200px;min-width:0';
    t.appendChild(doc.createTextNode(line)); if (detail) { var s = doc.createElement('span'); s.style.cssText = 'opacity:.7;margin-left:6px;word-break:break-word'; s.textContent = detail; t.appendChild(s); }
    var c = doc.createElement('button'); c.type = 'button'; c.textContent = 'Sao chép lỗi';
    var x = doc.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'Đóng');
    var bs = 'border:0;border-radius:8px;padding:6px 10px;font:600 12px "Be Vietnam Pro",system-ui,sans-serif;background:#fff;color:#111;cursor:pointer;min-height:30px';
    c.style.cssText = bs; x.style.cssText = bs + ';background:transparent;color:#fff;font-size:16px;padding:2px 8px';
    c.onclick = function () { copy('UA: ' + ua + '\n' + line + '\n' + detail, function (ok) { c.textContent = ok ? 'Đã sao chép' : 'Không sao chép được'; }); };
    x.onclick = function () { b.parentNode && b.parentNode.removeChild(b); shown = false; };
    b.appendChild(t); b.appendChild(c); b.appendChild(x); doc.body.appendChild(b);
  }
  w.__lcdBanner = banner;
  var LINE = 'Có lỗi khi chạy trang. Chụp màn hình này gửi cho người phát triển.';
  w.addEventListener('error', function (e) {
    if (e && e.target && e.target !== w && e.target.tagName) return;      // tài nguyên lỗi: không báo
    var m = e && (e.message || (e.error && e.error.message)) || '';
    if (FOREIGN.test(m + ' ' + (e && e.filename || ''))) return;
    banner(LINE, m + (e && e.lineno ? ' (' + e.lineno + ')' : ''));
  });
  w.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason, m = r && r.message ? r.message : String(r);
    if (FOREIGN.test(m)) return;
    banner(LINE, m);
  });

  /* ---------- nhịp tim: app gọi __lcdBeat() mỗi khung hình, tối đa 1 lần / 2 s ---------- */
  var lastBeat = 0;
  w.__lcdBeat = function () {
    var n = Date.now(); if (n - lastBeat < 2000) return; lastBeat = n;
    if (w.parent !== w) { try { w.parent.postMessage({ lcd: 'beat' }, '*'); } catch (e) {} }
  };
})();
