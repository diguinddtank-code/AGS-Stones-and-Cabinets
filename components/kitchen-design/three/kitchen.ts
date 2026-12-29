import * as THREE from 'three';
import type { KitchenConfig } from '@/lib/kitchenDesign/catalog';
import { Builder, at, counterGeometry, type Hole, type PartMap } from './builder';

// Turns a KitchenConfig into geometry. Everything is in meters.
// World: back wall at z = 0, the room opens toward +z, floor at y = 0.
// Each wall run is written as if it stood on the back wall, then turned.

export const CEIL = 2.9;
export const DEPTH = 6;
const BASE = 0.876, TOE = 0.1, FRONT = 0.61, COUNTER = 0.645;
const UP0 = 1.41, UP1 = 2.72, UPD = 0.33, TALL = 0.64;
const HOOD_Y = 1.68;

type Vec = [number, number, number];
export interface View { id: string; label: string; pos: Vec; target: Vec }
export interface KitchenMeta {
  x0: number; x1: number;
  views: View[];
  pendants: Vec[];
  under: { pos: Vec; ry: number; w: number }[];
  window: { z: number; y0: number; y1: number; w: number };
  end: number; // when the last piece has landed
}
export interface Built { meshes: { mat: string; geo: THREE.BufferGeometry }[]; meta: KitchenMeta }

type Unit = { k: 'doors' | 'drawers' | 'sink' | 'panel' | 'range' | 'fridge' | 'oven' | 'blank'; w: number };

