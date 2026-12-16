// Trạng thái S, gắn sự kiện giao diện, phím tắt, toàn màn hình, vòng lặp bước cố định.
import { DEFAULTS, DT, MAX_FRAME_DT, SLOW, SPEED, CD_CANOPY, CDA_CRATE, OBJ, fmt, fmtV, vghOf, clamp } from './config.js';
import { build, step, forces, deploy } from './physics.js';
import { drawStage, animating } from './renderer.js';
import { drawGraph, legendHTML, pin, setBig } from './graph.js';
import { sfxInit, sfxWind, sfxSetHidden } from './audio.js';

const IC_PLAY = '<svg class="ic" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.5 2.75a.75.75 0 0 1 1.13-.65l8 4.75a.75.75 0 0 1 0 1.3l-8 4.75A.75.75 0 0 1 4.5 12.25v-9.5z"/></svg>';
const IC_PAUSE = '<svg class="ic" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3.5" y="2.5" width="3.2" height="11" rx="1"/><rect x="9.3" y="2.5" width="3.2" height="11" rx="1"/></svg>';

export const S = { ...DEFAULTS, running: false, started: false, done: false, t: 0, lanes: [], pins: [], topPad: 0, rate: SPEED, dirty: true, gCollapsed: false };

const $ = id => document.getElementById(id);
const body = document.body;
const isShort = () => innerHeight <= 520 || innerWidth < 700;
const isCompact = () => innerWidth <= 1024 || innerHeight <= 520;
const hb = () => { const h = document.querySelector('header'), b = h ? h.getBoundingClientRect().bottom : 0; document.documentElement.style.setProperty('--hb', Math.max(0, b) + 'px'); };
function resizeCanvases() { S.dirty = true; if (!S.lanes.length) return; drawStage(); drawGraph(); requestAnimationFrame(() => { S.dirty = true; drawStage(); drawGraph(); }); }

