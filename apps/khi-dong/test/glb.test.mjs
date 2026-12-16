// test/glb.test.mjs (P05): every GLB in assets/models-3d loads in Node through GLTFLoader + the vendored Draco JS decoder,
// carries the registry's movingParts, fits onto its procedural model and maps every vertex to a procedural sample.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLB_IDS, prepare } from '../src/render/glb.js';
import { assemble } from '../src/geom/assemble.js';
import { LIBRARY } from '../src/geom/library.js';

const here = path.dirname(new URL(import.meta.url).pathname);
const repo = path.resolve(here, '../../..');
const registry = JSON.parse(fs.readFileSync(path.join(repo, 'docs/source-docs/models-registry.json'), 'utf8'));
const require = createRequire(import.meta.url);

// Minimal Node stand-in for DRACOLoader (no Worker): same decodeDracoFile contract GLTFLoader calls.
async function nodeDraco() {
  // the emscripten decoder is a classic script that defines a global; run it in a function scope and take that global
  const src = fs.readFileSync(path.join(here, '../node_modules/three/examples/jsm/libs/draco/gltf/draco_decoder.js'), 'utf8');
  const DracoDecoderModule = new Function('module', 'exports', 'require', '__dirname', '__filename', src + '\nreturn DracoDecoderModule;')(undefined, undefined, require, here, 'draco_decoder.js');
  const draco = await new Promise((res) => DracoDecoderModule({ onModuleLoaded: (d) => res({ d }) })).then((o) => o.d);
  function decode(buf, attrIds, attrTypes) {
    const decoder = new draco.Decoder(), mesh = new draco.Mesh(), db = new draco.DecoderBuffer();
    const arr = new Int8Array(buf); db.Init(arr, arr.byteLength);
    const st = decoder.DecodeBufferToMesh(db, mesh);
    if (!st.ok() || mesh.ptr === 0) throw new Error('draco: ' + st.error_msg());
    const geo = new THREE.BufferGeometry(), np = mesh.num_points();
    for (const name in attrIds) {
      const att = decoder.GetAttributeByUniqueId(mesh, attrIds[name]), nc = att.num_components(), n = np * nc;
      const T = attrTypes[name] === 'Float32Array' || !attrTypes[name] ? Float32Array : globalThis[attrTypes[name]];
      const kind = { Float32Array: draco.DT_FLOAT32, Int8Array: draco.DT_INT8, Int16Array: draco.DT_INT16, Int32Array: draco.DT_INT32, Uint8Array: draco.DT_UINT8, Uint16Array: draco.DT_UINT16, Uint32Array: draco.DT_UINT32 }[T.name];
      const bytes = n * T.BYTES_PER_ELEMENT, ptr = draco._malloc(bytes);
      decoder.GetAttributeDataArrayForAllPoints(mesh, att, kind, bytes, ptr);
      const out = new T(draco.HEAPF32.buffer, ptr, n).slice(); draco._free(ptr);
      geo.setAttribute(name, new THREE.BufferAttribute(out, nc));
    }
    const nf = mesh.num_faces(), ib = nf * 12, ip = draco._malloc(ib);
    decoder.GetTrianglesUInt32Array(mesh, ib, ip);
    geo.setIndex(new THREE.BufferAttribute(new Uint32Array(draco.HEAPF32.buffer, ip, nf * 3).slice(), 1)); draco._free(ip);
    draco.destroy(mesh); draco.destroy(decoder); draco.destroy(db);
    return geo;
  }
  return {
    preload() { return this; },
    decodeDracoFile(buf, cb, attrIds, attrTypes, _cs, onError) { try { cb(decode(buf, attrIds, attrTypes)); } catch (e) { (onError || console.error)(e); } },
  };
}

test('P05 GLB: 19 files load with Draco, moving parts present, fitted and mapped', async () => {
  const loader = new GLTFLoader(); loader.setDRACOLoader(await nodeDraco());
  assert.equal(registry.models.length, 19);
  assert.deepEqual([...GLB_IDS].sort(), registry.models.map((m) => m.id).sort());
  for (const m of registry.models) {
    const buf = fs.readFileSync(path.join(repo, m.glbPath));
    const t0 = performance.now();
    const gltf = await loader.parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
    const names = new Set(); let verts = 0;
    gltf.scene.traverse((o) => { names.add(o.name); if (o.isMesh) { verts += o.geometry.attributes.position.count; assert.ok(o.geometry.index, m.id + ' indexed'); } });
    assert.ok(names.has('Body_Shell'), m.id + ' Body_Shell');
    for (const p of m.movingParts) assert.ok(names.has(p), `${m.id}: ${p}`);
    assert.ok(verts > 50, m.id + ' has geometry');
    const item = LIBRARY.find((e) => e.id === m.id); assert.ok(item, m.id + ' in LIBRARY');
    const model = assemble(item.build());
    const v = prepare(gltf.scene, model, []);
    const n = model.geometry.attributes.position.count;
    for (const { map } of v.meshes) for (let i = 0; i < map.length; i++) assert.ok(map[i] >= 0 && map[i] < n, m.id + ' map index');
    assert.equal(v.movers.length, m.movingParts.length, m.id + ' movers');
    const L = Math.max(...[0, 1, 2].map((k) => { const p = model.geometry.attributes.position; let a = Infinity, b = -Infinity; for (let i = 0; i < p.count; i++) { const x = p.getComponent(i, k); if (x < a) a = x; if (x > b) b = x; } return b - a; }));
    console.log(`# ${m.id}: s=${v.fit.s.map((x) => x.toFixed(3)).join(',')} gap=${(100 * v.gap / L).toFixed(1)}%L chamfer=${(100 * v.fit.err).toFixed(1)}%L ${(performance.now() - t0).toFixed(0)} ms`);
    assert.ok(v.gap / L < 0.08, m.id + ' mean GLB->procedural gap < 8% of size');
  }
});
