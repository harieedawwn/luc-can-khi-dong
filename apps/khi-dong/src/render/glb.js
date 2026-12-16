// P05 — GLB display layer. The procedural model (geom/) stays the physics source (flow bake, aero, heatmap fields);
// a Draco GLB from assets/models-3d is fitted onto its bbox and shown instead of the procedural mesh.
// Pure helpers (fitTransform, NearestGrid, prepare) run in Node too; createGLB() needs a browser (fetch + Draco WASM).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

// ids with a GLB in assets/models-3d (docs/source-docs/models-registry.json); others keep the procedural look
export const GLB_IDS = ['car_sedan', 'car_suv', 'race_f1', 'race_proto', 'truck_box', 'truck_fairing', 'plane_airliner', 'plane_fighter',
  'plane_prop', 'plane_glider', 'heli', 'wing_0012', 'wing_2412', 'wing_wedge', 'rocket_water', 'rocket_sounding', 'rocket_launcher', 'sphere', 'plate'];
export const MOVING = /^(Wheel_(FL|FR|RL|RR)|Prop_Front|Rotor_Main|Rotor_Tail)$/;
const FALLBACK_SPIN = { Wheel: [[0, 0, 1], 30], Prop: [[1, 0, 0], 60], Rotor_Main: [[0, 1, 0], 25], Rotor_Tail: [[0, 0, 1], 25] };

/* ------------------------------------------------------------ nearest neighbour on a uniform grid */
export class NearestGrid {
  constructor(pts, cells = 24) {
    const n = pts.length / 3; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      const x = pts[3 * i], y = pts[3 * i + 1], z = pts[3 * i + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    const ext = Math.max(x1 - x0, y1 - y0, z1 - z0, 1e-6), h = ext / cells;
    const nx = Math.max(1, Math.ceil((x1 - x0) / h) + 1), ny = Math.max(1, Math.ceil((y1 - y0) / h) + 1), nz = Math.max(1, Math.ceil((z1 - z0) / h) + 1);
    const cnt = new Int32Array(nx * ny * nz + 1), cellOf = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const c = (Math.min(nx - 1, ((pts[3 * i] - x0) / h) | 0) * ny + Math.min(ny - 1, ((pts[3 * i + 1] - y0) / h) | 0)) * nz + Math.min(nz - 1, ((pts[3 * i + 2] - z0) / h) | 0);
      cellOf[i] = c; cnt[c + 1]++;
    }
    for (let c = 0; c < nx * ny * nz; c++) cnt[c + 1] += cnt[c];
    const fill = cnt.slice(0, -1), items = new Int32Array(n);
    for (let i = 0; i < n; i++) items[fill[cellOf[i]]++] = i;
    Object.assign(this, { pts, x0, y0, z0, h, nx, ny, nz, start: cnt, items });
    this.dist = 0;
  }
  // index of the nearest point; this.dist = its distance
  nearest(x, y, z) {
    const { pts, x0, y0, z0, h, nx, ny, nz, start, items } = this;
    const cx = Math.max(0, Math.min(nx - 1, Math.floor((x - x0) / h))), cy = Math.max(0, Math.min(ny - 1, Math.floor((y - y0) / h))), cz = Math.max(0, Math.min(nz - 1, Math.floor((z - z0) / h)));
    // distance from the query to the grid box (queries outside the box start their shells at the clamped cell)
    const ox = Math.max(0, x0 - x, x - (x0 + nx * h)), oy = Math.max(0, y0 - y, y - (y0 + ny * h)), oz = Math.max(0, z0 - z, z - (z0 + nz * h));
    const out = Math.hypot(ox, oy, oz);
    let best = -1, bd = Infinity; const rmax = Math.max(nx, ny, nz);
    for (let r = 0; r <= rmax; r++) {
      if (best >= 0 && (r - 1) * h + out > Math.sqrt(bd)) break;
      for (let i = cx - r; i <= cx + r; i++) {
        if (i < 0 || i >= nx) continue;
        for (let j = cy - r; j <= cy + r; j++) {
          if (j < 0 || j >= ny) continue;
          const edgeIJ = i === cx - r || i === cx + r || j === cy - r || j === cy + r;
          for (let k = cz - r; k <= cz + r; k++) {
            if (k < 0 || k >= nz) continue;
            if (!edgeIJ && k !== cz - r && k !== cz + r) continue;   // shell only
            const c = (i * ny + j) * nz + k;
            for (let q = start[c], e = start[c + 1]; q < e; q++) {
              const p = items[q], dx = pts[3 * p] - x, dy = pts[3 * p + 1] - y, dz = pts[3 * p + 2] - z, d = dx * dx + dy * dy + dz * dz;
              if (d < bd) { bd = d; best = p; }
            }
          }
        }
      }
    }
    this.dist = Math.sqrt(bd); return best;
  }
}

