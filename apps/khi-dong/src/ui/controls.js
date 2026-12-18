// controls.js — thẻ «Thí nghiệm» (phần điều khiển): Tốc độ gió, Góc tấn α, Hiển thị, Góc nhìn, «Thêm»; chân thẻ: Tạm dừng gió + Đặt lại.
// Danh sách giữ lại theo docs/spec/notes.md vòng 2, quyết định 4. Mọi thứ khác (đầu dò, kịch bản, cài đặt, độ nhớt…) đã bỏ khỏi giao diện.
import { ALPHA_MIN, ALPHA_MAX, ALPHA_DETENT, U_MIN, sliderToU, uToSlider, clampU, roundU, msToKmh } from '../config.js';
import { el, icon, seg, chip, slider, fmtNum } from './shell.js';
import * as flowlegend from './flowlegend.js';

const CAMERAS = [{ value: 'overview', label: 'Nghiêng' }, { value: 'side', label: 'Bên cạnh' }, { value: 'top', label: 'Từ trên' }];
const HEATMAPS = [{ value: 'off', label: 'Tắt' }, { value: 'pressure', label: 'Áp suất' }, { value: 'friction', label: 'Ma sát' }];
const AIRS = [{ value: 'ground', label: 'Ở mặt đất' }, { value: 'high', label: 'Trên cao' }];
const FLOWS = [{ value: 'smoke', label: 'Khói' }, { value: 'vectors', label: 'Mũi tên gió' }, { value: 'off', label: 'Tắt' }];
const COLORS = [['white', 'Trắng'], ['red', 'Đỏ'], ['blue', 'Xanh'], ['orange', 'Cam'], ['multi', 'Đa sắc']];
const HEX = { white: '#EDEBE6', red: '#D23A2E', blue: '#2F6FD0', orange: '#E8862A' };
const SMOKES = [{ value: 'side', label: 'Dọc' }, { value: 'top', label: 'Ngang' }, { value: 'off', label: 'Tắt' }];
const RAKES = [{ value: 'plane', label: 'Mặt phẳng' }, { value: 'grid', label: 'Lưới 3D' }];
const CAMS2 = [{ value: 'close', label: 'Cận cảnh' }, { value: 'wake', label: 'Phía sau' }];
const RATES = [{ value: '0.25', label: '0,25×' }, { value: '0.5', label: '0,5×' }, { value: '1', label: '1×' }];
const TUNE_DEFAULT = { flow: 'smoke', smoke: 'side', smokeColor: 'white', density: 0.7, lines: 24, smokeSpread: 1, rake: 'plane', arrowScale: 1 };
const SAVED_VIEW = ['smoke', 'smokeColor', 'density', 'smokeSpread', 'lines', 'rake', 'arrowScale'];
const STORE_KEY = 'khidong.tuychinh.v1';
const SOUND = [{ value: 'on', label: 'Bật' }, { value: 'off', label: 'Tắt' }];
const HIGH_H = 5000;     // «Trên cao»: 5 km (không khí loãng hơn nên lực nhỏ hơn)

