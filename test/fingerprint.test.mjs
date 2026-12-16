// Physics fingerprints: guard the frozen cores (docs/CLAUDE.md). Values were recorded from the original, untouched code.
// Update fingerprint.json ONLY if a physics change was explicitly approved:  UPDATE_FP=1 node --test test/fingerprint.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';

const FP_FILE = new URL('./fingerprint.json', import.meta.url);
const r6 = x => Math.round(x * 1e6) / 1e6;
const stored = fs.existsSync(FP_FILE) ? JSON.parse(fs.readFileSync(FP_FILE, 'utf8')) : null;
const computed = { luccan: {}, khidong: {} };

/* ---------- luc-can: headless physics ---------- */
register('./lc-hooks.mjs', import.meta.url);
const { S } = await import('./lc-stub-main.mjs');
const { build, step } = await import('../apps/luc-can/js/physics.js');
const { DEFAULTS } = await import('../apps/luc-can/js/config.js');

function runScenario(over) {
  Object.assign(S, DEFAULTS, over);
  build();
  const v5 = [];
  let guard = 0;
  while (guard++ < 120 * 600) {
    const t = S.t;
    const done = step();
    if (t <= 5 && S.t > 5) S.lanes.forEach((l, i) => { v5[i] = l.landed && l.tLand <= 5 ? null : r6(l.v); });
    if (done) break;
  }
  return S.lanes.map((l, i) => ({ tLand: r6(l.tLand), vLand: r6(l.vLand), v5: v5[i] ?? null }));
}
const SCEN = {
  'm1-single-h1000': { mode: 1, sub: 'single', h1: 1000 },
  'm1-split-h1000': { mode: 1, sub: 'split', h1: 1000 },
  'm2-ball-flat-h20': { mode: 2, A: 'ball', B: 'flat', h2: 20, env: 'air' },
  'm2-steel-glass-h20': { mode: 2, A: 'steel', B: 'glass', h2: 20, env: 'air' },
  'm2-ball-flat-vac': { mode: 2, A: 'ball', B: 'flat', h2: 20, env: 'vac' },
  'm2-steel-glass-vac': { mode: 2, A: 'steel', B: 'glass', h2: 20, env: 'vac' },
};
for (const [k, o] of Object.entries(SCEN)) computed.luccan[k] = runScenario(o);

/* ---------- khi-dong: aero coefficients for every LIBRARY model ---------- */
const { LIBRARY } = await import('../apps/khi-dong/src/geom/library.js');
const { assemble } = await import('../apps/khi-dong/src/geom/assemble.js');
const { air } = await import('../apps/khi-dong/src/physics/atmo.js');
const { evaluate } = await import('../apps/khi-dong/src/physics/aero.js');
const { AERO } = await import('../apps/khi-dong/src/physics/aerodata.js');
const STD = air({ mode: 'altitude', h: 0 });
for (const e of LIBRARY) {
  const model = assemble(e.build());
  computed.khidong[e.id] = {};
  for (const a of [0, 10]) {
    const r = evaluate({ aeroDef: AERO[e.id], info: model.info, air: STD, U: 20, alphaDeg: a });
    computed.khidong[e.id]['a' + a] = { CD: r6(r.CD), CL: r6(r.CL), FD: r6(r.FD) };
  }
}

if (process.env.UPDATE_FP || !stored) {
  fs.writeFileSync(FP_FILE, JSON.stringify(computed, null, 1) + '\n');
  console.log('fingerprint.json written');
}
const ref = JSON.parse(fs.readFileSync(FP_FILE, 'utf8'));

test('luc-can physics fingerprint (6 scenarios)', () => {
  assert.deepEqual(computed.luccan, ref.luccan);
});
test('khi-dong aero fingerprint (every LIBRARY model, U=20, α=0/10)', () => {
  assert.equal(Object.keys(computed.khidong).length, LIBRARY.length);
  assert.deepEqual(computed.khidong, ref.khidong);
});
