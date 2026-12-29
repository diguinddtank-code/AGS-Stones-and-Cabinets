'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Box, RotateCcw } from 'lucide-react';
import { DESIGNS, encodeConfig } from '@/lib/kitchenDesign/catalog';

// A kitchen that builds itself out of its floor plan (rendered in Blender by
// scripts/blender/assembly_render.py from the studio's own geometry).
// Desktop: the section pins and scrolling runs the film. Phones and short
// windows: it plays once when it comes into view. Without video, or with
// reduced motion, the finished kitchen is simply there.

const DIR = '/images/kitchen-design/build';
const PIN = '(min-width: 1180px) and (min-height: 680px)'; // same query as .dst-track in globals.css

const steps = [
  { at: 0, title: 'Start from the plan', text: '3 signature kitchens: transitional, contemporary and classic layouts.' },
  { at: 0.2, title: 'Set the cabinets', text: 'Door style, color and hardware, on the walls and on the island.' },
  { at: 0.53, title: 'Lay the stone', text: '15 premium stones: quartz, quartzite, granite and marble.' },
  { at: 0.8, title: 'Turn on the lights', text: 'See how your stone looks by day and in the evening, then send it to us for a price.' },
];

const stones = [
  { id: 'calacatta-gold', name: 'Calacatta Gold', type: 'quartz' },
  { id: 'taj-mahal', name: 'Taj Mahal', type: 'quartzite' },
  { id: 'black-galaxy', name: 'Black Galaxy', type: 'granite' },
  { id: 'macaubas-blue', name: 'Macaubas Blue', type: 'quartzite' },
];
const buckhead = DESIGNS[0].config;

