import * as THREE from 'three';
import { finishById, hardwareById, stoneById, stoneTexture, type KitchenConfig } from '@/lib/kitchenDesign/catalog';

// Materials for the studio. All of them share a few additions to the three.js
// shaders: pieces set themselves down in order (aD / uT), and reflections are
// corrected for the size of the room so a window lands where it should.

type Std = THREE.MeshStandardMaterial;
const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
const phys = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p);

export const shared = {
  uT: { value: 99 },
  uBox0: { value: new THREE.Vector3(-2.5, 0, 0) },
  uBox1: { value: new THREE.Vector3(2.5, 2.9, 6) },
  uProbe: { value: new THREE.Vector3(0, 1.5, 3) },
};

const SETTLE = /* glsl */`
  float aK = clamp((uT - aD) / 0.6, 0.0, 1.0);
  transformed.y += pow(1.0 - aK, 3.0) * 0.14;`;

const boxed = THREE.ShaderChunk.envmap_physical_pars_fragment.replace(
  /(vec3 getIBLRadiance[\s\S]*?reflectVec = inverseTransformDirection\( reflectVec, viewMatrix \);)/,
  `$1
      { vec3 a = (uBox1 - vWP) / reflectVec, c = (uBox0 - vWP) / reflectVec; vec3 m = max(a, c);
        float l = max(min(min(m.x, m.y), m.z), 0.0);
        reflectVec = normalize(mix(reflectVec, normalize(vWP + reflectVec * l - uProbe), 1.0 - smoothstep(0.35, 0.8, roughness))); }`,
);

function patch<T extends THREE.Material>(m: T, extra?: (s: THREE.WebGLProgramParametersWithUniforms) => void, key = ''): T {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aD; uniform float uT; varying vec3 vWP;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>${SETTLE}\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n if (aK <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform vec3 uBox0, uBox1, uProbe;')
      .replace('#include <envmap_physical_pars_fragment>', boxed);
    extra?.(s);
  };
  m.customProgramCacheKey = () => `ags${key}`;
  return m;
}

export const depthMaterial = () => {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = shared.uT;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aD; uniform float uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>${SETTLE}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n if (aK <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);');
  };
  return m;
};

// ------------------------------------------------------------- textures ----
const cache = new Map<string, Promise<THREE.Texture>>();
export function loadTexture(url: string, wrap: THREE.Wrapping, m = 1, srgb = true) {
  let p = cache.get(url);
  if (!p) {
    p = new THREE.TextureLoader().loadAsync(url).then((t) => {
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.wrapS = t.wrapT = wrap; t.repeat.setScalar(1 / m); t.anisotropy = 12;
      return t;
    });
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}

// 3 x 6 in. glazed tile, 8 x 8 to a repeat (1.216 x .608 m), each one set a hair off true.
function tileTextures() {
  const S = 1024, H = 512, tw = S / 8, th = H / 8, g = 2;
  const mk = () => { const c = document.createElement('canvas'); c.width = S; c.height = H; return c; };
  const a = mk(), n = mk(), ca = a.getContext('2d')!, cn = n.getContext('2d')!;
  ca.fillStyle = '#c9c4ba'; ca.fillRect(0, 0, S, H);
  cn.fillStyle = 'rgb(128,128,255)'; cn.fillRect(0, 0, S, H);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const v = 236 + r() * 12, nx = 128 + (r() - 0.5) * 9, ny = 128 + (r() - 0.5) * 9;
    for (const q of [0, S]) {
      const px = x * tw + (y % 2) * (tw / 2) - (q && x === 7 && y % 2 ? S : 0), py = y * th;
      if (q && !(x === 7 && y % 2)) continue;
      ca.fillStyle = `rgb(${v},${v - 1},${v - 6})`; ca.fillRect(px + g, py + g, tw - 2 * g, th - 2 * g);
      cn.fillStyle = `rgb(${nx},${ny},252)`; cn.fillRect(px + g, py + g, tw - 2 * g, th - 2 * g);
      cn.fillStyle = 'rgb(70,128,215)'; cn.fillRect(px + g, py + g, 3, th - 2 * g);
      cn.fillStyle = 'rgb(186,128,215)'; cn.fillRect(px + tw - g - 3, py + g, 3, th - 2 * g);
      cn.fillStyle = 'rgb(128,186,215)'; cn.fillRect(px + g, py + g, tw - 2 * g, 3);
      cn.fillStyle = 'rgb(128,70,215)'; cn.fillRect(px + g, py + th - g - 3, tw - 2 * g, 3);
    }
  }
  return [a, n].map((c, i) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (!i) t.colorSpace = THREE.SRGBColorSpace; return t; });
}