/* ---------- đồng bộ giao diện với S ---------- */
const btns = [...document.querySelectorAll('[data-mode],[data-sub],[data-env],[data-tab]')];
const canChute = () => { const L = S.lanes[0]; return S.mode === 1 && S.sub === 'single' && S.started && !S.done && L && L.deployT == null && !L.landed; };
function ui() {
  btns.forEach(b => { const k = b.dataset; b.setAttribute('aria-pressed', k.mode ? +k.mode === S.mode : k.sub ? k.sub === S.sub : k.env ? k.env === S.env : k.tab === S.tab); });
  $('segSub').classList.toggle('hid', S.mode !== 1); $('segEnv').classList.toggle('hid', S.mode !== 2); $('pairRow').classList.toggle('hid', S.mode !== 2);
  $('xM').classList.toggle('hid', S.mode !== 1); $('xS').classList.toggle('hid', S.mode !== 1); $('xH').classList.toggle('hid', S.mode !== 1 || S.sub !== 'split');
  const play = (S.running ? IC_PAUSE : IC_PLAY) + '<span>' + (S.running ? 'Tạm dừng' : S.done ? 'Thả lại' : S.started ? 'Tiếp tục' : 'Thả') + '</span>';
  $('btnPlay').innerHTML = play; $('mPlay').innerHTML = play;
  $('btnStep').classList.toggle('hid', !(S.started && !S.running && !S.done));
  $('btnChute').classList.toggle('hid', S.mode !== 1); $('mChute').classList.toggle('hid', !(S.mode === 1 && S.sub === 'single'));
  $('btnChute').disabled = $('mChute').disabled = !canChute();
  $('btnChute').textContent = S.sub === 'split' ? 'Tự bung dù ở ' + fmt(Math.min(S.autoH, S.h1 - 50), 0) + '\u00a0m' : S.lanes[0]?.deployT != null ? 'ĐÃ BUNG DÙ' : 'BUNG DÙ';
  for (const [id, k] of [['swVec', 'vec'], ['swGraph', 'graph'], ['swSlow', 'slow'], ['swFhl', 'fhl'], ['swSfx', 'sfx']]) $(id).setAttribute('aria-checked', S[k]);
  const prevNoGraph = body.classList.contains('noGraph'), prevGraphOff = body.classList.contains('graphOff');
  body.classList.toggle('noGraph', S.graph && S.gCollapsed);
  body.classList.toggle('graphOff', !S.graph);
  pad();
  if (prevNoGraph !== body.classList.contains('noGraph') || prevGraphOff !== body.classList.contains('graphOff')) resizeCanvases();
  const hs = $('hSl'), m1 = S.mode === 1;
  Object.assign(hs, m1 ? { min: S.h1Min, max: S.h1Max, step: S.h1Step } : { min: S.h2Min, max: S.h2Max, step: S.h2Step }); hs.value = m1 ? S.h1 : S.h2;
  $('hOut').textContent = fmt(m1 ? S.h1 : S.h2, 0) + '\u00a0m';
  $('mSl').value = S.m; $('mOut').textContent = fmt(S.m, 0) + '\u00a0kg';
  $('sSl').value = S.area; $('sOut').textContent = fmt(S.area, 1) + '\u00a0m²';
  const aMax = Math.max(200, S.h1 - 50); S.autoH = clamp(S.autoH, 200, aMax);
  Object.assign($('aSl'), { min: 200, max: aMax, step: 50 }); $('aSl').value = S.autoH; $('aOut').textContent = fmt(S.autoH, 0) + '\u00a0m';
  $('hint').innerHTML = m1 ? `v<sub>gh1</sub> = ${fmtV(vghOf(S.m, CDA_CRATE))}\u00a0m/s (chưa mở dù)<br>v<sub>gh2</sub> = ${fmtV(vghOf(S.m, CD_CANOPY * S.area))}\u00a0m/s (đã mở dù)`
    : S.env === 'vac' ? 'Chân không: mọi vật rơi với a = g = 9,8\u00a0m/s²'
    : `v<sub>gh</sub>: A = ${fmtV(vghOf(OBJ[S.A].m, OBJ[S.A].cda))}\u00a0m/s · B = ${fmtV(vghOf(OBJ[S.B].m, OBJ[S.B].cda))}\u00a0m/s`;
  $('pill').textContent = m1 ? '1. Thả dù · ' + (S.sub === 'split' ? 'Song song' : 'Thả đơn') : '2. So sánh vật rơi · ' + (S.env === 'air' ? 'Không khí' : 'Chân không');
  $('pinBtn').textContent = S.pins.length ? `Ghim ${S.pins.length}/2` : 'Ghim'; $('pinBtn').disabled = !S.started;
  $('pinClr').classList.toggle('hid', !S.pins.length);
  $('legend').innerHTML = legendHTML();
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
function chute() { if (!canChute()) return; deploy(S.lanes[0], S.t); ui(); }
function stepOnce() {
  for (let i = 0; i < 12 && !S.done; i++) step();       // +0,1 s
  for (const L of S.lanes) forces(L, S.t);
  ui();
}
const pad = () => { S.topPad = body.classList.contains('sbClosed') ? 36 : 0; };   // chừa chỗ cho pill chế độ (chỉ hiện khi bảng trái thu gọn)
function setSb(open) {
  const was = body.classList.contains('sbClosed');
  body.classList.toggle('sbClosed', !open); pad(); S.dirty = true;
  if (was !== body.classList.contains('sbClosed')) resizeCanvases();
}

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
$('btnChute').onclick = $('mChute').onclick = chute;
$('btnReset').onclick = $('mReset').onclick = reset;
$('btnStep').onclick = stepOnce;
const sw = (id, k, f) => $(id).onclick = () => { S[k] = !S[k]; f?.(); ui(); };
sw('swVec', 'vec');
sw('swGraph', 'graph', () => { if (S.graph) S.gCollapsed = false; else setBig(false); });
sw('swSlow', 'slow'); sw('swFhl', 'fhl');
sw('swSfx', 'sfx', () => S.sfx ? sfxInit() : sfxWind(0));
$('hSl').oninput = e => { const v = +e.target.value; if (S.mode === 1) S.h1 = v; else S.h2 = v; reset(); };
$('mSl').oninput = e => { S.m = +e.target.value; reset(); };
$('sSl').oninput = e => { S.area = +e.target.value; reset(); };
$('aSl').oninput = e => { S.autoH = +e.target.value; reset(); };
$('pinBtn').onclick = () => { pin(); ui(); };
$('pinClr').onclick = () => { S.pins = []; ui(); };
$('gClose').onclick = () => { S.gCollapsed = true; setBig(false); ui(); };
$('gOpen').onclick = () => { S.graph = true; S.gCollapsed = false; ui(); };
$('bigBtn').onclick = () => setBig(!$('gcard').classList.contains('big'));
$('sbClose').onclick = () => setSb(false); $('sbOpen').onclick = () => setSb(true);
$('stage').addEventListener('pointerdown', e => {
  if (!isShort() || e.target.closest('#mini')) return;   // chạm nút Thả / Bung dù không đóng ngăn kéo đồ thị đang xem
  if (!body.classList.contains('sbClosed')) setSb(false);
  if (S.graph && !S.gCollapsed && !$('gcard').classList.contains('big')) { S.gCollapsed = true; ui(); }
});
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !$('dlg').classList.contains('hid') || e.target.closest?.('input,select,textarea,[contenteditable]')) return;
  if (e.code === 'Space') { e.preventDefault(); play(); }
  else if (e.key === 'b' || e.key === 'B') chute();
  else if ((e.key === 'f' || e.key === 'F') && parent !== window) { e.preventDefault(); try { parent.postMessage({ lcd: 'key', key: 'f' }, location.origin); } catch (err) {} }
  else if (e.key === 'Escape') setBig(false);
});

