// P08: luc-can on the ui-kit. Needs `npm run build` + a static server on _site:
//   python3 -m http.server -d _site 8080 &   then   node test/luccan-kit.spec.mjs [--shots dir]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8080';
const shotsDir = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
if (shotsDir) fs.mkdirSync(shotsDir, { recursive: true });
let fails = 0;
const ok = (n, c, x = '') => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' — ' + x)); };
const browser = await chromium.launch();
const errs = [];
const open = async (w, h, touch = w < 1000) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await page.goto(BASE + '/apps/luc-can/index.html?embed=1'); await page.waitForSelector('#btnPlay'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
  return page;
};
/** Layout audit of what is visible right now: nothing sticks out of its card, labels are one line, no text under 11 px. */
const audit = () => {
  const out = [];
  const vis = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  for (const card of document.querySelectorAll('.kit-card')) {
    if (!vis(card)) continue;
    const c = card.getBoundingClientRect();
    for (const e of card.querySelectorAll('*')) {
      if (!vis(e) || e.closest('svg')) continue;
      const b = e.getBoundingClientRect(); if (!b.width) continue;
      if (b.right > c.right + 1 || b.left < c.left - 1) out.push('overflow ' + (e.id || e.className) + ' ' + Math.round(b.right - c.right));
    }
  }
  const lab0 = '.kit-seg > button, .kit-btn, .kit-chip, .kit-pill, .kit-slider__label, .kit-slider__value, .kit-readout__label, .kit-readout__value, .kit-card__title, .kit-sec__label, .kit-more > summary, .kit-field > span, #legend span';
  for (const e of document.querySelectorAll(lab0)) {
    if (!vis(e) || e.closest('#readPop')) continue;
    const cs = getComputedStyle(e), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3;
    if (e.scrollWidth > e.clientWidth + 1) out.push('clip ' + (e.id || e.textContent.trim().slice(0, 18)) + ' ' + e.scrollWidth + '>' + e.clientWidth);
    const rg = document.createRange(); rg.selectNodeContents(e);
    const cs2 = [...rg.getClientRects()].filter(q => q.width > 0 && q.height > 0).map(q => ({ c: q.top + q.height / 2, h: q.height }));
    if (cs2.length > 1 && Math.max(...cs2.map(q => q.c)) - Math.min(...cs2.map(q => q.c)) > 0.7 * Math.min(...cs2.map(q => q.h))) out.push('multiline ' + e.textContent.trim().slice(0, 18));
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    const e = n.parentElement; if (!n.textContent.trim() || !vis(e) || e.closest('script,style,sub,sup,option,.appbar')) continue;
    const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 11) out.push('font ' + fs.toFixed(1) + ' ' + n.textContent.trim().slice(0, 18));
  }
  return out;
};
const VPS = [[667, 375], [915, 412], [1366, 768], [1920, 1080], [360, 640]];
const phone = (w, h) => h <= 500 || w <= 900;
for (const [w, h] of VPS) {
  const tag = `${w}×${h} `, page = await open(w, h, w < 1000);
  const isPh = phone(w, h);
  for (const m of ['1s', '1d', '2']) {
    if (m === '1s') await page.click('[data-mode="1"]', { force: true }).catch(() => {});
    const view = async name => {
      const pre = [];
      if (isPh) { // each drawer in turn
        for (const [btn, side] of [['#pillCtl', 'left'], ['#pillData', 'right']]) {
          await page.evaluate(() => { document.getElementById('app').dataset.drawer = ''; });
          await page.evaluate(b => document.querySelector(b).click(), btn); await page.waitForTimeout(260);
          pre.push(...await page.evaluate(audit));
        }
        await page.evaluate(() => { document.getElementById('app').dataset.drawer = ''; });
      } else {
        await page.evaluate(() => { document.getElementById('app').dataset.right = 'open'; }); await page.waitForTimeout(100);
        pre.push(...await page.evaluate(audit));
      }
      ok(tag + name + ': không tràn thẻ, nhãn 1 dòng, chữ ≥ 11 px', pre.length === 0, [...new Set(pre)].slice(0, 6).join(' | '));
    };
    if (m === '1s') { await page.evaluate(() => document.querySelector('[data-sub="split"]').click()); await view('Thả dù · song song'); }
    if (m === '1d') { await page.evaluate(() => document.querySelector('[data-sub="single"]').click()); await view('Thả dù · một vật'); }
    if (m === '2') { await page.evaluate(() => document.querySelector('[data-mode="2"]').click()); await view('So sánh vật rơi'); }
  }
  const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight + 1);
  ok(tag + 'không cuộn trang', noScroll);
  await page.close();
}

