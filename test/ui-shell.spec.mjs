// Playwright checks for the shell (P01). Needs `npm run build` + a static server on _site:
//   python3 -m http.server -d _site 8080 &   then   node test/ui-shell.spec.mjs [--shots dir]
// Playwright is the global install (require('playwright') works from anywhere).
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8080';
const shotsDir = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
if (shotsDir) fs.mkdirSync(shotsDir, { recursive: true });

let fails = 0;
const ok = (name, cond, extra = '') => { if (!cond) fails++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : ' — ' + extra)); };
const browser = await chromium.launch();
const errors = [];
const watch = (page, tag) => {
  page.on('console', m => { if (m.type() === 'error') errors.push(`${tag}: ${m.text()}`); });
  page.on('pageerror', e => errors.push(`${tag}: ${e.message}`));
};
const hdrMetrics = () => {
  const q = s => document.querySelector(s), r = el => { const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
  const lh = el => parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.2;
  const title = q('#title'), school = q('#school'), tabs = q('#tabs'), tools = q('#tools');
  return {
    title: { sw: title.scrollWidth, cw: title.clientWidth, h: title.getBoundingClientRect().height, lh: lh(title), fs: parseFloat(getComputedStyle(title).fontSize) },
    school: { sw: school.scrollWidth, cw: school.clientWidth, h: school.getBoundingClientRect().height, lh: lh(school), fs: parseFloat(getComputedStyle(school).fontSize) },
    rects: { title: r(title), school: r(school), tabs: r(tabs), tools: r(tools) },
    btns: [...document.querySelectorAll('.tab, .tbtn')].map(b => ({ id: b.id, w: b.getBoundingClientRect().width, h: b.getBoundingClientRect().height })),
    tabsH: q('#tabs').getBoundingClientRect().height, hdr: r(q('#hdr')), docW: document.documentElement.scrollWidth, winW: innerWidth,
  };
};
const hit = (a, b) => a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;

/* ---------- 1. header at the 4 landscape viewports (+ a width sweep) ---------- */
const VPS = [[667, 375], [915, 412], [1366, 768], [1920, 1080]];
for (const [w, h] of VPS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1000, isMobile: w < 1000, deviceScaleFactor: 2 });
  const page = await ctx.newPage(); watch(page, `${w}x${h}`);
  await page.goto(BASE + '/'); await page.waitForFunction(() => window.__shell && window.__shell.frames['luc-can'] && window.__shell.frames['luc-can'].ready);
  const m = await page.evaluate(hdrMetrics);
  const tag = `${w}×${h}`;
  ok(`${tag} tiêu đề 1 dòng, không cắt`, m.title.sw <= m.title.cw && m.title.h <= m.title.lh * 1.4, JSON.stringify(m.title));
  ok(`${tag} tên trường 1 dòng, không cắt`, m.school.sw <= m.school.cw && m.school.h <= m.school.lh * 1.4, JSON.stringify(m.school));
  const R = m.rects, names = Object.keys(R);
  const overl = []; for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) if (hit(R[names[i]], R[names[j]])) overl.push(names[i] + '/' + names[j]);
  ok(`${tag} các mục header không chồng nhau`, overl.length === 0, overl.join(','));
  ok(`${tag} tên trường nằm trong header`, R.school.r <= m.winW && R.school.l >= 0 && R.school.b <= m.hdr.b + 0.5, JSON.stringify(R.school));
  ok(`${tag} header siêu gọn 46–48 px`, m.hdr.h >= 45.9 && m.hdr.h <= 48.1, String(m.hdr.h));
  ok(`${tag} nút công cụ ≥ 32 px, pill tab cao 34 px`, m.btns.filter(b => b.id.startsWith('btn')).every(b => b.w >= 31.9 && b.h >= 31.9) && Math.abs(m.tabsH - 34) < 0.6, JSON.stringify({ btns: m.btns, tabsH: m.tabsH }));
  ok(`${tag} không cuộn ngang`, m.docW <= m.winW, `${m.docW} > ${m.winW}`);
  if (w >= 1024) ok(`${tag} tên trường ở cực phải, công cụ bên trái nó`, R.tools.r <= R.school.l + 0.5 && R.school.r > m.winW - 40, JSON.stringify(R));
  await ctx.close();
}
{
  const ctx = await browser.newContext({ viewport: { width: 800, height: 400 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); watch(page, 'sweep');
  await page.goto(BASE + '/'); await page.waitForFunction(() => window.__shell);
  const bad = [];
  for (let w = 640; w <= 1920; w += 20) {
    await page.setViewportSize({ width: w, height: w < 1000 ? 380 : 800 }); await page.waitForTimeout(30);
    const m = await page.evaluate(hdrMetrics);
    const R = m.rects, names = Object.keys(R);
    const o = []; for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) if (hit(R[names[i]], R[names[j]])) o.push(names[i] + '/' + names[j]);
    if (m.title.sw > m.title.cw || m.title.h > m.title.lh * 1.4 || m.school.sw > m.school.cw || m.school.h > m.school.lh * 1.4 || o.length || m.docW > m.winW)
      bad.push(w + ':' + (m.title.sw > m.title.cw ? 'title ' : '') + (m.school.sw > m.school.cw ? 'school ' : '') + o.join(',') + (m.docW > m.winW ? ' hscroll' : ''));
  }
  ok('quét bề rộng 640–1920 (bước 20): tiêu đề / tên trường vừa, không chồng', bad.length === 0, bad.join(' | '));
  await ctx.close();
}

/* ---------- 2. rotate overlay ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); watch(page, 'portrait');
  await page.goto(BASE + '/');
  ok('390×844 cảm ứng: lớp xoay ngang hiện', await page.locator('#rotate').isVisible());
  ok('lớp xoay ngang có chữ đúng', /Xoay ngang điện thoại để xem thí nghiệm/.test(await page.locator('#rotate').innerText()));
  await page.setViewportSize({ width: 844, height: 390 });
  ok('xoay ngang: lớp xoay biến mất', !(await page.locator('#rotate').isVisible()));
  await ctx.close();
  const c2 = await browser.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true });
  const p2 = await c2.newPage(); await p2.goto(BASE + '/');
  ok('máy tính bảng dọc: không có lớp xoay', !(await p2.locator('#rotate').isVisible()));
  await c2.close();
  const c3 = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const p3 = await c3.newPage(); await p3.goto(BASE + '/');
  ok('máy tính: không có lớp xoay', !(await p3.locator('#rotate').isVisible()));
  await c3.close();
}

/* ---------- 3. tabs, both apps, rAF pause, tier, version ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await ctx.newPage(); watch(page, 'tabs');
  await page.addInitScript(() => { if (window.top === window) try { localStorage.clear(); } catch (e) {} });
  await page.goto(BASE + '/');
  const ready = app => page.waitForFunction(a => window.__shell.frames[a] && window.__shell.frames[a].ready, app, { timeout: 90000 });
  await ready('luc-can');
  ok('khi-dong chưa tạo iframe (lazy)', await page.evaluate(() => !window.__shell.frames['khi-dong']));
  ok('iframe luc-can có ?embed=1&v=', await page.evaluate(() => /embed=1&v=/.test(window.__shell.frames['luc-can'].iframe.src)));
  await page.click('#tab-khi-dong'); await ready('khi-dong');
  ok('tab khi-dong được chọn', await page.getAttribute('#tab-khi-dong', 'aria-selected') === 'true');
  ok('lưu lcd.tab', await page.evaluate(() => localStorage.getItem('lcd.tab')) === 'khi-dong');
  await page.waitForTimeout(1500);
  const fr = n => page.frames().find(f => f.url().includes('/apps/' + n + '/'));
  const countRaf = async (n, ms) => {
    await fr(n).evaluate(() => { if (!window.__raf) { window.__raf = 0; const o = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = cb => { window.__raf++; return o(cb); }; } window.__raf = 0; });
    await page.waitForTimeout(ms);
    return fr(n).evaluate(() => window.__raf);
  };
  const lcHidden = await countRaf('luc-can', 2000);
  ok(`luc-can ẩn: 0 rAF trong 2 s (đếm ${lcHidden})`, lcHidden === 0);
  // khi-dong: đếm số khung 3D đã vẽ (renderer.info.render.frame) — vòng rAF rỗng của biểu đồ không tính
  const kdFrames = async ms => { const a = await fr('khi-dong').evaluate(() => window.__app.scene.renderer.info.render.frame); await page.waitForTimeout(ms); return (await fr('khi-dong').evaluate(() => window.__app.scene.renderer.info.render.frame)) - a; };
  const kdShown = await kdFrames(1500);
  ok(`khi-dong hiện: vẽ khung 3D (${kdShown})`, kdShown > 0);
  ok('khi-dong: html.embed, tiêu đề / trường / nút toàn màn hình ẩn', await fr('khi-dong').evaluate(() => document.documentElement.classList.contains('embed') && ['#title', '#topRight .school', '#btnFull'].every(s => { const e = document.querySelector(s); return !e || getComputedStyle(e).display === 'none'; })));
  await page.click('#tab-luc-can'); await page.waitForTimeout(500);
  const kdHidden = await kdFrames(2000);
  ok(`khi-dong ẩn: 0 khung 3D trong 2 s (đếm ${kdHidden})`, kdHidden === 0);
  const lcShown = await countRaf('luc-can', 1000);
  ok(`luc-can hiện lại: có rAF (${lcShown})`, lcShown > 0);
  ok('luc-can: html.embed, header / fsBtn / dlg ẩn', await fr('luc-can').evaluate(() => document.documentElement.classList.contains('embed') && ['header', '#fsBtn', '#dlg'].every(s => getComputedStyle(document.querySelector(s)).display === 'none')));
  ok('luc-can lấp đầy iframe (stage cao > 200)', await fr('luc-can').evaluate(() => document.getElementById('stage').getBoundingClientRect().height > 200));
  // keyboard focus reaches the visible app (Space = Thả)
  ok('sau khi đổi tab, focus nằm trong iframe', await page.evaluate(() => document.activeElement && document.activeElement.tagName === 'IFRAME'));
  await page.keyboard.press('Space'); await page.waitForTimeout(300);
  ok('phím Space tới được luc-can (đang chạy)', await fr('luc-can').evaluate(() => /Tạm dừng/.test(document.getElementById('btnPlay').textContent)));
  // tier
  await page.click('#btnTier'); await page.click('[data-tier="low"]');
  ok('chọn chất lượng Nhẹ → lcd.tier=low', await page.evaluate(() => localStorage.getItem('lcd.tier')) === 'low');
  await page.click('#tab-khi-dong'); await page.waitForTimeout(800);
  ok('khi-dong hiện lại: vẽ khung 3D', await kdFrames(1500) > 0);
  ok('khi-dong nhận tier=low (quality ghim)', await fr('khi-dong').evaluate(() => { const s = window.__app.quality.state(); return !s.auto && s.step === 4; }));
  await page.click('#btnTier'); await page.click('[data-tier="auto"]');
  await page.waitForTimeout(500);
  ok('tier tự động: governor bật lại', await fr('khi-dong').evaluate(() => window.__app.quality.state().auto === true));

  // version flow
  ok('chưa có bản mới: không chấm', await page.evaluate(() => document.querySelector('#btnReload .dot').hidden));
  await page.route('**/version.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ v: 'newbuild-test', builtAt: 'x' }) }));
  await page.evaluate(() => window.__shell.checkVersion());
  ok('version.json đổi → nút Tải lại có chấm', await page.evaluate(() => !document.querySelector('#btnReload .dot').hidden));
  const nav = page.waitForURL(/[?&]v=newbuild-test/, { timeout: 15000 });
  await page.click('#btnReload'); await nav;
  ok('bấm Tải lại → tải trang với ?v=mới', /[?&]v=newbuild-test/.test(page.url()));
  await ctx.close();
}

/* ---------- 4. contact-sheet shots: 4 viewports × 2 tabs ---------- */
if (shotsDir) {
  for (const [w, h] of VPS) for (const app of ['luc-can', 'khi-dong']) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1000, isMobile: w < 1000 });
    const page = await ctx.newPage();
    await page.addInitScript(a => { try { localStorage.setItem('lcd.tab', a); } catch (e) {} }, app);
    await page.goto(BASE + '/'); await page.waitForFunction(a => window.__shell.frames[a] && window.__shell.frames[a].ready, app, { timeout: 90000 });
    await page.waitForTimeout(app === 'khi-dong' ? 3500 : 800);
    await page.screenshot({ path: `${shotsDir}/${w}x${h}-${app}.png` });
    await ctx.close();
  }
}

await browser.close();
ok('0 lỗi console', errors.length === 0, errors.slice(0, 5).join(' | '));
console.log(fails ? `\n${fails} FAIL` : '\nall PASS');
process.exit(fails ? 1 : 0);