/* ---------- toàn màn hình: hộp thoại lúc mở + nút góc dưới phải ---------- */
const de = document.documentElement, fsOK = !!(de.requestFullscreen || de.webkitRequestFullscreen);
const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function goFs() {
  try { const p = isFs() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (de.requestFullscreen || de.webkitRequestFullscreen).call(de); p?.catch?.(() => {}); } catch (e) { /* bị chặn: bỏ qua */ }
}
if (!fsOK) $('fsBtn').classList.add('hid'); else { $('fsBtn').onclick = goFs; if (!isFs() && parent === window) $('dlg').classList.remove('hid'); }   // trong shell (embed) không hỏi toàn màn hình: nút của shell đảm nhiệm, và hộp thoại ẩn không được chặn phím tắt
$('dYes').onclick = () => { $('dlg').classList.add('hid'); goFs(); };
$('dNo').onclick = () => $('dlg').classList.add('hid');

/* ---------- vòng lặp: bước cố định DT, kẹp frameDt ---------- */
let last = performance.now(), acc = 0, raf = 0, hidden = false;
function frame(nowMs) {
  raf = 0;
  if (hidden) return;                                  // bị shell ẩn: không đặt rAF nữa
  const fd = Math.min(MAX_FRAME_DT, (nowMs - last) / 1000); last = nowMs;
  if (S.running) {
    S.rate = S.slow ? SLOW : SPEED; acc += fd * S.rate; let n = 0;
    while (acc >= DT && S.running && n < 80) { if (step()) ui(); acc -= DT; n++; }
    sfxWind(S.lanes.reduce((m, l) => Math.max(m, l.v), 0));
    if (canChute() !== !$('btnChute').disabled) ui();
    S.dirty = true;
  } else acc = 0;
  if (S.dirty || animating()) { drawStage(); drawGraph(); S.dirty = false; }
  raf = requestAnimationFrame(frame);
}
const ro = new ResizeObserver(() => { S.dirty = true; });
ro.observe($('stage')); ro.observe($('gwrap'));
addEventListener('resize', () => { hb(); if (isShort()) setSb(false); resizeCanvases(); });
hb();
if (innerWidth < 1150 || isCompact()) S.gCollapsed = true;   // màn nhỏ / ngang gọn: đồ thị thu gọn, vùng thả rơi ≥ 75 %
setSb(!isCompact());
document.fonts?.ready.then(() => { S.dirty = true; });
reset(); resizeCanvases(); raf = requestAnimationFrame(frame);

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
    if (e.origin !== location.origin || e.source !== parent) return;
    const d = e.data; if (!d || typeof d.lcd !== 'string') return;
    if (d.lcd === 'hide') setHidden(true);
    else if (d.lcd === 'show') setHidden(false);
    else if (d.lcd === 'tier') { S.tier = d.tier; S.dirty = true; }
  });
  try { parent.postMessage({ lcd: 'ready', app: 'luc-can' }, location.origin); } catch (e) {}
}
