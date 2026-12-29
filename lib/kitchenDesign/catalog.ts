// Catalog for the /kitchen-design 3D configurator.
// Slab textures live in /public/textures/stones (scripts/prepare-textures.py).
// One file is one full 126" x 63" slab. They are digital renditions of each
// stone's look, not photographs of a specific slab.

export type StoneCategory = 'Quartz' | 'Quartzite' | 'Granite' | 'Marble';

export interface Stone {
  id: string;
  name: string;
  category: StoneCategory;
  tone: 'Light' | 'Warm' | 'Dark' | 'Cool';
  origin: string;
  tier: 1 | 2 | 3 | 4; // relative price level, 1 = most accessible
  blurb: string;
  // used before the texture has loaded and for UI accents
  baseColor: string;
}

export const STONES: Stone[] = [
  { id: 'calacatta-gold', name: 'Calacatta Gold', category: 'Quartz', tone: 'Light', origin: 'Engineered', tier: 3, baseColor: '#f3efe7',
    blurb: 'Bright white body with bold gray and gold veins. The look of Italian marble with no sealing and no etching.' },
  { id: 'calacatta-laza', name: 'Calacatta Laza', category: 'Quartz', tone: 'Light', origin: 'Engineered', tier: 2, baseColor: '#f1eee9',
    blurb: 'Soft, airy veining in warm gray with hints of gold. Our most requested quartz for transitional kitchens.' },
  { id: 'statuario', name: 'Statuario', category: 'Quartz', tone: 'Light', origin: 'Engineered', tier: 3, baseColor: '#f6f6f5',
    blurb: 'Crisp white with dramatic charcoal veins. Made for waterfall islands and full-height backsplashes.' },
  { id: 'carrara-mist', name: 'Carrara Mist', category: 'Quartz', tone: 'Cool', origin: 'Engineered', tier: 1, baseColor: '#e8e9ea',
    blurb: 'Cool white with fine, feathery gray veins. A classic look at an accessible price.' },
  { id: 'concrete-gray', name: 'Urban Concrete', category: 'Quartz', tone: 'Cool', origin: 'Engineered', tier: 2, baseColor: '#9c9994',
    blurb: 'Matte, cement-inspired surface with soft clouding. Pairs well with walnut and black steel.' },
  { id: 'nero-marquina', name: 'Nero Marquina', category: 'Quartz', tone: 'Dark', origin: 'Engineered', tier: 3, baseColor: '#18181a',
    blurb: 'Deep black with bright white lightning veins. A statement island top.' },
  { id: 'taj-mahal', name: 'Taj Mahal', category: 'Quartzite', tone: 'Warm', origin: 'Brazil', tier: 4, baseColor: '#e6dcc9',
    blurb: 'Warm cream and soft gold. A natural stone harder than granite, with the softness of marble.' },
  { id: 'super-white', name: 'Super White', category: 'Quartzite', tone: 'Cool', origin: 'Brazil', tier: 3, baseColor: '#e6e9ec',
    blurb: 'Gray-white quartzite with linear, flowing veins. Natural and luminous.' },
  { id: 'macaubas-blue', name: 'Macaubas Blue', category: 'Quartzite', tone: 'Cool', origin: 'Brazil', tier: 4, baseColor: '#dbe0e3',
    blurb: 'White and blue-gray bands. A rare, architectural quartzite for one-of-a-kind islands.' },
  { id: 'black-galaxy', name: 'Black Galaxy', category: 'Granite', tone: 'Dark', origin: 'India', tier: 2, baseColor: '#141414',
    blurb: 'Jet black with gold and bronze flecks that catch the light. Very hard to stain.' },
  { id: 'colonial-white', name: 'Colonial White', category: 'Granite', tone: 'Light', origin: 'India', tier: 1, baseColor: '#d6d2cc',
    blurb: 'Light granite speckled with gray, black and burgundy garnets. Durable and forgiving.' },
  { id: 'viscount-white', name: 'Viscount White', category: 'Granite', tone: 'Light', origin: 'India', tier: 2, baseColor: '#e4e1dc',
    blurb: 'White with flowing gray swirls. The movement of marble with the toughness of granite.' },
  { id: 'blue-pearl', name: 'Blue Pearl', category: 'Granite', tone: 'Dark', origin: 'Norway', tier: 2, baseColor: '#353a40',
    blurb: 'Blue-gray crystals with a pearly sheen that shifts as you move around it.' },
  { id: 'arabescato', name: 'Arabescato', category: 'Marble', tone: 'Light', origin: 'Italy', tier: 4, baseColor: '#dcdcdc',
    blurb: 'White islands wrapped in smoky gray. Real marble: it stays cool, needs sealing and will patina with use.' },
  { id: 'calacatta-viola', name: 'Calacatta Viola', category: 'Marble', tone: 'Warm', origin: 'Italy', tier: 4, baseColor: '#d8cdc6',
    blurb: 'Cream marble broken by burgundy veins. Bold on an island, beautiful when bookmatched on a wall.' },
];

