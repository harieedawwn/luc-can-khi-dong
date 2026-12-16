// flowcolor.js — fixed diverging speed map for the smoke (docs/spec/notes.md round 2, decision 6).
// s = |u| / U∞:  s <= 0.5 slow blue, s = 1 neutral, s >= 1.5 fast orange. Hex values must match --flow-* in shell/ui-kit.css.
// Interpolation is done on the sRGB values (so it matches the CSS legend gradient); the GLSL snippet converts to linear at the end.
export const FLOW_SLOW = '#2B6CB0', FLOW_MID = '#E8EEF5', FLOW_FAST = '#E4572E';
export const S_LO = 0.5, S_HI = 1.5, S_MAX = 2;          // map end points; the speed texture encodes 0..S_MAX in 0..255
const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
export const RGB = { slow: hex(FLOW_SLOW), mid: hex(FLOW_MID), fast: hex(FLOW_FAST) };

// JS map -> out = [r, g, b] in sRGB 0..1
export function speedColor(s, out = [0, 0, 0]) {
  const t = s <= S_LO ? 0 : s >= S_HI ? 1 : (s - S_LO) / (S_HI - S_LO);
  const a = t < 0.5 ? RGB.slow : RGB.mid, b = t < 0.5 ? RGB.mid : RGB.fast, k = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  out[0] = a[0] + (b[0] - a[0]) * k; out[1] = a[1] + (b[1] - a[1]) * k; out[2] = a[2] + (b[2] - a[2]) * k;
  return out;
}

const f3 = (c) => `vec3(${c.map((v) => v.toFixed(5)).join(', ')})`;
// GLSL: flowColor(s) -> LINEAR rgb (the shader output goes through colorspace_fragment). s is the real |u|/U (not the encoded texel).
export const GLSL = /* glsl */`
const vec3 FC_SLOW = ${f3(RGB.slow)}, FC_MID = ${f3(RGB.mid)}, FC_FAST = ${f3(RGB.fast)};
vec3 flowColor(float s){
  float t = clamp((s - ${S_LO.toFixed(2)}) / ${(S_HI - S_LO).toFixed(2)}, 0.0, 1.0);
  vec3 c = t < 0.5 ? mix(FC_SLOW, FC_MID, t * 2.0) : mix(FC_MID, FC_FAST, t * 2.0 - 1.0);
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}`;

// texel (0..255) <-> s
export const encode = (s) => Math.max(0, Math.min(255, Math.round(s / S_MAX * 255)));
export const decode = (b) => b / 255 * S_MAX;
