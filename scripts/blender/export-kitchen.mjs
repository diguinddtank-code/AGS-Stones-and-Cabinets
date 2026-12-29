// Writes the studio's "Buckhead" kitchen as loose pieces for assembly_render.py.
//   node scripts/blender/export-kitchen.mjs <parts.glb, not packed> <out folder>
// Every piece keeps the delay (aD) that the studio uses to set it down.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';

const [, , glb, out] = process.argv;
const tmp = path.resolve('node_modules/.cache/kitchen-export'); fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync(out, { recursive: true });
for (const f of ['builder', 'kitchen']) {
  const src = fs.readFileSync(`components/kitchen-design/three/${f}.ts`, 'utf8');
  fs.writeFileSync(`${tmp}/${f}.mjs`, ts.transpileModule(src, { compilerOptions: { module: 'esnext', target: 'es2022' } }).outputText.replace("'./builder'", "'./builder.mjs'"));
}
const { buildKitchen } = await import(pathToFileURL(`${tmp}/kitchen.mjs`));
const buf = fs.readFileSync(glb);
const gltf = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), '');
const parts = new Map(); gltf.scene.updateMatrixWorld(true);
for (const node of gltf.scene.children) {
  const list = [];
  node.traverse((o) => { if (o.isMesh) { const geo = o.geometry.clone(); for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k); geo.applyMatrix4(o.matrixWorld); list.push({ mat: o.material.name, geo }); } });
  parts.set(node.name, list);
}
const cfg = { layout: 'l', hasIsland: true, waterfall: true, stone: 'calacatta-gold', finish: 'polished', edge: 'eased', thickness: 3, splash: 'slab', door: 'shaker', perimeter: 'warm-white', island: 'navy', pull: 'bar', hardware: 'brass', hood: 'plaster' };
const { meshes, meta } = buildKitchen(cfg, parts);
const pieces = [];
for (const { mat, geo } of meshes) {
  const D = geo.getAttribute('aD'), I = geo.getIndex(), by = new Map();
  for (let i = 0; i < I.count; i += 3) { const d = D.getX(I.getX(i)).toFixed(3); if (!by.has(d)) by.set(d, []); by.get(d).push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); }
  for (const [d, tri] of by) {
    const map = new Map(), idx = tri.map((v) => { if (!map.has(v)) map.set(v, map.size); return map.get(v); });
    const pick = (a, n) => { const s = geo.getAttribute(a), r = []; for (const v of map.keys()) for (let k = 0; k < n; k++) r.push(+s.array[v * n + k].toFixed(5)); return r; };
    pieces.push({ mat, d: +d, pos: pick('position', 3), nor: pick('normal', 3), uv: pick('uv', 2), idx });
  }
}
fs.writeFileSync(`${out}/pieces.json`, JSON.stringify({ meta, pieces }));
const g = {}; for (const p of pieces) { const b = new THREE.Box3().setFromArray(p.pos), e = (g[p.d] ??= { m: [], b: new THREE.Box3() }); e.m.push(p.mat); e.b.union(b); }
for (const k of Object.keys(g).sort((a, b) => a - b)) console.log(k, [...g[k].b.min, ...g[k].b.max].map((v) => v.toFixed(2)).join(' '), g[k].m.join(','));
