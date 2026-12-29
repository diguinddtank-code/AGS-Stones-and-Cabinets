'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { CameraControls } from '@react-three/drei';
import { EffectComposer, N8AO, Bloom, ToneMapping, SMAA } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type { KitchenConfig } from '@/lib/kitchenDesign/catalog';
import type { PartMap } from './builder';
import { CEIL, DEPTH, buildKitchen, type KitchenMeta } from './kitchen';
import { createLook, depthMaterial, shared } from './look';

if (typeof window !== 'undefined') RectAreaLightUniformsLib.init();

export type Quality = 'high' | 'low';
export type Pick = 'stone' | 'cab' | 'isl' | 'hardware' | 'splash' | 'hood';
export interface SceneHandle { capture: () => string | null }

interface Props {
  config: KitchenConfig;
  evening: boolean;
  viewId: string;
  viewNonce: number; // bump to re-apply the same view
  quality: Quality;
  still: boolean; // reduced motion
  settle: boolean; // pieces set themselves down on opening
  onQuality: (q: Quality) => void;
  onReady: () => void;
  onInteract?: () => void;
  onPick?: (p: Pick) => void;
  handleRef: React.MutableRefObject<SceneHandle | null>;
}

let partsPromise: Promise<PartMap> | null = null;
function loadParts() {
  partsPromise ??= (async () => {
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/kitchen-parts.glb');
    const map: PartMap = new Map();
    gltf.scene.updateMatrixWorld(true);
    for (const node of gltf.scene.children) {
      const list: { mat: string; geo: THREE.BufferGeometry }[] = [];
      node.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const geo = new THREE.BufferGeometry();
        for (const k of ['position', 'normal'] as const) {
          const a = mesh.geometry.getAttribute(k), f = new Float32Array(a.count * 3);
          for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); }
          geo.setAttribute(k, new THREE.BufferAttribute(f, 3));
        }
        geo.setIndex(mesh.geometry.getIndex());
        geo.applyMatrix4(mesh.matrixWorld);
        list.push({ mat: (mesh.material as THREE.Material).name, geo });
      });
      map.set(node.name, list);
    }
    return map;
  })();
  partsPromise.catch(() => { partsPromise = null; });
  return partsPromise;
}

const PICKS: Record<string, Pick> = { stone: 'stone', cab: 'cab', isl: 'isl', hardware: 'hardware', tile: 'splash', hoodface: 'hood', plaster: 'hood' };
const NO_SHADOW = new Set(['wall', 'ceiling', 'floor', 'view', 'glass', 'opal', 'glow', 'led', 'can', 'tile']);