export function buildKitchen(cfg: KitchenConfig, parts: PartMap): Built {
  const b = new Builder(parts);
  const W = { straight: 5.2, l: 5, u: 5.6 }[cfg.layout];
  const x0 = -W / 2, x1 = W / 2;
  const mitered = cfg.edge === 'mitered';
  const slab = mitered ? 0.03 : cfg.thickness / 100;
  const t = mitered ? 0.0635 : slab;
  const top = BASE + slab;
  const front = `door_${cfg.door}`;
  const frameW = { shaker: 0.07, slim: 0.0235, slab: 0, raised: 0.07 }[cfg.door];
  const bookWall = cfg.splash === 'wall';
  const steelWin = cfg.door === 'slab' || cfg.door === 'slim';
  const apron = cfg.door === 'raised';
  const faucet = cfg.door === 'raised' ? 'faucet_bridge' : steelWin ? 'faucet_square' : 'faucet_arc';

  // ------------------------------------------------------------- cabinetry
  const face = (mat: string, x: number, y: number, w: number, h: number, z: number, pull: 'l' | 'r' | 'top' | 'drawer' | 'tallL' | 'tallR' | 'upL' | 'upR' | null) => {
    const g = 0.0016, small = h < 0.22 || w < 0.2;
    b.door(small ? 'door_slab' : front, w - 2 * g, h - 2 * g, mat, at(x + w / 2, y + h / 2, z), small ? 0 : frameW);
    if (!pull || cfg.pull === 'none') return;
    const zf = z + 0.0195;
    if (cfg.pull === 'knob') {
      if (pull === 'drawer') { const n = w > 0.7 ? [0.25, 0.75] : [0.5]; n.forEach((k) => b.part('pull_cup', at(x + w * k, y + h / 2 - 0.012, zf))); return; }
      if (pull !== 'tallL' && pull !== 'tallR') {
        const right = pull === 'r' || pull === 'upR';
        b.part('knob', at(x + (right ? w - 0.036 : 0.036), pull.startsWith('up') ? y + 0.07 : y + h - 0.07, zf));
        return;
      }
    }
    const part = cfg.pull === 'square' ? 'pull_square' : 'pull_bar';
    if (pull === 'drawer') { b.pull(part, Math.min(0.5, Math.max(0.13, w * 0.38)), at(x + w / 2, y + h / 2, zf)); return; }
    const len = pull.startsWith('tall') ? Math.min(0.6, h * 0.4) : 0.19;
    const right = pull === 'r' || pull === 'tallR' || pull === 'upR';
    const py = pull.startsWith('up') ? y + 0.05 + len / 2 : pull.startsWith('tall') ? Math.max(y + 0.08 + len / 2, 1.08) : y + h - 0.06 - len / 2;
    b.pull(part, len, at(x + (right ? w - 0.036 : 0.036), py, zf, 0, Math.PI / 2));
  };
  const pair = (mat: string, x: number, y: number, w: number, h: number, z: number, kind: 'base' | 'up' | 'tall') => {
    const names = { base: ['r', 'l'], up: ['upR', 'upL'], tall: ['tallR', 'tallL'] }[kind] as ['r', 'l'];
    if (w < 0.56) face(mat, x, y, w, h, z, names[0]);
    else { face(mat, x, y, w / 2, h, z, names[0]); face(mat, x + w / 2, y, w / 2, h, z, names[1]); }
  };
  const Z = FRONT - 0.02; // back of the fronts
  const carcass = (mat: string, x: number, w: number, y: number, h: number, d: number) => {
    b.box(mat, x, y, 0, w, h, d - 0.004);
    b.box('shadow', x + 0.004, y + 0.004, d - 0.0045, w - 0.008, h - 0.008, 0.003);
  };
  const lift = cfg.pull === 'none' ? 0.02 : 0.004;

  const base = (mat: string, u: Unit, x: number) => {
    const { w } = u, y = TOE + 0.004, H = BASE - lift - y;
    if (u.k === 'range') { b.part('range', at(x + w / 2)); return; }
    if (u.k === 'fridge' || u.k === 'oven') {
      carcass(mat, x, w, TOE, UP1 - TOE, TALL - 0.02);
      b.box('shadow', x, 0, 0, w, TOE, TALL - 0.09);
      const z = TALL - 0.02;
      if (u.k === 'fridge') {
        face(mat, x, y, w, 0.62, z, 'drawer');
        pair(mat, x, y + 0.62, w, 1.42, z, 'tall');
        pair(mat, x, y + 2.04, w, UP1 - y - 2.04, z, 'up');
      } else {
        face(mat, x, y, w, 0.3, z, 'drawer'); face(mat, x, y + 0.3, w, 0.34, z, 'drawer');
        b.box(mat, x, y + 0.64, z - 0.004, w, 0.74, 0.022);
        b.part('oven', at(x + w / 2, y + 0.66, z + 0.004));
        pair(mat, x, y + 1.38, w, UP1 - y - 1.38, z, 'up');
      }
      return;
    }
    carcass(mat, x, w, TOE, BASE - TOE, Z);
    b.box('shadow', x, 0, 0, w, TOE, Z - 0.07);
    if (u.k === 'doors') pair(mat, x, y, w, H, Z, 'base');
    else if (u.k === 'panel') face(mat, x, y, w, H, Z, 'drawer');
    else if (u.k === 'sink') pair(mat, x, y, w, apron ? H - 0.24 : H, Z, 'base');
    else if (u.k === 'drawers') { const h = [0.33, 0.27, H - 0.6]; let q = y; h.forEach((k) => { face(mat, x, q, w, k, Z, 'drawer'); q += k; }); }
    else b.box(mat, x, y, Z - 0.002, w, H, 0.02);
  };

  // ----------------------------------------------------------------- stone
  // Slab coordinates: the back edge of a top sits partway up the slab so the
  // backsplash can carry on from it without a break in the vein.
  const slabUV = (u0: number, k = 1) => (x: number, z: number): [number, number] => [(x / k + u0) / 3.2, 0.43 - z / k / 1.6];
  const wallPiece = (mat: string, xa: number, xb: number, ya: number, yb: number, d: number, uv: (x: number, y: number) => [number, number]) => {
    if (xb - xa < 0.01 || yb - ya < 0.01) return;
    const g = new THREE.BoxGeometry(xb - xa, yb - ya, d), cx = (xa + xb) / 2, cy = (ya + yb) / 2;
    b.push(mat, g, at(cx, cy, d / 2 + 0.001), (p, n) => uv(p.x + cx + (Math.abs(n.x) > 0.5 ? p.z : 0), p.y + cy + (Math.abs(n.y) > 0.5 ? p.z : 0)));
  };
  const splashUV = (u0: number) => (x: number, y: number): [number, number] => [(x + u0) / 3.2, 0.43 + (y - top) / 1.6];
  const tileUV = (x: number, y: number): [number, number] => [x / 1.216, (y - top) / 0.608];
  const splash = (u0: number, xa: number, xb: number, yb: number, y0 = top) => {
    if (cfg.splash === 'tile') wallPiece('tile', xa, xb, y0, yb, 0.009, tileUV);
    else if (cfg.splash === 'curb') { if (y0 === top) wallPiece('stone', xa, xb, top, Math.min(yb, top + 0.1), 0.02, splashUV(u0)); }
    else wallPiece('stone', xa, xb, y0, yb, 0.02, splashUV(u0));
  };

  /** Units left to right, tops between ranges and tall units, sink cutout and faucet. */
  const run = (units: Unit[], x: number, u0: number, ends: [boolean, boolean]) => {
    let cx = x, seg: { a: number; sink?: number } | null = null, i = 0;
    const close = (b1: number, end: boolean) => {
      if (!seg) return;
      const a = seg.a, uv = slabUV(u0), fl = ['b'];
      if (!(a === x && ends[0])) fl.push('l');
      if (!(end && ends[1])) fl.push('r');
      const oa = a === x && ends[0] ? 0.012 : 0, ob = end && ends[1] ? 0.012 : 0;
      b.delay += 0.12;
      if (seg.sink === undefined) b.push('stone', counterGeometry(a - oa, b1 + ob, 0, COUNTER, top, t, cfg.edge, [], uv, fl), at());
      else {
        const s = seg.sink;
        if (apron) {
          b.push('stone', counterGeometry(a - oa, s - 0.405, 0, COUNTER, top, t, cfg.edge, [], uv, [...fl.filter((f) => f !== 'r'), 'r']), at());
          b.push('stone', counterGeometry(s + 0.405, b1 + ob, 0, COUNTER, top, t, cfg.edge, [], uv, [...fl.filter((f) => f !== 'l'), 'l']), at());
          b.push('stone', counterGeometry(s - 0.405, s + 0.405, 0, 0.175, top, t, 'eased', [], uv, ['b', 'l', 'r']), at());
          b.part('sink_apron', at(s, top - slab, 0.41));
        } else {
          const h: Hole = { x0: s - 0.36, x1: s + 0.36, z0: 0.14, z1: 0.56, r: 0.03 };
          b.push('stone', counterGeometry(a - oa, b1 + ob, 0, COUNTER, top, t, cfg.edge, [h], uv, fl), at());
          b.part('sink_under', at(s, top - t, 0.35));
        }
        b.part(faucet, at(s, top, 0.075));
      }
      seg = null;
    };
    for (const u of units) {
      b.delay += 0.06;
      const solid = !['range', 'fridge', 'oven'].includes(u.k);
      if (solid && !seg) seg = { a: cx };
      if (!solid) close(cx, false);
      const keep = b.delay;
      base('cab', u, cx);
      b.delay = keep;
      if (u.k === 'sink' && seg) (seg as { sink?: number }).sink = cx + u.w / 2;
      cx += u.w; i++;
      if (i === units.length) close(cx, true);
    }
    return cx;
  };

  // ----------------------------------------------------------------- uppers
  const under: KitchenMeta['under'] = [];
  const uppers = (xa: number, xb: number) => {
    const w = xb - xa, n = Math.max(1, Math.round(w / 0.46)), k = w / n;
    b.delay += 0.1;
    carcass('cab', xa, w, UP0, UP1 - UP0, UPD - 0.02);
    for (let i = 0; i < n; i++) face('cab', xa + i * k, UP0, k, UP1 - UP0, UPD - 0.02, i % 2 ? 'upL' : 'upR');
    b.box('cab', xa, UP0 - 0.028, UPD - 0.024, w, 0.028, 0.02); // light rail
    b.box('led', xa + 0.05, UP0 - 0.006, 0.14, w - 0.1, 0.005, 0.014);
    crown(xa, w, UPD);
    under.push({ pos: [(xa + xb) / 2, UP0 - 0.01, 0.16], ry: 0, w: w - 0.1 });
  };
  const crown = (xa: number, w: number, d: number) => {
    b.box('cab', xa, UP1, 0, w, CEIL - UP1, d);
    if (cfg.door === 'slab' || cfg.door === 'slim') return;
    b.box('cab', xa - 0.012, UP1 + 0.03, 0, w + 0.024, 0.022, d + 0.014, 0.004);
    b.box('cab', xa - 0.03, CEIL - 0.07, 0, w + 0.06, 0.07, d + 0.036, 0.008);
  };
  const shelf = (xa: number, xb: number, flip: boolean) => {
    b.delay += 0.1;
    const y = 1.52, d = 0.23, z = 0.021;
    b.box('shelfwood', xa, y, z, xb - xa, 0.045, d, 0.003);
    const put = (k: number) => (flip ? xb - (xb - xa) * k : xa + (xb - xa) * k);
    b.part('plates', at(put(0.2), y + 0.045, z + 0.12));
    b.part('glasses', at(put(0.5), y + 0.045, z + 0.12));
    b.part('books', at(put(0.82), y + 0.045, z + 0.12));
    under.push({ pos: [(xa + xb) / 2, y - 0.01, 0.12], ry: 0, w: xb - xa - 0.1 });
    b.box('led', xa + 0.03, y - 0.004, 0.03, xb - xa - 0.06, 0.005, 0.012);
  };

  // --------------------------------------------------------------- the walls
  const RH = 0.456; // half a range
  const hasIsland = cfg.hasIsland;
  const back: Unit[] = [];
  let left = 0, right = 0; // length of the side runs
  if (cfg.layout === 'straight') {
    const side = x1 - RH - 0.92;
    back.push({ k: 'fridge', w: 0.92 }, { k: 'panel', w: 0.6 }, { k: 'drawers', w: side - 0.6 }, { k: 'range', w: RH * 2 });
    if (hasIsland) back.push({ k: 'drawers', w: side - 0.6 }, { k: 'doors', w: 0.6 }); else back.push({ k: 'sink', w: 0.86 }, { k: 'doors', w: side - 0.86 });
    back.push({ k: 'oven', w: 0.92 });
  } else if (cfg.layout === 'l') {
    left = 3;
    const s = x1 - RH - 0.92;
    back.push({ k: 'blank', w: 0.64 }, { k: 'doors', w: x1 - RH - 0.64 - 0.8 }, { k: 'drawers', w: 0.8 }, { k: 'range', w: RH * 2 }, { k: 'drawers', w: 0.7 }, { k: 'doors', w: s - 0.7 }, { k: 'fridge', w: 0.92 });
  } else {
    left = 3; right = 3;
    const s = x1 - RH - 0.64;
    back.push({ k: 'blank', w: 0.64 }, { k: 'doors', w: s - 0.8 }, { k: 'drawers', w: 0.8 }, { k: 'range', w: RH * 2 }, { k: 'drawers', w: 0.8 }, { k: 'doors', w: s - 0.8 }, { k: 'blank', w: 0.64 });
  }
  run(back, x0, 1.6 + (cfg.layout === 'straight' ? 0 : 0.35), [false, false]);
  const u0 = 1.6 + (cfg.layout === 'straight' ? 0 : 0.35);
  // stretch of wall that has counter below it
  const wl = cfg.layout === 'straight' ? x0 + 0.92 : x0, wr = cfg.layout === 'u' ? x1 : x1 - 0.92;
  const UX = 0.64; // uppers start here, next to the hood
  b.delay += 0.1;
  if (bookWall) {
    // two slabs opened like a book, spine on the center of the range
    const uv = (x: number, y: number): [number, number] => [0.02 + x / (3.2 * 1.18), 0.03 + (y - top) / (1.6 * 1.28)];
    wallPiece('stone', wl, 0, 0.6, CEIL, 0.02, uv);
    wallPiece('stone', 0, wr, 0.6, CEIL, 0.02, uv);
  } else {
    splash(u0, wl, -RH, UP0); splash(u0, RH, wr, UP0);
    if (cfg.splash !== 'curb') {
      splash(u0, -RH, RH, UP0, 0.86);
      splash(u0, -UX, UX, HOOD_Y + 0.05, UP0);
    }
  }
  b.delay += 0.1;
  b.part(cfg.hood === 'plaster' ? 'hood_plaster' : 'hood_box', at(0, HOOD_Y, bookWall ? 0.02 : 0));
  if (bookWall) { shelf(wl + (cfg.layout === 'straight' ? 0.03 : 0.5), -0.78, true); shelf(0.78, wr - (cfg.layout === 'u' ? 0.5 : 0.03), false); }
  else { uppers(wl, -UX); uppers(UX, wr); }
  if (cfg.layout === 'straight') crown(x0, 0.92, TALL);
  if (cfg.layout !== 'u') crown(x1 - 0.92, 0.92, TALL);

  // window: over the sink on the side run, or floor length when there is no run
  const win = left ? { z: 1.72, y0: 1.07, y1: 2.27, w: 1.5 } : { z: 2.7, y0: 0.06, y1: 2.31, w: 1.9 };
  const wa = win.z - win.w / 2, wb = win.z + win.w / 2;

  if (left) {
    const L = left - COUNTER, sinkAt = left - win.z; // local x of the window center
    b.in(at(x0, 0, left, Math.PI / 2), () => {
      const a = sinkAt - 0.43, rest = left - 0.61 - (a + 0.86);
      run([{ k: 'drawers', w: a }, { k: 'sink', w: 0.86 }, { k: 'panel', w: 0.6 }, { k: 'blank', w: Math.max(0.02, rest - 0.6) }].filter((u) => u.w > 0.015) as Unit[], 0, 0.4, [true, false]);
      b.box('cab', -0.018, 0, 0, 0.018, BASE, FRONT); // finished end
      const trim = 0.1, sl = left - wb - trim, sr = left - wa + trim, uu = 0.4;
      splash(uu, 0, sl, UP0); splash(uu, sl, sr, win.y0 - 0.03); splash(uu, sr, left, UP0);
      void L;
    });
  }
  if (right) {
    b.in(at(x1, 0, 0, -Math.PI / 2), () => {
      const s = right - 0.61 - 0.92;
      run([{ k: 'doors', w: 0.6 }, { k: 'drawers', w: s - 0.6 }, { k: 'fridge', w: 0.92 }], 0.61, 0.9, [false, false]);
      splash(0.9, 0, right - 0.92, UP0);
      if (!bookWall) uppers(UPD, right - 0.92);
      crown(right - 0.92, 0.92, TALL);
      b.box('cab', right, 0, 0, 0.02, CEIL, TALL);
    });
    const u = under[under.length - 1];
    if (!bookWall) { u.pos = [x1 - 0.16, u.pos[1], u.pos[0]]; u.ry = Math.PI / 2; }
  }

  // ----------------------------------------------------------------- island
  const pendants: Vec[] = [];
  const iz = 1.85, iw = 1.06, il = cfg.layout === 'u' ? 2 : 2.5, ix = cfg.layout === 'l' ? 0.25 : 0;
  if (hasIsland) {
    b.delay += 0.25;
    const a = ix - il / 2, z1 = iz + iw, wf = cfg.waterfall, cabD = 0.72, sink = cfg.layout === 'straight';
    // the whole wrapped length comes out of one slab
    const span = il + (wf ? 2 * top : 0.1), k = Math.max(1, span / 3.16);
    const uv = (x: number, z: number): [number, number] => [0.5 + (x - ix) / k / 3.2, 0.5 - (z - iz - iw / 2) / k / 1.6];
    const s = ix - 0.35;
    const hole: Hole[] = sink ? [{ x0: s - 0.36, x1: s + 0.36, z0: iz + 0.09, z1: iz + 0.51, r: 0.03 }] : [];
    const inset = wf ? t : 0.03, ca = a + inset, cw = il - 2 * inset;
    // working side faces the range: turn the units around
    b.in(at(ix + cw / 2, 0, iz + 0.035 + FRONT, Math.PI), () => {
      const n: Unit[] = sink ? [{ k: 'drawers', w: 0.62 }, { k: 'panel', w: 0.6 }, { k: 'sink', w: 0.86 }, { k: 'blank', w: cw - 2.08 }]
        : [{ k: 'drawers', w: cw / 3 }, { k: 'doors', w: cw / 3 }, { k: 'drawers', w: cw / 3 }];
      let x = 0; for (const u of n) { b.delay += 0.05; base('isl', u, x); x += u.w; }
    });
    // seating side: finished panels
    const zs = iz + 0.035 + FRONT;
    b.box('isl', ca, 0, zs, cw, BASE, cabD - FRONT - 0.02);
    const np = 4, pw = cw / np, zf = zs + cabD - FRONT - 0.02;
    for (let i = 0; i < np; i++) face('isl', ca + i * pw, TOE, pw, BASE - TOE - 0.004, zf, null);
    b.box('isl', ca, 0, zf, cw, TOE, 0.022);
    if (!wf) for (const e of [0, 1]) {
      b.in(at(e ? ca + cw : ca, 0, e ? zf : iz + 0.055, e ? Math.PI / 2 : -Math.PI / 2), () => {
        face('isl', 0, TOE, zf - iz - 0.055, BASE - TOE - 0.004, 0, null);
        b.box('isl', 0, 0, 0, zf - iz - 0.055, TOE, 0.02);
      });
    }
    b.delay += 0.2;
    b.push('stone', counterGeometry(a, a + il, iz, z1, top, t, cfg.edge, hole, uv, wf ? ['l', 'r'] : []), at());
    if (wf) for (const e of [-1, 1]) {
      const h = top - t, cx = ix + e * (il / 2 - t / 2), g = new THREE.BoxGeometry(t, h, iw - 0.002), cz = iz + iw / 2;
      b.delay += 0.06;
      b.push('stone', g, at(cx, h / 2, cz), (p, n) => {
        const drop = top - (p.y + h / 2);
        const out = Math.abs(n.x) > 0.5 && n.x * e < 0 ? drop - 0.02 : drop;
        return uv(ix + e * (il / 2 + out), cz + p.z + (Math.abs(n.z) > 0.5 ? Math.sign(n.z) * (p.x * -e + t / 2) : 0));
      });
    }
    if (sink) { b.part('sink_under', at(s, top - t, iz + 0.3)); b.part(faucet, at(s, top, iz + 0.6, Math.PI)); }
    b.delay += 0.15;
    b.part('bowl', at(ix + (sink ? 0.75 : 0.35), top, iz + 0.55));
    const seats = il > 2.2 ? 3 : 2, gap = (il - 0.5) / seats;
    for (let i = 0; i < seats; i++) { b.delay += 0.05; b.part('stool', at(ix + (i - (seats - 1) / 2) * gap, 0, z1 + 0.06, Math.PI + (i - 1) * 0.08)); }
    b.delay += 0.1;
    const zp = iz + iw / 2;
    if (cfg.door === 'slab') { b.part('pendant_linear', at(ix, CEIL, zp)); for (const q of [-0.6, 0, 0.6]) pendants.push([ix + q, CEIL - 0.98, zp]); }
    else for (let i = 0; i < seats; i++) {
      const x = ix + (i - (seats - 1) / 2) * (il / seats);
      b.part(cfg.door === 'raised' ? 'pendant_dome' : 'pendant_globe', at(x, CEIL, zp));
      pendants.push([x, CEIL - (cfg.door === 'raised' ? 0.96 : 0.98), zp]);
    }
  }

  // -------------------------------------------------------------- lived-in
  b.delay += 0.1;
  b.part('kettle', at(-0.22, 0.965, 0.42, 0.5));
  if (cfg.layout === 'straight') { b.part('canisters', at(wl + 0.32, top, 0.24)); b.part('board', at(wr - 0.3, top, 0.09)); }
  else { b.part('board', at(-0.78, top, 0.1)); b.part('canisters', at(0.85, top, 0.24)); b.part('vase', at(x0 + 0.34, top, left - 0.35)); b.part('plant', at(x0 + 0.3, top, 0.36)); }
  if (!hasIsland && cfg.layout === 'straight') b.part('vase', at(wr - 0.2, top, 0.3));

  // ------------------------------------------------------------------ room
  b.delay = -9; // already there
  const plane = (mat: string, w: number, h: number, m: THREE.Matrix4, k: number) => b.push(mat, new THREE.PlaneGeometry(w, h), m, (p) => [p.x / k, p.y / k]);
  const flat = (rx: number, x: number, y: number, z: number) => new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z);
  plane('floor', W, DEPTH, flat(-Math.PI / 2, 0, 0, DEPTH / 2), 2.6);
  plane('ceiling', W, DEPTH, flat(Math.PI / 2, 0, CEIL, DEPTH / 2), 1);
  plane('wall', W, CEIL, at(0, CEIL / 2, 0), 1);
  plane('wall', DEPTH, CEIL, at(x1, CEIL / 2, DEPTH / 2, -Math.PI / 2), 1);
  plane('wall', W, CEIL, at(0, CEIL / 2, DEPTH, Math.PI), 1);
  const T = 0.16;
  b.box('sunwall', x0 - T, 0, 0, T, win.y0, DEPTH);
  b.box('sunwall', x0 - T, win.y1, 0, T, CEIL - win.y1 + 4, DEPTH);
  b.box('sunwall', x0 - T, win.y0, 0, T, win.y1 - win.y0, wa);
  b.box('sunwall', x0 - T, win.y0, wb, T, win.y1 - win.y0, DEPTH - wb);
  b.part(left ? (steelWin ? 'window_steel' : 'window_classic') : 'window_tall', at(x0, win.y0, win.z, Math.PI / 2));
  b.push('view', new THREE.PlaneGeometry(9, 5.4), at(x0 - 2.6, 1.7, win.z + 0.3, Math.PI / 2));
  const bs = (x: number, z: number, w: number, d: number) => b.box('trimwall', x, 0, z, w, 0.13, d, 0.004);
  if (cfg.layout === 'u') bs(x1 - 0.016, right + 0.02, 0.016, DEPTH - right - 0.02); else bs(x1 - 0.016, TALL, 0.016, DEPTH - TALL);
  if (left) bs(x0, left + 0.03, 0.016, DEPTH - left - 0.03); else { bs(x0, TALL, 0.016, wa - 0.11 - TALL); bs(x0, wb + 0.11, 0.016, DEPTH - wb - 0.11); }
  for (const x of [-0.32, 0, 0.32].map((q) => q * W)) for (const z of [0.95, 3.9]) {
    b.push('can', new THREE.CylinderGeometry(0.045, 0.045, 0.004, 20), at(x, CEIL - 0.002, z));
  }

  // --------------------------------------------------------------- cameras
  const views: View[] = [
    { id: 'room', label: 'Room', pos: cfg.layout === 'u' ? [1.25, 1.6, 5.75] : [2.1, 1.58, 5.55], target: [-0.2, 1.08, 1.1] },
    ...(hasIsland ? [{ id: 'island', label: 'Island', pos: [ix + il / 2 + 1.05, 1.42, iz + iw + 1.35] as Vec, target: [ix + 0.1, 0.72, iz + 0.45] as Vec }] : []),
    { id: 'range', label: 'Range wall', pos: hasIsland ? [0.28, 1.52, 2.66] : [0.35, 1.5, 2.9], target: [0, 1.4, 0] },
    left ? { id: 'sink', label: 'Sink', pos: [x0 + 2.05, 1.62, 1.35], target: [x0 + 0.25, 1.16, 1.78] }
      : hasIsland ? { id: 'sink', label: 'Sink', pos: [ix - 1.35, 1.6, 0.95], target: [ix - 0.25, 0.92, iz + 0.4] }
        : { id: 'sink', label: 'Sink', pos: [1.75, 1.5, 1.75], target: [0.95, 1.0, 0.2] },
    hasIsland
      ? { id: 'edge', label: 'Edge', pos: [ix + il / 2 + 0.42, 1.12, iz + iw + 0.42], target: [ix + il / 2 - 0.12, top - 0.05, iz + iw - 0.1] }
      : { id: 'edge', label: 'Edge', pos: [RH + 0.6, 1.14, 1.32], target: [RH + 0.42, top - 0.03, 0.6] },
  ];
  const meshes = b.build();
  let end = 0;
  for (const m of meshes) { const d = m.geo.getAttribute('aD'); for (let i = 0; i < d.count; i += 24) end = Math.max(end, d.getX(i)); }
  return { meshes, meta: { x0, x1, views, pendants, under, window: { z: win.z, y0: win.y0, y1: win.y1, w: win.w }, end } };
}
