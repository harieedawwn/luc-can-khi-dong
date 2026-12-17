// Trạng thái S, gắn sự kiện giao diện (kit), phím tắt, kéo mốc bung dù trên thước, vòng lặp bước cố định.
import { DEFAULTS, DT, MAX_FRAME_DT, SLOW, SPEED, OBJ, fmt, fmtV, fmtF, clamp } from './config.js';
import { build, step, forces, deploy } from './physics.js';
import { drawStage, animating, autoLane, autoLocked, hitDeploy, rulerAlt, altY, markerBox } from './renderer.js';
import { drawGraph, legendHTML, pin } from './graph.js';
import { sfxInit, sfxWind, sfxSetHidden } from './audio.js';

const SPRITE = '../../assets/svg_ui/sprite.svg';
const ic = n => `<svg class="kit-ic" aria-hidden="true"><use href="${SPRITE}#ic-${n}"/></svg>`;

export const S = { ...DEFAULTS, running: false, started: false, done: false, t: 0, lanes: [], pins: [], topPad: 0, rate: SPEED, dirty: true };

const $ = id => document.getElementById(id);
const body = document.body, app = $('app'), cv = $('cv');
const PHONE = matchMedia('(max-height: 500px), (max-width: 900px)');
const NB = ' ';
function resizeCanvases() { S.dirty = true; if (!S.lanes.length) return; drawStage(); drawGraph(); requestAnimationFrame(() => { S.dirty = true; drawStage(); drawGraph(); }); }

/* ---------- đồng bộ giao diện với S ---------- */
const btns = [...document.querySelectorAll('[data-mode],[data-sub],[data-env],[data-tab]')];
const chuteLane = () => S.mode === 1 ? S.lanes.find(l => l.cda2 != null) : null;
const canChute = () => { const L = chuteLane(); return !!(L && S.started && !S.done && L.deployT == null && !L.landed); };
const setRange = (el, min, max, step, v) => { Object.assign(el, { min, max, step }); el.value = v; el.style.setProperty('--p', ((v - min) / (max - min) * 100 || 0) + '%'); };

/* 4 số đo (2 chính + 2 phụ) theo chế độ; dựng lại khi đổi chế độ, cập nhật mỗi khung */
let roKey = '', ro4 = [];
const lv = L => L.landed ? 0 : L.v;
const tNow = () => S.done ? Math.max(...S.lanes.map(l => l.tLand || 0)) : S.t;
function readoutSpec() {
  const A = { get v() { return S.lanes[0].v; }, get landed() { return S.lanes[0].landed; }, get Fc() { return S.lanes[0].Fc; }, get a() { return S.lanes[0].a; }, get h() { return S.lanes[0].h; } },
    B = { get v() { return S.lanes[1].v; }, get landed() { return S.lanes[1].landed; }, get Fc() { return S.lanes[1].Fc; }, get a() { return S.lanes[1].a; } },   // làn được dựng lại mỗi lần đặt lại: luôn đọc S.lanes
    v = L => [fmtV(lv(L)), 'm/s'], F = L => [fmtF(L.Fc), 'N'], t = () => [fmt(tNow(), 1), 's'];
  if (S.mode === 2) return [
    { l: 'Vật A', dot: 'a', hero: 1, get: () => v(A) }, { l: 'Vật B', dot: 'b', hero: 1, cls: 'drag', get: () => v(B) },
    { l: 'Gia tốc · A', get: () => [fmt(A.a, 1), 'm/s²'] }, { l: 'Gia tốc · B', get: () => [fmt(B.a, 1), 'm/s²'] }];
  if (S.sub === 'split') return [
    { l: 'Không dù', dot: 'a', hero: 1, get: () => v(A) }, { l: 'Có dù', dot: 'b', hero: 1, cls: 'drag', get: () => v(B) },
    { l: 'Thời gian t', get: t }, { l: 'F cản (có dù)', get: () => F(B) }];
  return [{ l: 'Vận tốc v', hero: 1, get: () => v(A) }, { l: 'F cản', hero: 1, cls: 'drag', get: () => F(A) },
    { l: 'Độ cao h', get: () => [fmt(A.h, 0), 'm'] }, { l: 'Thời gian t', get: t }];
}
function buildReadouts() {
  const key = S.mode + S.sub; if (key === roKey) return; roKey = key;
  const spec = readoutSpec(); $('readouts').innerHTML = spec.map(s =>
    `<div class="kit-readout${s.hero ? ' kit-readout--hero' : ''}${s.cls ? ' kit-readout--' + s.cls : ''}"><div class="kit-readout__label">${s.dot ? `<i class="lc-dot lc-${s.dot}"></i>` : ''}${s.l}</div><div class="kit-readout__value"></div></div>`).join('');
  ro4 = spec.map((s, i) => ({ s, el: $('readouts').children[i].lastElementChild, txt: '' }));
}
function paintReadouts() {
  for (const r of ro4) { const [n, u] = r.s.get(), h = `${n}<span class="kit-readout__unit">${u}</span>`; if (h !== r.txt) { r.txt = h; r.el.innerHTML = h; } }
}