function Kitchen({ config, evening, quality, still, settle, parts, onReady, onMeta }: Pick2<Props, 'config' | 'evening' | 'quality' | 'still' | 'settle' | 'onReady'> & { parts: PartMap; onMeta: (m: KitchenMeta) => void }) {
  const { gl, scene, invalidate } = useThree();
  const group = useRef<THREE.Group>(null);
  const look = useMemo(() => createLook(invalidate), [invalidate]);
  const depth = useMemo(depthMaterial, []);
  useEffect(() => () => look.dispose(), [look]);

  // geometry follows only the choices that change shape
  const { layout, hasIsland, waterfall, edge, thickness, splash, door, pull, hood } = config;
  const built = useMemo(() => buildKitchen(config, parts),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [parts, layout, hasIsland, waterfall, edge, thickness, splash, door, pull, hood]);
  useEffect(() => () => built.meshes.forEach((m) => m.geo.dispose()), [built]);
  const { meta } = built;
  useEffect(() => { onMeta(meta); }, [meta, onMeta]);

  // A black stand-in with the final environment's size. Shaders are built once
  // for "has an environment", then never again when the real one lands.
  const blank = useMemo(() => {
    const target = new THREE.WebGLCubeRenderTarget(quality === 'high' ? 128 : 64, { type: THREE.HalfFloatType });
    const pm = new THREE.PMREMGenerator(gl), rt = pm.fromCubemap(target.texture);
    pm.dispose(); target.dispose();
    return rt;
  }, [gl, quality]);
  useEffect(() => () => blank.dispose(), [blank]);

  // the room lights itself: photograph it from the middle, use that as light, repeat
  const probe = useCallback(() => {
    const size = quality === 'high' ? 128 : 64;
    const target = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false });
    const cam = new THREE.CubeCamera(0.05, 30, target);
    const pmrem = new THREE.PMREMGenerator(gl);
    shared.uBox0.value.set(meta.x0, 0, 0); shared.uBox1.value.set(meta.x1, CEIL, DEPTH);
    shared.uProbe.value.set(0.2, 1.62, 3.6);
    cam.position.copy(shared.uProbe.value);
    const t = shared.uT.value, tone = gl.toneMapping, bg = scene.background;
    shared.uT.value = 999; gl.toneMapping = THREE.NoToneMapping; scene.background = null;
    gl.shadowMap.needsUpdate = true;
    const old = scene.environment;
    scene.environment = blank.texture;
    let last: THREE.WebGLRenderTarget | null = null;
    for (let i = 0; i < (quality === 'high' ? 4 : 3); i++) {
      cam.update(gl, scene);
      const next = pmrem.fromCubemap(target.texture);
      scene.environment = next.texture;
      last?.dispose();
      last = next;
    }
    (old?.userData.rt as THREE.WebGLRenderTarget | undefined)?.dispose();
    if (last) last.texture.userData.rt = last;
    pmrem.dispose(); target.dispose();
    shared.uT.value = t; gl.toneMapping = tone; scene.background = bg;
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [gl, scene, meta, quality, invalidate, blank]);

  // build every shader off the main thread before the first draw
  const camera = useThree((s) => s.camera);
  const warm = useCallback(async () => {
    scene.environment = blank.texture;
    const off = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    const prev = gl.getRenderTarget();
    gl.setRenderTarget(off);
    const done = gl.compileAsync(scene, camera);
    gl.setRenderTarget(prev);
    await done.catch(() => {});
    off.dispose();
  }, [gl, scene, camera, blank]);

  const settleRef = useRef(settle); settleRef.current = settle;
  const first = useRef(true);
  useEffect(() => {
    let alive = true;
    const boot = first.current;
    const p = look.apply(config, { small: quality === 'low', animate: !boot && !still, evening });
    if (!boot) probe(); // show the new light at once, refine when textures land
    Promise.all([p, look.statics]).then(async () => {
      if (!alive) return;
      if (boot) { await warm(); if (!alive) return; group.current!.visible = true; }
      probe();
      if (boot) { first.current = false; const t = still || !settleRef.current ? 999 : -0.25; play.current = { t }; shared.uT.value = t; onReady(); invalidate(); }
    });
    return () => { alive = false; };
  }, [look, config, evening, quality, still, probe, warm, onReady, invalidate]);

  // set the pieces down again when the plan itself changes
  const play = useRef<{ t: number } | null>(null);
  const plan = `${layout}${hasIsland}`;
  const shown = useRef(plan);
  useEffect(() => {
    if (shown.current === plan || first.current) return;
    shown.current = plan;
    if (!still) { play.current = { t: 0 }; shared.uT.value = 0; }
    invalidate();
  }, [plan, still, invalidate]);
  useFrame((_, dt) => {
    const a = play.current;
    if (!a) return;
    a.t += Math.min(dt, 0.05) * 1.35;
    shared.uT.value = a.t;
    gl.shadowMap.needsUpdate = true;
    if (a.t > meta.end + 0.7) { play.current = null; shared.uT.value = 999; } else invalidate();
  });

  return (
    <>
    <Lights evening={evening} meta={meta} quality={quality} />
    <group ref={group} name="kitchen" visible={false}>
      {built.meshes.map(({ mat, geo }) => (
        <mesh key={mat} name={mat} geometry={geo} material={look.m[mat] ?? look.m.white} customDepthMaterial={depth}
          castShadow={!NO_SHADOW.has(mat)} receiveShadow={mat !== 'view'} frustumCulled={false} />
      ))}
    </group>
    </>
  );
}
type Pick2<T, K extends keyof T> = { [P in K]: T[P] };

