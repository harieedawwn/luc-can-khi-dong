// src/ui/builder.js  (P4)  Công cụ 2 "Tự lắp ghép": chọn mũi, thân, đuôi, cánh, đuôi lái và kéo kích thước.
// Gắn vào #modelPanel khi state.mode === 'builder'. Ghi state.builder (trễ 150 ms). Thanh trượt sinh từ catalog.SLOTS.
const TAB_LABEL = { nose: 'Mũi', body: 'Thân', tail: 'Đuôi', wing: 'Cánh', fins: 'Đuôi lái' };
const SI = 'viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
const TEMPLATE_ORDER = ['rocket', 'plane', 'teardrop', 'car'];
const fmt = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '—');
const decimals = step => (step >= 1 ? 0 : step >= 0.1 ? 1 : 2);
const shortLabel = s => s.replace(/\s*\(.*\)\s*/, '');
const syncSeg = () => {};
const clone = b => ({ ...b, p: { ...(b.p || {}) } });

// hình bóng nhỏ cho từng lựa chọn (viewBox 40x22); mũi hướng về bên trái, cánh nhìn từ trên, đuôi lái nhìn từ phía sau
const F = 'fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"';
const ICON = {
  nose: { cone: `<path ${F} d="M3 11 L35 3 L35 19 Z"/>`, ogive: `<path ${F} d="M3 11 C12 4 22 3 35 3 L35 19 C22 19 12 18 3 11 Z"/>`, round: `<path ${F} d="M35 3 L20 3 A15 8 0 0 0 20 19 L35 19 Z"/>`, flat: `<path ${F} d="M5 4 L35 3 L35 19 L5 18 Z"/>` },
  body: { round: `<circle ${F} cx="20" cy="11" r="8"/>`, oval: `<ellipse ${F} cx="20" cy="11" rx="12" ry="7"/>`, box: `<rect ${F} x="9" y="3" width="22" height="16" rx="5"/>` },
  tail: { point: `<path ${F} d="M5 3 L36 11 L5 19 Z"/>`, round: `<path ${F} d="M5 3 L19 3 A15 8 0 0 1 19 19 L5 19 Z"/>`, blunt: `<path ${F} d="M5 3 L30 6 L30 16 L5 19 Z"/>` },
  wing: { none: `<rect ${F} x="4" y="9" width="32" height="4" rx="2"/>`, straight: `<rect ${F} x="4" y="9" width="32" height="4" rx="2"/><path ${F} d="M16 9 L16 1 L25 1 L25 9 Z M16 13 L16 21 L25 21 L25 13 Z"/>`, swept: `<rect ${F} x="4" y="9" width="32" height="4" rx="2"/><path ${F} d="M14 9 L26 1 L30 1 L25 9 Z M14 13 L26 21 L30 21 L25 13 Z"/>`, delta: `<rect ${F} x="4" y="9" width="32" height="4" rx="2"/><path ${F} d="M12 9 L28 1 L28 9 Z M12 13 L28 21 L28 13 Z"/>` },
  fins: { none: `<circle cx="20" cy="11" r="3.5" fill="none" stroke="currentColor" stroke-width="1.4"/>`, tee: `<circle ${F} cx="20" cy="15" r="3.5"/><path d="M20 12 L20 3 M12 3 L28 3" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>`, cross: `<circle ${F} cx="20" cy="11" r="3.5"/><path d="M20 2 L20 20 M11 11 L29 11" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>` },
};
const icon = (slot, id) => `<svg viewBox="0 0 40 22" aria-hidden="true" focusable="false">${(ICON[slot] && ICON[slot][id]) || ''}</svg>`;

