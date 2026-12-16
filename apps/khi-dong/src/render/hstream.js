// hstream.js — «Khói ngang»: dòng khí trong mặt phẳng NGANG ở độ cao giữa vật, nhìn từ trên xuống.
// Bộ giải chỉ tính một lát dọc, nên ở đây ta vạch đường dòng bằng cách lần theo trường vận tốc 3D qua flow.sample (RK2),
// tô màu theo tốc độ (flowcolor) và cho vạch nét đứt chạy nhẹ. Không tính gì mỗi khung hình ngoài một uniform.
import * as THREE from 'three';
import { TUN } from '../flow/plane.js';
import { GLSL as FLOWCOLOR_GLSL } from './flowcolor.js';

const HEX = { white: '#EDEBE6', red: '#D23A2E', blue: '#2F6FD0', orange: '#E8862A' };
let DS = 0.03;
const WIDTH = 0.012, REBUILD_S = 0.6;
const VERT = /* glsl */`
attribute float arc; attribute float spd; attribute float endf;
varying float vArc, vSpd, vEnd;
void main(){ vArc = arc; vSpd = spd; vEnd = endf; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = /* glsl */`
precision highp float;
uniform float uTime, uColorOn, uOpacity; uniform vec3 uTint;
varying float vArc, vSpd, vEnd;
${FLOWCOLOR_GLSL}
void main(){
  vec3 c = uColorOn > 0.5 ? flowColor(vSpd) : uTint;
  float f = fract(vArc * 6.0 - uTime * 0.6);
  float dash = 0.3 + 0.7 * smoothstep(0.0, 0.35, f) * (1.0 - smoothstep(0.55, 0.9, f));
  float fade = smoothstep(0.0, 0.08, vEnd) * (1.0 - smoothstep(0.9, 1.0, vEnd));
  float a = dash * fade * uOpacity;
  if (a < 0.004) discard;
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`;

export function init(ctx) {
  const { state, flow } = ctx;
  const sc = ctx.scene;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const material = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uColorOn: { value: 1 }, uOpacity: { value: 0.9 }, uTint: { value: new THREE.Vector3(1, 1, 1) } }
  });
  const geo = new THREE.BufferGeometry();
  let cap = 0, pos, arc, spd, endf, idx;
  const alloc = (lines, steps) => {
    cap = lines * steps * 2;
    pos = new Float32Array(cap * 3); arc = new Float32Array(cap); spd = new Float32Array(cap); endf = new Float32Array(cap);
    idx = new Uint32Array(lines * steps * 6);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('arc', new THREE.BufferAttribute(arc, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('spd', new THREE.BufferAttribute(spd, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('endf', new THREE.BufferAttribute(endf, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setIndex(new THREE.BufferAttribute(idx, 1).setUsage(THREE.DynamicDrawUsage));
  };
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 6;
  (sc.root || sc.scene).add(mesh);

  const out = [0, 0, 0], box = new THREE.Box3();
  let tier = '', N = 0, MAXS = 0;
  let lastKey = '', since = 1e9, t = 0, rebuildMs = 0, nVerts = 0;

  function bodyBox() {
    const g = ctx.modelview && ctx.modelview.view && ctx.modelview.view.group;
    if (g) { box.setFromObject(g); if (!box.isEmpty()) return box; }
    return null;
  }
  const vel = (x, y, z) => { flow.sample(x, y, z, out); };

  function rebuild(Uv) {
    const t0 = performance.now();
    const b = bodyBox();
    const yMid = b ? (b.min.y + b.max.y) / 2 : 0;
    const zb = Math.max(0.45, 1.3 * (b ? Math.max(Math.abs(b.min.z), Math.abs(b.max.z)) : 0.4 / 1.3));
    const x0 = TUN.noz + 0.1, xEnd = TUN.x1 - 0.1, zMax = 1.2;
    let nv = 0, ni = 0;
    for (let i = 0; i < N; i++) {
      let x = x0, z = N === 1 ? 0 : -zb + (2 * zb * i) / (N - 1), a = 0, n = 0;
      const px = [], pz = [], ps = [];
      for (let s = 0; s < MAXS; s++) {
        vel(x, yMid, z);
        let ux = out[0], uz = out[2]; const sp = Math.hypot(ux, uz);
        if (!(sp > 0.05 * Uv) || x > xEnd || Math.abs(z) > zMax) break;
        px.push(x); pz.push(z); ps.push(Math.hypot(out[0], out[1], out[2]) / Uv); n++;
        // RK2 (trung điểm), bước DS theo hướng tốc độ trong mặt phẳng ngang
        const hx = x + (ux / sp) * DS * 0.5, hz = z + (uz / sp) * DS * 0.5;
        vel(hx, yMid, hz); ux = out[0]; uz = out[2]; const s2 = Math.hypot(ux, uz);
        if (!(s2 > 0.05 * Uv)) break;
        x += (ux / s2) * DS; z += (uz / s2) * DS;
      }
      if (n < 2) continue;
      const total = (n - 1) * DS, base = nv;
      for (let k = 0; k < n; k++) {
        const kx = px[Math.min(n - 1, k + 1)] - px[Math.max(0, k - 1)], kz = pz[Math.min(n - 1, k + 1)] - pz[Math.max(0, k - 1)];
        const l = Math.hypot(kx, kz) || 1, nx = -kz / l * WIDTH / 2, nz = kx / l * WIDTH / 2;
        for (let sd = 0; sd < 2; sd++, nv++) {
          const m = sd ? -1 : 1;
          pos[nv * 3] = px[k] + nx * m; pos[nv * 3 + 1] = yMid; pos[nv * 3 + 2] = pz[k] + nz * m;
          arc[nv] = k * DS; spd[nv] = ps[k]; endf[nv] = total > 0 ? (k * DS) / total : 0;
        }
        if (k < n - 1) {
          const v = base + k * 2;
          idx[ni++] = v; idx[ni++] = v + 1; idx[ni++] = v + 2; idx[ni++] = v + 1; idx[ni++] = v + 3; idx[ni++] = v + 2;
        }
      }
    }
    nVerts = nv;
    geo.setDrawRange(0, ni);
    for (const k of ['position', 'arc', 'spd', 'endf']) geo.attributes[k].needsUpdate = true;
    geo.index.needsUpdate = true;
    rebuildMs = performance.now() - t0;
  }

  function update(dt) {
    const s = state.get(), view = s.view;
    if (!view.hStream) { if (mesh.visible) mesh.visible = false; lastKey = ''; return; }
    const tr = s.tier === 'high' ? 'high' : 'low';
    if (tr !== tier) { tier = tr; N = tr === 'low' ? 10 : 18; MAXS = tr === 'low' ? 100 : 160; DS = (TUN.x1 - TUN.noz - 0.2) / (MAXS - 4); alloc(N, MAXS); lastKey = ''; }
    const Uv = ctx.uvis || 0;
    if (!(Uv > 0)) return;
    since += dt;
    const key = [s.modelId, s.mode, s.U, s.alphaDeg, s.env && s.env.h, ctx.modelview && ctx.modelview.view && ctx.modelview.view.group && ctx.modelview.view.group.uuid].join('|');
    if (key !== lastKey || since > REBUILD_S) { rebuild(Uv); lastKey = key; since = 0; }
    mesh.visible = nVerts > 0;
    if (!reduce) t += dt;
    const u = material.uniforms;
    u.uTime.value = t; u.uColorOn.value = view.colorBy !== 'none' ? 1 : 0;
    const c = new THREE.Color(HEX[view.smokeColor] || HEX.white); u.uTint.value.set(c.r, c.g, c.b);
  }
  return { update, mesh, get rebuildMs() { return rebuildMs; } };
}