function Lights({ evening, meta, quality }: { evening: boolean; meta: KitchenMeta; quality: Quality }) {
  const { gl, invalidate } = useThree();
  const size = quality === 'high' ? 2048 : 1024;
  const sunTarget = useMemo(() => new THREE.Object3D(), []);
  const skyTarget = useMemo(() => new THREE.Object3D(), []);
  const w = meta.window, wy = (w.y0 + w.y1) / 2;
  useEffect(() => { gl.toneMappingExposure = evening ? 1.05 : 1.32; gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true; invalidate(); }, [gl, evening, meta, invalidate]);
  sunTarget.position.set(meta.x0, wy, w.z);
  skyTarget.position.set(0.2, 0.6, 1.2);
  return (
    <>
      <primitive object={sunTarget} /><primitive object={skyTarget} />
      <hemisphereLight args={['#f4f3f0', '#8d7a66', evening ? 0.08 : 0.42]} />
      {/* low sun: a narrow cone from far off that only covers the window */}
      {!evening && <spotLight target={sunTarget} position={[meta.x0 - 9.4, wy + 6.2, w.z + 2.4]} angle={Math.atan((Math.max(w.w, w.y1 - w.y0) * 0.75) / 11.5)} decay={0} intensity={8} color="#ffeacf"
        castShadow shadow-mapSize={[size, size]} shadow-camera-near={8} shadow-camera-far={20} shadow-bias={-0.0002} shadow-normalBias={0.01} shadow-radius={3} />}
      {/* skylight from the open side of the room */}
      <directionalLight target={skyTarget} position={[3.4, 4.8, 7.6]} intensity={evening ? 0.14 : 0.4} color={evening ? '#ffd9b0' : '#f3f4f6'}
        castShadow shadow-mapSize={[size, size]} shadow-camera-left={-4.2} shadow-camera-right={4.2} shadow-camera-top={3.6} shadow-camera-bottom={-3.6}
        shadow-camera-near={2} shadow-camera-far={16} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-radius={9} />
      <rectAreaLight position={[meta.x0 + 0.05, wy, w.z]} rotation={[0, -Math.PI / 2, 0]} width={w.w} height={w.y1 - w.y0} intensity={evening ? 0.15 : 7.5} color={evening ? '#7f9bd0' : '#eaf2ff'} />
      {meta.under.slice(0, 3).map((u, i) => (
        <rectAreaLight key={i} position={u.pos} rotation={[-Math.PI / 2, 0, u.ry]} width={u.w} height={0.06} intensity={evening ? 16 : 3} color="#ffe2bf" />
      ))}
      {meta.pendants.map((p, i) => <pointLight key={i} position={p} intensity={evening ? 1.7 : 0.12} distance={6} decay={2} color="#ffe0bd" />)}
      {evening && [-1.6, 0, 1.6].map((x) => <spotLight key={x} position={[x, CEIL - 0.03, 0.95]} target-position={[x, 0, 0.95]} angle={0.9} penumbra={1} intensity={7} distance={6} decay={2} color="#ffe8cf" />)}
    </>
  );
}

function Rig({ meta, viewId, viewNonce, still, onInteract }: { meta: KitchenMeta; viewId: string; viewNonce: number; still: boolean; onInteract?: () => void }) {
  const ref = useRef<CameraControls>(null);
  const first = useRef(true);
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const v = meta.views.find((x) => x.id === viewId) ?? meta.views[0];
    // framed for a landscape stage: step back on portrait screens
    const k = aspect < 1.3 ? Math.min(1.75, Math.pow(1.3 / aspect, 0.8)) : 1;
    const p = v.pos.map((q, i) => v.target[i] + (q - v.target[i]) * (i === 1 ? 1 + (k - 1) * 0.4 : k)) as [number, number, number];
    if (first.current && !still) {
      first.current = false;
      c.setLookAt(p[0] + 0.5, p[1] + 0.12, p[2] + 1.1, v.target[0], v.target[1], v.target[2], false);
    }
    c.setLookAt(...p, ...v.target, !still);
  }, [meta, viewId, viewNonce, aspect, still]);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.setBoundary(new THREE.Box3(new THREE.Vector3(meta.x0 + 0.1, 0.3, 0), new THREE.Vector3(meta.x1 - 0.1, 2.3, 4)));
    const f = () => onInteract?.();
    c.addEventListener('controlstart', f);
    return () => c.removeEventListener('controlstart', f);
  }, [meta, onInteract]);
  return (
    <CameraControls ref={ref} makeDefault minDistance={0.45} maxDistance={8.5} minPolarAngle={0.7} maxPolarAngle={Math.PI * 0.495}
      minAzimuthAngle={-1.1} maxAzimuthAngle={2.2} smoothTime={0.6} draggingSmoothTime={0.1} dollySpeed={0.5} />
  );
}

