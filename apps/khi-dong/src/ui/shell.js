/* shell.js — khung giao diện khi-dong trên bộ kit (shell/ui-kit.css): thẻ trái «Thí nghiệm» · sân khấu tối · thẻ phải «Số liệu».
 *
 *   createShell(state) dựng DOM một lần (idempotent), trả về shell; gọi trước các init() khác.
 * Mounts (id): #modeTabs #modelPanel #dock #foot (thẻ trái) · #stage (3D, scene.js gắn canvas) · #readouts #charts (thẻ phải).
 * Điện thoại / màn thấp: hai thẻ thành ngăn kéo, mở bằng pill «Điều khiển» / «Số liệu» trên sân khấu (mẫu kit).
 * «Cách đọc» (docs/spec/copy.md): kit-pop mặc định ẩn, đóng khi bấm ra ngoài hoặc Esc.
 * state.on('layout', e) -> {stageW, stageH, insetL:0, insetR:0, insetT:0, insetB:0} (sân khấu đã là vùng trống nên không cần lề).
 */
import { state as defaultState } from '../state.js';
import * as flowlegend from './flowlegend.js';

const SPRITE = '../../assets/svg_ui/sprite.svg';
const SVGNS = 'http://www.w3.org/2000/svg';
const ICONS = { help: 'help', pin: 'pin', trash: 'trash', pause: 'pause', play: 'play', reset: 'reset', x: 'close' };

export function setIcon(svg, name) {
  const u = svg.firstChild || svg.appendChild(document.createElementNS(SVGNS, 'use'));
  u.setAttribute('href', SPRITE + '#ic-' + (ICONS[name] || name));
  return svg;
}
export function icon(name) {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('class', 'kit-ic'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  return setIcon(svg, name);
}
export function el(tag, attrs, children) {
  const n = document.createElement(tag);
  if (attrs) for (const k of Object.keys(attrs)) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.slice(0, 2) === 'on' && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  if (children) for (const c of [].concat(children)) if (c != null) n.append(c.nodeType ? c : document.createTextNode(String(c)));
  return n;
}

/* số theo kiểu Việt: dấu phẩy thập phân, khoảng trắng không ngắt hàng nghìn */
export function fmtNum(v, d) {
  if (!isFinite(v)) return '—';
  try { return Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/[   ]/g, ' '); }
  catch (e) { return Number(v).toFixed(d).replace('.', ','); }
}

/* kit-seg: items [{value,label,title}] ; onChange(value) ; trả {el,set,get} */
export function seg(opts) {
  const root = el('div', { class: 'kit-seg' + (opts.class ? ' ' + opts.class : ''), role: 'group', 'aria-label': opts.label || null });
  const btns = opts.items.map(it => {
    const b = el('button', { type: 'button', 'data-value': String(it.value), title: it.title || null, 'aria-pressed': 'false' }, it.label);
    b.addEventListener('click', () => { if (opts.onChange) opts.onChange(it.value); });
    root.append(b); return b;
  });
  function set(v) { opts.items.forEach((it, i) => btns[i].setAttribute('aria-pressed', String(it.value) === String(v) ? 'true' : 'false')); }
  set(opts.value !== undefined ? opts.value : opts.items[0].value);
  return { el: root, set, buttons: btns };
}

/* kit-chip bật/tắt */
export function chip(label, onToggle) {
  const b = el('button', { type: 'button', class: 'kit-chip', 'aria-pressed': 'false' }, label);
  b.addEventListener('click', () => onToggle(b.getAttribute('aria-pressed') !== 'true'));
  b.set = on => b.setAttribute('aria-pressed', on ? 'true' : 'false');
  return b;
}

