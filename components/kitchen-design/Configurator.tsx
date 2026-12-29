'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { Camera, Check, ChevronRight, Layers, LayoutGrid, Link2, Moon, MousePointer2, Palette, SlidersHorizontal, Sun } from 'lucide-react';
import {
  CABINET_FINISHES, DESIGNS, DOORS, EDGES, HARDWARE, HOODS, LAYOUTS, PULLS, SPLASHES, STONES, SURFACE_FINISHES,
  decodeConfig, describe, encodeConfig, finishById, hardwareById, stoneById, stoneSwatch,
  type KitchenConfig, type StoneCategory,
} from '@/lib/kitchenDesign/catalog';
import type { Pick, Quality, SceneHandle } from './three/KitchenScene';
import { DoorIcon, EdgeIcon, HoodIcon, PlanIcon, PullIcon, SplashIcon } from './icons';
import DesignQuoteForm from './DesignQuoteForm';

const KitchenScene = dynamic(() => import('./three/KitchenScene'), { ssr: false });

type Tab = 'layout' | 'stone' | 'cabinets' | 'details';
const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'layout', label: 'Layout', icon: LayoutGrid }, { id: 'stone', label: 'Stone', icon: Layers }, { id: 'cabinets', label: 'Cabinets', icon: Palette }, { id: 'details', label: 'Details', icon: SlidersHorizontal },
];
const PICK_TAB: Record<Pick, [Tab, string]> = {
  stone: ['stone', 'st-stone'], cab: ['cabinets', 'st-perimeter'], isl: ['cabinets', 'st-island'],
  hardware: ['cabinets', 'st-hardware'], splash: ['details', 'st-splash'], hood: ['details', 'st-hood'],
};
const VIEWS = [['room', 'Room'], ['island', 'Island'], ['range', 'Range wall'], ['sink', 'Sink'], ['edge', 'Edge']] as const;
const METAL: Record<string, string> = {
  brass: 'linear-gradient(100deg,#8d6a30,#e6c98c 38%,#b08a48 62%,#d9b873)',
  black: 'linear-gradient(100deg,#0e0e0f,#47474a 38%,#161617 62%,#2d2d2f)',
  nickel: 'linear-gradient(100deg,#8f9295,#f3f4f5 38%,#a9adb0 62%,#dfe1e3)',
};
const POSTERS = ['calacatta-gold', 'nero-marquina', 'taj-mahal', 'super-white', 'calacatta-viola'];

const tier = (n: number) => <span aria-label={`Price level ${n} of 4`}>{'$'.repeat(n)}<span className="opacity-30">{'$'.repeat(4 - n)}</span></span>;

function Group({ id, title, value, children }: { id?: string; title: string; value?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-4 py-3.5 first:pt-0">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h3 className="font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-stone-500">{title}</h3>
        {value && <span className="truncate text-[11px] text-stone-500">{value}</span>}
      </div>
      {children}
    </section>
  );
}

function Tile({ on, onClick, label, note, children, className = '' }: { on: boolean; onClick: () => void; label: string; note?: string; children?: React.ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`relative flex min-h-[44px] items-center gap-3 rounded-xl border p-3 text-left text-primary transition ${on ? 'border-secondary bg-amber-50/60 ring-1 ring-secondary/40' : 'border-stone-200 bg-white hover:border-stone-300 hover:shadow-sm'} ${className}`}>
      {children}
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold leading-tight">{label}</span>
        {note && <span className={`mt-0.5 block text-[11px] leading-snug text-stone-500`}>{note}</span>}
      </span>
    </button>
  );
}