export function init(ctx) {
  const { state, atmo, scene, sfx } = ctx;
  const $ = id => document.getElementById(id);
  const dock = $('dock'), foot = $('foot'), fab = $('pauseFab');
  let lastTick = 0;
  const play = (kind, throttle) => {
    try {
      if (state.get().sound === false || !sfx || !sfx.play) return;
      const now = performance.now();
      if (throttle && now - lastTick < throttle) return;
      lastTick = now; sfx.play(kind);
    } catch (e) { /* âm thanh không được làm hỏng điều khiển */ }
  };
  const setView = patch => state.set({ view: { ...state.get().view, ...patch } });
  const setCamera = v => { state.set({ camera: v }); try { scene && scene.setCamera && scene.setCamera(v); } catch (e) { /* ignore */ } };

  /* ---------- hai thanh trượt ---------- */
  let selfU = false, selfA = false;
  const uSl = slider({
    label: 'Tốc độ gió', min: 0, max: 1, step: 0.001, value: uToSlider(state.get().U),
    format: () => fmtNum(state.get().U, 1) + ' m/s',
    onInput: s => { const U = roundU(clampU(sliderToU(s))); play('tick', 70); selfU = true; state.set({ U }); selfU = false; syncWind(); }
  });
  const kmh = el('div', { class: 'kd-sub' });
  let kbAlpha = false;
  const aSl = slider({
    label: 'Góc tấn α', min: ALPHA_MIN, max: ALPHA_MAX, step: 0.1, value: state.get().alphaDeg,
    format: v => fmtNum(v, Math.abs(v - Math.round(v)) < 0.05 ? 0 : 1) + '°',
    onInput: v => {
      if (!kbAlpha && Math.abs(v) < ALPHA_DETENT) { v = 0; aSl.set(0); }
      v = Math.round(v * 10) / 10;
      if (v !== state.get().alphaDeg) { play('tick', 60); selfA = true; state.set({ alphaDeg: v }); selfA = false; }
    }
  });
  aSl.input.addEventListener('keydown', () => { kbAlpha = true; });
  aSl.input.addEventListener('pointerdown', () => { kbAlpha = false; });

  /* ---------- Hiển thị ---------- */
  const smokeSeg = seg({ class: 'kd-seg--tight', label: 'Khói', items: SMOKES, onChange: v => { play('toggle'); setView(v === 'off' ? { smoke: 'off', flow: 'off' } : { smoke: v, flow: 'smoke' }); if (v === 'top') setCamera('top'); } });
  const cColor = chip('Màu tốc độ', on => { play('toggle'); setView({ colorBy: on ? 'speed' : 'none' }); });
  const cForce = chip('Vectơ lực', on => { play('toggle'); setView({ forces: on }); });
  const heatSeg = seg({ class: 'kd-seg--tight', label: 'Bản đồ thân', items: HEATMAPS, onChange: v => { play('toggle'); setView({ heatmap: v }); } });
  const camSeg = seg({ label: 'Góc nhìn', items: CAMERAS, onChange: v => { play('toggle'); setCamera(v); } });

  /* ---------- Thêm ---------- */
  const airSeg = seg({ label: 'Môi trường', items: AIRS, onChange: v => {
    play('toggle');
    const h = v === 'high' ? HIGH_H : 0, a = atmo.air({ mode: 'altitude', h });
    state.set({ env: { mode: 'altitude', h, T: a.T, p: a.p } });
  } });
  const rateSeg = seg({ label: 'Tốc độ phát', items: RATES, onChange: v => { play('toggle'); setView({ rate: +v }); } });
  const soundSeg = seg({ label: 'Âm thanh', items: SOUND, onChange: v => state.set({ sound: v === 'on' }) });
  const more = el('details', { class: 'kit-more' }, [
    el('summary', { text: 'Thêm' }),
    el('div', { class: 'kit-more__body' }, [
      el('div', { class: 'kit-sec' }, [el('span', { class: 'kit-sec__label', text: 'Môi trường' }), airSeg.el]),
      el('div', { class: 'kit-sec' }, [el('span', { class: 'kit-sec__label', text: 'Âm thanh' }), soundSeg.el]),
      el('div', { class: 'kit-sec' }, [el('span', { class: 'kit-sec__label', text: 'Tốc độ phát' }), rateSeg.el])
    ])
  ]);

  /* ---------- Tuỳ chỉnh ---------- */
  const flowSeg = seg({ class: 'kd-seg--tight', label: 'Kiểu dòng khí', items: FLOWS, onChange: v => { play('toggle'); setView(v === 'smoke' && state.get().view.smoke === 'off' ? { flow: v, smoke: 'side' } : { flow: v }); } });
  const swBtns = COLORS.map(([v, name]) => {
    const b = el('button', { type: 'button', class: 'kit-swatch' + (v === 'multi' ? ' kit-swatch--multi' : ''), title: name, 'aria-label': name, 'aria-pressed': 'false', style: HEX[v] ? '--sw:' + HEX[v] : null });
    b.addEventListener('click', () => { play('toggle'); setView({ smokeColor: v }); }); return [v, b];
  });
  const swHint = el('span', { class: 'kd-sub', text: 'Đang tô theo tốc độ' });
  const mkSl = (label, key, min, max, step, dec, unit = '') => slider({
    label, min, max, step, value: state.get().view[key],
    format: v => fmtNum(v, dec) + unit, onInput: v => setView({ [key]: v })
  });
  const slDen = mkSl('Độ đậm', 'density', 0.1, 1, 0.05, 2), slLines = mkSl('Số dòng khói', 'lines', 6, 24, 1, 0),
    slSpread = mkSl('Độ trải', 'smokeSpread', 0, 2, 0.1, 1), slArrow = mkSl('Cỡ mũi tên lực', 'arrowScale', 0.5, 2, 0.1, 1, '×');
  const rakeSeg = seg({ label: 'Giá phun khói', items: RAKES, onChange: v => { play('toggle'); setView({ rake: v }); } });
  const cam2Seg = seg({ label: 'Góc nhìn thêm', items: CAMS2, onChange: v => { play('toggle'); setCamera(v); } });
  const tuneReset = el('button', { type: 'button', class: 'kit-btn' }, 'Đặt lại tuỳ chỉnh');
  tuneReset.addEventListener('click', () => { play('tap'); setView({ ...TUNE_DEFAULT }); });
  const tune = el('details', { class: 'kit-more' }, [
    el('summary', { text: 'Tuỳ chỉnh' }),
    el('div', { class: 'kit-more__body' }, [
      el('div', { class: 'kit-sec' }, [el('span', { class: 'kit-sec__label', text: 'Kiểu dòng khí' }), flowSeg.el]),
      el('div', { class: 'kit-sec' }, [el('span', { class: 'kit-sec__label', text: 'Màu khói' }), el('div', { class: 'kit-swatches' }, swBtns.map(x => x[1])), swHint]),
      slDen.el, slLines.el, slSpread.el,
      el('div', { class: 'kit-sec' }, [el('span', { class: 'kit-sec__label', text: 'Giá phun khói' }), rakeSeg.el]),
      slArrow.el,
      el('div', { class: 'kit-sec' }, [el('span', { class: 'kit-sec__label', text: 'Góc nhìn thêm' }), cam2Seg.el]),
      tuneReset
    ])
  ]);

  const sec = (label, ...kids) => el('div', { class: 'kit-sec' }, [label ? el('span', { class: 'kit-sec__label', text: label }) : null, ...kids]);
  dock.append(
    el('div', { class: 'kit-sec', 'data-guide': 'speed' }, [uSl.el, kmh, aSl.el]),
    sec('Hiển thị', el('span', { class: 'kit-sec__label', text: 'Khói' }), smokeSeg.el, el('div', { class: 'kit-chips' }, [cColor, cForce]), el('span', { class: 'kit-sec__label', text: 'Bản đồ thân' }), heatSeg.el),
    sec('Góc nhìn', camSeg.el),
    tune,
    more
  );

  /* ---------- chân thẻ: Tạm dừng gió + Đặt lại ---------- */
  function pauseButton(cls) {
    const b = el('button', { type: 'button', class: cls }, [icon('pause'), el('span', { text: 'Tạm dừng gió' })]);
    b.addEventListener('click', () => { play('toggle'); setView({ paused: !state.get().view.paused }); });
    return b;
  }
  const pauseMain = pauseButton('kit-btn kit-btn--primary kit-btn--lg kit-btn--grow');
  const pauseFab = pauseButton('kit-btn kit-btn--primary kit-fab');
  const resetBtn = el('button', { type: 'button', class: 'kit-btn kit-btn--lg', title: 'Đặt lại', 'aria-label': 'Đặt lại' }, icon('reset'));
  resetBtn.addEventListener('click', () => {
    play('tap');
    state.set({ U: 20, alphaDeg: 0 });
    setView({ ...TUNE_DEFAULT, colorBy: 'speed', heatmap: 'off', forces: false, paused: false, rate: 1 });
    setCamera('overview');
  });
  foot.append(pauseMain, resetBtn);
  if (fab) fab.append(pauseFab);
  const paintPause = p => {
    for (const b of [pauseMain, pauseFab]) { while (b.firstChild) b.removeChild(b.firstChild); b.append(icon(p ? 'play' : 'pause'), el('span', { text: p ? 'Chạy gió' : 'Tạm dừng gió' })); b.setAttribute('aria-pressed', String(p)); b.setAttribute('aria-label', p ? 'Chạy gió' : 'Tạm dừng gió'); }
  };

  /* ---------- lưu Tuỳ chỉnh ---------- */
  function save() {
    try { const v = state.get().view, o = {}; for (const k of SAVED_VIEW) o[k] = v[k]; localStorage.setItem(STORE_KEY, JSON.stringify(o)); } catch (e) { /* không có bộ nhớ */ }
  }
  try {
    const d = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (d && typeof d === 'object') { const v = {}; if (d.hStream === true && d.smoke === undefined) d.smoke = 'top'; for (const k of SAVED_VIEW) if (typeof d[k] === 'number' || typeof d[k] === 'string' || typeof d[k] === 'boolean') v[k] = d[k]; setView(v); }
  } catch (e) { /* bỏ qua */ }

  /* ---------- đồng bộ từ state ---------- */
  function syncWind() {
    const U = state.get().U;
    if (!selfU) uSl.set(uToSlider(U)); else uSl.paint();
    kmh.textContent = '= ' + fmtNum(msToKmh(U), 0) + ' km/h';
  }
  function syncAlpha() { if (!selfA) aSl.set(state.get().alphaDeg); else aSl.paint(); }
  function syncView() {
    const st = state.get(), v = st.view;
    smokeSeg.set(v.flow === 'smoke' ? (v.smoke || 'side') : 'off'); cColor.set(v.colorBy !== 'none'); cForce.set(!!v.forces);
    heatSeg.set(v.heatmap || 'off'); camSeg.set(st.camera);
    airSeg.set(st.env && st.env.h > 0 ? 'high' : 'ground'); soundSeg.set(st.sound === false ? 'off' : 'on');
    flowSeg.set(v.flow); rakeSeg.set(v.rake); cam2Seg.set(st.camera); rateSeg.set(String(v.rate ?? 1));
    const speed = v.colorBy !== 'none';
    for (const [k, b] of swBtns) { b.setAttribute('aria-pressed', String(v.smokeColor === k)); b.disabled = speed; }
    swHint.hidden = !speed;
    slDen.set(v.density); slLines.set(v.lines); slSpread.set(v.smokeSpread); slArrow.set(v.arrowScale ?? 1);
    save();
    paintPause(!!v.paused);
    flowlegend.setVisible(v.flow === 'smoke' && v.smoke !== 'off' && v.colorBy !== 'none');
  }
  const offs = [
    state.on('change:U', syncWind), state.on('change:alphaDeg', syncAlpha),
    state.on('change:view', syncView), state.on('change:camera', syncView),
    state.on('change:env', syncView), state.on('change:sound', syncView)
  ];
  syncWind(); syncAlpha(); syncView();

  return { syncAll() { syncWind(); syncAlpha(); syncView(); }, destroy() { offs.forEach(f => f && f()); } };
}