function ui() {
  btns.forEach(b => { const k = b.dataset; b.setAttribute('aria-pressed', k.mode ? +k.mode === S.mode : k.sub ? k.sub === S.sub : k.env ? k.env === S.env : k.tab === S.tab); });
  const m1 = S.mode === 1, aL = autoLane();
  $('segSub').classList.toggle('hid', !m1); $('segEnv').classList.toggle('hid', m1); $('pairRow').classList.toggle('hid', m1);
  $('xM').classList.toggle('hid', !m1); $('xS').classList.toggle('hid', !m1); $('xH').classList.toggle('hid', !(m1 && S.sub === 'split'));
  const label = S.running ? 'Tạm dừng' : S.done ? 'Thả lại' : S.started ? 'Tiếp tục' : 'Thả';
  const play = ic(S.running ? 'pause' : 'play') + label;
  $('btnPlay').innerHTML = play; $('mPlay').innerHTML = ic(S.running ? 'pause' : 'play') + '<span class="kit-fab__t">' + label + '</span>'; $('mPlay').setAttribute('aria-label', label);
  $('btnStep').classList.toggle('hid', !(S.started && !S.running && !S.done));
  $('chuteWrap').hidden = !canChute();
  for (const [id, k] of [['swVec', 'vec'], ['swGraph', 'graph'], ['swSlow', 'slow'], ['swFhl', 'fhl'], ['swSfx', 'sfx']]) $(id).setAttribute('aria-pressed', S[k]);
  const wasOff = body.classList.contains('graphOff'); body.classList.toggle('graphOff', !S.graph);
  if (wasOff !== !S.graph) resizeCanvases();
  const hs = $('hSl'); if (m1) setRange(hs, S.h1Min, S.h1Max, S.h1Step, S.h1); else setRange(hs, S.h2Min, S.h2Max, S.h2Step, S.h2);
  $('hOut').textContent = fmt(m1 ? S.h1 : S.h2, 0) + NB + 'm';
  setRange($('mSl'), 20, 100, 1, S.m); $('mOut').textContent = fmt(S.m, 0) + NB + 'kg';
  setRange($('sSl'), 8, 30, 0.2, S.area); $('sOut').textContent = fmt(S.area, 1) + NB + 'm²';
  const aMax = Math.max(200, S.h1 - 50); S.autoH = clamp(S.autoH, 200, aMax);
  setRange($('aSl'), 200, aMax, 50, S.autoH); $('aSl').disabled = autoLocked(); $('aOut').textContent = fmt(S.autoH, 0) + NB + 'm';
  $('pinBtn').lastElementChild.textContent = S.pins.length ? `Ghim ${S.pins.length}/2` : 'Ghim lần thả này'; $('pinBtn').disabled = !S.started;
  $('pinClr').classList.toggle('hid', !S.pins.length);
  $('legend').innerHTML = legendHTML();
  buildReadouts(); paintReadouts();
  S.dirty = true;
}

/* ---------- hành động ---------- */
function reset() { build(); sfxWind(0); ui(); }
function play() {
  if (S.sfx) sfxInit();
  if (S.done) build();
  if (S.running) S.running = false; else { S.running = true; S.started = true; }
  ui();
}
function chute() { if (!canChute()) return; deploy(chuteLane(), S.t); ui(); }
function stepOnce() {
  for (let i = 0; i < 12 && !S.done; i++) step();       // +0,1 s
  for (const L of S.lanes) forces(L, S.t);
  ui();
}
/** Độ cao bung dù (slider hoặc kéo mốc trên thước): làm tròn 50 m, kẹp [200, h1 − 50]; đang rơi chưa bung thì áp dụng ngay, không đặt lại. */
function setAutoH(v) {
  v = clamp(Math.round(v / 50) * 50, 200, Math.max(200, S.h1 - 50));
  if (v === S.autoH || autoLocked()) { S.dirty = true; return; }
  S.autoH = v;
  const L = autoLane();
  if (L && S.started && !S.done && L.deployT == null) { L.autoH = v; ui(); } else reset();
}

