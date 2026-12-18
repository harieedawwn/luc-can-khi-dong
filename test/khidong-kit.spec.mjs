// Playwright checks for the khi-dong kit layout (P09). Needs `npm run build` + a static server on _site:
//   python3 -m http.server -d _site 8080 &   then   node test/khidong-kit.spec.mjs [--shots dir]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8080';
const shotsDir = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
if (shotsDir) fs.mkdirSync(shotsDir, { recursive: true });
let fails = 0;
const ok = (name, cond, extra = '') => { if (!cond) fails++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : ' — ' + extra)); };
const URL = BASE + '/apps/khi-dong/index.html?embed=1&tier=low&q=12';
const FORBIDDEN = ['Hạt', 'Strouhal', 'nhớt', 'Archimedes', 'nhiệt độ hãm', 'Tàu lượn', 'Cài đặt', 'Đầu dò'];
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];

async function audit(page) {
  return page.evaluate(() => {
    const out = { over: [], wrap: [], small: [], tiles: [], text: document.body.innerText, ids: [] };
    for (const c of document.querySelectorAll('.kit-card__body')) if (c.scrollWidth > c.clientWidth + 1) out.over.push(c.parentElement.className + ' ' + c.scrollWidth + '>' + c.clientWidth);
    if (document.documentElement.scrollWidth > innerWidth) out.over.push('page ' + document.documentElement.scrollWidth + '>' + innerWidth);
    const oneLine = '.kit-seg > button, .kit-chip, .kit-sec__label, .kit-readout__label, .kit-card__title, .kit-slider__label, .kit-btn, .kit-pill';
    for (const n of document.querySelectorAll(oneLine)) {
      const r = n.getBoundingClientRect(); if (!r.width || !r.height) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const ts = [...rg.getClientRects()].filter(x => x.width > 1).map(x => x.top), fs0 = parseFloat(getComputedStyle(n).fontSize);
      const tops = { size: ts.length && Math.max(...ts) - Math.min(...ts) > fs0 * 0.9 ? 2 : 1 };
      if (n.scrollWidth > n.clientWidth + 1 || tops.size > 1) out.wrap.push((n.textContent || '').trim().slice(0, 24) + ' ' + n.scrollWidth + '/' + n.clientWidth);
    }
    for (const n of document.querySelectorAll('.kit-tile__name')) { if (n.getBoundingClientRect().width && n.scrollWidth > n.clientWidth + 1) out.tiles.push(n.textContent); }
    for (const n of document.querySelectorAll('.kit-card *, .kit-pill, .kit-pop *')) {
      if (!n.childNodes.length || ![...n.childNodes].some(c => c.nodeType === 3 && c.textContent.trim())) continue;
      const r = n.getBoundingClientRect(); if (!r.width) continue;
      const fs = parseFloat(getComputedStyle(n).fontSize); const tag = n.tagName === 'SUB' || n.className.toString().includes('unit');
      if (fs < 11 && !tag) out.small.push(n.textContent.trim().slice(0, 20) + ' ' + fs);
    }
    return out;
  });
}

