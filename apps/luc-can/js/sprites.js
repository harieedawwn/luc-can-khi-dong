// Nạp sprite Gouache (assets/sprites) + rig-anchors.json. Chưa nạp xong ⇒ SP.ok = false và renderer dùng nét vẽ bằng code.
const BASE = new URL('../../assets/sprites/', document.baseURI).href;
const FILES = ['crate', 'canopy-pack', 'canopy-open', 'steel-ball', 'glass-ball', 'paper-ball', 'paper-flutter-1', 'paper-flutter-2', 'paper-flutter-3',
  'cloud-1', 'cloud-2', 'cloud-3', 'cloud-4'];
export const SP = { ok: false, img: {}, sky: null, skyKey: '', anchors: null, ready: null };
const load = f => new Promise(res => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => res(null); i.src = BASE + f; });
/** Chọn bản nền theo tier: low → 512 px, còn lại → HD 1024×4096. Gọi lại khi tier đổi. */
export function loadSky(tier) {
  const f = tier === 'low' ? 'sky-vertical-1x4-512.webp' : 'sky-vertical-1x4.webp';
  if (SP.skyKey === f) return; SP.skyKey = f;
  load(f).then(i => { if (i && SP.skyKey === f) { SP.sky = i; if (SP.onload) SP.onload(); } });
}
SP.ready = (async () => {
  const [a, ...imgs] = await Promise.all([fetch(BASE + 'rig-anchors.json').then(r => r.json()).catch(() => null), ...FILES.map(f => load(f + '.webp'))]);
  SP.anchors = a; FILES.forEach((f, i) => { SP.img[f] = imgs[i]; });
  SP.ok = !!a && FILES.every(f => SP.img[f]);
  if (SP.onload) SP.onload();
})();