/* ---------- ngăn kéo (điện thoại) · thẻ số liệu (máy tính) · «Cách đọc» ---------- */
const closePop = () => { $('readPop').hidden = true; $('readBtn').setAttribute('aria-expanded', 'false'); };
const setDrawer = side => { app.dataset.drawer = app.dataset.drawer === side ? '' : side; closePop(); };
function setRight(open) { app.dataset.right = open ? 'open' : 'closed'; closePop(); resizeCanvases(); }
function togglePop() {
  const p = $('readPop'); if (!p.hidden) return closePop();
  p.hidden = false; $('readBtn').setAttribute('aria-expanded', 'true');
  const b = $('readBtn').getBoundingClientRect();
  p.style.left = Math.max(8, Math.min(innerWidth - p.offsetWidth - 8, b.left - p.offsetWidth - 10)) + 'px';
  p.style.top = Math.max(8, Math.min(innerHeight - p.offsetHeight - 8, b.top)) + 'px';
}
const onPhone = () => { app.dataset.drawer = ''; closePop(); app.dataset.right = PHONE.matches || innerWidth >= 1100 ? 'open' : 'closed'; resizeCanvases(); };
PHONE.addEventListener('change', onPhone);

/* ---------- gắn sự kiện ---------- */
for (const sel of [$('selA'), $('selB')]) sel.innerHTML = Object.entries(OBJ).map(([k, o]) => `<option value="${k}">${o.short}</option>`).join('');
$('selA').value = S.A; $('selB').value = S.B;
const pairH = () => { S.h2 = [S.A, S.B].some(k => k === 'ball' || k === 'flat') ? DEFAULTS.h2 : DEFAULTS.h2Balls; };
$('selA').onchange = e => { S.A = e.target.value; pairH(); reset(); };
$('selB').onchange = e => { S.B = e.target.value; pairH(); reset(); };
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { if (S.mode === +b.dataset.mode) return; S.mode = +b.dataset.mode; S.pins = []; reset(); });
document.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { S.sub = b.dataset.sub; S.pins = []; reset(); });
document.querySelectorAll('[data-env]').forEach(b => b.onclick = () => { S.env = b.dataset.env; reset(); });
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; ui(); });
$('btnPlay').onclick = $('mPlay').onclick = play;
$('btnChute').onclick = chute;
$('btnReset').onclick = reset;
$('btnStep').onclick = stepOnce;
const sw = (id, k, f) => $(id).onclick = () => { S[k] = !S[k]; f?.(); ui(); };
sw('swVec', 'vec'); sw('swGraph', 'graph'); sw('swSlow', 'slow'); sw('swFhl', 'fhl');
sw('swSfx', 'sfx', () => S.sfx ? sfxInit() : sfxWind(0));
$('hSl').oninput = e => { const v = +e.target.value; if (S.mode === 1) S.h1 = v; else S.h2 = v; reset(); };
$('mSl').oninput = e => { S.m = +e.target.value; reset(); };
$('sSl').oninput = e => { S.area = +e.target.value; reset(); };
$('aSl').oninput = e => setAutoH(+e.target.value);
$('pinBtn').onclick = () => { pin(); ui(); };
$('pinClr').onclick = () => { S.pins = []; ui(); };
$('pillCtl').onclick = () => setDrawer('left');
$('pillData').onclick = () => PHONE.matches ? setDrawer('right') : setRight(true);
$('gClose').onclick = () => PHONE.matches ? setDrawer('') : setRight(false);
$('readBtn').onclick = togglePop;
document.addEventListener('pointerdown', e => { if (!$('readPop').hidden && !e.target.closest('#readPop,#readBtn')) closePop(); });
$('stage').addEventListener('pointerdown', e => { if (e.target.closest('.kit-overlay') || !app.dataset.drawer) return; app.dataset.drawer = ''; });

