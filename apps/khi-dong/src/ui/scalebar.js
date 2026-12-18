// src/ui/scalebar.js — dưới sân khấu: «Tên mô hình · Thật ≈ X m» + thanh thước 0,5 m trong buồng (chỉ lớp UI; không đụng mô phỏng).
// Độ dài thanh = hình chiếu đoạn 0,5 m tại mặt giữa buồng (z = 0) lên màn hình, cập nhật ~6 lần/s.
export const REAL_LEN = { // mét THẬT, lấy từ library.js (phần L của frame)
  rocket_water: 0.5, rocket_sounding: 7.3, rocket_launcher: 58.5, capsule: 3.2, plane_airliner: 37.6, plane_fighter: 14.4, plane_glider: 6.8, plane_prop: 8.5,
  heli: 9.5, race_f1: 5.5, race_proto: 4.75, car_sedan: 4.85, car_suv: 4.75, truck_box: 7.6, truck_fairing: 7.6
};
export const fmtM = v => (v < 10 ? String(parseFloat(v.toFixed(2))) : String(Math.round(v))).replace('.', ',');

export function init(ctx) {
  const { state, scene, library } = ctx, stage = document.getElementById('stage'); if (!stage || !scene || !library) return;
  const wrap = document.createElement('div'); wrap.className = 'kit-overlay kd-scalebar'; wrap.style.cssText = 'bottom:12px;left:50%;transform:translateX(-50%);pointer-events:none;max-width:calc(100% - 200px)';
  const pill = document.createElement('span'); pill.className = 'kit-pill kit-num'; pill.style.cssText = 'white-space:nowrap;gap:10px;min-height:30px';
  const name = document.createElement('span'), real = document.createElement('span'), bar = document.createElement('span'), lab = document.createElement('span');
  bar.style.cssText = 'display:inline-block;height:7px;border:2px solid currentColor;border-top:0;box-sizing:border-box;width:40px'; lab.textContent = '0,5 m';
  pill.append(name, real, bar, lab); wrap.appendChild(pill); stage.appendChild(wrap);
  const THREE = scene.three, a = new THREE.Vector3(), b = new THREE.Vector3(); let n = 0, lastW = 0;
  function names() {
    const s = state.get(), e = s.mode === 'library' && library.LIBRARY.find(x => x.id === s.modelId), L = e && REAL_LEN[e.id];
    wrap.hidden = !e; if (!e) return;
    name.textContent = e.name; real.textContent = L ? 'Thật ≈ ' + fmtM(L) + ' m' : ''; real.hidden = !L;
  }
  function ruler() {
    if (wrap.hidden) return; const r = stage.getBoundingClientRect(); if (!r.width) return;
    a.set(-0.25, 0, 0).project(scene.camera); b.set(0.25, 0, 0).project(scene.camera);
    const w = Math.round(Math.hypot((b.x - a.x) * r.width / 2, (b.y - a.y) * r.height / 2));
    if (w > 6 && w < r.width && w !== lastW) { lastW = w; bar.style.width = w + 'px'; }
  }
  scene.onFrame(() => { if (++n % 10 === 0) ruler(); });
  state.on('change:modelId', names); state.on('change:mode', names); names(); ruler();
}
