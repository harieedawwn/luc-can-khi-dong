// P02 checks for apps/luc-can bugs 1,2,3,4,6,7,8,9. Needs `npm run build` + server on _site:
//   python3 -m http.server -d _site 8080 &   then   node test/luccan-bugs.spec.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8080';
let fails = 0;
const ok = (n, c, x = '') => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' — ' + x)); };
const browser = await chromium.launch();
const errs = [];
const R = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; }, sel);
const inside = (a, o) => a.l >= o.l - 1 && a.r <= o.r + 1 && a.t >= o.t - 1 && a.b <= o.b + 1;
const hit = (a, b) => a.l < b.r - .5 && b.l < a.r - .5 && a.t < b.b - .5 && b.t < a.b - .5;
const open = async (w, h) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await page.goto(BASE + '/apps/luc-can/index.html'); await page.waitForSelector('#btnPlay'); await page.waitForTimeout(200);
  return page;
};
const phone = (w, h) => h <= 500 || w <= 900;
// (P08: giao diện chuyển sang ui-kit — #sbOpen / #gOpen / #bigBtn / #fsBtn / #dlg / #pill đã bỏ; kiểm tra lại các lỗi cũ trên cấu trúc mới)
for (const [w, h] of [[667, 375], [915, 412], [1366, 768]]) {
  const t = `${w}×${h} `, page = await open(w, h);
  const ph = phone(w, h);
  // #1 không glyph Unicode làm icon
  ok(t + '#1 no glyph', !(await page.evaluate(() => /[▶↺⤢⤡✕☰▾⏸]/.test(document.body.innerText))));
  // #4 số + đơn vị dùng NBSP, một dòng
  if (ph) { await page.evaluate(() => document.getElementById('pillCtl').click()); await page.waitForTimeout(260); }
  const lines = await page.evaluate(() => [...document.querySelectorAll('output')].filter(e => e.getClientRects().length).map(e => ({ id: e.id, h: e.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(e).lineHeight) || parseFloat(getComputedStyle(e).fontSize) * 1.3, nb: getComputedStyle(e).whiteSpace })));
  ok(t + '#4 nowrap & one line', lines.length > 0 && lines.every(l => l.nb === 'nowrap' && l.h < l.lh * 1.6), JSON.stringify(lines));
  ok(t + '#4 NBSP in outputs', await page.evaluate(() => /\d\u00a0m/.test(document.getElementById('hOut').textContent)));
  // #8 phím tắt
  await page.evaluate(() => document.activeElement.blur());
  const label = () => page.evaluate(() => document.getElementById('btnPlay').textContent.trim());
  const before = await label();
  await page.dispatchEvent('body', 'keydown', { code: 'Space', key: ' ', repeat: true }); await page.waitForTimeout(100);
  ok(t + '#8 ignored on repeat', before === await label());
  await page.keyboard.press('Space'); await page.waitForTimeout(100);
  ok(t + '#8 normal press toggles', before !== await label());
  // #9 slider «Độ cao bung dù»: max = h1 − 50
  await page.evaluate(() => { document.querySelector('[data-sub=split]').click(); const s = document.getElementById('hSl'); s.value = 600; s.dispatchEvent(new Event('input')); });
  const a = await page.evaluate(() => { const s = document.getElementById('aSl'); return { max: +s.max, v: +s.value, out: document.getElementById('aOut').textContent }; });
  ok(t + '#9 aSl max = h1-50', a.max === 550 && a.v <= 550, JSON.stringify(a));
  await page.close();
}
// #7 360×640 và 390×844: không cuộn ngang, sân khấu vừa khung, nút mở thẻ với tới được
for (const [w, h] of [[360, 640], [390, 844]]) {
  const page = await open(w, h);
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, iw: innerWidth }));
  ok(`${w}×${h} #7 no horizontal scroll`, o.sw <= o.iw && o.bw <= o.iw, JSON.stringify(o));
  const st = await R(page, '#stage');
  ok(`${w}×${h} #7 stage fits`, st && st.l >= -1 && st.r <= w + 1 && st.w > 150, JSON.stringify(st));
  const pl = await R(page, '#pillCtl'); ok(`${w}×${h} #7 «Điều khiển» reachable`, pl && pl.w > 0 && pl.r <= w && pl.b <= h);
  await page.close();
}
ok('no console errors', errs.length === 0, errs.join(' | '));
await browser.close(); process.exit(fails ? 1 : 0);
