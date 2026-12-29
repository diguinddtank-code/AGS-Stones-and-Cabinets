import React from 'react';
import type { DoorId, EdgeProfile, HoodId, LayoutId, PullId, SplashId } from '@/lib/kitchenDesign/catalog';

type P = { className?: string };
const box = (className?: string) => ({ className, 'aria-hidden': true as const, fill: 'none', stroke: 'currentColor', strokeWidth: 1.3 });

/** Floor plan: walls as a line, counters filled, the range marked. */
export function PlanIcon({ id, island, className }: P & { id: LayoutId; island: boolean }) {
  return (
    <svg viewBox="0 0 96 64" {...box(className)}>
      <path d="M4 60V4h88v56" strokeOpacity=".35" />
      <g fill="currentColor" stroke="none">
        <path d="M7 7h82v11H7z" opacity=".9" />
        {id !== 'straight' && <path d="M7 19h11v30H7z" opacity=".9" />}
        {id === 'u' && <path d="M78 19h11v30H78z" opacity=".9" />}
        {island && <path d={id === 'u' ? 'M32 33h32v13H32z' : 'M28 33h42v13H28z'} className="fill-secondary" />}
      </g>
      <path d="M41 7v11M55 7v11" stroke="#fff" />
    </svg>
  );
}

/** Edge cross-sections, to scale with each other. */
export function EdgeIcon({ id, className }: P & { id: EdgeProfile }) {
  const d: Record<EdgeProfile, string> = {
    eased: 'M2 12h41q3 0 3 3v9q0 2-2 2H2',
    bevel: 'M2 12h36l8 8v6H2',
    bullnose: 'M2 12h37a7 7 0 0 1 0 14H2',
    ogee: 'M2 12h30v2c5 0 6 3 6 5s3 5 8 5v2H2',
    mitered: 'M2 6h43q1 0 1 1v24q0 1-1 1h-9V16H2',
  };
  return <svg viewBox="0 0 48 38" {...box(className)}><path d={d[id]} fill="currentColor" fillOpacity=".14" /></svg>;
}

export function DoorIcon({ id, className }: P & { id: DoorId }) {
  return (
    <svg viewBox="0 0 32 44" {...box(className)}>
      <path d="M2 2h28v40H2z" />
      {id === 'shaker' && <path d="M8 8h16v28H8z" fill="currentColor" fillOpacity=".12" />}
      {id === 'slim' && <path d="M4.5 4.5h23v35h-23z" fill="currentColor" fillOpacity=".12" />}
      {id === 'raised' && <><path d="M7 7h18v30H7z" /><path d="M10.5 10.5h11v23h-11z" fill="currentColor" fillOpacity=".18" /></>}
    </svg>
  );
}

export function PullIcon({ id, className }: P & { id: PullId }) {
  return (
    <svg viewBox="0 0 44 20" {...box(className)}>
      {id === 'bar' && <path d="M5 8h34M11 8v6M33 8v6" strokeWidth="2.6" strokeLinecap="round" />}
      {id === 'square' && <path d="M7 14V7h30v7" strokeWidth="2.8" />}
      {id === 'knob' && <><circle cx="11" cy="10" r="4.5" fill="currentColor" stroke="none" /><path d="M22 14a8 7 0 0 1 16 0z" fill="currentColor" stroke="none" /></>}
      {id === 'none' && <path d="M4 7h36M4 13h36" strokeOpacity=".5" />}
    </svg>
  );
}

export function SplashIcon({ id, className }: P & { id: SplashId }) {
  return (
    <svg viewBox="0 0 48 38" {...box(className)}>
      <path d="M2 33h44" strokeWidth="2.6" />
      {id === 'curb' && <path d="M4 27h40v5H4z" fill="currentColor" fillOpacity=".18" />}
      {id === 'slab' && <><path d="M4 14h40v18H4z" fill="currentColor" fillOpacity=".1" /><path d="M4 28c8-2 9-9 18-9s12-3 22-3" /></>}
      {id === 'wall' && <><path d="M4 3h40v29H4z" fill="currentColor" fillOpacity=".1" /><path d="M24 3v29" strokeOpacity=".5" /><path d="M24 26c-7-2-8-12-19-15M24 26c7-2 8-12 19-15M24 15c-4-2-5-7-10-11M24 15c4-2 5-7 10-11" /></>}
      {id === 'tile' && <path d="M4 14h40v18H4zM4 20h40M4 26h40M16 14v6M32 14v6M10 20v6M24 20v6M38 20v6M16 26v6M32 26v6" />}
    </svg>
  );
}

export function HoodIcon({ id, className }: P & { id: HoodId }) {
  return <svg viewBox="0 0 48 38" {...box(className)}><path d={id === 'plaster' ? 'M18 3h12c0 14 3 19 10 23v7H8v-7c7-4 10-9 10-23z' : 'M18 3h12v18h10v11H8V21h10z'} fill="currentColor" fillOpacity=".12" /></svg>;
}