/* kit-slider: {label,min,max,step,value,format(v)->text,onInput(v)} -> {el,input,set(v),get(),paint()} */
export function slider(o) {
  const min = o.min, max = o.max;
  const val = el('span', { class: 'kit-slider__value' });
  const input = el('input', { type: 'range', min, max, step: o.step || 1, 'aria-label': o.label });
  const root = el('label', { class: 'kit-slider' }, [el('span', { class: 'kit-slider__label', text: o.label }), val, input]);
  const fmt = o.format || (v => fmtNum(v, 1));
  function paint() {
    const v = parseFloat(input.value);
    input.style.setProperty('--p', (((v - min) / (max - min)) * 100).toFixed(2) + '%');
    val.textContent = fmt(v);
    input.setAttribute('aria-valuetext', val.textContent);
  }
  input.value = o.value != null ? o.value : min; paint();
  input.addEventListener('input', () => { paint(); if (o.onInput) o.onInput(parseFloat(input.value)); });
  return { el: root, input, paint, get: () => parseFloat(input.value), set(v) { input.value = v; paint(); } };
}

export const ui = { icon, setIcon, el, seg, chip, slider, fmtNum };

const HELP_TITLE = 'Cách đọc dòng khói';
const HELP_LINES = [
  'Mỗi vệt khói là đường đi của không khí quanh vật.',
  'Màu cam: gió chạy nhanh hơn gió tới (thường trên nóc và hai bên).',
  'Màu xanh: gió chậm lại (trước mũi và vùng xoáy phía sau).',
  'Vùng xoáy phía sau càng rộng, càng rối thì lực cản càng lớn.',
  'Khói ngang: lớp gió ở độ cao giữa vật, nhìn từ trên xuống. Gió nhanh ở hai bên, chậm ở mũi và phía sau.',
  'Bật «Áp suất trên thân»: đỏ là áp suất cao (gió ép vào), xanh là áp suất thấp.'
];

let shell = null;

