import * as THREE from 'three';
import type { EdgeProfile } from '@/lib/kitchenDesign/catalog';

// Collects everything in a kitchen and merges it into one mesh per material,
// so a full kitchen draws in about 30 calls. Each piece carries a delay (aD)
// that the material shader uses to set pieces down one after another.

export type PartMap = Map<string, { mat: string; geo: THREE.BufferGeometry }[]>;

interface Bucket { pos: number[]; nor: number[]; uv: number[]; d: number[]; idx: number[] }
type UV = (p: THREE.Vector3, n: THREE.Vector3) => [number, number];

const p = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();

/** Same pseudo-random number for the same seed, so a kitchen always looks the same. */
export const rand = (s: number) => { const x = Math.sin(s * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

export const at = (x = 0, y = 0, z = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ry, rz, 'YXZ')).setPosition(x, y, z);

export class Builder {
  buckets = new Map<string, Bucket>();
  frame = new THREE.Matrix4();
  delay = 0;
  private seed = 1;
  constructor(private parts: PartMap) {}

  private bucket(k: string) {
    let b = this.buckets.get(k);
    if (!b) { b = { pos: [], nor: [], uv: [], d: [], idx: [] }; this.buckets.set(k, b); }
    return b;
  }

  /** Run fn with coordinates relative to `m`. */
  in(m: THREE.Matrix4, fn: () => void) {
    const keep = this.frame;
    this.frame = keep.clone().multiply(m);
    fn();
    this.frame = keep;
  }

  push(mat: string, geo: THREE.BufferGeometry, m: THREE.Matrix4, uv?: UV) {
    const b = this.bucket(mat);
    const w = this.frame.clone().multiply(m);
    nm.getNormalMatrix(w);
    const P = geo.getAttribute('position'), N = geo.getAttribute('normal'), U = geo.getAttribute('uv');
    const base = b.pos.length / 3;
    for (let i = 0; i < P.count; i++) {
      p.set(P.getX(i), P.getY(i), P.getZ(i));
      n.set(N.getX(i), N.getY(i), N.getZ(i));
      if (uv) { const [a, c] = uv(p, n); b.uv.push(a, c); } else if (U) b.uv.push(U.getX(i), U.getY(i)); else b.uv.push(0, 0);
      p.applyMatrix4(w); n.applyMatrix3(nm).normalize();
      b.pos.push(p.x, p.y, p.z); b.nor.push(n.x, n.y, n.z); b.d.push(this.delay);
    }
    const I = geo.getIndex();
    if (I) for (let i = 0; i < I.count; i++) b.idx.push(base + I.getX(i));
    else for (let i = 0; i < P.count; i++) b.idx.push(base + i);
  }

  /** Place a Blender part. `swap` renames materials, e.g. cabinet -> island. */
  part(name: string, m: THREE.Matrix4, swap: Record<string, string> = {}) {
    for (const s of this.parts.get(name) ?? []) this.push(swap[s.mat] ?? s.mat, s.geo, m);
  }

  /** A pull or front stretched from its modelled size: only the middle grows. */
  private stretched(name: string, dx: number, dy: number) {
    return (this.parts.get(name) ?? []).map((s) => {
      const g = s.geo.clone(), P = g.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < P.count; i++) {
        P.setX(i, P.getX(i) + Math.sign(P.getX(i)) * dx / 2);
        P.setY(i, P.getY(i) + Math.sign(P.getY(i)) * dy / 2);
      }
      return { mat: s.mat, geo: g };
    });
  }

  pull(name: string, length: number, m: THREE.Matrix4) {
    for (const s of this.stretched(name, length - 0.16, 0)) this.push(s.mat, s.geo, m);
  }

  /** Door or drawer front, centered on m, back at z = 0. Grain runs up the stiles and across the rails. */
  door(name: string, w: number, h: number, mat: string, m: THREE.Matrix4, frameW = 0) {
    const s1 = rand(this.seed++), s2 = rand(this.seed++);
    for (const s of this.stretched(name, w - 0.6, h - 0.8)) {
      const g = s.geo.index ? s.geo.toNonIndexed() : s.geo;
      const P = g.getAttribute('position');
      const uv = new Float32Array(P.count * 2);
      for (let i = 0; i < P.count; i += 3) {
        const cx = Math.abs(P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, cy = Math.abs(P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3;
        const ex = w / 2 - cx, ey = h / 2 - cy;
        const rail = frameW > 0 && ey < frameW && ey < ex;
        for (let k = i; k < i + 3; k++) {
          const x = P.getX(k), y = P.getY(k), z = P.getZ(k);
          uv[k * 2] = (rail ? y + 0.37 * Math.sign(y) : x) + z + s1 * 3;
          uv[k * 2 + 1] = (rail ? x : y) + s2 * 3;
        }
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      this.push(mat, g, m);
    }
  }

  /** Box by its min corner and size; r softens the edges. */
  box(mat: string, x: number, y: number, z: number, w: number, h: number, d: number, r = 0) {
    const s1 = rand(this.seed++) * 3, s2 = rand(this.seed++) * 3;
    this.push(mat, r ? softBox(w, h, d, r) : hardBox(w, h, d), at(x + w / 2, y + h / 2, z + d / 2),
      (q, k) => Math.abs(k.x) > 0.7 ? [q.z + s1, q.y + s2] : Math.abs(k.y) > 0.7 ? [q.z + s1, q.x + s2] : [q.x + s1, q.y + s2]);
  }

  build() {
    const out: { mat: string; geo: THREE.BufferGeometry }[] = [];
    this.buckets.forEach((b, mat) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.setAttribute('aD', new THREE.Float32BufferAttribute(b.d, 1));
      g.setIndex(b.idx);
      out.push({ mat, geo: g });
    });
    return out;
  }
}

const hardBox = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

// Box with one chamfer row whose normals blend: reads as a soft arris, 44 triangles.
function softBox(w: number, h: number, d: number, r: number) {
  const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3);
  const P = g.getAttribute('position') as THREE.BufferAttribute, N = g.getAttribute('normal') as THREE.BufferAttribute;
  const H = [w / 2, h / 2, d / 2];
  r = Math.min(r, w / 3, h / 3, d / 3);
  for (let i = 0; i < P.count; i++) {
    const v = [P.getX(i), P.getY(i), P.getZ(i)].map((c, k) => (Math.abs(c) > H[k] * 0.9 ? Math.sign(c) * H[k] : Math.sign(c) * (H[k] - r)));
    const c = v.map((q, k) => Math.max(-(H[k] - r), Math.min(H[k] - r, q)));
    const dir = new THREE.Vector3(v[0] - c[0], v[1] - c[1], v[2] - c[2]).normalize();
    P.setXYZ(i, c[0] + dir.x * r, c[1] + dir.y * r, c[2] + dir.z * r);
    N.setXYZ(i, dir.x, dir.y, dir.z);
  }
  return g;
}

// ---------------------------------------------------------------- stone ----
// Edge profile from the top face outward and down: [how far in from the
// outermost line, how far below the top].
export function edgeProfile(edge: EdgeProfile, t: number): { pts: [number, number][]; sharp: boolean } {
  const q = (r: number, k: number): [number, number][] => Array.from({ length: k + 1 }, (_, i) => {
    const a = (i / k) * Math.PI / 2;
    return [r - r * Math.sin(a), r - r * Math.cos(a)];
  });
  const low: [number, number][] = [[0, t - 0.0016], [0.0005, t - 0.0005], [0.0016, t]];
  if (edge === 'bevel') return { pts: [[0.009, 0], [0, 0.009], [0, t - 0.0015], [0.0015, t]], sharp: true };
  if (edge === 'bullnose') return { pts: [...q(t / 2, 9), ...q(t / 2, 9).slice(0, -1).reverse().map(([a, b]): [number, number] => [a, t - b])], sharp: false };
  if (edge === 'mitered') return { pts: [...q(0.0018, 3), ...low], sharp: false };
  if (edge === 'ogee') {
    const k = Math.min(1, t / 0.03);
    const s: [number, number][] = [[0.019, 0], [0.019, 0.0028]];
    for (let i = 1; i <= 7; i++) { const a = (i / 7) * Math.PI / 2; s.push([0.019 - 0.0085 * (1 - Math.cos(a)), 0.0028 + 0.0085 * Math.sin(a)]); }
    for (let i = 1; i <= 7; i++) { const a = (i / 7) * Math.PI / 2; s.push([0.0105 - 0.0105 * Math.sin(a), 0.0113 + 0.0105 * (1 - Math.cos(a))]); }
    return { pts: [...s.map(([a, b]): [number, number] => [a * k, b * k]), ...low], sharp: true };
  }
  return { pts: [...q(0.0032, 4), ...low], sharp: false };
}

type P2 = [number, number];
const ring = (x0: number, x1: number, z0: number, z1: number, r: number, k: number): { p: P2; n: P2 }[] => {
  const out: { p: P2; n: P2 }[] = [];
  ([[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1], [x0 + r, z0 + r, 2], [x1 - r, z0 + r, 3]] as const).forEach(([cx, cz, q]) => {
    for (let i = 0; i <= k; i++) {
      const a = (q + i / k) * Math.PI / 2;
      out.push({ p: [cx + r * Math.cos(a), cz + r * Math.sin(a)], n: [Math.cos(a), Math.sin(a)] });
    }
  });
  return out;
};

export interface Hole { x0: number; x1: number; z0: number; z1: number; r: number }

/**
 * Countertop with a real edge profile and sink cutouts. `flat` lists the sides
 * that stay square (against a wall, or where a waterfall leg meets the top).
 * The texture is unfolded: it runs off the top face and down the edge without a
 * break. uv() turns a point on the unfolded top plane into slab meters.
 */
export function counterGeometry(x0: number, x1: number, z0: number, z1: number, top: number, t: number, edge: EdgeProfile, holes: Hole[], uv: (x: number, z: number) => P2, flat: string[] = [], radius = 0.006) {
  const { pts, sharp } = edgeProfile(edge, t);
  const R = Math.max(radius, pts[0][0] + 0.001);
  const outer = ring(x0, x1, z0, z1, R, 6);
  const isFlat = (nx: number, nz: number) => (flat.includes('l') && nx < -0.5) || (flat.includes('r') && nx > 0.5) || (flat.includes('b') && nz < -0.5) || (flat.includes('f') && nz > 0.5);
  const pos: number[] = [], nor: number[] = [], uvs: number[] = [], idx: number[] = [];
  const add = (x: number, y: number, z: number, a: number, b: number, c: number, u: P2) => { pos.push(x, y, z); nor.push(a, b, c); uvs.push(...u); return pos.length / 3 - 1; };

  // corners against a wall stay square
  const corner = (q: { p: P2; n: P2 }): { p: P2; n: P2 } => {
    const back = flat.includes('b') && q.p[1] < z0 + R, l = q.p[0] < x0 + R && flat.includes('l'), r = q.p[0] > x1 - R && flat.includes('r');
    if (!(back || l || r)) return q;
    const nx = Math.abs(q.n[0]) > Math.abs(q.n[1]) ? Math.sign(q.n[0]) : 0, nz = nx ? 0 : Math.sign(q.n[1]);
    const X = q.p[0] < x0 + R ? x0 : q.p[0] > x1 - R ? x1 : q.p[0], Z = q.p[1] < z0 + R ? z0 : q.p[1] > z1 - R ? z1 : q.p[1];
    return { p: [X, Z], n: [nx, nz] };
  };
  const ol = outer.map(corner);

  const skirt = (loop: { p: P2; n: P2 }[], prof: P2[], hard: boolean, sign: number) => {
    // distance along the profile
    const s = [0];
    for (let i = 1; i < prof.length; i++) s.push(s[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    for (let j = 0; j < prof.length - 1; j++) {
      const rows = [j, j + 1].map((k) => {
        const seg = (a: number, b: number) => { const dx = prof[a][0] - prof[b][0], dy = prof[b][1] - prof[a][1]; const l = Math.hypot(dx, dy) || 1; return [dy / l, dx / l]; };
        let nn = seg(j, j + 1);
        const o = k === j ? j - 1 : j + 1;
        if (o >= 0 && o < prof.length - 1) { const m = seg(o, o + 1); if (!hard || m[0] * nn[0] + m[1] * nn[1] > 0.82) nn = [(nn[0] + m[0]) / 2, (nn[1] + m[1]) / 2]; }
        return loop.map((q) => {
          const fl = sign > 0 && isFlat(q.n[0], q.n[1]);
          const ins = fl ? 0 : prof[k][0], l = Math.hypot(nn[0], nn[1]) || 1;
          const h = fl ? 1 : nn[0] / l, v = fl ? 0 : nn[1] / l;
          const x = q.p[0] - sign * q.n[0] * ins, z = q.p[1] - sign * q.n[1] * ins;
          const f = s[k] - prof[0][0];
          return add(x, top - prof[k][1], z, sign * q.n[0] * h, v, sign * q.n[1] * h, uv(q.p[0] + sign * q.n[0] * (fl ? prof[k][1] : f), q.p[1] + sign * q.n[1] * (fl ? prof[k][1] : f)));
        });
      });
      for (let i = 0; i < loop.length; i++) {
        const k = (i + 1) % loop.length, [a, b] = rows;
        if (sign > 0) idx.push(a[i], a[k], b[k], a[i], b[k], b[i]); else idx.push(a[i], b[k], a[k], a[i], b[i], b[k]);
      }
    }
  };
  skirt(ol, pts, sharp, 1);
  const hl = holes.map((h) => ring(h.x0, h.x1, h.z0, h.z1, h.r, 6));
  const hp: P2[] = [[0, 0], [-0, 0.0008], [0, 0.003], [0, t]];
  hl.forEach((l) => skirt(l, hp, false, -1));

  // top and bottom faces
  for (const [y, dir, k] of [[top, 1, 0], [top - t, -1, pts.length - 1]] as const) {
    const c = ol.map((q) => { const ins = isFlat(q.n[0], q.n[1]) ? 0 : pts[k][0]; return new THREE.Vector2(q.p[0] - q.n[0] * ins, q.p[1] - q.n[1] * ins); });
    const hs = hl.map((l) => l.map((q) => new THREE.Vector2(...q.p)));
    const tri = THREE.ShapeUtils.triangulateShape(c, hs);
    const ids = [...c, ...hs.flat()].map((v) => add(v.x, y, v.y, 0, dir, 0, uv(v.x, v.y)));
    for (const [a, b, d] of tri) {
      const A = [...c, ...hs.flat()], cr = (A[b].x - A[a].x) * (A[d].y - A[a].y) - (A[b].y - A[a].y) * (A[d].x - A[a].x);
      // x-z plane seen from above is mirrored
      if ((cr < 0) === (dir > 0)) idx.push(ids[a], ids[b], ids[d]); else idx.push(ids[a], ids[d], ids[b]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

/** A moulding profile [out from the wall, up] swept along +x. */
export function sweep(prof: P2[], length: number) {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (let i = 0; i < prof.length - 1; i++) {
    const [a, b] = [prof[i], prof[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nz = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, k = pos.length / 3;
    for (const [x, q] of [[0, a], [length, a], [length, b], [0, b]] as [number, P2][]) { pos.push(x, q[1], q[0]); nor.push(0, ny, nz); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
