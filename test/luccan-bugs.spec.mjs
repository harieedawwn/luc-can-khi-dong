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
  await page.goto(BASE + '/apps/luc-can/index.html'); await page.waitForSelector('#btnPlay');
  await page.evaluate(() => document.getElementById('dlg').classList.add('hid')); await page.waitForTimeout(200);
  return page;
};
for (const [w, h] of [[667, 375], [915, 412], [1366, 768]]) {
  const t = `${w}×${h} `, page = await open(w, h);
  // #1 glyphs
  const g = await page.evaluate(() => /[▶↺⤢⤡✕☰▾⏸]/.test(document.body.innerText));
  ok(t + '#1 no glyph', !g);
  const sbOpen = await page.evaluate(() => document.body.classList.contains('sbClosed'));
  if (sbOpen) await page.click('#sbOpen'), await page.waitForTimeout(350);
  // #4 nowrap labels
  await page.click('#btnPlay'); await page.waitForTimeout(300);
  const lines = await page.evaluate(() => [...document.querySelectorAll('output,#btnChute,#pill')].map(e => ({ id: e.id, h: e.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(e).lineHeight) || 20, nb: getComputedStyle(e).whiteSpace })));
  ok(t + '#4 nowrap & one line', lines.every(l => l.nb === 'nowrap' && (l.h === 0 || /Out$/.test(l.id) ? l.h < l.lh * 1.6 : true)), JSON.stringify(lines));
  ok(t + '#4 NBSP in outputs', await page.evaluate(() => /\d m/.test(document.getElementById('hOut').textContent)));
  // #2 bigBtn inside gbar
  if (await page.evaluate(() => document.body.classList.contains('noGraph'))) await page.click('#gOpen');
  const gb = await R(page, '.gbar'), bb = await R(page, '#bigBtn'), gcB = await R(page, '#gcard');
  ok(t + '#2 bigBtn in gbar', gb && bb && inside(bb, gb) && inside(bb, gcB), JSON.stringify({ gb, bb }));
  const sc = await page.evaluate(() => { const e = document.querySelector('.gbar'); return e.scrollWidth <= e.clientWidth + 1; });
  ok(t + '#2 gbar no overflow', sc);
  // #3 big below header
  await page.click('#bigBtn'); await page.waitForTimeout(200);
  const big = await R(page, '#gcard.big'), hd = await R(page, 'header');
  ok(t + '#3 big below header', big && big.t >= hd.b - 1, JSON.stringify({ big, hd }));
  await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  // #6 fsBtn vs legend
  const fs_ = await R(page, '#fsBtn'), lg = await R(page, '#legend'), gc = await R(page, '#gcard');
  ok(t + '#6 fsBtn !overlap legend', !hit(fs_, lg), JSON.stringify({ fs_, lg }));
  // #8 keys
  await page.evaluate(() => document.activeElement.blur());
  await page.evaluate(() => { window.__e = 0; });
  const before = await page.evaluate(() => document.getElementById('btnPlay').textContent.trim());
  await page.evaluate(() => document.getElementById('dlg').classList.remove('hid'));
  await page.keyboard.press('Space'); await page.waitForTimeout(100);
  ok(t + '#8 ignored while dlg open', before === await page.evaluate(() => document.getElementById('btnPlay').textContent.trim()));
  await page.evaluate(() => document.getElementById('dlg').classList.add('hid'));
  await page.dispatchEvent('body', 'keydown', { code: 'Space', key: ' ', repeat: true }); await page.waitForTimeout(100);
  ok(t + '#8 ignored on repeat', before === await page.evaluate(() => document.getElementById('btnPlay').textContent.trim()));
  await page.keyboard.press('Space'); await page.waitForTimeout(100);
  ok(t + '#8 normal press toggles', before !== await page.evaluate(() => document.getElementById('btnPlay').textContent.trim()));
  // #9 aSl
  await page.click('#more summary'); await page.click('[data-sub=split]');
  await page.evaluate(() => { const s = document.getElementById('hSl'); s.value = 600; s.dispatchEvent(new Event('input')); });
  const a = await page.evaluate(() => { const s = document.getElementById('aSl'); return { max: +s.max, v: +s.value, out: document.getElementById('aOut').textContent }; });
  ok(t + '#9 aSl max = h1-50', a.max === 550 && a.v <= 550, JSON.stringify(a));
  await page.close();
}
// #7 360×640 and 360x800
for (const [w, h] of [[360, 640], [390, 844]]) {
  const page = await open(w, h);
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, iw: innerWidth }));
  ok(`${w}×${h} #7 no horizontal scroll`, o.sw <= o.iw && o.bw <= o.iw, JSON.stringify(o));
  const st = await R(page, '#stage');
  ok(`${w}×${h} #7 stage fits`, st && st.l >= -1 && st.r <= w + 1 && st.w > 150, JSON.stringify(st));
  const pl = await R(page, '#sbOpen'); ok(`${w}×${h} #7 sbOpen reachable`, pl && pl.w > 0);
  await page.close();
}
ok('no console errors', errs.length === 0, errs.join(' | '));
await browser.close(); process.exit(fails ? 1 : 0);
