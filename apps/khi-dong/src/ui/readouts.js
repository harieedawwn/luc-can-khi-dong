// readouts.js — thẻ «Số liệu»: 4 số đo (F cản, F nâng nổi bật; C_D, C_L nhỏ). Giá trị làm mượt (tau 0,25 s).
// Số đo nâng cao (Re, Strouhal, độ nhớt, áp suất hãm…) vẫn được vật lí tính nhưng không còn hiện ra (notes vòng 2, quyết định 4).
import { SMOOTH_TAU, makeSmoother } from '../config.js';
import { el, fmtNum } from './shell.js';

const num = v => (typeof v === 'number' && isFinite(v) ? v : NaN);

export function init(ctx) {
  const { state } = ctx;
  const root = document.getElementById('readouts');
  const S = { FD: makeSmoother(SMOOTH_TAU), FL: makeSmoother(SMOOTH_TAU), CD: makeSmoother(SMOOTH_TAU), CL: makeSmoother(SMOOTH_TAU) };
  let cur = {}, lastT = 0, sinceDraw = 1;
  const nodes = {};

  function tile(key, cls, label, unit) {
    const v = el('span'), u = unit ? el('span', { class: 'kit-readout__unit' }) : null;
    nodes[key] = { v, u, unit };
    const lab = el('div', { class: 'kit-readout__label' });
    lab.innerHTML = label;
    return el('div', { class: 'kit-readout ' + cls, 'data-k': key }, [lab, el('div', { class: 'kit-readout__value' }, [v, u])]);
  }
  if (root) {
    root.classList.add('kit-readouts');
    root.append(
      tile('FD', 'kit-readout--hero kit-readout--drag', 'Lực cản F<sub>c</sub>', 'N'),
      tile('FL', 'kit-readout--hero kit-readout--lift', 'Lực nâng F<sub>n</sub>', 'N'),
      tile('CD', '', 'Hệ số cản C<sub>D</sub>'),
      tile('CL', '', 'Hệ số nâng C<sub>L</sub>')
    );
  }
  const decimals = (v, big) => (big && Math.abs(v) >= 100 ? 0 : big ? 1 : 2);
  const hudT = document.getElementById('kdHudT');
  function paint() {
    if (hudT) hudT.textContent = 'F cản ' + (isFinite(cur.FD) ? fmtNum(cur.FD, decimals(cur.FD, true)) : '—') + ' N · F nâng ' + (isFinite(cur.FL) ? fmtNum(cur.FL, decimals(cur.FL, true)) : '—') + ' N';
    for (const k of ['FD', 'FL', 'CD', 'CL']) {
      const n = nodes[k]; if (!n) continue;
      const v = cur[k], big = k === 'FD' || k === 'FL';
      n.v.textContent = isFinite(v) ? fmtNum(Math.abs(v) < 0.005 && !big ? 0 : v, decimals(v, big)) : '—';
      if (n.u) n.u.textContent = isFinite(v) ? ' ' + n.unit : '';
    }
  }
  function feed(r) {
    if (!r) return;
    const now = performance.now(), dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0; lastT = now;
    const a = r.aero || {};
    const t = { FD: num(a.FD), FL: Math.abs(num(a.FL)) < 1e-6 ? 0 : num(a.FL), CD: num(a.CD), CL: num(a.CL) };
    for (const k in t) cur[k] = S[k].update(t[k], dt);
    sinceDraw += dt;
    if (sinceDraw >= 1 / 12 || dt === 0) { sinceDraw = 0; paint(); }
  }
  const off = state.on('results', feed);
  return { feed, paint, values: () => ({ ...cur }), reset() { for (const k in S) S[k].reset(); cur = {}; }, destroy() { off(); } };
}