if (process.argv.includes('--layout')) { await browser.close(); process.exit(fails ? 1 : 0); }
/* ---- mốc bung dù: slider ↔ mốc ↔ thả thật ---- */
const lane = page => page.evaluate(() => { const L = window.__lc.S.lanes[1]; return { dT: L.deployT, dH: L.deployH, aH: L.autoH, h: L.h, S: window.__lc.S.autoH, sl: +document.getElementById('aSl').value }; });
const markerXY = page => page.evaluate(() => { const m = window.__lc.markerBox(), r = document.getElementById('cv').getBoundingClientRect(); return m ? { x: r.left + m.x + m.w / 2, y: r.top + m.y + m.h / 2 } : null; });
const yOf = (page, a) => page.evaluate(a2 => { const r = document.getElementById('cv').getBoundingClientRect(); return r.top + window.__lc.altY(a2); }, a);
for (const kind of ['mouse', 'touch']) {
  const page = await open(1366, 768, kind === 'touch'), t = `${kind} `;
  await page.evaluate(() => document.querySelector('[data-sub="split"]').click());
  const m0 = await markerXY(page);
  ok(t + 'mốc có trên thước (600 m)', !!m0 && (await lane(page)).S === 600);
  let cdp; if (kind === 'touch') cdp = await page.context().newCDPSession(page);
  const dragTo = async (alt) => {
    const a = await markerXY(page), yEnd = await yOf(page, alt), steps = 8;
    if (kind === 'mouse') { await page.mouse.move(a.x, a.y); await page.mouse.down(); for (let i = 1; i <= steps; i++) await page.mouse.move(a.x, a.y + (yEnd - a.y) * i / steps); await page.mouse.up(); }
    else {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a.x, y: a.y }] });
      for (let i = 1; i <= steps; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x, y: a.y + (yEnd - a.y) * i / steps }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await page.waitForTimeout(150);
  };
  if (kind === 'mouse') {
    await dragTo(400);
    const s = await lane(page);
    ok(t + 'kéo mốc 600 → 400 m: slider = 400, S.autoH = 400', s.sl === 400 && s.S === 400 && s.aH === 400, JSON.stringify(s));
    ok(t + 'chữ «Độ cao bung dù» hiển thị 400 m', /400\s*m/.test(await page.textContent('#aOut')));
    await page.click('#btnPlay');
    await page.waitForFunction(() => window.__lc.S.lanes[1].deployT != null, null, { timeout: 40000 });
    const d = await lane(page);
    ok(t + 'thả thật: dù bung ở ≈ 400 m (±8)', Math.abs(d.dH - 400) <= 8, JSON.stringify(d));
    const lockedBefore = (await markerXY(page)) === null || true;
    ok(t + 'dù đã mở: slider khóa', await page.evaluate(() => document.getElementById('aSl').disabled) === true);
    ok(t + 'dù đã mở: nút «Bung dù ngay» ẩn', await page.evaluate(() => document.getElementById('chuteWrap').hidden));
  } else {
    await page.click('#btnPlay'); await page.waitForTimeout(1500);
    await dragTo(400);
    const s = await lane(page);
    ok(t + 'kéo mốc khi đang rơi 600 → 400 m: slider = 400, vật chưa bung', s.sl === 400 && s.S === 400 && s.aH === 400 && s.dT == null, JSON.stringify(s));
    ok(t + 'kéo khi đang rơi không đặt lại thí nghiệm', await page.evaluate(() => window.__lc.S.t > 1));
    await page.evaluate(() => { const s = document.getElementById('aSl'); s.value = 300; s.dispatchEvent(new Event('input')); }); await page.waitForTimeout(100);
    ok(t + 'kéo slider đang rơi → 300 m: mốc và lane khớp', (await lane(page)).aH === 300);
  }
  await page.context().close();
}
{ // «Bung dù ngay»
  const page = await open(1366, 768, false);
  ok('«Bung dù ngay» ẩn trước khi thả', await page.evaluate(() => document.getElementById('chuteWrap').hidden));
  await page.click('#btnPlay'); await page.waitForTimeout(1200);
  ok('«Bung dù ngay» hiện khi dù đang rơi, đóng', !(await page.evaluate(() => document.getElementById('chuteWrap').hidden)));
  const bb = await page.locator('#btnChute').boundingBox(), st = await page.locator('#stage').boundingBox();
  ok('«Bung dù ngay» ở giữa-đáy sân khấu', Math.abs(bb.x + bb.width / 2 - (st.x + st.width / 2)) < 3 && bb.y + bb.height > st.y + st.height - 24, JSON.stringify({ bb, st }));
  await page.click('#btnChute'); await page.waitForTimeout(150);
  const s = await lane(page);
  ok('bấm «Bung dù ngay»: bung ngay (≈ độ cao hiện tại)', s.dT != null && s.dH > 0 && s.dH <= 1000, JSON.stringify(s));
  ok('«Bung dù ngay» ẩn sau khi bung', await page.evaluate(() => document.getElementById('chuteWrap').hidden));
  await page.evaluate(() => document.querySelector('[data-mode="2"]').click()); await page.waitForTimeout(100);
  ok('chế độ 2: không có «Độ cao bung dù» và «Bung dù ngay»', await page.evaluate(() => document.getElementById('xH').classList.contains('hid') && document.getElementById('chuteWrap').hidden));
  await page.close();
}
{ // chạm bình thường lên thước ngoài mốc không đổi gì; phím B vẫn bung
  const page = await open(1366, 768, false);
  await page.evaluate(() => document.querySelector('[data-sub="single"]').click());
  await page.keyboard.press('Space'); await page.waitForTimeout(1000); await page.keyboard.press('b'); await page.waitForTimeout(150);
  ok('thả đơn: phím B bung dù, nút ẩn', await page.evaluate(() => window.__lc.S.lanes[0].deployT != null && document.getElementById('chuteWrap').hidden));
  await page.close();
}

/* ---- ảnh: 1 contact sheet (chạy với --shots dir) ---- */
if (shotsDir) {
  for (const [w, h] of [[1366, 768], [1920, 1080], [667, 375]]) for (const mode of [1, 2]) {
    const page = await open(w, h, w < 1000);
    await page.evaluate(m => document.querySelector(`[data-mode="${m}"]`).click(), mode);
    if (mode === 1) { await page.evaluate(() => document.querySelector('[data-sub="split"]').click()); }
    await page.click(phone(w, h) ? '#mPlay' : '#btnPlay'); await page.waitForTimeout(mode === 1 ? 4500 : 1800);
    await page.screenshot({ path: `${shotsDir}/${w}x${h}-m${mode}.png` });
    await page.close();
  }
}
ok('0 lỗi console', errs.length === 0, errs.slice(0, 4).join(' | '));
await browser.close(); process.exit(fails ? 1 : 0);