export default function DesignStudioTeaser() {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [film, setFilm] = useState(false); // the film is loaded and on screen
  const [scrubs, setScrubs] = useState(false);
  const [step, setStep] = useState(steps.length - 1);
  const [done, setDone] = useState(true);
  const [stone, setStone] = useState(0);
  const [under, setUnder] = useState(0); // stone being covered by the new one

  const show = useCallback((p: number) => {
    let i = steps.length - 1;
    while (i && p < steps[i].at) i--;
    setStep(i);
    setDone(p > 0.985);
    if (bar.current) bar.current.style.transform = `scaleY(${p})`;
  }, []);

  useEffect(() => {
    const v = video.current, t = track.current, s = stage.current;
    if (!v || !t || !s) return;
    const conn = (navigator as any).connection;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || (conn && (conn.saveData || /2g/.test(conn.effectiveType || '')))) return;

    const pin = window.matchMedia(PIN);
    let raf = 0, near = false, ready = false, played = false, cur = 0;

    const target = () => {
      const r = t.getBoundingClientRect(), vh = window.innerHeight;
      // starts as the section settles in, and leaves some scroll for the finished kitchen
      return Math.max(0, Math.min(1, (vh * 0.35 - r.top) / ((r.height - vh * 0.65) * 0.86)));
    };
    const tick = () => {
      raf = 0;
      if (!ready || !pin.matches) return;
      const to = target();
      cur += (to - cur) * 0.16;
      if (Math.abs(to - cur) < 0.002) cur = to;
      if (!v.seeking) { v.currentTime = Math.min(cur, 0.999) * v.duration; show(cur); }
      if (cur !== to || v.seeking) raf = requestAnimationFrame(tick);
    };
    const wake = () => { if (near && !raf) raf = requestAnimationFrame(tick); };

    const onReady = () => {
      if (ready) return;
      ready = true; setFilm(true); setScrubs(pin.matches);
      if (pin.matches) { cur = target(); show(cur); wake(); } else show(0);
    };
    const onTime = () => { if (!pin.matches && !v.paused) show(v.currentTime / v.duration); };
    const onEnd = () => { if (!pin.matches) show(1); };
    const onMode = () => {
      if (!ready) return;
      setScrubs(pin.matches);
      if (pin.matches) { v.pause(); wake(); } else { played = true; show(1); }
    };

    // fetch the film one and a half screens ahead of the section
    const load = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      if (!near) return;
      if (!v.src) { v.src = `/videos/kitchen-build-${window.innerWidth < 768 ? 'mobile' : pin.matches ? 'scrub' : 'desktop'}.mp4`; v.load(); }
      wake();
    }, { rootMargin: '150% 0px' });
    const play = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || pin.matches || played) return;
      const go = () => { if (played) return; played = true; v.play().catch(() => { setFilm(false); show(1); }); };
      if (ready) go(); else v.addEventListener('loadeddata', go, { once: true });
    }, { threshold: 0.45 });

    load.observe(t); play.observe(s);
    v.addEventListener('loadeddata', onReady);
    v.addEventListener('timeupdate', onTime);
    v.addEventListener('ended', onEnd);
    pin.addEventListener('change', onMode);
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    return () => {
      cancelAnimationFrame(raf); load.disconnect(); play.disconnect();
      v.removeEventListener('loadeddata', onReady);
      v.removeEventListener('timeupdate', onTime);
      v.removeEventListener('ended', onEnd);
      pin.removeEventListener('change', onMode);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
    };
  }, [show]);

  const pick = (i: number) => { if (i !== stone) { setUnder(stone); setStone(i); } };
  const replay = () => { const v = video.current; if (!v) return; setStone(0); setUnder(0); show(0); v.currentTime = 0; v.play().catch(() => show(1)); };
  const href = stone ? `/kitchen-design?k=${encodeConfig({ ...buckhead, stone: stones[stone].id })}` : '/kitchen-design';

  return (
    <section data-expand className="relative bg-primary text-white" aria-labelledby="dst-title">
      <div ref={track} className="dst-track">
        <div className="dst-pin relative overflow-hidden py-20 md:py-24">
          <div className="dst-grid pointer-events-none absolute inset-0 opacity-[0.07]" />

          <div className="container relative mx-auto grid max-w-7xl items-center gap-x-10 gap-y-7 px-5 md:px-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div className="lg:self-end">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-secondary">
                <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-secondary opacity-60 motion-reduce:hidden" /><span className="relative inline-flex h-2 w-2 rounded-full bg-secondary" /></span>
                New · 3D Kitchen Design Studio
              </span>
              <h2 id="dst-title" className="dst-h mt-5 font-serif text-4xl font-bold leading-[1.1] xl:text-5xl">
                See your kitchen in 3D before we cut a single slab.
              </h2>
              <p className="dst-p mt-4 max-w-xl text-base leading-relaxed text-white/70 xl:text-lg">
                Pick a layout, try our stones on the island, swap cabinet colors and hardware, then turn the lights down for the evening. When it feels right, send it to us for exact pricing.
              </p>
            </div>

            <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 xl:-mr-10">
              <div ref={stage} className="dst-stage relative mx-auto aspect-[8/7] w-full">
                {stones.map((s, i) => (i === 0 || (done && i !== 0)) && (
                  <Image
                    key={i === stone ? `${s.id}-on` : s.id}
                    src={`${DIR}/${s.id}.webp`}
                    alt={i === stone ? `Concept render of a kitchen model with ${s.name} ${s.type} on the island, counters and backsplash` : ''}
                    fill sizes="(min-width: 1024px) 60vw, 100vw"
                    className={`object-contain ${i === stone ? `z-20 ${stone !== under ? 'dst-wipe' : ''}` : i === under ? 'z-10' : 'invisible'}`}
                  />
                ))}
                <video ref={video} muted playsInline preload="none" aria-hidden="true" tabIndex={-1}
                  className={`pointer-events-none absolute inset-0 z-30 h-full w-full object-contain transition-opacity duration-300 ${film && !done ? 'opacity-100' : 'opacity-0'}`} />
                <span className="absolute bottom-0 left-0 z-40 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-bold text-primary shadow-lg">
                  <Box className="h-3.5 w-3.5 text-secondary" /> Concept render
                </span>
                {film && !scrubs && done && (
                  <button type="button" onClick={replay} aria-label="Play the build again" className="absolute bottom-0 right-0 z-40 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20">
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="relative mt-2 min-h-[84px] sm:min-h-[44px]">
                <div role="group" aria-label="Try a stone on this kitchen"
                  className={`flex flex-wrap justify-center gap-2 transition duration-500 ${done ? 'opacity-100' : 'invisible translate-y-3 opacity-0'}`}>
                  {stones.map((s, i) => (
                    <button key={s.id} type="button" onClick={() => pick(i)} aria-pressed={i === stone}
                      className={`flex min-h-[40px] items-center gap-2 rounded-full py-1 pl-1.5 pr-3.5 text-xs font-semibold transition ${i === stone ? 'bg-white text-primary shadow-xl' : 'bg-white/10 text-white hover:bg-white/20'}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/textures/stones/${s.id}-swatch.webp`} alt="" loading="lazy" decoding="async" className="h-7 w-10 rounded-full object-cover" />
                      {s.name}
                    </button>
                  ))}
                </div>
                <p aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-2.5 text-center text-xs text-white/60 transition-opacity duration-300 ${film && !done ? 'opacity-100' : 'opacity-0'}`}>{scrubs ? 'Keep scrolling to build it' : steps[step].title}</p>
              </div>
            </div>

            <div className="lg:self-start">
              <ol className="dst-steps relative space-y-4 pl-6">
                <span aria-hidden="true" className="absolute bottom-1 left-0 top-1 w-0.5 rounded-full bg-white/15"><span ref={bar} className="block h-full w-full origin-top rounded-full bg-secondary" /></span>
                {steps.map((s, i) => (
                  <li key={s.title} className={`transition-opacity duration-500 ${done || i === step ? 'opacity-100' : i < step ? 'opacity-70' : 'opacity-40'}`}>
                    <span className="block text-[15px] font-semibold">{s.title}</span>
                    <span className="block text-sm leading-relaxed text-white/65">{s.text}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link href={href} className="group inline-flex items-center justify-center gap-2 rounded-full bg-secondary px-7 py-4 text-sm font-bold text-white shadow-xl shadow-secondary/25 transition hover:brightness-110">
                  Launch the 3D designer <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <span className="inline-flex items-center justify-center text-xs text-white/60 sm:justify-start">Free · works on phone and desktop</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
