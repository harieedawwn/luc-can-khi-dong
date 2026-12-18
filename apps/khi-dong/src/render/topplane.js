// topplane.js — «Khói ngang»: một bộ giải mặt phẳng THỨ HAI (cùng createPlane của lõi, không sửa lõi) cho lát cắt NGANG x–z ở độ cao giữa vật,
// nhìn từ trên xuống. Lát cắt được dựng ngoài lõi: SDF = model.sdf(x, y_giữa, z); trường thế gần = lưỡng cực elip tương đương (đường 2D của plane),
// nên lưới trường ở đây toàn 0. smoke.js vẽ lớp mực của bộ giải này bằng đúng pipeline của khói dọc.
// Chỉ một bộ giải chạy mỗi lúc: khi chọn Ngang, flow.plane.update bị thay bằng hàm rỗng (bộ giải dọc đứng yên); chọn lại Dọc thì khôi phục.
import { createPlane } from '../flow/plane.js';

const WAKE = { none: 0, bubble: 1, street: 2, irregular: 3 };
const SLICE_MS = 6;

export function init(ctx) {
  const { state, flow } = ctx;
  const side = flow.plane;
  if (!side) return null;
  const origUpdate = side.update, origVis = flow.visScale;
  const noop = () => {};
  let top = null, frozen = false, bakedModel = null, bakeGen = null, bakeFor = null;
  const PP = { alphaDeg: 0, ca: 1, sa: 0, gnd: 0, invb: 1, M: 0, wake: 0, Re: 1e5, turb: 0, shock: null };
  const info = { yMid: 0, spanning: false };

  function* gen(model) {
    const g = model.geometry, pos = g && g.attributes && g.attributes.position ? g.attributes.position.array : null;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    if (pos) for (let i = 0; i + 2 < pos.length; i += 3) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    if (!(x1 > x0)) return null;
    const spanning = !!model.spanning;            // vật 2D xuyên suốt bề rộng ống: nhìn từ trên là dòng thẳng, không có vật trong lát cắt
    let ym = 0.5 * (y0 + y1);
    if (!spanning) {                              // độ cao cắt: lát ngang có diện tích lớn nhất (thân máy bay, không phải đỉnh đuôi đứng)
      let best = -1;
      for (let k = 0; k < 14; k++) {
        const y = y0 + (k + 0.5) / 14 * (y1 - y0); let n = 0;
        for (let j = 0; j < 20; j++) for (let i = 0; i < 28; i++) if (model.sdf(x0 + (i + 0.5) / 28 * (x1 - x0), y, z0 + (j + 0.5) / 20 * (z1 - z0)) < 0) n++;
        if (n > best + 0.5) { best = n; ym = y; }
        yield 0;
      }
    }
    info.yMid = ym; info.spanning = spanning;
    const sdf2 = spanning ? () => 1 : (x, z) => model.sdf(x, ym, z);
    if (spanning) { z0 = -0.1; z1 = 0.1; }
    const Lx0 = x1 - x0, Lz0 = z1 - z0;
    const hs = Math.max(Lx0, Lz0) / 240, mg = 6 * hs;
    const snx = Math.ceil((Lx0 + 2 * mg) / hs) + 1, sny = Math.ceil((Lz0 + 2 * mg) / hs) + 1;
    const sd = new Float32Array(snx * sny);
    let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity, cnt = 0;
    const t0 = performance.now();
    for (let j = 0; j < sny; j++) {
      const z = z0 - mg + j * hs;
      for (let i = 0; i < snx; i++) {
        const x = x0 - mg + i * hs, d = sdf2(x, z);
        sd[j * snx + i] = d;
        if (d < 0) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (z < by0) by0 = z; if (z > by1) by1 = z; }
        if ((++cnt & 255) === 0 && performance.now() - t0 > SLICE_MS) yield 0;
      }
    }
    const empty = !(bx1 > bx0);
    let area = 0, cxs = 0, cys = 0;
    if (empty) { bx0 = x0; bx1 = x1; by0 = z0; by1 = z1; }
    else {
      for (let j = 0; j < sny; j++) for (let i = 0; i < snx; i++) if (sd[j * snx + i] < 0) { area++; cxs += x0 - mg + i * hs; cys += z0 - mg + j * hs; }
      cxs /= area; cys /= area; area *= hs * hs;
      bx0 -= 0.5 * hs; bx1 += 0.5 * hs; by0 -= 0.5 * hs; by1 += 0.5 * hs;
    }
    const Lx = bx1 - bx0, Ly = by1 - by0, Sc = Math.max(Ly, Lx / 3);
    const fE = empty ? 0 : Math.min(1.13, Math.max(0.6, Math.sqrt(area / (Math.PI * 0.25 * Lx * Ly))));
    const dip = { xc: empty ? 0 : cxs, yc: empty ? 0 : cys, a: 0.5 * Lx * fE, b: 0.5 * Ly * fE, rc2: Math.pow(0.55 * Math.max(Lx, Ly), 2) };
    const fx0 = bx0 - 1.2 * Sc, fx1 = bx1 + 1.6 * Sc, fy0 = by0 - 1.2 * Sc, fy1 = by1 + 1.2 * Sc;
    const hf = Math.max(fx1 - fx0, fy1 - fy0) / 191;
    const fnx = Math.ceil((fx1 - fx0) / hf) + 1, fny = Math.ceil((fy1 - fy0) / hf) + 1;
    return {
      id: 1e6 + (++gen.seq), dim2: true, empty, bbox: { x0: bx0, x1: bx1, y0: by0, y1: by1 }, dip,
      sdf: { x0: x0 - mg, y0: z0 - mg, h: hs, nx: snx, ny: sny, d: sd },
      field: { x0: fx0, y0: fy0, h: hf, nx: fnx, ny: fny, d: new Float32Array(fnx * fny * 6) },
      vort: new Float32Array(0)
    };
  }
  gen.seq = 0;

  function ensureTop() {
    if (top) return;
    top = createPlane({ governor: false });
    top.setGovernor(false);
    if (ctx.gpuFactory) top.attachGpu(ctx.gpuFactory, state.get().tier);
    top.setLevel(side.level());
    state.on('change:tier', () => { if (top && ctx.gpuFactory) top.setTier(state.get().tier); });
  }

  function setOn(on) {
    if (on === frozen) return;
    frozen = on;
    if (on) {
      ensureTop();
      side.update = noop;
      flow.visScale = () => (top ? top.visScale() : 1);
      bakedModel = null;                          // dựng lại lát cắt cho mô hình hiện tại
      top.resetDye();
    } else {
      side.update = origUpdate; flow.visScale = origVis;
      side.resetDye(); side.reinit();
      bakeGen = null;
    }
  }

  // gọi mỗi khung sau flow.update
  function step(res, Uvis, dt) {
    const v = state.get().view, want = v.flow === 'smoke' && v.smoke === 'top';
    setOn(want);
    if (!want || !res) return;
    const model = ctx.getModel && ctx.getModel();
    if (!model) return;
    if (model !== bakedModel && model !== bakeFor) { bakeFor = model; bakeGen = gen(model); top.setBake(null); }
    if (bakeGen) {
      const r = bakeGen.next();
      if (r.done) { bakeGen = null; if (bakeFor === model) { bakedModel = model; if (r.value) top.setBake(r.value); } bakeFor = null; }
      return;
    }
    if (model !== bakedModel) return;
    top.setLevel(side.level());
    const M = Number.isFinite(res.M) ? res.M : 0, Mc = Math.min(M, 0.8);
    PP.M = M; PP.invb = 1 / Math.sqrt(1 - Mc * Mc);
    PP.Re = res.Re > 0 ? res.Re : 1e5;
    PP.wake = res.regime && WAKE[res.regime.wake] !== undefined ? WAKE[res.regime.wake] : 0;
    const bl = res.regime ? res.regime.bl : '';
    PP.turb = Number.isFinite(res.turb) ? res.turb : bl === 'turbulent' ? 1 : bl === 'transition' ? 0.5 : 0;
    if (M >= 1) return;                           // M > 1: bộ giải tắt (như khói dọc)
    const k = top.visScale() || 1;
    top.update(PP, Uvis / k, dt);
  }

  return { step, plane: () => (frozen && top && top.ready() ? top : null), info, _top: () => top };
}

export default { init };