// The stage only draws when something moves, so judge speed on runs of
// back-to-back frames and ignore loading pauses.
function Pace({ onSlow }: { onSlow: () => void }) {
  const n = useRef({ c: 0, t: 0 });
  useFrame((_, dt) => {
    const a = n.current;
    if (dt > 0.2) { a.c = 0; a.t = 0; return; }
    a.c++; a.t += dt;
    if (a.c === 45) { if (a.t / a.c > 1 / 26) onSlow(); a.c = 0; a.t = 0; }
  });
  return null;
}

function Bridge({ handleRef, onPick }: Pick2<Props, 'handleRef' | 'onPick'>) {
  const { gl, scene, camera, raycaster } = useThree();
  useEffect(() => {
    handleRef.current = { capture: () => { try { return gl.domElement.toDataURL('image/jpeg', 0.9); } catch { return null; } } };
    return () => { handleRef.current = null; };
  }, [gl, handleRef]);
  // a tap, not a drag, picks whatever is under it
  useEffect(() => {
    const el = gl.domElement;
    let d: { x: number; y: number; t: number } | null = null;
    const down = (e: PointerEvent) => { d = { x: e.clientX, y: e.clientY, t: performance.now() }; };
    const up = (e: PointerEvent) => {
      if (!d || !onPick || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5 || performance.now() - d.t > 400) return;
      const r = el.getBoundingClientRect(), g = scene.getObjectByName('kitchen');
      if (!g) return;
      raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
      const hit = raycaster.intersectObjects(g.children, false)[0];
      const p = hit && PICKS[hit.object.name];
      if (p) onPick(p);
    };
    el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up);
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointerup', up); };
  }, [gl, scene, camera, raycaster, onPick]);
  return null;
}

export default function KitchenScene(props: Props) {
  const { config, evening, viewId, viewNonce, quality, still, settle, onQuality, onReady, onInteract, onPick, handleRef } = props;
  const [parts, setParts] = useState<PartMap | null>(null);
  const [meta, setMeta] = useState<KitchenMeta | null>(null);
  useEffect(() => { let on = true; loadParts().then((p) => { if (on) setParts(p); }).catch(console.error); return () => { on = false; }; }, []);
  const hi = quality === 'high';
  return (
    <Canvas shadows="soft" dpr={hi ? [1, 1.75] : [1, 1.4]} frameloop="demand" camera={{ fov: 42, near: 0.05, far: 40, position: [2, 1.6, 6] }}
      gl={{ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }}>
      {hi && <Pace onSlow={() => onQuality('low')} />}
      <color attach="background" args={[evening ? '#1d1a17' : '#d8d2c8']} />
      <Bridge handleRef={handleRef} onPick={onPick} />
      {parts && <Kitchen config={config} evening={evening} quality={quality} still={still} settle={settle} parts={parts} onReady={onReady} onMeta={setMeta} />}
      {meta && <Rig meta={meta} viewId={viewId} viewNonce={viewNonce} still={still} onInteract={onInteract} />}
      <EffectComposer multisampling={hi ? 4 : 0} enableNormalPass={false}>
        <N8AO aoRadius={0.5} intensity={hi ? 2.2 : 1.8} distanceFalloff={0.6} quality={hi ? 'high' : 'performance'} halfRes={!hi} />
        <Bloom luminanceThreshold={1.1} intensity={evening ? 0.45 : 0.16} mipmapBlur radius={0.7} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <SMAA />
      </EffectComposer>
    </Canvas>
  );
}