export const stoneById = (id: string) => STONES.find((s) => s.id === id) ?? STONES[0];
export const stoneTexture = (id: string, small = false) => `/textures/stones/${id}${small ? '-1280' : ''}.webp`;
export const stoneSwatch = (id: string) => `/textures/stones/${id}-swatch.webp`;

// ---------- cabinetry ----------
export interface CabinetFinish {
  id: string;
  name: string;
  kind: 'paint' | 'wood';
  color: string; // paint color, or tint for wood
  texture?: string;
  roughness: number;
}

export const CABINET_FINISHES: CabinetFinish[] = [
  { id: 'warm-white', name: 'Warm White', kind: 'paint', color: '#ece7dd', roughness: 0.5 },
  { id: 'greige', name: 'Soft Greige', kind: 'paint', color: '#c9c1b4', roughness: 0.55 },
  { id: 'sage', name: 'Sage Green', kind: 'paint', color: '#8c9a83', roughness: 0.55 },
  { id: 'navy', name: 'Deep Navy', kind: 'paint', color: '#253246', roughness: 0.5 },
  { id: 'charcoal', name: 'Charcoal', kind: 'paint', color: '#35373a', roughness: 0.6 },
  { id: 'walnut', name: 'Natural Walnut', kind: 'wood', color: '#ffffff', texture: '/textures/wood/walnut.webp', roughness: 0.5 },
  { id: 'rift-oak', name: 'Rift White Oak', kind: 'wood', color: '#ffffff', texture: '/textures/wood/oak.webp', roughness: 0.55 },
];
export const finishById = (id: string) => CABINET_FINISHES.find((f) => f.id === id) ?? CABINET_FINISHES[0];

export interface HardwareFinish { id: string; name: string; color: string; metalness: number; roughness: number; }
export const HARDWARE: HardwareFinish[] = [
  { id: 'brass', name: 'Brushed Brass', color: '#c8a25e', metalness: 1, roughness: 0.32 },
  { id: 'black', name: 'Matte Black', color: '#1b1b1c', metalness: 0.5, roughness: 0.5 },
  { id: 'nickel', name: 'Polished Nickel', color: '#d9d9d6', metalness: 1, roughness: 0.14 },
];
export const hardwareById = (id: string) => HARDWARE.find((h) => h.id === id) ?? HARDWARE[0];

export type EdgeProfile = 'eased' | 'bevel' | 'bullnose' | 'ogee' | 'mitered';
export const EDGES: { id: EdgeProfile; name: string; note: string }[] = [
  { id: 'eased', name: 'Eased', note: 'Clean, slightly softened square edge' },
  { id: 'bevel', name: 'Beveled', note: '45° chamfer that catches light' },
  { id: 'bullnose', name: 'Full Bullnose', note: 'Fully rounded, soft to the touch' },
  { id: 'ogee', name: 'Ogee', note: 'Classic S-curve for traditional kitchens' },
  { id: 'mitered', name: 'Mitered 2½"', note: 'Thick, monolithic slab look' },
];

