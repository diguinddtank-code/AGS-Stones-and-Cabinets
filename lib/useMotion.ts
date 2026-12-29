'use client';

import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { gsap as Gsap } from 'gsap';
import type { ScrollTrigger as ST } from 'gsap/ScrollTrigger';

export interface Motion { gsap: typeof Gsap; ScrollTrigger: typeof ST }

// GSAP is only decoration, so it never competes with the first paint: it is
// fetched once the page has loaded and gone quiet, or on the first scroll,
// touch or pointer move, whichever comes first.
let motion: Promise<Motion> | null = null;
export const loaded: { current: Motion | null } = { current: null };

const WAKE = ['scroll', 'pointerdown', 'pointermove', 'touchstart', 'keydown', 'wheel'];

const settled = () => new Promise<void>((resolve) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const go = () => {
    WAKE.forEach((e) => window.removeEventListener(e, go, true));
    clearTimeout(timer);
    resolve();
  };
  WAKE.forEach((e) => window.addEventListener(e, go, { capture: true, passive: true }));
  const idle = () => {
    const w = window as any;
    timer = setTimeout(() => (w.requestIdleCallback ? w.requestIdleCallback(go, { timeout: 2000 }) : go()), 1200);
  };
  if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle, { once: true });
});

export function loadMotion(): Promise<Motion> {
  motion ??= settled()
    .then(() => Promise.all([import('gsap'), import('gsap/ScrollTrigger')]))
    .then(([g, s]) => {
      g.gsap.registerPlugin(s.ScrollTrigger);
      return (loaded.current = { gsap: g.gsap, ScrollTrigger: s.ScrollTrigger });
    });
  motion.catch(() => { motion = null; });
  return motion;
}

// Setups run one per task, so taps and scrolling get a turn in between.
const jobs: (() => boolean | void)[] = [];
let busy = false, dirty = false;
function next(m: Motion) {
  const job = jobs.shift();
  if (job) {
    try { if (job() !== false) dirty = true; } catch (err) { console.warn('[motion]', err); }
    setTimeout(() => next(m), 0);
    return;
  }
  busy = false;
  // sections register in any order; put triggers in page order at the end
  if (dirty) { dirty = false; m.ScrollTrigger.sort(); m.ScrollTrigger.refresh(); }
}
/** Return false from a job that added nothing, so positions are not measured again. */
export function enqueue(m: Motion, job: () => boolean | void) {
  jobs.push(job);
  if (!busy) { busy = true; setTimeout(() => next(m), 0); }
}

/**
 * Runs `setup` once GSAP is in, scoped to `scope`, and reverts it on unmount.
 * Returns a runner for event handlers: it does nothing until GSAP is ready.
 */
export function useMotion(setup: (m: Motion) => void, scope: RefObject<HTMLElement>) {
  const ctx = useRef<gsap.Context | null>(null);
  const fn = useRef(setup);
  useEffect(() => {
    let on = true;
    loadMotion().then((m) => {
      enqueue(m, () => {
        if (on && scope.current) ctx.current = m.gsap.context(() => fn.current(m), scope.current);
      });
    }).catch(() => {});
    return () => { on = false; ctx.current?.revert(); ctx.current = null; };
  }, [scope]);
  return useCallback((f: (m: Motion) => void) => { const m = loaded.current; if (m && ctx.current) ctx.current.add(() => f(m)); }, []);
}
