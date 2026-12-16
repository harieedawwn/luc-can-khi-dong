// controls.js — thẻ «Thí nghiệm» (phần điều khiển): Tốc độ gió, Góc tấn α, Hiển thị, Góc nhìn, «Thêm»; chân thẻ: Tạm dừng gió + Đặt lại.
// Danh sách giữ lại theo docs/spec/notes.md vòng 2, quyết định 4. Mọi thứ khác (đầu dò, kịch bản, cài đặt, độ nhớt…) đã bỏ khỏi giao diện.
import { ALPHA_MIN, ALPHA_MAX, ALPHA_DETENT, U_MIN, sliderToU, uToSlider, clampU, roundU, msToKmh } from '../config.js';
import { el, icon, seg, chip, slider, fmtNum } from './shell.js';
import * as flowlegend from './flowlegend.js';

const CAMERAS = [{ value: 'overview', label: 'Nghiêng' }, { value: 'side', label: 'Bên cạnh' }, { value: 'top', label: 'Từ trên' }];
const HEATMAPS = [{ value: 'off', label: 'Tắt' }, { value: 'pressure', label: 'Áp suất' }, { value: 'friction', label: 'Ma sát' }];
const AIRS = [{ value: 'ground', label: 'Ở mặt đất' }, { value: 'high', label: 'Trên cao' }];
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
  const cSmoke = chip('Dòng khói', on => { play('toggle'); setView({ flow: on ? 'smoke' : 'off' }); });
  const cColor = chip('Màu tốc độ', on => { play('toggle'); setView({ colorBy: on ? 'speed' : 'none' }); });
  const cForce = chip('Vectơ lực', on => { play('toggle'); setView({ forces: on }); });
  const heatSeg = seg({ label: 'Bản đồ trên thân', items: HEATMAPS, onChange: v => { play('toggle'); setView({ heatmap: v }); } });
  const camSeg = seg({ label: 'Góc nhìn', items: CAMERAS, onChange: v => { play('toggle'); setCamera(v); } });

  /* ---------- Thêm ---------- */
  const airSeg = seg({ label: 'Môi trường', items: AIRS, onChange: v => {
    play('toggle');
    const h = v === 'high' ? HIGH_H : 0, a = atmo.air({ mode: 'altitude', h });
    state.set({ env: { mode: 'altitude', h, T: a.T, p: a.p } });
  } });
  const soundSeg = seg({ label: 'Âm thanh', items: SOUND, onChange: v => state.set({ sound: v === 'on' }) });
  const more = el('details', { class: 'kit-more' }, [
    el('summary', { text: 'Thêm' }),
    el('div', { class: 'kit-more__body' }, [
      el('div', { class: 'kit-sec' }, [el('span', { class: 'kit-sec__label', text: 'Môi trường' }), airSeg.el]),
      el('div', { class: 'kit-sec' }, [el('span', { class: 'kit-sec__label', text: 'Âm thanh' }), soundSeg.el])
    ])
  ]);

  const sec = (label, ...kids) => el('div', { class: 'kit-sec' }, [label ? el('span', { class: 'kit-sec__label', text: label }) : null, ...kids]);
  dock.append(
    el('div', { class: 'kit-sec', 'data-guide': 'speed' }, [uSl.el, kmh, aSl.el]),
    sec('Hiển thị', el('div', { class: 'kit-chips' }, [cSmoke, cColor, cForce]), el('span', { class: 'kit-sec__label', text: 'Bản đồ trên thân' }), heatSeg.el),
    sec('Góc nhìn', camSeg.el),
    more
  );

  /* ---------- chân thẻ: Tạm dừng gió + Đặt lại ---------- */
  function pauseButton(cls) {
    const b = el('button', { type: 'button', class: cls }, [icon('pause'), el('span', { text: 'Tạm dừng gió' })]);
    b.addEventListener('click', () => { play('toggle'); setView({ paused: !state.get().view.paused }); });
    return b;
  }
  const pauseMain = pauseButton('kit-btn kit-btn--primary kit-btn--lg kit-btn--grow');
  const pauseFab = pauseButton('kit-btn kit-btn--primary');
  const resetBtn = el('button', { type: 'button', class: 'kit-btn kit-btn--lg', title: 'Đặt lại', 'aria-label': 'Đặt lại' }, icon('reset'));
  resetBtn.addEventListener('click', () => {
    play('tap');
    state.set({ U: 20, alphaDeg: 0 });
    setView({ flow: 'smoke', colorBy: 'speed', heatmap: 'off', forces: true, paused: false, rate: 1 });
    setCamera('overview');
  });
  foot.append(pauseMain, resetBtn);
  if (fab) fab.append(pauseFab);
  const paintPause = p => {
    for (const b of [pauseMain, pauseFab]) { b.replaceChildren(icon(p ? 'play' : 'pause'), el('span', { text: p ? 'Chạy gió' : 'Tạm dừng gió' })); b.setAttribute('aria-pressed', String(p)); }
  };

  /* ---------- đồng bộ từ state ---------- */
  function syncWind() {
    const U = state.get().U;
    if (!selfU) uSl.set(uToSlider(U)); else uSl.paint();
    kmh.textContent = '= ' + fmtNum(msToKmh(U), 0) + ' km/h';
  }
  function syncAlpha() { if (!selfA) aSl.set(state.get().alphaDeg); else aSl.paint(); }
  function syncView() {
    const st = state.get(), v = st.view;
    cSmoke.set(v.flow === 'smoke'); cColor.set(v.colorBy !== 'none'); cForce.set(!!v.forces);
    heatSeg.set(v.heatmap || 'off'); camSeg.set(st.camera);
    airSeg.set(st.env && st.env.h > 0 ? 'high' : 'ground'); soundSeg.set(st.sound === false ? 'off' : 'on');
    paintPause(!!v.paused);
    flowlegend.setVisible(v.flow === 'smoke' && v.colorBy !== 'none');
  }
  const offs = [
    state.on('change:U', syncWind), state.on('change:alphaDeg', syncAlpha),
    state.on('change:view', syncView), state.on('change:camera', syncView),
    state.on('change:env', syncView), state.on('change:sound', syncView)
  ];
  syncWind(); syncAlpha(); syncView();

  return { syncAll() { syncWind(); syncAlpha(); syncView(); }, destroy() { offs.forEach(f => f && f()); } };
}
