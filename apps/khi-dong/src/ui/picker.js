// src/ui/picker.js — «Thư viện 3D»: chip nhóm + ô mô hình (kit-chip, kit-tiles). Gắn vào #modelPanel khi state.mode === 'library'.
// Ảnh nhỏ dựng sẵn lúc đóng gói (window.__THUMBS), nếu thiếu thì dựng lười từng mô hình một.
const GROUP_LABEL = { rocket: 'Tên lửa', plane: 'Máy bay', heli: 'Trực thăng', wing: 'Cánh', race: 'Xe đua', car: 'Xe con', truck: 'Xe tải', shape: 'Hình học' };
const HIDDEN = new Set(['teardrop', 'capsule', 'plane_glider']);   // docs/spec/notes.md quyết định 3: chỉ ẩn khỏi bộ chọn
const GROUP_ORDER = ['car', 'race', 'truck', 'plane', 'wing', 'rocket', 'heli', 'shape'];
const STATIC = (typeof window !== 'undefined' && window.__THUMBS) || {};

export function init(ctx) {
  const { state, library } = ctx, host = document.getElementById('modelPanel');
  if (!host || !library || !library.LIBRARY) return;
  const entries = library.LIBRARY.filter(e => !HIDDEN.has(e.id)), cache = new Map(); // id -> {cd, url} (không giữ mô hình)
  for (const e of entries) { const st = STATIC[e.id]; if (st && st.url) cache.set(e.id, { cd: st.cd == null ? NaN : st.cd, url: st.url }); }
  const groups = GROUP_ORDER.filter(g => entries.some(e => e.group === g));
  const entryOf = id => entries.find(e => e.id === id);
  let group = (entryOf(state.get().modelId) || entries[0]).group, token = 0, observer = null;

  const root = document.createElement('section'); root.className = 'pk kit-sec'; root.setAttribute('aria-label', 'Thư viện mẫu');
  const chipBox = document.createElement('div'); chipBox.className = 'kit-chips'; chipBox.setAttribute('role', 'group'); chipBox.setAttribute('aria-label', 'Nhóm mô hình');
  const grid = document.createElement('div'); grid.className = 'kit-tiles';
  root.append(chipBox, grid); host.appendChild(root);

  // «So cỡ thật»: thanh ngang đúng tỉ lệ thật (thang tuyến tính), chỉ để xem
  const CMP = [['Người', 1.7], ['Xe con', 4.75], ['Xe tải', 7.6], ['Trực thăng', 9.5], ['Máy bay', 35]];
  const cmpBtn = document.createElement('button'); cmpBtn.type = 'button'; cmpBtn.className = 'kit-chip'; cmpBtn.setAttribute('aria-haspopup', 'dialog'); cmpBtn.setAttribute('aria-expanded', 'false');
  cmpBtn.append(Object.assign(document.createElement('span'), { textContent: 'So cỡ thật' }));
  const cmpPop = document.createElement('div'); cmpPop.className = 'kit-pop'; cmpPop.hidden = true; cmpPop.setAttribute('role', 'dialog'); cmpPop.setAttribute('aria-label', 'So cỡ thật'); cmpPop.style.cssText = 'top:auto;left:0;width:100%;position:relative';
  { const h = document.createElement('h3'); h.textContent = 'So cỡ thật'; cmpPop.appendChild(h);
    for (const [n, v] of CMP) {
      const row = document.createElement('div'); row.style.cssText = 'display:grid;grid-template-columns:5.5em 1fr;align-items:center;gap:6px;font-size:var(--fs-small);margin:4px 0';
      const bar = document.createElement('span'); bar.style.cssText = 'display:block;height:8px;border-radius:4px;background:currentColor;opacity:.55;width:' + (v / 35 * 100).toFixed(1) + '%';
      const cell = document.createElement('span'); cell.style.cssText = 'display:grid;gap:2px'; const t = document.createElement('span'); t.textContent = String(v).replace('.', ',') + ' m'; cell.append(bar, t);
      const nm = document.createElement('span'); nm.textContent = n; row.append(nm, cell); cmpPop.appendChild(row);
    } }
  cmpBtn.addEventListener('click', () => { cmpPop.hidden = !cmpPop.hidden; cmpBtn.setAttribute('aria-expanded', String(!cmpPop.hidden)); });
  root.insertBefore(cmpPop, grid);

  const chips = {};
  for (const g of groups) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'kit-chip'; b.dataset.g = g;
    const lab = document.createElement('span'); lab.textContent = GROUP_LABEL[g] || g; b.append(lab);
    b.addEventListener('click', () => { if (group === g) return; ctx.sfx && ctx.sfx.play('tick'); group = g; renderGrid(); syncChips(); });
    chipBox.appendChild(b); chips[g] = b;
  }
  chipBox.appendChild(cmpBtn);
  const syncChips = () => { for (const g of groups) chips[g].setAttribute('aria-pressed', String(g === group)); };

  // ---- hàng đợi dựng ảnh nhỏ: từng mô hình một, không chặn giao diện
  const queue = []; let busy = false;
  const schedule = fn => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 300 }) : setTimeout(fn, 16));
  async function work() {
    if (busy) return; busy = true;
    try {
      while (queue.length) {
        const job = queue.shift(); if (job.tk !== token || !job.card.isConnected) continue;
        await new Promise(r => schedule(r));
        if (cache.has(job.e.id)) { paint(job.card, job.e.id); continue; }
        const st = STATIC[job.e.id]; // ảnh dựng sẵn lúc đóng gói: không dựng mô hình lúc chạy
        if (st && st.url) { cache.set(job.e.id, { cd: st.cd == null ? NaN : st.cd, url: st.url }); paint(job.card, job.e.id); continue; }
        try {
          const model = ctx.assemble(job.e.build()), air = ctx.atmo.air({ mode: 'altitude', h: 0, T: 288.15, p: 101325 });
          let cd = NaN; try { cd = ctx.aero.evaluate({ aeroDef: ctx.aerodata.AERO[job.e.id], info: model.info, air, U: 20, alphaDeg: 0 }).CD; } catch (err) { /* thiếu dữ liệu khí động: huy hiệu "—" */ }
          let url = ''; try { url = await ctx.scene.thumbnail(model, Math.round(220 * Math.min(window.devicePixelRatio || 1, 2))); } catch (err) { /* không có ảnh */ }
          cache.set(job.e.id, { cd, url });
        } catch (err) { cache.set(job.e.id, { cd: NaN, url: '' }); }
        paint(job.card, job.e.id);
      }
    } finally { busy = false; }
  }
  function paint(card, id) {
    const c = cache.get(id); if (!c || !card.isConnected) return;
    const img = card.querySelector('img');
    if (c.url) {
      img.src = c.url;
    }
  }
  const request = card => { const e = entryOf(card.dataset.id); if (card.dataset.q) return; card.dataset.q = '1'; queue.push({ e, card, tk: token }); work(); };

  function renderGrid() {
    token++; queue.length = 0; if (observer) observer.disconnect(); grid.textContent = ''; grid.scrollTop = 0;
    const sel = state.get().modelId, pending = [];
    for (const e of entries.filter(x => x.group === group)) {
      const card = document.createElement('button'); card.type = 'button'; card.className = 'kit-tile'; card.dataset.id = e.id; card.title = e.note || e.name;
      card.setAttribute('aria-pressed', String(e.id === sel));
      card.innerHTML = '<img alt="" decoding="async"><span class="kit-tile__name"></span>';
      card.querySelector('.kit-tile__name').textContent = e.name; card.querySelector('img').alt = e.name;
      card.addEventListener('click', () => choose(e.id));
      grid.appendChild(card);
      if (cache.has(e.id)) paint(card, e.id);
      else pending.push(card);
    }
    if (!pending.length) return;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(list => { for (const it of list) if (it.isIntersecting) { request(it.target); observer.unobserve(it.target); } }, { root: grid, rootMargin: '80px' });
      pending.forEach(c => observer.observe(c));
    } else pending.forEach(request);
  }
  function choose(id) {
    if (state.get().modelId === id && state.get().mode === 'library') return;
    ctx.sfx && ctx.sfx.play('swap'); state.set({ modelId: id, mode: 'library' });
  }
  function syncSelection() {
    const id = state.get().modelId, e = entryOf(id);
    if (e && e.group !== group) { group = e.group; renderGrid(); syncChips(); return; }
    grid.querySelectorAll('.kit-tile').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.id === id))); 
  }
  const syncMode = () => { root.hidden = state.get().mode !== 'library'; };

  state.on('change:modelId', syncSelection); state.on('change:mode', syncMode);
  syncChips(); renderGrid(); syncMode();
}