function bbox(pts) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pts.length; i += 3) for (let k = 0; k < 3; k++) { const v = pts[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  return { lo, hi, size: [0, 1, 2].map((k) => hi[k] - lo[k]), ctr: [0, 1, 2].map((k) => (hi[k] + lo[k]) / 2) };
}
function subsample(pts, max) {
  const n = pts.length / 3; if (n <= max) return pts;
  const out = new Float32Array(max * 3), step = n / max;
  for (let i = 0; i < max; i++) { const j = Math.floor(i * step) * 3; out[3 * i] = pts[j]; out[3 * i + 1] = pts[j + 1]; out[3 * i + 2] = pts[j + 2]; }
  return out;
}

/* ------------------------------------------------------------ fitting: p_model = s ⊙ p_glb + t */
// Uniform scale from the procedural model's largest extent (length for cars/rockets, span for planes, height for the plate),
// refined by a golden-section search on the symmetric chamfer distance; centres the bboxes. Spanning 2D wings: chord fits X/Y,
// span stretches Z wall to wall (the section stays exact).
export function fitTransform(procPos, glbPos, spanning = false) {
  const P = bbox(procPos), G = bbox(glbPos);
  const t = (s) => [0, 1, 2].map((k) => P.ctr[k] - s[k] * G.ctr[k]);
  if (spanning) {
    const c = P.size[0] / Math.max(1e-6, G.size[0]), s = [c, c, P.size[2] / Math.max(1e-6, G.size[2])];
    return { s, t: t(s), err: 0 };
  }
  const k = P.size.indexOf(Math.max(...P.size)), s0 = P.size[k] / Math.max(1e-6, G.size[k]);
  const ps = subsample(procPos, 1500), gs = subsample(glbPos, 1500), pg = new NearestGrid(ps, 16), m = gs.length / 3;
  const tmp = new Float32Array(gs.length);
  const cost = (s) => {
    const T = t([s, s, s]); let a = 0, b = 0;
    for (let i = 0; i < m; i++) {
      tmp[3 * i] = s * gs[3 * i] + T[0]; tmp[3 * i + 1] = s * gs[3 * i + 1] + T[1]; tmp[3 * i + 2] = s * gs[3 * i + 2] + T[2];
      pg.nearest(tmp[3 * i], tmp[3 * i + 1], tmp[3 * i + 2]); a += pg.dist;
    }
    const gg = new NearestGrid(tmp, 16), np = ps.length / 3;
    for (let i = 0; i < np; i++) { gg.nearest(ps[3 * i], ps[3 * i + 1], ps[3 * i + 2]); b += gg.dist; }
    return a / m + b / np;
  };
  let lo = 0.85 * s0, hi = 1.18 * s0; const R = 0.618034;
  let c = hi - R * (hi - lo), d = lo + R * (hi - lo), fc = cost(c), fd = cost(d);
  for (let it = 0; it < 14; it++) {
    if (fc < fd) { hi = d; d = c; fd = fc; c = hi - R * (hi - lo); fc = cost(c); }
    else { lo = c; c = d; fc = fd; d = lo + R * (hi - lo); fd = cost(d); }
  }
  const sb = (lo + hi) / 2, s = [sb, sb, sb];
  return { s, t: t(s), err: cost(sb) / Math.max(...P.size) };
}

/* ------------------------------------------------------------ per-model preparation (Node-safe) */
// gltfScene: THREE.Group from GLTFLoader; model: assembled procedural model {geometry, parts, spanning}.
// Returns { root (fitted clone), meshes:[{mesh, map:Int32Array (GLB vertex -> procedural vertex)}], movers:[{node, q0, axis, spin|null, rate}], fit, gap }
export function prepare(gltfScene, model, spinners = []) {
  const t0 = performance.now();
  const root = new THREE.Group(); root.name = 'GLB_Root';
  const inner = gltfScene.clone(true); root.add(inner);
  inner.traverse((o) => { if (o.isMesh) o.geometry = o.geometry.clone(); });   // own buffers: the colour attribute is per view
  inner.updateMatrixWorld(true);
  // GLB points in its own root frame
  const chunks = []; let total = 0;
  inner.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position, a = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); a[3 * i] = v.x; a[3 * i + 1] = v.y; a[3 * i + 2] = v.z; }
    chunks.push([o, a]); total += a.length;
  });
  const all = new Float32Array(total); let off = 0; for (const [, a] of chunks) { all.set(a, off); off += a.length; }
  const procPos = model.geometry.attributes.position.array;
  const fit = fitTransform(procPos, all, !!model.spanning);
  inner.scale.set(fit.s[0], fit.s[1], fit.s[2]); inner.position.set(fit.t[0], fit.t[1], fit.t[2]);
  inner.updateMatrixWorld(true);
  // heatmap transfer: each GLB vertex -> nearest procedural vertex (model frame)
  const grid = new NearestGrid(procPos, 40), meshes = []; let gap = 0, cnt = 0;
  for (const [o, a] of chunks) {
    const n = a.length / 3, map = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const x = fit.s[0] * a[3 * i] + fit.t[0], y = fit.s[1] * a[3 * i + 1] + fit.t[1], z = fit.s[2] * a[3 * i + 2] + fit.t[2];
      map[i] = grid.nearest(x, y, z); gap += grid.dist; cnt++;
    }
    meshes.push({ mesh: o, map });
  }
  // moving parts follow the nearest procedural spinner (same axis, same angle); otherwise a fallback axis/rate by name
  const movers = [], wp = new THREE.Vector3();
  inner.traverse((o) => {
    if (!MOVING.test(o.name)) return;
    o.getWorldPosition(wp); wp.applyMatrix4(new THREE.Matrix4().copy(inner.matrixWorld).invert());
    const x = fit.s[0] * wp.x + fit.t[0], y = fit.s[1] * wp.y + fit.t[1], z = fit.s[2] * wp.z + fit.t[2];
    let best = null, bd = Infinity;
    for (const sp of spinners) { const d = Math.hypot(sp.pivot.x - x, sp.pivot.y - y, sp.pivot.z - z); if (d < bd) { bd = d; best = sp; } }
    const fb = FALLBACK_SPIN[o.name.startsWith('Wheel') ? 'Wheel' : o.name.startsWith('Prop') ? 'Prop' : o.name] || FALLBACK_SPIN.Wheel;
    // only trust a spinner of the same kind (a wheel must not follow a propeller)
    const okAxis = best && Math.abs(best.axis.dot(new THREE.Vector3(...fb[0]))) > 0.7;
    movers.push({ node: o, q0: o.quaternion.clone(), pos0: o.position.clone(), axis: okAxis ? best.axis.clone() : new THREE.Vector3(...fb[0]), spinIdx: okAxis ? spinners.indexOf(best) : -1, rate: fb[1], ang: 0 });
  });
  return { root, inner, meshes, movers, fit, gap: cnt ? gap / cnt : 0, ms: performance.now() - t0 };
}