for (const [w, h] of [[667, 375], [915, 412], [1366, 768], [1920, 1080]]) {
  const tag = `${w}×${h}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1000, isMobile: w < 1000, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(`${tag}: ${m.text()}`); });
  page.on('pageerror', e => errors.push(`${tag}: ${e.message}`));
  await page.goto(URL);
  await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
  await page.waitForTimeout(800);
  const phone = w < 1000;
  const openLeft = async () => { if (phone) { await page.evaluate(() => { document.querySelector('.kit-app').dataset.drawer = 'left'; }); await page.waitForTimeout(350); } };
  const openRight = async () => { if (phone) { await page.evaluate(() => { document.querySelector('.kit-app').dataset.drawer = 'right'; }); await page.waitForTimeout(350); } };
  const shot = async n => { if (shotsDir) await page.screenshot({ path: `${shotsDir}/${w}-${n}.png` }); };

  /* thư viện */
  await openLeft(); const lib = await audit(page);
  ok(`${tag} thư viện: không tràn ngang`, lib.over.length === 0, lib.over.join('; '));
  ok(`${tag} thư viện: nhãn một dòng`, lib.wrap.length === 0, lib.wrap.join('; '));
  ok(`${tag} thư viện: tên ô không bị cắt`, lib.tiles.length === 0, lib.tiles.join('; '));
  ok(`${tag} thư viện: không chữ < 11 px`, lib.small.length === 0, lib.small.join('; '));
  for (const f of FORBIDDEN) ok(`${tag} không còn «${f}»`, !lib.text.includes(f));
  const names = await page.$$eval('.kit-tile__name', ns => ns.map(n => n.textContent));
  ok(`${tag} bộ chọn có ô mô hình`, names.length > 0);
  const groups = await page.$$eval('.kit-chip', ns => ns.map(n => n.textContent));
  for (const g of ['Xe con', 'Xe đua', 'Xe tải', 'Máy bay', 'Cánh', 'Tên lửa', 'Hình học']) ok(`${tag} nhóm «${g}»`, groups.includes(g));
  await shot('library');
  // mọi nhóm: không có plane_glider / teardrop / capsule
  const ids = await page.evaluate(async () => {
    const out = []; for (const c of document.querySelectorAll('.pk .kit-chip')) { c.click(); await new Promise(r => setTimeout(r, 60)); document.querySelectorAll('.pk .kit-tile').forEach(t => out.push(t.dataset.id)); }
    return out;
  });
  ok(`${tag} bộ chọn không có plane_glider/teardrop/capsule`, ids.length > 5 && !ids.some(i => ['plane_glider', 'teardrop', 'capsule'].includes(i)), ids.join(','));
  await page.evaluate(() => document.querySelector('.pk .kit-chip').click());


  /* P12: «Hiển thị» + «Góc nhìn» + chân thẻ thấy hết không cần cuộn; «Tuỳ chỉnh» */
  await openLeft();
  const rects = await page.evaluate(() => {
    const r = n => { const b = n.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right }; };
    const body = document.querySelector('.kit-card--left .kit-card__body'), foot = document.querySelector('#foot');
    const labels = [...document.querySelectorAll('#dock .kit-sec__label')].map(n => n.textContent);
    const heat = document.querySelector('[aria-label="Bản đồ thân"]'), cam = document.querySelector('[aria-label="Góc nhìn"]');
    const summ = [...document.querySelectorAll('#dock summary')].map(n => n.textContent);
    return { foot: r(foot), heat: r(heat), cam: r(cam), body: r(body), scroll: body.scrollHeight - body.clientHeight, labels, summ };
  });
  ok(`${tag} thẻ trái: có «Tuỳ chỉnh» rồi «Thêm»`, rects.summ.join('|') === 'Tuỳ chỉnh|Thêm', rects.summ.join('|'));
  if (!phone) {
    ok(`${tag} «Hiển thị»+«Góc nhìn» thấy không cần cuộn`, rects.heat.b <= rects.body.b && rects.cam.b <= rects.body.b && rects.cam.b <= rects.foot.t, JSON.stringify(rects));
  }
  await page.evaluate(() => { document.querySelector('#dock details').open = true; });
  await page.waitForTimeout(150);
  const tn = await page.evaluate(() => {
    const d = document.querySelector('#dock details'), ctl = d.querySelectorAll('button, input'), foot = document.querySelector('#foot').getBoundingClientRect();
    const b = document.querySelector('.kit-card--left .kit-card__body'); b.scrollTop = b.scrollHeight;
    const inter = [...ctl].filter(n => { const r = n.getBoundingClientRect(); return r.bottom > foot.top && r.top < foot.bottom && r.width; }).length;
    return { n: ctl.length, inter };
  });
  ok(`${tag} «Tuỳ chỉnh» ≥ 9 điều khiển`, tn.n >= 9, String(tn.n));
  ok(`${tag} chân thẻ không đè điều khiển (sau khi cuộn hết)`, tn.inter === 0, String(tn.inter));
  const tu = await audit(page);
  ok(`${tag} «Tuỳ chỉnh» không tràn, nhãn một dòng, chữ ≥ 11`, tu.over.length + tu.wrap.length + tu.small.length === 0, tu.over.concat(tu.wrap, tu.small).join('; '));
  /* mỗi điều khiển đổi state */
  const chg = await page.evaluate(async () => {
    const st = window.__app.ctx.state, d = document.querySelector('#dock details'), wait = () => new Promise(r => setTimeout(r, 40));
    const out = {};
    const click = (sel, i) => d.querySelectorAll(sel)[i].click();
    st.set({ view: { ...st.get().view, colorBy: 'none' } }); await wait();
    click('.kit-swatch', 1); await wait(); out.color = st.get().view.smokeColor;
    const sl = (label, v) => { const i = d.querySelector(`input[aria-label="${label}"]`); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };
    sl('Độ đậm', 0.3); sl('Số dòng khói', 8); sl('Độ trải', 0.5); sl('Cỡ mũi tên lực', 2); await wait();
    const v = st.get().view; out.sl = [v.density, v.lines, v.smokeSpread, v.arrowScale].join();
    d.querySelector('[aria-label="Giá phun khói"] button:nth-child(2)').click(); out.rake = st.get().view.rake;
    d.querySelector('[aria-label="Kiểu dòng khí"] button:nth-child(2)').click(); out.flow = st.get().view.flow;
    d.querySelector('[aria-label="Góc nhìn thêm"] button:nth-child(1)').click(); out.cam = st.get().camera;
    out.saved = localStorage.getItem('khidong.tuychinh.v1');
    [...d.querySelectorAll('button.kit-btn')].find(b => b.textContent === 'Đặt lại tuỳ chỉnh').click(); await wait();
    const w = st.get().view; out.reset = [w.flow, w.smokeColor, w.density, w.lines, w.smokeSpread, w.rake, w.arrowScale].join();
    st.set({ view: { ...st.get().view, colorBy: 'speed' } });
    return out;
  });
  ok(`${tag} swatch/slider/seg đổi state`, chg.color === 'red' && chg.sl === '0.3,8,0.5,2' && chg.rake === 'grid' && chg.flow === 'vectors' && chg.cam === 'close', JSON.stringify(chg));
  ok(`${tag} lưu localStorage`, /"lines":8/.test(chg.saved || ''), chg.saved);
  ok(`${tag} «Đặt lại tuỳ chỉnh» về mặc định`, chg.reset === 'smoke,white,0.7,24,1,plane,1', chg.reset);
  await page.evaluate(() => { document.querySelector('#dock details').open = false; document.querySelector('.kit-app').dataset.drawer = ''; });

  /* P16: «Khói: Dọc · Ngang · Tắt» — đúng một loại khói */
  await openLeft();
  const hs = await page.evaluate(async () => {
    const A = window.__app.ctx, st = A.state, wait = ms => new Promise(r => setTimeout(r, ms));
    const segEl = document.querySelector('#dock [aria-label="Khói"]');
    const btn = v => segEl && segEl.querySelector('button[data-value="' + v + '"]');
    const sc = A.scene.scene || A.scene.root;
    const count = () => { let m = 0, t = 0; (sc.root || sc).traverse(o => { if (o.isMesh) m++; }); return m; };
    const out = { has: !!segEl, def: st.get().view.smoke };
    btn('top').click(); await wait(400); out.top = st.get().view.smoke; out.cam = st.get().camera;
    const m0 = count(); const t0 = A.scene.renderer.info.memory.textures;
    for (let i = 0; i < 20; i++) { btn(i % 2 ? 'side' : 'top').click(); await wait(60); }
    btn('side').click(); await wait(400);
    out.dMesh = count() - m0; out.dTex = A.scene.renderer.info.memory.textures - t0;
    btn('off').click(); await wait(300); out.off = st.get().view.smoke + '/' + st.get().view.flow;
    btn('side').click(); await wait(300); out.back = st.get().view.smoke + '/' + st.get().view.flow;
    return out;
  });
  ok(`${tag} nhóm «Khói» mặc định Dọc`, hs.has && hs.def === 'side', JSON.stringify(hs));
  ok(`${tag} chọn Ngang → camera «Từ trên»`, hs.top === 'top' && hs.cam === 'top', JSON.stringify(hs));
  ok(`${tag} đổi Dọc/Ngang 20 lần không rò mesh/texture`, hs.dMesh === 0 && hs.dTex <= 0, JSON.stringify(hs));
  ok(`${tag} Tắt / Dọc đổi view.smoke`, hs.off === 'off/off' && hs.back === 'side/smoke', JSON.stringify(hs));
  await page.evaluate(() => { const st = window.__app.ctx.state; st.set({ view: { ...st.get().view, smoke: 'side', flow: 'smoke' } }); window.__app.ctx.state.set({ camera: 'overview' }); document.querySelector('.kit-app').dataset.drawer = ''; });

  /* số liệu */
  await page.evaluate(() => { document.querySelector('.kit-app').dataset.drawer = ''; });
  await openRight(); await page.waitForTimeout(500);
  const rd = await audit(page);
  ok(`${tag} số liệu: không tràn, nhãn một dòng`, rd.over.length === 0 && rd.wrap.length === 0, rd.over.concat(rd.wrap).join('; '));
  const hero = await page.$$eval('.kit-readout', ns => ns.map(n => n.textContent));
  ok(`${tag} 4 số đo F cản, F nâng, C_D, C_L`, hero.length === 4, hero.join('|'));
  ok(`${tag} số đo có giá trị (dấu phẩy thập phân)`, hero.every(t => /\d/.test(t)) && !/\d\.\d/.test(hero.join(' ')), hero.join('|'));
  await shot('data');

  /* «Cách đọc» */
  await page.evaluate(() => { document.querySelector('.kit-app').dataset.drawer = ''; });
  ok(`${tag} «Cách đọc» ẩn mặc định`, await page.$eval('#helpPop', n => n.hidden));
  await page.click('.kit-overlay--tr .kit-pill');
  ok(`${tag} «Cách đọc» mở được, 6 dòng`, await page.$eval('#helpPop', n => !n.hidden && n.querySelectorAll('li').length === 6));
  await shot('help');
  await page.keyboard.press('Escape');
  ok(`${tag} Esc đóng «Cách đọc»`, await page.$eval('#helpPop', n => n.hidden));

  /* chú giải màu + tạm dừng gió */
  ok(`${tag} chú giải màu tốc độ hiện`, await page.$eval('.kit-legend', n => n.getBoundingClientRect().width > 100));
  const pauseVisible = await page.$eval(phone ? '#pauseFab button' : '#foot .kit-btn--primary', n => { const r = n.getBoundingClientRect(); return r.width > 40 && r.height > 20 && r.bottom <= innerHeight; });
  ok(`${tag} «Tạm dừng gió» thấy ngay${phone ? ' (không mở ngăn)' : ''}`, pauseVisible);
  await page.click(phone ? '#pauseFab button' : '#foot .kit-btn--primary');
  ok(`${tag} bấm tạm dừng đổi trạng thái`, await page.evaluate(() => window.__app.ctx.state.get().view.paused === true));
  await page.click(phone ? '#pauseFab button' : '#foot .kit-btn--primary');

  /* tự lắp ghép */
  await openLeft();
  await page.click('#modeTabs button:nth-child(2)'); await page.waitForTimeout(700);
  const bd = await audit(page);
  ok(`${tag} lắp ghép: không tràn ngang`, bd.over.length === 0, bd.over.join('; '));
  ok(`${tag} lắp ghép: nhãn một dòng`, bd.wrap.length === 0, bd.wrap.join('; '));
  const tabs = await page.$$eval('.bld-tabs button', ns => ns.map(n => [n.textContent, n.scrollWidth, n.clientWidth]));
  ok(`${tag} tab bộ phận: scrollWidth ≤ clientWidth`, tabs.length === 5 && tabs.every(t => t[1] <= t[2]), JSON.stringify(tabs));
  const th = await page.$$eval('.bld-opts .kit-tile', ns => ns.map(n => getComputedStyle(n).backgroundColor));
  ok(`${tag} ô lựa chọn nền sáng (hình nhìn rõ)`, th.length > 0 && th.every(c => { const m = c.match(/\d+/g).map(Number); return m[0] > 230 && m[1] > 230 && m[2] > 230; }), th.join(','));
  await shot('builder');
  await ctx.close();
}
await browser.close();
const real = errors.filter(e => !/WebGL|GPU stall|ReadPixels|swiftshader/i.test(e));
ok('không lỗi console', real.length === 0, real.slice(0, 5).join(' | '));
console.log(fails ? `${fails} FAIL` : 'ALL PASS'); process.exit(fails ? 1 : 0);