export function createShell(state) {
  if (shell) return shell;
  state = state || defaultState;
  const doc = document;
  let sfx = null;
  const play = n => { try { if (sfx && sfx.play) sfx.play(n); } catch (e) {} };

  let app = doc.getElementById('app');
  if (!app) { app = el('div', { id: 'app' }); doc.body.prepend(app); }
  app.textContent = '';
  app.classList.add('kit-root');

  /* ---- thẻ trái ---- */
  const modeTabs = el('div', { id: 'modeTabs', 'data-guide': 'mode' });
  const modelPanel = el('div', { id: 'modelPanel' });
  const dock = el('div', { id: 'dock', class: 'kit-sec', style: 'gap:calc(var(--gap) + 4px)' });
  const foot = el('div', { id: 'foot', class: 'kit-card__foot' });
  const left = el('aside', { class: 'kit-card kit-card--left', 'aria-label': 'Thí nghiệm' }, [
    el('div', { class: 'kit-card__head' }, el('h2', { class: 'kit-card__title', text: 'Thí nghiệm' })),
    el('div', { class: 'kit-card__body' }, [modeTabs, modelPanel, dock]),
    foot
  ]);

  /* ---- sân khấu ---- */
  const helpBtn = el('button', { type: 'button', class: 'kit-pill kit-pill--help', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, [icon('help'), el('span', { class: 'kit-pill__t', text: 'Cách đọc' })]);
  helpBtn.setAttribute('aria-label', 'Cách đọc');
  const pop = el('div', { class: 'kit-pop', id: 'helpPop', role: 'dialog', 'aria-label': HELP_TITLE, hidden: true, style: 'top:56px;right:12px' },
    [el('h3', { text: HELP_TITLE }), el('ul', null, HELP_LINES.map(t => el('li', { text: t })))]);
  const btnLeft = el('button', { type: 'button', class: 'kit-pill', 'aria-label': 'Mở điều khiển' }, 'Điều khiển');
  const btnRight = el('button', { type: 'button', class: 'kit-pill', 'aria-label': 'Mở số liệu' }, 'Số liệu');
  const hud = el('div', { class: 'kit-overlay kit-overlay--tl kd-hud', id: 'kdHud', 'aria-live': 'off' }, el('span', { class: 'kit-pill kit-num', id: 'kdHudT', text: '' }));
  const pauseFab = el('div', { class: 'kit-overlay kd-pausefab', id: 'pauseFab' });
  const stage = el('section', { id: 'stage', class: 'kit-stage kit-stage--dark stage' }, [
    el('div', { class: 'kit-overlay kit-overlay--tr' }, helpBtn),
    pop,
    hud,
    el('div', { class: 'kit-overlay kit-overlay--bl kit-drawer-btn kd-ctlpill' }, btnLeft),
    el('div', { class: 'kit-overlay kit-overlay--br kit-drawer-btn' }, btnRight),
    pauseFab
  ]);

  /* ---- thẻ phải ---- */
  const readouts = el('div', { id: 'readouts' });
  const charts = el('div', { id: 'charts', class: 'kit-sec', style: 'gap:calc(var(--gap) + 4px)' });
  const right = el('aside', { class: 'kit-card kit-card--right', 'aria-label': 'Số liệu' }, [
    el('div', { class: 'kit-card__head' }, el('h2', { class: 'kit-card__title', text: 'Số liệu' })),
    el('div', { class: 'kit-card__body' }, [readouts, charts])
  ]);

  const kitApp = el('div', { class: 'kit-app' }, [left, stage, right]);
  app.append(kitApp);
  flowlegend.mount(stage);

  /* ---- chế độ: Thư viện 3D ↔ Tự lắp ghép ---- */
  const modeSeg = seg({
    label: 'Chế độ mô hình', class: 'kit-seg--lg',
    items: [{ value: 'library', label: 'Thư viện 3D' }, { value: 'builder', label: 'Tự lắp ghép' }],
    value: state.get().mode,
    onChange: v => { play('toggle'); state.set({ mode: v }); }
  });
  modeTabs.append(modeSeg.el);
  state.on('change:mode', m => modeSeg.set(m));
  doc.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target, tag = t && t.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && t.type !== 'range' && t.type !== 'checkbox')) return;
    if (e.key === '1') { play('toggle'); state.set({ mode: 'library' }); }
    else if (e.key === '2') { play('toggle'); state.set({ mode: 'builder' }); }
  });

  /* ---- «Cách đọc» ---- */
  function setHelp(on) { pop.hidden = !on; helpBtn.setAttribute('aria-expanded', String(on)); }
  helpBtn.addEventListener('click', e => { e.stopPropagation(); play('tap'); setHelp(pop.hidden); });
  doc.addEventListener('pointerdown', e => { if (!pop.hidden && !pop.contains(e.target) && !helpBtn.contains(e.target)) setHelp(false); }, true);

  /* ---- ngăn kéo (điện thoại) ---- */
  function setDrawer(side) { kitApp.dataset.drawer = side || ''; }
  btnLeft.addEventListener('click', e => { e.stopPropagation(); play('tap'); setDrawer(kitApp.dataset.drawer === 'left' ? '' : 'left'); });
  btnRight.addEventListener('click', e => { e.stopPropagation(); play('tap'); setDrawer(kitApp.dataset.drawer === 'right' ? '' : 'right'); });
  stage.addEventListener('pointerdown', e => { if (kitApp.dataset.drawer && !e.target.closest('.kit-pill, .kit-btn')) setDrawer(''); });
  doc.addEventListener('keydown', e => { if (e.key === 'Escape') { setHelp(false); setDrawer(''); } });

  /* ---- báo kích thước sân khấu cho scene ---- */
  let q = 0;
  const emitLayout = () => {
    q = 0; const r = stage.getBoundingClientRect();
    state.emit('layout', { layout: 'kit', insetL: 0, insetR: 0, insetT: 0, insetB: 0, stageW: Math.round(r.width), stageH: Math.round(r.height) });
  };
  const sched = () => { if (!q) q = requestAnimationFrame(emitLayout); };
  if ('ResizeObserver' in window) new ResizeObserver(sched).observe(stage); else window.addEventListener('resize', sched);
  sched();

  shell = {
    state, mounts: { modeTabs, modelPanel, dock, foot, readouts, charts, stage, pauseFab },
    setDrawer, setHelp, setSfx: s => { sfx = s; }, layout: () => 'kit'
  };
  return shell;
}

let inited = false;
export function init(ctx) {
  const sh = createShell(ctx.state);
  if (inited) return sh;
  inited = true;
  sh.setSfx(ctx.sfx);
  return sh;
}
export function getShell() { return shell; }
