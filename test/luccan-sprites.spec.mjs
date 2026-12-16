// P03: P = … N chỉ xuất hiện 1 lần cho mỗi vật trên khung (#cv); không lỗi console. Chạy: node test/luccan-sprites.spec.mjs (cần http server ở :8080 gốc repo)
import { createRequire } from 'module'; const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
const b = await chromium.launch(), errs = []; let bad = 0;
for (const [w, h] of [[1366, 768], [667, 375]]) {
  const pg = await b.newPage({ viewport: { width: w, height: h } });
  pg.on('console', m => m.type() === 'error' && errs.push(m.text())); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { window.__ft = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { if (this.canvas.id === 'cv') window.__ft.push(String(t)); return f.call(this, t, ...a); }; });
  await pg.goto('http://localhost:8080/apps/luc-can/index.html'); await pg.waitForTimeout(1200);
  for (const [mode, sub] of [[1, 'single'], [1, 'split'], [2, 'split']]) for (const env of ['air', 'vac']) {
    const n = await pg.evaluate(async ([mode, sub, env]) => {
      const m = await import('/apps/luc-can/js/main.js'), p = await import('/apps/luc-can/js/physics.js'), S = m.S;
      S.mode = mode; S.sub = sub; S.env = env; p.build(); S.started = true; S.running = false;
      while (S.t < 1.2) p.step(); for (const L of S.lanes) p.forces(L, S.t);
      await new Promise(r => setTimeout(r, 200)); window.__ft.length = 0; S.dirty = true; await new Promise(r => setTimeout(r, 400));
      const lanes = S.lanes.length, one = window.__ft.slice(0, window.__ft.length); const per = one.filter(t => /^P = /.test(t)).length;
      return { lanes, per, frames: 1 };
    }, [mode, sub, env]);
    console.log(w, mode, sub, env, JSON.stringify(n)); if (n.per !== n.lanes) bad++;
  }
  await pg.close();
}
console.log('errors:', JSON.stringify(errs)); await b.close(); if (bad || errs.length) process.exit(1);
