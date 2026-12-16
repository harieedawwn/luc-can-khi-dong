// flowlegend.js — speed colour legend for the smoke (docs/spec/notes.md round 2, decision 6). Uses kit classes from shell/ui-kit.css.
// mount(stageEl) once; setVisible(on) when the «Màu tốc độ» chip or the smoke toggle changes. Colours must match render/smoke.js.
let box = null;
export function mount(stageEl) {
  if (box || !stageEl) return box;
  box = document.createElement('div');
  box.className = 'kit-overlay kit-overlay--bl';
  box.innerHTML = '<div class="kit-legend" role="img" aria-label="Thang màu tốc độ dòng khí: xanh chậm, trắng bằng gió tới, cam nhanh">'
    + '<span class="kit-legend__title">Tốc độ dòng khí so với gió tới</span><span>Chậm</span><div class="kit-legend__bar"></div><span>Nhanh</span></div>';
  stageEl.appendChild(box);
  return box;
}
export function setVisible(on) { if (box) box.hidden = !on; }
