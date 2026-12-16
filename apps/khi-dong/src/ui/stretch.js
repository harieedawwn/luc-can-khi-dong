// src/ui/stretch.js (P06) — body stretch for the 6 car-type models (docs/spec/notes.md decision 3).
// Pure helpers (Node-safe): scaleParts / evaluateStretched / stretchKey. UI: init(ctx) adds «Dài / Rộng / Cao» sliders under the model picker.
// The physics cores stay untouched: stretched geometry feeds assemble() (area, flow bake); C_D, C_L come from the unstretched model.
import { BufferGeometry, Float32BufferAttribute, Uint32BufferAttribute } from 'three';
import { ui } from './shell.js';

export const STRETCH_IDS = ['car_sedan', 'car_suv', 'race_f1', 'race_proto', 'truck_box', 'truck_fairing'];
export const STRETCH_MIN = 0.8, STRETCH_MAX = 1.3, STRETCH_STEP = 0.05;
export const STRETCH_NOTE = 'Kéo giãn thân xe: giữ nguyên C_D của mẫu gốc; diện tích chính diện A và dòng khí tính lại theo kích thước mới.';
// sx = chiều dài (trục x), sy = chiều cao (trục y), sz = chiều rộng (trục z) của mô hình
export const isStretchable = (id) => STRETCH_IDS.includes(id);
export const isIdentity = (s) => !s || (s.sx === 1 && s.sy === 1 && s.sz === 1);
const q = (v) => Math.round(Math.min(STRETCH_MAX, Math.max(STRETCH_MIN, Number.isFinite(v) ? v : 1)) * 100) / 100;
export const normalize = (s) => ({ sx: q(s && s.sx), sy: q(s && s.sy), sz: q(s && s.sz) });
// snapshot with the stretch of the current state (library car only), for charts / pins
export const withStretch = (snap, st) => (st && st.mode === 'library' && isStretchable(st.modelId) && !isIdentity(normalize(st.stretch)) ? { ...snap, stretch: normalize(st.stretch) } : snap);
export const stretchKey = (s) => (isIdentity(s) ? '' : `|${s.sx},${s.sy},${s.sz}`);

function mapGeometry(g, fp, fn) {   // copy of g with positions through fp([x,y,z]) and normals through fn([x,y,z])
  const P = g.attributes.position.array, N = g.attributes.normal && g.attributes.normal.array;
  const P2 = new Float32Array(P.length), N2 = N ? new Float32Array(N.length) : null, v = [0, 0, 0];
  for (let i = 0; i < P.length; i += 3) {
    v[0] = P[i]; v[1] = P[i + 1]; v[2] = P[i + 2]; fp(v); P2[i] = v[0]; P2[i + 1] = v[1]; P2[i + 2] = v[2];
    if (N) { v[0] = N[i]; v[1] = N[i + 1]; v[2] = N[i + 2]; fn(v); N2[i] = v[0]; N2[i + 1] = v[1]; N2[i + 2] = v[2]; }
  }
  const out = new BufferGeometry();
  for (const name of Object.keys(g.attributes)) {
    if (name === 'position') out.setAttribute('position', new Float32BufferAttribute(P2, 3));
    else if (name === 'normal' && N2) out.setAttribute('normal', new Float32BufferAttribute(N2, 3));
    else out.setAttribute(name, g.attributes[name].clone());
  }
  if (g.index) out.setIndex(new Uint32BufferAttribute(new Uint32Array(g.index.array), 1));
  out.computeBoundingSphere();
  return out;
}

// Returns NEW parts (library output is never mutated). Body parts scale about (cx, yg, 0); wheels keep their shape and only slide:
// x -> cx + (x - cx) * sx, z -> z * sz, height unchanged (the contact patch stays on the ground yg).
export function scaleParts(parts, { sx, sy, sz }) {
  const wheels = parts.filter((p) => p.kind === 'wheel');
  let yg = Infinity; for (const w of wheels) { const a = w.geometry.attributes.position.array; for (let i = 1; i < a.length; i += 3) if (a[i] < yg) yg = a[i]; }
  if (!Number.isFinite(yg)) yg = 0;
  let x0 = Infinity, x1 = -Infinity; for (const p of parts) { const a = p.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) { if (a[i] < x0) x0 = a[i]; if (a[i] > x1) x1 = a[i]; } }
  const cx = (x0 + x1) / 2;
  const out = parts.map((p) => {
    const g = p.geometry; let np;
    if (p.kind === 'wheel') {
      const a = g.attributes.position.array; let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity;
      for (let i = 0; i < a.length; i += 3) { if (a[i] < mnx) mnx = a[i]; if (a[i] > mxx) mxx = a[i]; if (a[i + 2] < mnz) mnz = a[i + 2]; if (a[i + 2] > mxz) mxz = a[i + 2]; }
      const wx = (mnx + mxx) / 2, wz = (mnz + mxz) / 2, dx = (wx - cx) * (sx - 1), dz = wz * (sz - 1);
      np = { ...p, geometry: mapGeometry(g, (v) => { v[0] += dx; v[2] += dz; }, () => {}), sdf: (x, y, z) => p.sdf(x - dx, y, z - dz) };
      if (p.spin) np.spin = { ...p.spin, center: [p.spin.center[0] + dx, p.spin.center[1], p.spin.center[2] + dz] };
    } else {
      const mp = (x, y, z) => [cx + (x - cx) * sx, yg + (y - yg) * sy, z * sz];
      const m = Math.min(sx, sy, sz);
      np = {
        ...p,
        geometry: mapGeometry(g, (v) => { v[0] = cx + (v[0] - cx) * sx; v[1] = yg + (v[1] - yg) * sy; v[2] *= sz; },
          (v) => { v[0] /= sx; v[1] /= sy; v[2] /= sz; const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; }),
        sdf: (x, y, z) => p.sdf(cx + (x - cx) / sx, yg + (y - yg) / sy, z / sz) * m   // same zero set; distances conservative
      };
      if (p.spin) np.spin = { ...p.spin, center: mp(...p.spin.center) };
      if (p.wing) {
        const w = p.wing, tan = Math.tan((w.sweepDeg || 0) * Math.PI / 180), dih = Math.tan((w.dihedralDeg || 0) * Math.PI / 180);
        np.wing = { ...w, rootLE: mp(...w.rootLE), tipLE: mp(...w.tipLE), rootChord: w.rootChord * sx, tipChord: w.tipChord * sx,
          span: w.span * sz, semiSpan: w.semiSpan * sz, S: w.S * sx * sz,
          sweepDeg: Math.atan(tan * sx / sz) * 180 / Math.PI, dihedralDeg: Math.atan(dih * sy / sz) * 180 / Math.PI };
      }
    }
    return np;
  });
  if (parts.palette) out.palette = parts.palette;
  return out;
}

