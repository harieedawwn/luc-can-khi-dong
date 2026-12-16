// tools/release.mjs — build everything into _site/ for GitHub Pages (run by CI and locally: `npm run build`).
// P0 version: builds khi-dong with its own build.mjs, copies luc-can as-is, shell + assets, writes version.json.
// P1 extends it: esbuild bundle for luc-can, ?v= stamping of iframe/asset URLs, window.__BUILD in the shell.
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const out = path.join(root, '_site');
const cp = (from, to) => fs.cpSync(path.join(root, from), path.join(out, to), { recursive: true });

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

execSync('node build.mjs', { cwd: path.join(root, 'apps/khi-dong'), stdio: 'inherit' });
cp('apps/khi-dong/dist', 'apps/khi-dong');
for (const f of ['index.html', 'css', 'js']) cp(path.join('apps/luc-can', f), path.join('apps/luc-can', f));
cp('index.html', 'index.html');
cp('shell', 'shell');
cp('assets', 'assets');

let sha = process.env.GITHUB_SHA || '';
if (!sha) { try { sha = execSync('git rev-parse HEAD', { cwd: root }).toString().trim(); } catch (e) { sha = 'local'; } }
const v = sha.slice(0, 8) + '-' + Date.now().toString(36);
fs.writeFileSync(path.join(out, 'version.json'), JSON.stringify({ v, builtAt: new Date().toISOString() }) + '\n');
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('_site/ xong, version', v);
