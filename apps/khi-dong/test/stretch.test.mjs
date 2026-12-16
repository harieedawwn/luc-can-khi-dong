// test/stretch.test.mjs (P06): body stretch of the 6 car-type models.
// Factor 1 is identical to the library model; at 1,2 x 1,2 x 1,2 the frontal area scales 1,44x, C_D stays that of the
// unstretched model and the drag follows the area; wheels stay round (same shape, only translated); the library parts are never mutated.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assemble } from '../src/geom/assemble.js';
import { LIBRARY } from '../src/geom/library.js';
import { air } from '../src/physics/atmo.js';
import * as aero from '../src/physics/aero.js';
import { AERO } from '../src/physics/aerodata.js';
import { STRETCH_IDS, scaleParts, evaluateStretched, curveStretched, normalize, isIdentity, stretchKey, withStretch } from '../src/ui/stretch.js';

const STD = air({ mode: 'altitude', h: 0 });
const build = (id) => LIBRARY.find((e) => e.id === id).build();
const entryFor = (id, s) => {
  const parts = build(id), base = assemble(parts);
  if (isIdentity(s)) return { model: base, aeroDef: AERO[id], base: null };
  return { model: assemble(scaleParts(parts, s)), aeroDef: AERO[id], base: { model: base } };
};
const bboxOf = (g) => { const a = g.attributes.position.array, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < a.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a[i + k]); hi[k] = Math.max(hi[k], a[i + k]); } return { lo, hi }; };

test('P06 stretch: factor 1 is the library model, bit for bit', () => {
  for (const id of STRETCH_IDS) {
    const e = entryFor(id, { sx: 1, sy: 1, sz: 1 }), r = aero.evaluate({ aeroDef: e.aeroDef, info: e.model.info, air: STD, U: 20, alphaDeg: 0 });
    assert.deepEqual(evaluateStretched(aero, e, STD, 20, 0), r, id);
    assert.equal(stretchKey({ sx: 1, sy: 1, sz: 1 }), '');
  }
  assert.deepEqual(normalize({ sx: 5, sy: 0.1, sz: 1.234 }), { sx: 1.3, sy: 0.8, sz: 1.23 });
});

test('P06 stretch: 1,2 in every axis -> A x1,44, C_D unchanged, drag x1,44', () => {
  for (const id of STRETCH_IDS) {
    const e0 = entryFor(id, { sx: 1, sy: 1, sz: 1 }), e1 = entryFor(id, { sx: 1.2, sy: 1.2, sz: 1.2 });
    for (const [U, alpha] of [[20, 0], [40, 5]]) {
      const r0 = evaluateStretched(aero, e0, STD, U, alpha), r1 = evaluateStretched(aero, e1, STD, U, alpha);
      const ratio = e1.model.info.frontal / e0.model.info.frontal;
      // wheels keep their size, so open-wheel race_f1 (wheels stick out of the body) lands a bit below 1,44
      if (id === 'race_f1') assert.ok(ratio > 1.25 && ratio < 1.44, `${id} frontal ratio ${ratio}`); else assert.ok(Math.abs(ratio - 1.44) < 0.04, `${id} frontal ratio ${ratio}`);
      assert.equal(r1.CD, r0.CD, id + ' C_D'); assert.equal(r1.CL, r0.CL, id + ' C_L');
      assert.ok(Math.abs(r1.Aref / r0.Aref - ratio) < 1e-9, id + ' Aref follows info.frontal');
      const dr = r1.FD / r0.FD; assert.ok(Math.abs(dr - ratio) < 1e-9, `${id} drag ratio ${dr} follows A`);
    }
    const c = curveStretched(aero, e1, STD, 0, 40, 5), r = evaluateStretched(aero, e1, STD, 40, 0);
    assert.ok(Math.abs(c[4].FD - r.FD) < 1e-9, id + ' curve matches');
  }
});

test('P06 stretch: wheels keep their shape and sit on the ground; library parts are not mutated', () => {
  for (const id of STRETCH_IDS) {
    const parts = build(id), before = parts.map((p) => Array.from(p.geometry.attributes.position.array.slice(0, 30)));
    const s = { sx: 1.3, sy: 0.8, sz: 1.1 }, out = scaleParts(parts, s);
    parts.forEach((p, i) => assert.deepEqual(Array.from(p.geometry.attributes.position.array.slice(0, 30)), before[i], id + ' source untouched'));
    assert.equal(out.length, parts.length);
    const ground = Math.min(...parts.filter((p) => p.kind === 'wheel').map((p) => bboxOf(p.geometry).lo[1]));
    let wheels = 0;
    out.forEach((p, i) => {
      if (p.kind !== 'wheel') return; wheels++;
      const a = bboxOf(parts[i].geometry), b = bboxOf(p.geometry);
      for (let k = 0; k < 3; k++) assert.ok(Math.abs((b.hi[k] - b.lo[k]) - (a.hi[k] - a.lo[k])) < 1e-6, `${id} wheel size axis ${k}`);   // world scale 1: same extents
      assert.ok(Math.abs(b.lo[1] - a.lo[1]) < 1e-9, id + ' wheel height unchanged');
      assert.ok(Math.abs(p.spin.center[1] - parts[i].spin.center[1]) < 1e-9);
    });
    assert.ok(wheels >= 4, id + ' wheels');
    const bb = bboxOf(assemble(out).geometry), b0 = bboxOf(assemble(parts).geometry);
    assert.ok(Math.abs(bb.lo[1] - ground) < 1e-6 || bb.lo[1] >= ground - 1e-6, id + ' nothing below the ground');
    assert.ok(Math.abs((bb.hi[0] - bb.lo[0]) / (b0.hi[0] - b0.lo[0]) - 1.3) < 0.02, id + ' length x1,3');
  }
});

test('P06 stretch: snapshot helper only tags stretched library cars', () => {
  const snap = { mode: 'library', modelId: 'car_sedan', alphaDeg: 0 };
  assert.equal(withStretch(snap, { mode: 'library', modelId: 'car_sedan', stretch: { sx: 1, sy: 1, sz: 1 } }), snap);
  assert.deepEqual(withStretch(snap, { mode: 'library', modelId: 'car_sedan', stretch: { sx: 1.2, sy: 1, sz: 1 } }).stretch, { sx: 1.2, sy: 1, sz: 1 });
  assert.equal(withStretch(snap, { mode: 'builder', modelId: 'car_sedan', stretch: { sx: 1.2, sy: 1, sz: 1 } }), snap);
  assert.equal(withStretch(snap, { mode: 'library', modelId: 'sphere', stretch: { sx: 1.2, sy: 1, sz: 1 } }), snap);
});