// Coefficients (C_D, C_L and the pieces) of the unstretched model at the same U, α; area, Re, Mach, regime from the stretched one.
// entry = { model, aeroDef, base?: { model } } — without base this is plain evaluate().
export function evaluateStretched(aero, entry, air, U, alphaDeg) {
  const r = aero.evaluate({ aeroDef: entry.aeroDef, info: entry.model.info, air, U, alphaDeg });
  if (!entry.base) return r;
  const b = aero.evaluate({ aeroDef: entry.aeroDef, info: entry.base.model.info, air, U, alphaDeg });
  const FD = r.q * b.CD * r.Aref, FL = r.q * b.CL * r.Aref;
  return { ...r, CD: b.CD, CL: b.CL, CDf: b.CDf, CDp: b.CDp, CDi: b.CDi, CDw: b.CDw, FD, FL, LD: Math.abs(FD) < 1e-6 ? null : Math.max(-200, Math.min(200, FL / FD)), power: FD * U,
    surfacesCL: b.surfacesCL, stalled: b.stalled, sepDeg: b.sepDeg, cpb: b.cpb, clAmp: b.clAmp, St: b.St, fShed: r.Dshed > 0 ? b.St * U / r.Dshed : 0 };
}
export function curveStretched(aero, entry, air, alphaDeg, Umax, n) {
  n = Math.max(2, Math.floor(n || 40)); const out = [];
  for (let i = 0; i < n; i++) { const U = Umax * i / (n - 1), r = evaluateStretched(aero, entry, air, U, alphaDeg); out.push({ U, FD: r.FD, FL: r.FL }); }
  return out;
}

/* ------------------------------------------------------------------ UI */
const CSS = `
.sx{flex:0 0 auto;display:flex;flex-direction:column;gap:2px;margin-top:8px;padding-top:8px;border-top:1px solid var(--line,#D8D2C4)}
.sx[hidden]{display:none}
.sx__h{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;font-weight:600}
.sx__reset{min-height:32px;padding:0 10px;font-size:12.5px;cursor:pointer;touch-action:manipulation}
.sx .slider__field{height:36px}
.sx__note{font-size:12px;line-height:1.4;color:var(--muted,#5E636B)}
`;
export function init(ctx) {
  const { state } = ctx, host = document.getElementById('modelPanel');
  if (!host) return null;
  if (!document.getElementById('p6-sx-css')) { const st = document.createElement('style'); st.id = 'p6-sx-css'; st.textContent = CSS; document.head.appendChild(st); }
  const root = document.createElement('section'); root.className = 'sx'; root.setAttribute('aria-label', 'Kéo giãn thân xe'); root.hidden = true;
  const head = document.createElement('div'); head.className = 'sx__h';
  const title = document.createElement('span'); title.textContent = 'Kéo giãn thân xe';
  const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'btn sx__reset'; reset.textContent = 'Đặt lại';
  head.append(title, reset);
  const note = document.createElement('div'); note.className = 'sx__note'; note.textContent = 'Bánh xe giữ nguyên hình tròn; C_D lấy theo mẫu gốc.';
  root.append(head);
  const fmt = (v) => v.toFixed(2).replace('.', ',') + '×';
  const defs = [['sx', 'Dài'], ['sz', 'Rộng'], ['sy', 'Cao']], ctl = {};
  let timer = 0, pending = null;
  const apply = (s) => { pending = null; state.set({ stretch: normalize(s) }); };
  const cur = () => normalize(state.get().stretch);
  for (const [k, label] of defs) {
    const s = ui.slider({ label, min: STRETCH_MIN, max: STRETCH_MAX, step: STRETCH_STEP, value: 1, format: fmt, id: 'sx-' + k, ticks: [{ v: STRETCH_MIN }, { v: 1 }, { v: STRETCH_MAX }],
      onInput: (v) => { pending = { ...(pending || cur()), [k]: v }; clearTimeout(timer); timer = setTimeout(() => apply(pending), 60); } });
    ctl[k] = s; root.append(s.el);
  }
  root.append(note); host.appendChild(root);
  reset.addEventListener('click', () => { clearTimeout(timer); apply({ sx: 1, sy: 1, sz: 1 }); });
  const sync = () => {
    const s = state.get(), on = s.mode === 'library' && isStretchable(s.modelId);
    root.hidden = !on; const v = cur(); for (const [k] of defs) ctl[k].set(v[k], true);
    reset.disabled = isIdentity(v);
  };
  state.on('change:mode', sync); state.on('change:modelId', sync); state.on('change:stretch', sync); sync();
  return { root, sync };
}