/* kéo mốc «Bung dù» trên thước độ cao (chuột và cảm ứng): y → độ cao qua phép biến đổi của chính thước */
let drag = null;
const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => {
  const [x, y] = at(e); if (!hitDeploy(x, y)) return;
  drag = e.pointerId; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (err) { /* sự kiện giả lập */ }
  setAutoH(rulerAlt(y));
});
cv.addEventListener('pointermove', e => {
  const [x, y] = at(e);
  if (drag === e.pointerId) { e.preventDefault(); setAutoH(rulerAlt(y)); }
  else if (e.pointerType === 'mouse') cv.classList.toggle('lc-grab', hitDeploy(x, y));
});
const endDrag = e => { if (drag === e.pointerId) { drag = null; cv.classList.remove('lc-grab'); } };
cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);

addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,select,textarea,[contenteditable]')) return;
  if (e.code === 'Space') { e.preventDefault(); play(); }
  else if (e.key === 'b' || e.key === 'B') chute();
  else if (e.key === 'f' || e.key === 'F') {
    e.preventDefault();
    if (parent !== window) { try { parent.postMessage({ lcd: 'key', key: 'f' }, '*'); } catch (err) { /* bỏ qua */ } }
    else { const de = document.documentElement; try { (document.fullscreenElement ? document.exitFullscreen() : de.requestFullscreen())?.catch?.(() => {}); } catch (err) { /* bị chặn */ } }
  }
  else if (e.key === 'Escape') { if (!$('readPop').hidden) closePop(); else if (app.dataset.drawer) app.dataset.drawer = ''; }
});
addEventListener('keyup', e => { if (e.code === 'Space' && !e.target.closest?.('input,select,textarea,[contenteditable]')) e.preventDefault(); });

/* ---------- vòng lặp: bước cố định DT, kẹp frameDt ---------- */
let last = performance.now(), acc = 0, raf = 0, hidden = false;
function frame(nowMs) {
  raf = 0;
  if (hidden) return;                                  // bị shell ẩn: không đặt rAF nữa
  if (window.__lcdBeat) window.__lcdBeat();            // nhịp tim cho shell (≤ 1 lần / 2 s)
  const fd = Math.min(MAX_FRAME_DT, (nowMs - last) / 1000); last = nowMs;
  if (S.running) {
    S.rate = S.slow ? SLOW : SPEED; acc += fd * S.rate; let n = 0;
    while (acc >= DT && S.running && n < 80) { if (step()) ui(); acc -= DT; n++; }
    sfxWind(S.lanes.reduce((m, l) => Math.max(m, l.v), 0));
    if (canChute() === $('chuteWrap').hidden || $('aSl').disabled !== autoLocked()) ui();
    S.dirty = true;
  } else acc = 0;
  if (S.dirty || animating()) { paintReadouts(); drawStage(); drawGraph(); S.dirty = false; }
  raf = requestAnimationFrame(frame);
}
const ro = new ResizeObserver(() => { S.dirty = true; });
ro.observe($('stage')); ro.observe($('gwrap'));
addEventListener('resize', () => { if (!PHONE.matches) closePop(); resizeCanvases(); });
if (!PHONE.matches && innerWidth < 1100) app.dataset.right = 'closed';   // màn hẹp: nhường chỗ cho sân khấu, mở lại bằng «Số liệu»
document.fonts?.ready.then(() => { S.dirty = true; });
reset(); resizeCanvases(); raf = requestAnimationFrame(frame);
window.__lc = { S, altY, markerBox, hitDeploy, setAutoH };       // móc kiểm thử (Playwright)

/* ---------- nhúng trong shell: giao thức postMessage (docs/spec/notes.md#protocol) ---------- */
function setHidden(h) {
  hidden = h;
  if (h) { sfxWind(0); sfxSetHidden(true); return; }
  sfxSetHidden(document.hidden);
  last = performance.now(); acc = 0; S.dirty = true;
  if (!raf) raf = requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => sfxSetHidden(hidden || document.hidden));
addEventListener('pagehide', () => sfxSetHidden(true));
if (parent !== window) {
  addEventListener('message', e => {
    if (e.source !== parent) return;
    const d = e.data; if (!d || typeof d.lcd !== 'string') return;
    if (d.lcd === 'hide') setHidden(true);
    else if (d.lcd === 'show') setHidden(false);
    else if (d.lcd === 'tier') { S.tier = d.tier; S.dirty = true; }
  });
  try { parent.postMessage({ lcd: 'ready', app: 'luc-can' }, '*'); } catch (e) {}
}