export type SurfaceFinish = 'polished' | 'honed' | 'leathered';
export const SURFACE_FINISHES: { id: SurfaceFinish; name: string; note: string }[] = [
  { id: 'polished', name: 'Polished', note: 'Mirror shine, deepest color' },
  { id: 'honed', name: 'Honed', note: 'Soft matte, modern and calm' },
  { id: 'leathered', name: 'Leathered', note: 'Textured, hides fingerprints' },
];

// ---------- composition ----------
export type LayoutId = 'straight' | 'l' | 'u';
export const LAYOUTS: { id: LayoutId; name: string; note: string }[] = [
  { id: 'straight', name: 'Straight', note: 'One wall, everything in reach' },
  { id: 'l', name: 'L-shape', note: 'Two walls, open to the room' },
  { id: 'u', name: 'U-shape', note: 'Three walls, most counter space' },
];

export type DoorId = 'shaker' | 'slim' | 'slab' | 'raised';
export const DOORS: { id: DoorId; name: string; note: string }[] = [
  { id: 'shaker', name: 'Shaker', note: 'Flat panel, 2¾" frame' },
  { id: 'slim', name: 'Slim shaker', note: 'Flat panel, thin frame' },
  { id: 'slab', name: 'Slab', note: 'One smooth face' },
  { id: 'raised', name: 'Raised panel', note: 'Beaded frame, classic' },
];

export type PullId = 'bar' | 'square' | 'knob' | 'none';
export const PULLS: { id: PullId; name: string }[] = [
  { id: 'bar', name: 'Round bar' },
  { id: 'square', name: 'Squared' },
  { id: 'knob', name: 'Knob & cup' },
  { id: 'none', name: 'Handle-free' },
];

export type SplashId = 'curb' | 'tile' | 'slab' | 'wall';
export const SPLASHES: { id: SplashId; name: string; note: string }[] = [
  { id: 'slab', name: 'Full-height slab', note: 'Same stone, counter to cabinets' },
  { id: 'wall', name: 'Bookmatched wall', note: 'Stone to the ceiling, mirrored at the range' },
  { id: 'tile', name: 'Subway tile', note: 'Glazed 3 x 6 tile' },
  { id: 'curb', name: '4" curb', note: 'Low stone return' },
];

export type HoodId = 'plaster' | 'box';
export const HOODS: { id: HoodId; name: string }[] = [
  { id: 'plaster', name: 'Curved plaster' },
  { id: 'box', name: 'Metal box' },
];

export interface KitchenConfig {
  layout: LayoutId;
  hasIsland: boolean;
  waterfall: boolean;
  stone: string;
  finish: SurfaceFinish;
  edge: EdgeProfile;
  thickness: 2 | 3;
  splash: SplashId;
  door: DoorId;
  perimeter: string;
  island: string;
  pull: PullId;
  hardware: string;
  hood: HoodId;
}

// ---------- starting points ----------
export type DesignId = 'buckhead' | 'midtown' | 'estate';
export interface Design { id: DesignId; name: string; style: string; tagline: string; config: KitchenConfig }

