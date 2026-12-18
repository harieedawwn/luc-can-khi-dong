// Kiểm tỉ lệ mô hình trong buồng (P15): bbox trong cửa sổ, C_D>0, C_L cùng dấu α, thứ tự cỡ.
import { LIBRARY } from '../apps/khi-dong/src/geom/library.js';
import { assemble } from '../apps/khi-dong/src/geom/assemble.js';
import { air } from '../apps/khi-dong/src/physics/atmo.js';
import { evaluate } from '../apps/khi-dong/src/physics/aero.js';
import { AERO } from '../apps/khi-dong/src/physics/aerodata.js';
const STD = air({ mode: 'altitude', h: 0 }), rows = []; let bad = 0; const L = {};
for (const e of LIBRARY) {
  const m = assemble(e.build()), { min, max } = m.info.bbox, len = max[0] - min[0], span = max[2] - min[2];
  let ok = true;
  for (const a of [-15, 0, 15]) {
    const c = a * Math.PI / 180, ext = Math.max(Math.abs(max[1] * Math.cos(c)) + Math.abs(max[0] * Math.sin(c)), Math.abs(min[1] * Math.cos(c)) + Math.abs(min[0] * Math.sin(c)));
    if (ext > 0.8 + 1e-9 && !/wing_/.test(e.id)) { ok = false; }
  }
  const half = /cylinder/.test(e.id) ? 0 : Math.max(Math.abs(min[2]), Math.abs(max[2]));
  if (half > 1.15 + 1e-9 && !/wing_/.test(e.id)) ok = false;
  if (!/wing_|cylinder/.test(e.id) && (min[0] < -2.7 || max[0] > 3.0)) ok = false;
  const r0 = evaluate({ aeroDef: AERO[e.id], info: m.info, air: STD, U: 20, alphaDeg: 0 }), r10 = evaluate({ aeroDef: AERO[e.id], info: m.info, air: STD, U: 20, alphaDeg: 10 });
  const fin = [r0.CD, r0.CL, r10.CD, r10.CL].every(Number.isFinite) && r0.CD > 0 && r10.CD > 0;
  const lift = e.group === 'wing' || e.group === 'plane' ? r10.CL > 0 : true;
  if (!ok || !fin || !lift) bad++;
  L[e.id] = len;
  rows.push([e.id, len.toFixed(2), span.toFixed(2), half.toFixed(2), ok ? 'ok' : 'NGOÀI', r0.CD.toFixed(3), r10.CL.toFixed(3), fin && lift ? 'ok' : 'LỖI'].join('\t'));
}
const ord = (L.car_sedan < L.truck_box) && (L.truck_box < L.plane_airliner) && (L.car_suv < L.truck_box) && (L.truck_box <= L.heli * 1.0);
console.log('id\tL\tsải(z)\tz½\tbuồng\tCD0\tCL10\tkhí động'); console.log(rows.join('\n'));
console.log('thứ tự xe<tải<(heli,máy bay):', ord ? 'ok' : 'SAI'); if (!ord) bad++;
process.exit(bad ? 1 : 0);