/* ------------------------------------------------------------ heat-aware copy of an exported material */
export function heatMaterial(src, heat) {
  const m = src.clone();
  m.vertexColors = true; m.transparent = false; m.opacity = 1;         // opaque (anti-flicker), side kept as exported
  m.userData.heat = heat;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHeat = heat;
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uHeat;\nvoid main() {')
      .replace('#include <color_fragment>', '#if defined( USE_COLOR )\n diffuseColor.rgb = mix(diffuseColor.rgb, vColor.rgb, clamp(uHeat / 0.6, 0.0, 1.0));\n#endif')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.6, clamp(uHeat * 4.0, 0.0, 1.0));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, 0.0, clamp(uHeat * 4.0, 0.0, 1.0));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uHeat;');
  };
  m.customProgramCacheKey = () => 'p05glb-heat|' + src.type;
  return m;
}

/* ------------------------------------------------------------ browser loader */
export function createGLB(opts = {}) {
  const base = opts.base ?? (globalThis.__GLB_BASE || '../../assets/models-3d/');
  const draco = new DRACOLoader(); draco.setDecoderPath(opts.decoderPath ?? 'draco/'); draco.setDecoderConfig({ type: 'wasm' });
  const loader = new GLTFLoader(); loader.setDRACOLoader(draco);
  const cache = new Map();                                   // id -> Promise<THREE.Group>
  let warned = false;
  function load(id) {
    if (!GLB_IDS.includes(id)) return null;
    let p = cache.get(id);
    if (!p) {
      p = loader.loadAsync(base + id + '.glb').then((g) => g.scene).catch((err) => {
        cache.delete(id);
        if (!warned) { warned = true; console.warn('[glb] dùng mô hình dựng sẵn:', err && err.message); }
        return null;
      });
      cache.set(id, p);
    }
    return p;
  }
  return { load, has: (id) => GLB_IDS.includes(id) };
}

// P06 hook: stretch the body only; wheels stay round and slide with the length/width stretch
export function setStretch(view, sx = 1, sy = 1, sz = 1) {
  if (!view || !view.inner) return;
  view.inner.traverse((o) => {
    if (o.name === 'Body_Shell') { o.userData.s0 = o.userData.s0 || o.scale.clone(); o.scale.set(o.userData.s0.x * sx, o.userData.s0.y * sy, o.userData.s0.z * sz); }
  });
  for (const mv of view.movers) if (mv.node.name.startsWith('Wheel')) mv.node.position.set(mv.pos0.x * sx, mv.pos0.y, mv.pos0.z * sz);
}