export const DESIGNS: Design[] = [
  { id: 'buckhead', name: 'The Buckhead', style: 'Modern Transitional', tagline: 'L-shape · waterfall island · curved plaster hood',
    config: { layout: 'l', hasIsland: true, waterfall: true, stone: 'calacatta-gold', finish: 'polished', edge: 'eased', thickness: 3, splash: 'slab', door: 'shaker', perimeter: 'warm-white', island: 'navy', pull: 'bar', hardware: 'brass', hood: 'plaster' } },
  { id: 'midtown', name: 'The Midtown', style: 'Warm Contemporary', tagline: 'Walnut · double waterfall · slab wall',
    config: { layout: 'straight', hasIsland: true, waterfall: true, stone: 'super-white', finish: 'honed', edge: 'mitered', thickness: 3, splash: 'wall', door: 'slab', perimeter: 'walnut', island: 'charcoal', pull: 'none', hardware: 'black', hood: 'box' } },
  { id: 'estate', name: 'The Alpharetta Estate', style: 'Classic Estate', tagline: 'U-shape · raised panel · farmhouse sink',
    config: { layout: 'u', hasIsland: true, waterfall: false, stone: 'taj-mahal', finish: 'polished', edge: 'ogee', thickness: 3, splash: 'tile', door: 'raised', perimeter: 'sage', island: 'rift-oak', pull: 'knob', hardware: 'brass', hood: 'plaster' } },
];

// ---------- sharing and quote ----------
const LISTS = {
  layout: LAYOUTS, stone: STONES, finish: SURFACE_FINISHES, edge: EDGES, splash: SPLASHES, door: DOORS,
  perimeter: CABINET_FINISHES, island: CABINET_FINISHES, pull: PULLS, hardware: HARDWARE, hood: HOODS,
} as const;
type ListKey = keyof typeof LISTS;
const KEYS = Object.keys(LISTS) as ListKey[];

/** Short code for the URL: one base-36 digit per choice, then the switches. */
export const encodeConfig = (c: KitchenConfig) =>
  KEYS.map((k) => (LISTS[k] as readonly { id: string }[]).findIndex((x) => x.id === c[k]).toString(36)).join('') +
  (+c.hasIsland + 2 * +c.waterfall + 4 * +(c.thickness === 2)).toString(36);

export function decodeConfig(code: string): KitchenConfig | null {
  if (!/^[0-9a-z]{12}$/.test(code)) return null;
  const out: Record<string, unknown> = {};
  for (let i = 0; i < KEYS.length; i++) {
    const item = LISTS[KEYS[i]][parseInt(code[i], 36)];
    if (!item) return null;
    out[KEYS[i]] = item.id;
  }
  const f = parseInt(code[11], 36);
  if (f > 7) return null;
  return { ...out, hasIsland: !!(f & 1), waterfall: !!(f & 2), thickness: f & 4 ? 2 : 3 } as unknown as KitchenConfig;
}

const nameOf = (k: ListKey, id: string) => (LISTS[k] as readonly { id: string; name: string }[]).find((x) => x.id === id)?.name ?? '';

export function describe(c: KitchenConfig): { label: string; value: string }[] {
  const s = stoneById(c.stone);
  return [
    { label: 'Kitchen', value: `${nameOf('layout', c.layout)}${c.hasIsland ? ' with island' : ''}` },
    { label: 'Countertop', value: `${s.name} ${s.category}` },
    { label: 'Finish & edge', value: `${nameOf('finish', c.finish)} · ${nameOf('edge', c.edge)}${c.edge === 'mitered' ? '' : ` · ${c.thickness} cm`}` },
    { label: 'Waterfall ends', value: c.waterfall ? 'Yes' : 'No' },
    { label: 'Backsplash', value: nameOf('splash', c.splash) },
    { label: 'Cabinet doors', value: nameOf('door', c.door) },
    { label: 'Perimeter cabinets', value: nameOf('perimeter', c.perimeter) },
    ...(c.hasIsland ? [{ label: 'Island cabinets', value: nameOf('island', c.island) }] : []),
    { label: 'Hardware', value: c.pull === 'none' ? `Handle-free, ${nameOf('hardware', c.hardware)} fixtures` : `${nameOf('pull', c.pull)}, ${nameOf('hardware', c.hardware)}` },
    { label: 'Hood', value: nameOf('hood', c.hood) },
  ];
}