function Switch({ on, onChange, label, note }: { on: boolean; onChange: (v: boolean) => void; label: string; note: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-4 py-2.5 text-left">
      <span><span className="block text-[13px] font-semibold text-primary">{label}</span><span className="block text-[11px] text-primary/55">{note}</span></span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${on ? 'border-secondary bg-secondary' : 'border-stone-300 bg-stone-200'}`}>
        <span className={`absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition-all duration-300 ${on ? 'left-[23px]' : 'left-[3px]'}`} />
      </span>
    </button>
  );
}

export default function Configurator() {
  const [config, setConfig] = useState<KitchenConfig>(DESIGNS[0].config);
  const [tab, setTab] = useState<Tab>('layout');
  const [evening, setEvening] = useState(false);
  const [view, setView] = useState({ id: 'room', n: 0 });
  const [quality, setQuality] = useState<Quality | null>(null);
  const [still, setStill] = useState(false);
  const [ready, setReady] = useState(false);
  const [interacted, setInteracted] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [filter, setFilter] = useState<'All' | StoneCategory>('All');
  const [toast, setToast] = useState<string | null>(null);
  const handleRef = useRef<SceneHandle | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const saved = decodeConfig(q.get('k') ?? '') ?? DESIGNS.find((d) => d.id === q.get('design'))?.config;
    const stone = STONES.find((s) => s.id === q.get('stone'))?.id;
    if (saved || stone) setConfig({ ...(saved ?? DESIGNS[0].config), ...(stone ? { stone } : {}) });
    setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    setQuality(window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4 ? 'low' : 'high');
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(id);
  }, [toast]);

  const stone = stoneById(config.stone);
  const set = (p: Partial<KitchenConfig>, v?: string) => {
    setConfig((c) => ({ ...c, ...p }));
    if (v) setView((s) => (s.id === v ? s : { id: v, n: s.n + 1 }));
  };
  const close = config.hasIsland ? 'island' : 'range';
  const go = (id: string) => setView((s) => ({ id, n: s.n + 1 }));
  const summary = useMemo(() => describe(config), [config]);
  const design = DESIGNS.find((d) => encodeConfig(d.config) === encodeConfig(config));
  const views = VIEWS.filter(([id]) => id !== 'island' || config.hasIsland);

  // a finished render of this exact kitchen, if we have one, holds the stage while 3D loads
  const poster = POSTERS.includes(config.stone) && encodeConfig({ ...config, stone: DESIGNS[0].config.stone }) === encodeConfig(DESIGNS[0].config);
  const [opened, setOpened] = useState<boolean | null>(null); // how the stage opened, fixed once ready

  const capture = () => handleRef.current?.capture() ?? null;
  const save = () => {
    const url = capture();
    if (!url) return;
    const a = document.createElement('a');
    a.href = url; a.download = `ags-kitchen-${config.stone}.jpg`; a.click();
    setToast('Picture saved');
  };
  const share = async () => {
    const url = `${window.location.origin}/kitchen-design?k=${encodeConfig(config)}`;
    try {
      if (navigator.share && window.innerWidth < 768) await navigator.share({ title: 'My kitchen, AGS Stones', url });
      else { await navigator.clipboard.writeText(url); setToast('Link copied'); }
    } catch { /* closed the share sheet */ }
  };
  const posterRef = useRef(poster); posterRef.current = poster;
  const onReady = useCallback(() => { setOpened(posterRef.current); setReady(true); }, []);
  const onInteract = useCallback(() => setInteracted(true), []);
  const onPick = useCallback((p: Pick) => {
    const [t, id] = PICK_TAB[p];
    setTab(t);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = document.getElementById(id), box = panelRef.current;
      if (el && box && window.innerWidth >= 1024) box.scrollTo({ top: el.offsetTop - box.offsetTop - 16, behavior: 'smooth' });
    }));
  }, []);

  const stones = STONES.filter((s) => filter === 'All' || s.category === filter);
  const swatches = (key: 'perimeter' | 'island') => (
    <div className="flex flex-wrap gap-2.5">
      {CABINET_FINISHES.map((f) => {
        const on = config[key] === f.id;
        return (
          <button key={f.id} type="button" onClick={() => set({ [key]: f.id })} aria-label={f.name} aria-pressed={on} title={f.name}
            className={`h-11 w-11 rounded-full ring-offset-2 transition ${on ? 'ring-2 ring-secondary' : 'ring-1 ring-stone-200 hover:ring-stone-400'}`}
            style={f.texture ? { backgroundImage: `url(${f.texture})`, backgroundSize: '320%' } : { background: f.color }} />
        );
      })}
    </div>
  );

  const panel = {
    layout: (
      <>
        <Group title="Start from a kitchen we designed" value={design?.name}>
          <div className="space-y-2.5">
            {DESIGNS.map((d) => {
              const on = d === design;
              return (
                <button key={d.id} type="button" aria-pressed={on} onClick={() => { setConfig(d.config); go('room'); }} className={`group flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${on ? 'border-secondary bg-amber-50/60 shadow-md shadow-secondary/10' : 'border-stone-200 bg-white hover:border-stone-300 hover:shadow-sm'}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={stoneSwatch(d.config.stone)} alt="" className="h-16 w-[88px] shrink-0 rounded-xl object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-secondary">{d.style}</span>
                    <span className="block font-serif text-lg font-semibold leading-tight text-primary">{d.name}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-stone-500">{d.tagline}</span>
                  </span>
                  {on && <Check className="h-4 w-4 shrink-0 text-secondary" />}
                </button>
              );
            })}
          </div>
        </Group>
        <Group title="Or draw your own" value={LAYOUTS.find((l) => l.id === config.layout)?.name}>
          <div className="grid grid-cols-3 gap-1.5">
            {LAYOUTS.map((l) => <Tile key={l.id} on={config.layout === l.id} onClick={() => { set({ layout: l.id }); go('room'); }} label={l.name} note={l.note} className="flex-col !items-start"><PlanIcon id={l.id} island={config.hasIsland} className="h-14 w-full" /></Tile>)}
          </div>
          <div className="mt-3 divide-y divide-primary/10">
            <Switch on={config.hasIsland} onChange={(v) => { set({ hasIsland: v }); go('room'); }} label="Island" note="Seating on one side, storage on the other" />
            {config.hasIsland && <Switch on={config.waterfall} onChange={(v) => set({ waterfall: v }, 'island')} label="Waterfall ends" note="The slab folds at the corner and runs to the floor" />}
          </div>
        </Group>
      </>
    ),
    stone: (
      <Group id="st-stone" title={stone.name} value={`${stone.category}, ${stone.origin === 'Engineered' ? 'engineered' : stone.origin}`}>
        <p className="text-[13px] leading-relaxed text-primary/75">{stone.blurb}</p>
        <div className="-mx-5 lg:sticky lg:-top-5 lg:z-10 mt-4 flex gap-1.5 overflow-x-auto bg-white px-5 py-2 [scrollbar-width:none]">
          {(['All', 'Quartz', 'Quartzite', 'Granite', 'Marble'] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f} className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${filter === f ? 'bg-primary text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'}`}>{f}</button>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {stones.map((s) => {
            const on = s.id === config.stone;
            return (
              <button key={s.id} type="button" aria-pressed={on} onClick={() => set({ stone: s.id }, interacted ? undefined : close)} className={`group overflow-hidden rounded-xl border bg-white text-left transition ${on ? 'border-secondary ring-2 ring-secondary/30' : 'border-stone-200 hover:border-stone-300'}`}>
                <span className={"relative block aspect-[2/1] overflow-hidden"}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={stoneSwatch(s.id)} alt={`${s.name} ${s.category}`} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]" />
                  {on && <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-secondary text-white shadow"><Check className="h-3 w-3" /></span>}
                </span>
                <span className="flex items-baseline justify-between gap-2 px-2.5 pt-2 text-[13px] font-semibold text-primary"><span className="truncate">{s.name}</span><span className="text-[11px] font-normal text-primary/60">{tier(s.tier)}</span></span>
                <span className="block px-2.5 pb-2 text-[11px] text-stone-500">{s.category}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-5 text-[11px] leading-relaxed text-primary/55">On-screen colors are digital renderings. Natural stone varies from slab to slab, so come pick your exact slab at our Duluth showroom.</p>
      </Group>
    ),
    cabinets: (
      <>
        <Group title="Door style" value={DOORS.find((d) => d.id === config.door)?.note}>
          <div className="grid grid-cols-4 gap-1.5">
            {DOORS.map((d) => <Tile key={d.id} on={config.door === d.id} onClick={() => set({ door: d.id }, 'range')} label={d.name} className="flex-col !items-start !gap-2 !p-2.5"><DoorIcon id={d.id} className="h-12" /></Tile>)}
          </div>
        </Group>
        <Group id="st-perimeter" title="Wall cabinets" value={finishById(config.perimeter).name}>{swatches('perimeter')}</Group>
        {config.hasIsland && <Group id="st-island" title="Island" value={finishById(config.island).name}>{swatches('island')}</Group>}
        <Group id="st-hardware" title="Hardware" value={hardwareById(config.hardware).name}>
          <div className="grid grid-cols-3 gap-1.5">
            {HARDWARE.map((h) => (
              <button key={h.id} type="button" aria-pressed={config.hardware === h.id} aria-label={h.name} title={h.name} onClick={() => set({ hardware: h.id })}
                className={`h-9 rounded-full shadow-inner ring-offset-2 transition ${config.hardware === h.id ? 'ring-2 ring-secondary' : ''}`} style={{ background: METAL[h.id] ?? h.color }} />
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {PULLS.map((p) => <Tile key={p.id} on={config.pull === p.id} onClick={() => set({ pull: p.id }, 'range')} label={p.name}><PullIcon id={p.id} className="h-5 shrink-0" /></Tile>)}
          </div>
        </Group>
      </>
    ),
    details: (
      <>
        <Group title="Edge profile" value={EDGES.find((e) => e.id === config.edge)?.note}>
          <div className="grid grid-cols-2 gap-1.5">
            {EDGES.map((e) => <Tile key={e.id} on={config.edge === e.id} onClick={() => set({ edge: e.id }, 'edge')} label={e.name}><EdgeIcon id={e.id} className="h-9 shrink-0" /></Tile>)}
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {config.edge === 'mitered'
              ? <p className="col-span-2 py-2 text-[11px] text-primary/55">A mitered edge is folded from the slab itself, so the vein turns the corner.</p>
              : ([2, 3] as const).map((n) => <Tile key={n} on={config.thickness === n} onClick={() => set({ thickness: n }, 'edge')} label={`${n} cm slab`} note={n === 2 ? '3/4 inch' : '1 1/4 inch'} />)}
          </div>
        </Group>
        <Group title="Surface finish">
          <div className="grid grid-cols-3 gap-1.5">
            {SURFACE_FINISHES.map((f) => <Tile key={f.id} on={config.finish === f.id} onClick={() => set({ finish: f.id }, 'edge')} label={f.name} note={f.note} className="!items-start" />)}
          </div>
        </Group>
        <Group id="st-splash" title="Backsplash">
          <div className="grid grid-cols-2 gap-1.5">
            {SPLASHES.map((s) => <Tile key={s.id} on={config.splash === s.id} onClick={() => set({ splash: s.id }, 'range')} label={s.name} note={s.note} className="flex-col !items-start !gap-2"><SplashIcon id={s.id} className="h-10" /></Tile>)}
          </div>
        </Group>
        <Group id="st-hood" title="Range hood">
          <div className="grid grid-cols-2 gap-1.5">
            {HOODS.map((h) => <Tile key={h.id} on={config.hood === h.id} onClick={() => set({ hood: h.id }, 'range')} label={h.name}><HoodIcon id={h.id} className="h-10" /></Tile>)}
          </div>
        </Group>
      </>
    ),
  }[tab];

  const tool = 'flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-primary shadow-md ring-1 ring-black/5 transition hover:bg-white';

  return (
    <section id="studio" aria-label="Kitchen design studio" className="relative bg-white lg:flex lg:h-[calc(100svh-var(--kd-header,96px))] lg:min-h-[620px]">
      <div ref={stage} data-lenis-prevent className="sticky top-[var(--kd-header,72px)] z-10 h-[52svh] min-h-[300px] w-full overflow-hidden bg-[#cfc8bd] lg:relative lg:top-0 lg:h-full lg:flex-1">
        {quality && (
          <KitchenScene config={config} evening={evening} viewId={view.id} viewNonce={view.n} quality={quality} still={still} settle={!poster}
            onQuality={setQuality} onReady={onReady} onInteract={onInteract} onPick={onPick} handleRef={handleRef} />
        )}
        {(opened ?? poster) && (
          <Image src={`/images/kitchen-design/studio-${config.stone}.webp`} alt="Kitchen rendered in the 3D studio" fill priority sizes="(max-width: 1024px) 100vw, 70vw"
            className={`pointer-events-none object-cover transition-opacity duration-1000 ${ready ? 'opacity-0' : ''}`} />
        )}
        {/* otherwise two halves of a slab, which part when the room is ready */}
        <div aria-hidden={ready} className="pointer-events-none absolute inset-0">
          {!(opened ?? poster) && [0, 1].map((i) => (
            <div key={i} className={`absolute inset-y-0 w-1/2 bg-cover transition-transform duration-[1400ms] ease-[cubic-bezier(.77,0,.18,1)] motion-reduce:duration-0 ${i ? 'right-0' : 'left-0 -scale-x-100'}`}
              style={{ backgroundImage: 'url(/textures/stones/calacatta-gold-1280.webp)', backgroundPosition: 'left center', transform: `${ready ? `translateX(${i ? 101 : -101}%) ` : ''}scaleX(${i ? 1 : -1})` }} />
          ))}
          <p className={`absolute left-3 top-3 rounded-full bg-primary/85 px-4 py-2 text-xs font-semibold text-white transition-opacity duration-300 sm:left-6 sm:top-6 ${ready ? 'opacity-0' : ''}`} role="status">{ready ? '' : 'Preparing the live 3D room'}</p>
        </div>

        <div className={`transition-opacity duration-700 ${ready ? '' : 'pointer-events-none opacity-0'}`}>
          <div className="pointer-events-none absolute left-3 top-3 z-10 rounded-2xl bg-white/90 px-3.5 py-2 shadow-md ring-1 ring-black/5 sm:left-5 sm:top-5">
            <p className="font-serif text-sm font-semibold text-primary sm:text-base">{design?.name ?? 'Your kitchen'}</p>
            <p className="text-[11px] text-stone-500">{stone.name} {stone.category.toLowerCase()}</p>
          </div>
          <div className="absolute right-3 top-3 z-10 flex flex-col gap-2 sm:right-5 sm:top-5">
            <button type="button" className={tool} onClick={() => setEvening((e) => !e)} aria-label={evening ? 'See it by day' : 'See it at night'} title={evening ? 'Day' : 'Night'}>{evening ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}</button>
            <button type="button" className={tool} onClick={save} aria-label="Save picture" title="Save picture"><Camera className="h-[18px] w-[18px]" /></button>
            <button type="button" className={tool} onClick={share} aria-label="Copy link" title="Copy link"><Link2 className="h-[18px] w-[18px]" /></button>
          </div>
          <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center px-3 sm:bottom-5">
            <div role="group" aria-label="Camera" className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-white/90 p-1 shadow-lg ring-1 ring-black/5 [scrollbar-width:none]">
              {views.map(([id, label]) => (
                <button key={id} type="button" onClick={() => go(id)} aria-pressed={view.id === id} className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition sm:px-4 sm:text-xs ${view.id === id ? 'bg-primary text-white' : 'text-stone-600 hover:bg-stone-100'}`}>{label}</button>
              ))}
            </div>
          </div>
        </div>
        {ready && !interacted && (
          <p className="pointer-events-none absolute bottom-16 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-primary/85 px-3.5 py-1.5 text-[11px] font-medium text-white sm:bottom-20"><MousePointer2 className="h-3.5 w-3.5" /> Drag to look around. Tap a surface to change it.</p>
        )}
        <p role="status" className={`pointer-events-none absolute left-1/2 top-6 z-20 -translate-x-1/2 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-white transition-opacity ${toast ? '' : 'opacity-0'}`}>{toast}</p>
      </div>

      <aside className="relative flex flex-col lg:h-full lg:w-[420px] lg:shrink-0 lg:border-l lg:border-stone-200 xl:w-[440px]">
        <div className="border-b border-stone-100 px-4 pb-3 pt-4 sm:px-5">
          <div className="mb-3 hidden lg:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-secondary">AGS Kitchen Design Studio</p>
            <h2 className="font-serif text-2xl font-bold text-primary">Design your kitchen</h2>
          </div>
        <div role="tablist" aria-label="Kitchen choices" className="grid grid-cols-4 gap-1 rounded-2xl bg-stone-100 p-1">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => { setTab(t.id); panelRef.current?.scrollTo({ top: 0 }); }}
              className={`flex flex-col items-center gap-0.5 rounded-xl py-2 text-[11px] font-semibold transition sm:flex-row sm:justify-center sm:gap-1.5 sm:text-xs ${tab === t.id ? 'bg-white text-primary shadow-sm' : 'text-stone-500 hover:text-primary'}`}><t.icon className="h-4 w-4" aria-hidden="true" />{t.label}</button>
          ))}
        </div>
        </div>
        <div ref={panelRef} data-lenis-prevent className="relative flex-1 px-5 py-5 lg:overflow-y-auto">{panel}</div>
        <div className="sticky bottom-0 z-20 flex items-center gap-3 border-t border-stone-200 bg-white/95 px-4 py-3 sm:px-5 lg:static">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={stoneSwatch(stone.id)} alt="" className="hidden h-11 w-16 rounded-lg object-cover sm:block" />
          <div className="hidden min-w-0 flex-1 flex-col justify-center sm:flex">
            <p className="truncate font-serif text-[15px] text-primary">{design?.name ?? 'Your kitchen'}</p>
            <p className="truncate text-[11px] text-primary/60">{stone.name} {stone.category.toLowerCase()}</p>
          </div>
          <button type="button" onClick={() => { setPreview(capture()); setQuoteOpen(true); }} className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-secondary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-secondary/30 transition hover:brightness-110 sm:flex-none">Get pricing <ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
        </div>
      </aside>

      <DesignQuoteForm open={quoteOpen} onClose={() => setQuoteOpen(false)} summary={summary} previewUrl={preview} />
    </section>
  );
}
