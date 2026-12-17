// tools/release.mjs — build everything into _site/ for GitHub Pages (run by CI and locally: `npm run build`).
// Builds khi-dong with its own build.mjs, bundles luc-can with esbuild (apps/luc-can/js/main.js → app.js, so a cached old module
// can never mix with a new one), copies shell + assets, stamps ?v=<build> on every entry URL, injects window.__BUILD, writes version.json.
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { createRequire } from 'module';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const out = path.join(root, '_site');
const cp = (from, to) => fs.cpSync(path.join(root, from), path.join(out, to), { recursive: true });

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

execSync('node build.mjs', { cwd: path.join(root, 'apps/khi-dong'), stdio: 'inherit' });
cp('apps/khi-dong/dist', 'apps/khi-dong');
cp('apps/luc-can/css', 'apps/luc-can/css');
cp('apps/luc-can/index.html', 'apps/luc-can/index.html');
cp('index.html', 'index.html');
cp('shell', 'shell');
cp('assets/svg_ui/sprite.svg', 'assets/svg_ui/sprite.svg');
cp('assets/svg_models/sprite.svg', 'assets/svg_models/sprite.svg');

// luc-can: one bundle (esbuild comes from apps/khi-dong's devDependencies)
const { build } = createRequire(path.join(root, 'apps/khi-dong/package.json'))('esbuild');
await build({ entryPoints: [path.join(root, 'apps/luc-can/js/main.js')], bundle: true, format: 'iife', minify: true, target: ['es2017', 'chrome64', 'safari12'],
  outfile: path.join(out, 'apps/luc-can/app.js'), legalComments: 'none', logLevel: 'warning' });

let sha = process.env.GITHUB_SHA || '';
if (!sha) { try { sha = execSync('git rev-parse HEAD', { cwd: root }).toString().trim(); } catch (e) { sha = 'local'; } }
const v = sha.slice(0, 8) + '-' + Date.now().toString(36);

// stamp ?v= on entry URLs and inject window.__BUILD (the shell appends ?embed=1&v= to the iframe URLs itself)
const edit = (file, pairs) => {
  const f = path.join(out, file); let t = fs.readFileSync(f, 'utf8');
  for (const [from, to] of pairs) { if (!t.includes(from)) throw new Error(`release: "${from}" not found in ${file}`); t = t.split(from).join(to); }
  fs.writeFileSync(f, t);
};
edit('index.html', [['window.__BUILD = "dev"', `window.__BUILD = ${JSON.stringify(v)}`], ['shell/fonts/fonts.css"', `shell/fonts/fonts.css?v=${v}"`],
  ['shell/ui-kit.css"', `shell/ui-kit.css?v=${v}"`], ['shell/shell.css"', `shell/shell.css?v=${v}"`], ['shell/shell.js"', `shell/shell.js?v=${v}"`], ['shell/compat.js"', `shell/compat.js?v=${v}"`]]);
edit('apps/luc-can/index.html', [['<script type="module" src="./js/main.js"></script>', `<script src="./app.js?v=${v}" defer></script>`],
  ['./css/styles.css"', `./css/styles.css?v=${v}"`], ['../../shell/fonts/fonts.css"', `../../shell/fonts/fonts.css?v=${v}"`], ['../../shell/ui-kit.css"', `../../shell/ui-kit.css?v=${v}"`], ['../../shell/compat.js"', `../../shell/compat.js?v=${v}"`]]);
{ // khi-dong: CSS is inlined by its build.mjs, which already stamps app.js?v=<time>; re-stamp with the release version
  const f = path.join(out, 'apps/khi-dong/index.html'); let t = fs.readFileSync(f, 'utf8');
  const re = /<script src="app\.js\?v=[^"]*" defer><\/script>/;
  if (!re.test(t)) throw new Error('release: app.js script tag not found in khi-dong index.html');
  fs.writeFileSync(f, t.replace(re, () => `<script src="app.js?v=${v}" defer></script>`));
}

fs.writeFileSync(path.join(out, 'version.json'), JSON.stringify({ v, builtAt: new Date().toISOString() }) + '\n');
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('_site/ xong, version', v);