// ------------------------------------------------------------ materials ----
export type Look = ReturnType<typeof createLook>;

export function createLook(invalidate: () => void) {
  const [tileMap, tileNormal] = tileTextures();
  const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true; blank.colorSpace = THREE.SRGBColorSpace;
  const wipe = { uNext: { value: blank as THREE.Texture }, uW: { value: 0 } };

  const stone = patch(phys({ color: '#fff', map: blank, roughness: 0.08, clearcoat: 0.4, clearcoatRoughness: 0.05 }), (s) => {
    Object.assign(s.uniforms, wipe);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uNext; uniform float uW;')
      // the new stone runs in from the left, its edge pulled along the veins
      .replace('#include <map_fragment>', `
        vec4 sA = texture2D(map, vMapUv);
        if (uW > 0.0) { vec4 sB = texture2D(uNext, vMapUv);
          float f = (vWP.x - uBox0.x) / (uBox1.x - uBox0.x) + vWP.z * 0.03 + (dot(sB.rgb, vec3(0.33)) - 0.5) * 0.12;
          sA = mix(sA, sB, 1.0 - smoothstep(uW * 1.4 - 0.18, uW * 1.4 - 0.1, f)); }
        diffuseColor *= sA;`);
  }, 'stone');

  const m: Record<string, THREE.Material> = {
    stone,
    cab: patch(phys({ clearcoatRoughness: 0.45 }), undefined, 'c'),
    isl: patch(phys({ clearcoatRoughness: 0.45 }), undefined, 'c'),
    shelfwood: std({ color: '#fff', roughness: 0.5 }),
    hardware: std({ metalness: 1 }),
    steel: std({ color: '#c9cccf', metalness: 1, roughness: 0.3 }),
    hoodface: std({ color: '#c9cccf', metalness: 1, roughness: 0.36 }),
    black: std({ color: '#141415', metalness: 0.4, roughness: 0.42 }),
    iron: std({ color: '#161616', metalness: 0.2, roughness: 0.72 }),
    darkglass: std({ color: '#08090a', roughness: 0.05 }),
    glass: std({ color: '#e6eeee', roughness: 0.03, transparent: true, opacity: 0.13, depthWrite: false }),
    plaster: std({ color: '#e9e6e0', roughness: 0.93 }),
    wall: std({ color: '#e4e2dc', roughness: 0.95 }),
    sunwall: std({ color: '#e4e2dc', roughness: 0.95 }),
    trimwall: std({ color: '#eeece7', roughness: 0.55 }),
    trim: std({ color: '#eeece7', roughness: 0.5 }),
    ceiling: std({ color: '#f5f3ee', roughness: 0.96 }),
    floor: std({ color: '#fff', roughness: 0.55 }),
    tile: std({ color: '#fff', map: tileMap, normalMap: tileNormal, roughness: 0.13 }),
    shadow: std({ color: '#0c0b0a', roughness: 1 }),
    ceramic: std({ color: '#f4f2ec', roughness: 0.14 }),
    ceramic2: std({ color: '#d9cfbf', roughness: 0.6 }),
    white: std({ color: '#f4f2ec', roughness: 0.5 }),
    opal: std({ color: '#fbf6ee', emissive: '#ffe6c8', roughness: 0.25 }),
    glow: std({ color: '#fff3df', emissive: '#ffe3c0' }),
    led: std({ color: '#fff3df', emissive: '#ffe3c0' }),
    can: std({ color: '#fff', emissive: '#fff0dc' }),
    fabric: std({ color: '#d3ccc1', roughness: 1 }),
    stoolwood: std({ color: '#8a6646', roughness: 0.5 }),
    fruit: std({ color: '#d9b23a', roughness: 0.5 }),
    boardwood: std({ color: '#a97c50', roughness: 0.6 }),
    boardwood2: std({ color: '#6d4a30', roughness: 0.6 }),
    book1: std({ color: '#c9b79c', roughness: 0.9 }),
    book2: std({ color: '#2f3b33', roughness: 0.9 }),
    book3: std({ color: '#8c6b4f', roughness: 0.9 }),
    paper: std({ color: '#efeade', roughness: 1 }),
    stem: std({ color: '#5b5138', roughness: 0.9 }),
    leaf: std({ color: '#5a7048', roughness: 0.75, side: THREE.DoubleSide }),
    view: new THREE.MeshBasicMaterial({ color: '#fff' }),
  };
  for (const k in m) if (!['stone', 'cab', 'isl'].includes(k)) patch(m[k], undefined, m[k].type);

  let disposed = false, wanted = '', raf = 0;
  const live = <T,>(p: Promise<T>, fn: (t: T) => void) => p.then((t) => { if (!disposed) { fn(t); invalidate(); } }).catch(() => {});
  const setMap = (mat: THREE.Material, map: THREE.Texture | null) => { const s = mat as Std; if (!s.map !== !map) s.needsUpdate = true; s.map = map; };

  const statics = Promise.all([
    live(loadTexture('/textures/room/floor.webp', THREE.RepeatWrapping), (t) => setMap(m.floor, t)),
    live(loadTexture('/textures/room/floor-n.webp', THREE.RepeatWrapping, 1, false), (t) => { (m.floor as Std).normalMap = t; m.floor.needsUpdate = true; }),
    live(loadTexture('/textures/room/garden.webp', THREE.ClampToEdgeWrapping), (t) => { (m.view as THREE.MeshBasicMaterial).map = t; m.view.needsUpdate = true; }),
    live(loadTexture('/textures/wood/oak.webp', THREE.MirroredRepeatWrapping, 1.2), (t) => setMap(m.shelfwood, t)),
  ]);

  const cabinet = async (key: 'cab' | 'isl', id: string) => {
    const f = finishById(id), c = m[key] as THREE.MeshPhysicalMaterial;
    c.userData.id = id;
    const tex = f.texture ? await loadTexture(f.texture, THREE.MirroredRepeatWrapping, 1.2).catch(() => null) : null;
    if (disposed || c.userData.id !== id) return;
    setMap(c, tex);
    c.color.set(tex ? '#fff' : f.color); c.roughness = f.roughness; c.clearcoat = f.kind === 'paint' ? 0.12 : 0.2;
  };

  const setStone = async (id: string, small: boolean, animate: boolean) => {
    wanted = id;
    const t = await loadTexture(stoneTexture(id, small), THREE.MirroredRepeatWrapping);
    if (disposed || wanted !== id || stone.map === t) return;
    cancelAnimationFrame(raf);
    if (!animate || stone.map === blank) { stone.map = t; wipe.uW.value = 0; return; }
    wipe.uNext.value = t;
    await new Promise<void>((done) => {
      const t0 = performance.now();
      const step = () => {
        if (disposed || wanted !== id) { done(); return; }
        const k = Math.min(1, (performance.now() - t0) / 900);
        wipe.uW.value = Math.max(0.001, k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
        invalidate();
        if (k < 1) raf = requestAnimationFrame(step); else { stone.map = t; wipe.uW.value = 0; done(); }
      };
      step();
    });
  };

  return {
    m, statics,
    async apply(c: KitchenConfig, o: { small: boolean; animate: boolean; evening: boolean }) {
      const h = hardwareById(c.hardware);
      const hw = m.hardware as Std; hw.color.set(h.color); hw.metalness = h.metalness; hw.roughness = h.roughness;
      const hood = m.hoodface as Std;
      hood.color.set(c.hardware === 'black' ? '#1c1c1e' : c.hardware === 'brass' ? '#b9975a' : '#c9cccf'); hood.metalness = c.hardware === 'black' ? 0.4 : 1;
      if (stone.map === blank) stone.color.set(stoneById(c.stone).baseColor);
      const f = c.finish;
      stone.roughness = f === 'polished' ? 0.07 : f === 'honed' ? 0.42 : 0.58;
      stone.clearcoat = f === 'polished' ? 0.4 : 0;
      const e = o.evening;
      const em = (k: string, d: number, n: number) => { (m[k] as Std).emissiveIntensity = e ? n : d; };
      em('opal', 0.25, 2.2); em('glow', 0.6, 5); em('led', 1.2, 5); em('can', 1.2, 4);
      (m.view as THREE.MeshBasicMaterial).color.set(e ? '#1a2740' : '#ffffff').multiplyScalar(e ? 0.5 : 3.4);
      await Promise.all([cabinet('cab', c.perimeter), cabinet('isl', c.island), setStone(c.stone, o.small, o.animate).then(() => stone.color.set('#fff')).catch(() => {})]);
      const bump = f === 'leathered' ? stone.map : null;
      if (!bump !== !stone.bumpMap) stone.needsUpdate = true;
      stone.bumpMap = bump; stone.bumpScale = 1.6;
    },
    dispose() { disposed = true; cancelAnimationFrame(raf); Object.values(m).forEach((x) => x.dispose()); [tileMap, tileNormal, blank].forEach((x) => x.dispose()); },
  };
}