export function init(ctx) {
  const { state, catalog } = ctx, host = document.getElementById('modelPanel');
  if (!host || !catalog || !catalog.SLOTS) return;
  const SLOTS = catalog.SLOTS;
  let local = clone(state.get().builder || {}), slot = SLOTS[0].key, timer = 0, selfSet = false;

  const root = document.createElement('section'); root.className = 'bld'; root.setAttribute('aria-label', 'Tự lắp ghép');
  root.innerHTML = '<div class="kit-sec"><span class="kit-sec__label">Dựng từ mẫu</span><div class="kit-chips bld-top" role="group" aria-label="Mẫu có sẵn"></div></div><div class="kit-seg bld-tabs" role="tablist" aria-label="Bộ phận"></div><div class="kit-sec bld-body" role="tabpanel"></div><div class="bld-sum" aria-live="polite"></div>';
  host.appendChild(root);
  const top = root.querySelector('.bld-top'), tabs = root.querySelector('.bld-tabs'), body = root.querySelector('.bld-body'), sum = root.querySelector('.bld-sum');

  // ---- dựng từ mẫu (bấm là có hình đẹp, rồi chỉnh tham số) + đặt lại
    for (const k of TEMPLATE_ORDER.filter(k => catalog.TEMPLATES && catalog.TEMPLATES[k])) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'kit-chip'; b.textContent = catalog.TEMPLATES[k].label; b.setAttribute('aria-label', catalog.TEMPLATES[k].label); b.title = catalog.TEMPLATES[k].label;
    b.addEventListener('click', () => { ctx.sfx && ctx.sfx.play('tap'); setAll(clone(catalog.TEMPLATES[k].builder)); }); top.appendChild(b);
  }
  const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'kit-chip'; reset.textContent = 'Đặt lại';
  reset.addEventListener('click', () => { ctx.sfx && ctx.sfx.play('tap'); setAll({ ...catalog.DEFAULT_BUILDER, p: catalog.defaultParams() }); }); top.appendChild(reset);

  // ---- tab bộ phận
  for (const s of SLOTS) {
    const t = document.createElement('button'); t.type = 'button'; t.setAttribute('role', 'tab'); t.setAttribute('aria-pressed', 'false'); t.dataset.k = s.key; t.textContent = TAB_LABEL[s.key] || s.label;
    t.addEventListener('click', () => { if (slot === s.key) return; ctx.sfx && ctx.sfx.play('tick'); slot = s.key; renderSlot(); }); tabs.appendChild(t);
  }

  function commit(now) { // cập nhật state.builder, trễ 150 ms khi đang kéo
    clearTimeout(timer);
    const go = () => { selfSet = true; try { state.set({ builder: clone(local) }); } finally { selfSet = false; } };
    if (now) go(); else timer = setTimeout(go, 150);
  }
  function setAll(b) { local = clone(b); renderSlot(); commit(true); }

  const car = () => (local.p.wheels ?? 0) >= 0.5; // thân kiểu xe (có bánh)
  // thông số nào có tác dụng với lựa chọn hiện tại
  function relevant(key, pid) {
    if (key === 'body' && pid === 'heightRatio') return local.body !== 'round';
    if (key === 'tail' && pid === 'boattailDeg') return local.tail !== 'round';
    if (key === 'wing') return local.wing !== 'none';
    if (key === 'fins') return local.fins !== 'none';
    return true;
  }
  function renderSlot() {
    const S = SLOTS.find(x => x.key === slot) || SLOTS[0];
    tabs.querySelectorAll('button').forEach(t => { const on = t.dataset.k === S.key; t.setAttribute('aria-selected', String(on)); t.setAttribute('aria-pressed', String(on)); });
    body.textContent = '';
    const opts = document.createElement('div'); opts.className = 'kit-tiles bld-opts'; opts.setAttribute('role', 'group'); opts.setAttribute('aria-label', TAB_LABEL[S.key] || S.label);
    for (const o of S.options) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'kit-tile'; b.title = o.label; b.setAttribute('aria-pressed', String(local[S.key] === o.id));
      b.innerHTML = icon(S.key, o.id) + '<span class="kit-tile__name"></span>'; b.querySelector('span').textContent = shortLabel(o.label);
      b.addEventListener('click', () => { if (local[S.key] === o.id) return; ctx.sfx && ctx.sfx.play('toggle'); local[S.key] = o.id; renderSlot(); commit(false); });
      opts.appendChild(b);
    }
    body.appendChild(opts);
    for (const q of S.params) { if (!relevant(S.key, q.id)) continue; body.appendChild(paramRow(q.id === 'noseLen' && car() ? { ...q, max: Math.min(q.max, catalog.NOSE_MAX_CAR || q.max) } : q)); }
    summary();
  }
  function paramRow(q) {
    const row = document.createElement('div'); row.className = 'kit-sec';
    let cur = local.p[q.id] ?? q.default; if (q.type !== 'choice' && cur > q.max) { cur = q.max; local.p[q.id] = cur; }
    if (q.type === 'choice') { // biên dạng cánh
      row.innerHTML = '<span class="kit-sec__label"></span><div class="kit-seg" role="group"></div>'; row.querySelector('.kit-sec__label').textContent = q.label; const seg = row.querySelector('.kit-seg');
      for (const o of q.options) { const b = document.createElement('button'); b.type = 'button'; b.textContent = shortLabel(o.label); b.setAttribute('aria-pressed', String(cur === o.id)); b.title = o.label;
        b.addEventListener('click', () => { local.p[q.id] = o.id; seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); syncSeg(seg); ctx.sfx && ctx.sfx.play('tick'); summary(); commit(false); }); seg.appendChild(b); }
      syncSeg(seg); return row;
    }
    if (q.max - q.min <= 1 && q.step >= 1) { // công tắc 0/1 (bánh xe)
      row.innerHTML = '<span class="kit-sec__label"></span><div class="kit-seg" role="group"></div>'; row.querySelector('.kit-sec__label').textContent = q.label.replace(/\s*\(.*\)/, ''); const seg = row.querySelector('.kit-seg');
      for (const [v, t] of [[0, 'Không'], [1, 'Có']]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', String(Math.round(cur) === v));
        b.addEventListener('click', () => { local.p[q.id] = v; seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); syncSeg(seg); ctx.sfx && ctx.sfx.play('toggle'); renderSlot(); commit(false); }); seg.appendChild(b); }
      syncSeg(seg); return row;
    }
    const id = 'bld-' + q.id, d = decimals(q.step), unit = q.unit ? ' ' + q.unit : '';
    row.className = '';
    row.innerHTML = `<label class="kit-slider"><span class="kit-slider__label"></span><span class="kit-slider__value"></span><input class="range" type="range" min="${q.min}" max="${q.max}" step="${q.step}"></label>`;
    const inp = row.querySelector('input'), out = row.querySelector('.kit-slider__value'); row.querySelector('.kit-slider__label').textContent = q.label; inp.setAttribute('aria-label', q.label);
    const paint = () => { out.textContent = fmt(+inp.value, d) + unit; inp.style.setProperty('--p', (((+inp.value - q.min) / (q.max - q.min)) * 100).toFixed(2) + '%'); };
    inp.value = cur; paint();
    inp.addEventListener('input', () => { const v = +inp.value; local.p[q.id] = v; paint(); summary(); commit(false); });
    return row;
  }
  function summary() { // một dòng: L, D, độ thuôn L/D (theo kích thước thực sau khi bị giới hạn vào ống)
    let txt = '';
    try {
      const Lo = catalog.layout(local), D = Math.sqrt(Lo.W * Lo.Hh), L = Lo.Ltot;
      const shrunk = Lo.W < (local.p.diameter ?? Lo.W) - 5e-4 || Lo.nl + Lo.Lb < (local.p.noseLen + local.p.length) - 5e-4;
      txt = `<b>L</b> ${fmt(L)} m · <b>D</b> ${fmt(D)} m · <b>độ thuôn L/D</b> ${fmt(L / D, 1)}` + (shrunk ? ' · đã thu nhỏ cho vừa ống' : '');
    } catch (err) { txt = ''; }
    sum.innerHTML = txt;
  }

  state.on('change:builder', () => { if (selfSet) return; local = clone(state.get().builder); renderSlot(); });
  state.on('change:mode', () => { root.hidden = state.get().mode !== 'builder'; });
  root.hidden = state.get().mode !== 'builder'; renderSlot();
}
