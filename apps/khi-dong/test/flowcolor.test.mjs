// test/flowcolor.test.mjs — fixed speed colour map: end points, neutral mid, clamping, encode round trip, GLSL mirrors the constants.
import test from 'node:test';
import assert from 'node:assert/strict';
import { speedColor, RGB, GLSL, encode, decode, FLOW_SLOW, FLOW_MID, FLOW_FAST } from '../src/render/flowcolor.js';
import { readFileSync } from 'node:fs';

const near = (a, b, e = 1e-9) => a.every((v, i) => Math.abs(v - b[i]) < e);

test('map end points: s <= 0.5 slow, s = 1 mid, s >= 1.5 fast; clamped beyond', () => {
  assert.ok(near(speedColor(0.5), RGB.slow)); assert.ok(near(speedColor(0), RGB.slow)); assert.ok(near(speedColor(-3), RGB.slow));
  assert.ok(near(speedColor(1), RGB.mid));
  assert.ok(near(speedColor(1.5), RGB.fast)); assert.ok(near(speedColor(2), RGB.fast)); assert.ok(near(speedColor(9), RGB.fast));
});
test('slow half brightens in red, fast half darkens in blue; halfway points lie between the stops', () => {
  let pr = -1, pb = 2;
  for (let s = 0.5; s <= 1.0001; s += 0.05) { const c = speedColor(s); assert.ok(c[0] >= pr - 1e-9); pr = c[0]; }
  for (let s = 1; s <= 1.5001; s += 0.05) { const c = speedColor(s); assert.ok(c[2] <= pb + 1e-9); pb = c[2]; }
  const h = speedColor(0.75);
  for (let k = 0; k < 3; k++) assert.ok(h[k] >= Math.min(RGB.slow[k], RGB.mid[k]) - 1e-9 && h[k] <= Math.max(RGB.slow[k], RGB.mid[k]) + 1e-9);
});
test('hex stops match the legend tokens in shell/ui-kit.css', () => {
  const css = readFileSync(new URL('../../../shell/ui-kit.css', import.meta.url), 'utf8').toLowerCase();
  for (const h of [FLOW_SLOW, FLOW_MID, FLOW_FAST]) assert.ok(css.includes(h.toLowerCase()), h);
});
test('encode / decode round trip: s = 1 is the mid texel, error < 1/255 of the range', () => {
  assert.ok(Math.abs(decode(encode(1)) - 1) < 0.01);
  for (const s of [0, 0.3, 0.9, 1.4, 2]) assert.ok(Math.abs(decode(encode(s)) - s) < 2 / 255 + 1e-9);
  assert.equal(encode(-1), 0); assert.equal(encode(5), 255);
});
test('GLSL snippet defines flowColor with the same stops', () => {
  assert.match(GLSL, /vec3 flowColor\(float s\)/);
  assert.ok(GLSL.includes(RGB.slow[0].toFixed(5)) && GLSL.includes(RGB.fast[2].toFixed(5)));
});
