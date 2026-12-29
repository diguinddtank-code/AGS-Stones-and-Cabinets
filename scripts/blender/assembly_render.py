"""
The kitchen on the home page that builds itself from its floor plan.

  node scripts/blender/export-kitchen.mjs <parts.glb> <kit>
  python scripts/blender/assembly_render.py <kit> <textures> <out> [frames] [scale%] [samples] [stone]

frames: "0-107", "0,30,60" ... Runs on the `bpy` package. Poses are computed
per frame in the studio's own space (y up, meters) and turned at the end.
"""
import bpy, json, math, os, sys
from mathutils import Matrix as M, Vector as V

KIT, TEX, OUT = sys.argv[1:4]
arg = lambda i, d: sys.argv[i] if len(sys.argv) > i else d
END = 107
frames = []
for part in arg(4, f'0-{END}').split(','):
    a, _, b = part.partition('-'); frames += range(int(a), int(b or a) + 1)
SCALE, SAMPLES, STONE = int(arg(5, '100')), int(arg(6, '72')), arg(7, 'calacatta-gold')

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
C = M(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); CI = C.inverted()
T = lambda x, y, z: M.Translation((x, y, z))
turn = lambda axis, deg, p: T(*p) @ M.Rotation(math.radians(deg), 4, axis) @ T(-p[0], -p[1], -p[2])

# --------------------------------------------------------------- materials
def lin(h): return tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))) + (1,)
def mat(name, col='#ffffff', rough=.5, metal=0, img=None, glow=0, coat=0, normal=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    if img:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{TEX}/{img}.png'); nt.links.new(t.outputs[0], b.inputs['Base Color'])
    if normal:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{TEX}/{normal}.png'); t.image.colorspace_settings.name = 'Non-Color'
        n = nt.nodes.new('ShaderNodeNormalMap'); n.inputs[0].default_value = .5; nt.links.new(t.outputs[0], n.inputs[1]); nt.links.new(n.outputs[0], b.inputs['Normal'])
    if glow: b.inputs['Emission Color'].default_value = lin('#ffd9a0'); b.inputs['Emission Strength'].default_value = glow
    return m
MAT = dict(
    stone=mat('stone', rough=.1, img=STONE, coat=.3), cab=mat('cab', '#ece7dd', .5), isl=mat('isl', '#253246', .48, coat=.12), hardware=mat('hardware', '#c8a25e', .3, 1),
    steel=mat('steel', '#c9cccf', .3, 1), black=mat('black', '#141415', .42, .4), iron=mat('iron', '#161616', .7, .2), darkglass=mat('darkglass', '#08090a', .06),
    plaster=mat('plaster', '#e9e6e0', .93), wall=mat('wall', '#b7b1a3', .95), trim=mat('trim', '#eeece7', .5), shadow=mat('shadow', '#0c0b0a', 1),
    ceramic=mat('ceramic', '#f4f2ec', .14), ceramic2=mat('ceramic2', '#d9cfbf', .6), opal=mat('opal', '#fbf6ee', .25, glow=.01), led=mat('led', '#fff3df', glow=.01),
    fabric=mat('fabric', '#d3ccc1', 1), stoolwood=mat('stoolwood', '#8a6646', .5), fruit=mat('fruit', '#d9b23a', .5), boardwood=mat('boardwood', '#a97c50', .6), boardwood2=mat('boardwood2', '#6d4a30', .6),
    stem=mat('stem', '#5b5138', .9), leaf=mat('leaf', '#5a7048', .75), brass=mat('brass', '#c8a25e', .28, 1), base=mat('base', '#17223a', .55), line=mat('line', '#ffffff', glow=2.2), paper=mat('paper', '#13203a', .6),
    floor=mat('floor', rough=.5, img='floor', normal='floor-n'))
glass = mat('glass', '#dfe9f2', .02); glass.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .12; MAT['glass'] = glass
for k in ('Emission Color',): MAT['line'].node_tree.nodes['Principled BSDF'].inputs[k].default_value = lin('#f2c667')
# the plan on the floor turns to wood along a front that crosses the room
nt = MAT['floor'].node_tree; bs = nt.nodes['Principled BSDF']; src = bs.inputs['Base Color'].links[0].from_socket
geo = nt.nodes.new('ShaderNodeNewGeometry'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); add = nt.nodes.new('ShaderNodeMath'); add.operation = 'SUBTRACT'
wipe = nt.nodes.new('ShaderNodeMath'); wipe.operation = 'SUBTRACT'; wipe.use_clamp = True; mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
gain = nt.nodes.new('ShaderNodeMath'); gain.operation = 'MULTIPLY'; gain.inputs[1].default_value = 6
nt.links.new(geo.outputs['Position'], sep.inputs[0]); nt.links.new(sep.outputs[0], add.inputs[0]); nt.links.new(sep.outputs[1], add.inputs[1])  # x - blender y = x + depth
nt.links.new(add.outputs[0], gain.inputs[0]); nt.links.new(gain.outputs[0], wipe.inputs[1]); mix.inputs[6].default_value = lin('#13203a')
nt.links.new(wipe.outputs[0], mix.inputs[0]); nt.links.new(src, mix.inputs[7]); nt.links.new(mix.outputs[2], bs.inputs['Base Color'])

# ---------------------------------------------------------------- geometry
def obj(name, pos, idx, m, nor=None, uv=None):
    me = bpy.data.meshes.new(name)
    vs = [(pos[i], -pos[i + 2], pos[i + 1]) for i in range(0, len(pos), 3)]
    me.from_pydata(vs, [], [tuple(idx[i:i + 3]) for i in range(0, len(idx), 3)])
    if uv:
        l = me.uv_layers.new(); l.data.foreach_set('uv', [c for i in idx for c in uv[i * 2:i * 2 + 2]])
    me.materials.append(m)
    if nor: me.shade_smooth(); me.normals_split_custom_set_from_vertices([(nor[i], -nor[i + 2], nor[i + 1]) for i in range(0, len(nor), 3)])
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def box(m, x0, x1, y0, y1, z0, z1, uvk=0, bevel=0):
    p = [c for x in (x0, x1) for y in (y0, y1) for z in (z0, z1) for c in (x, y, z)]
    q = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = obj(m, p, [i for f in q for i in (f[0], f[1], f[2], f[0], f[2], f[3])], MAT[m], uv=[c for i in range(0, 24, 3) for c in (p[i] / uvk, p[i + 2] / uvk)] if uvk else None)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2
    return o

data = json.load(open(f'{KIT}/pieces.json')); G = {}
for p in data['pieces']:
    d = round(p['d'], 2)
    if d < 0:
        if p['mat'] not in ('trim', 'glass'): continue
        d = 'window'
    if p['mat'] == 'plaster': p['pos'] = [min(c, 2.9) if i % 3 == 1 else c for i, c in enumerate(p['pos'])]  # the hood stops at the wall top
    G.setdefault(d, []).append(obj(f"{d}-{p['mat']}", p['pos'], p['idx'], MAT[p['mat']], p['nor'], p['uv']))

X0, X1, D, H, W = -2.5, 2.5, 3.75, 2.9, .14
G['floor'] = [box('floor', X0 - W, X1 + .1, -.06, 0, -W, D, uvk=2.6)]
G['base'] = [box('base', X0 - W - .1, X1 + .2, -.2, -.061, -W - .1, D + .1, bevel=.02), box('brass', X0 - W - .105, X1 + .205, -.1, -.085, -W - .105, D + .105)]
G['back'] = [box('wall', X0 - W, X1 + .1, 0, H, -W, 0), box('brass', X0 - W, X1 + .1, H, H + .018, -W, 0)]
wn = data['meta']['window']; a, b, L = wn['z'] - wn['w'] / 2, wn['z'] + wn['w'] / 2, 3.2
G['side'] = [box('wall', X0 - W, X0, 0, wn['y0'], 0, L), box('wall', X0 - W, X0, wn['y1'], H, 0, L), box('wall', X0 - W, X0, wn['y0'], wn['y1'], 0, a), box('wall', X0 - W, X0, wn['y0'], wn['y1'], b, L), box('brass', X0 - W, X0, H, H + .018, 0, L)]
zp = data['meta']['pendants'][0][2]
G['rail'] = [box('brass', -.95, 1.45, H, H + .03, zp - .015, zp + .015), box('brass', -.5, -.47, H, H + .03, -W, zp), box('brass', .97, 1, H, H + .03, -W, zp)]
for o in G['floor']: pass

# plan lines: outline of every run, door swings of the plan and the grid
lines = []
def line(pts, w=.011, t=(0, 1)):
    cu = bpy.data.curves.new('l', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = w; cu.bevel_resolution = 1; s = cu.splines.new('POLY'); s.points.add(len(pts) - 1)
    for q, (x, z) in zip(s.points, pts): q.co = (x, -z, .006, 1)
    cu.materials.append(MAT['line']); o = bpy.data.objects.new('l', cu); sc.collection.objects.link(o); o['w'] = w; lines.append((o, t))
rect = lambda x0, x1, z0, z1: [(x0, z0), (x1, z0), (x1, z1), (x0, z1), (x0, z0)]
line(rect(X0 + .03, X1, .03, D - .1), .015, (-.5, .7))
line([(X0 + .03, .63), (-.46, .63), (-.46, .03)], t=(.1, .7)); line([(.46, .03), (.46, .63), (1.58, .63), (1.58, .03)], t=(.2, .8)); line(rect(1.6, 2.48, .04, .68), t=(.3, .8)); line([(1.6, .04), (2.48, .68)], .006, (.5, .9))
line([(-1.86, .63), (-1.86, 3), (X0 + .03, 3)], t=(.2, .9)); line(rect(-1, 1.5, 1.85, 2.91), .016, (.35, 1)); line(rect(-2.35, -1.95, 1.4, 2.04), .007, (.6, 1))
for cx, cz in ((-.22, .2), (.22, .2), (-.22, .46), (.22, .46)): line([(cx + .09 * math.cos(k / 24 * math.tau), cz + .09 * math.sin(k / 24 * math.tau)) for k in range(25)], .006, (.6, 1))
for cx in (-.42, .25, .92): line([(cx + .2 * math.cos(k / 24 * math.tau), 3.12 + .2 * math.sin(k / 24 * math.tau)) for k in range(25)], .007, (.7, 1))

# ----------------------------------------------------------------- motion
cl = lambda t: max(0, min(1, t))
def ease(f, a, b, p=3):  # gathers speed, then a long brake
    t = cl((f - a) / (b - a)); return t ** p / (t ** p + (1 - t) ** p)
out = lambda f, a, b, p=3: 1 - (1 - cl((f - a) / (b - a))) ** p
def settle(f, a, b):  # falls, touches down, gives a hair, rests
    t = cl((f - a) / (b - a)); return 1 - (1 - t) ** 3 * (1 + 1.0 * t)
FLY = {}  # piece: (first frame, frames, offset x y z)
def fly(keys, start, step, dur, off):
    for i, k in enumerate(keys): FLY[k] = (start + i * step, dur, off)
fly([.06, .12, .18, .36, .42, .48, .66], 20, 1.6, 15, (0, 1.5, .5))
fly([1.3, 1.24, 1.18, 1.12, 1.42], 24, 1.8, 15, (.5, 1.5, 0))
fly([.76], 40, 1, 12, (0, .5, .5)); fly([.86, .96, 1.06], 41, 2, 15, (0, .25, 1.5))
fly([1.72, 1.77, 1.82], 50, 1.6, 14, (0, 1.3, .3))
fly([2.29, 2.64], 82, 2, 12, (0, .55, 0)); fly([2.34, 2.39, 2.44], 84, 1.8, 13, (.15, 0, 1.2)); fly([2.54], 73, 1, 13, (0, .9, 0))
AY = .906
def slab(f):
    # one whole slab: shows its face, tips flat, lands, then the ends fold down
    t = ease(f, 59, 77, 2.4); lift = 1 - t
    p = T(.55 * math.sin(math.pi * t) + 1.0 * lift, 1.15 * lift + .25 * math.sin(math.pi * t), .9 * lift)
    return p @ turn('X', 66 * (1 - ease(f, 62, 76, 2.2)), (.25, AY, 2.38)) @ turn('Y', -14 * lift, (.25, AY, 2.38))
def pose(k, f):
    if k in FLY:
        s, n, o = FLY[k]; r = 1 - settle(f, s, s + n); g = out(f, s - 1, s + 5, 2)
        return (T(*(c * r for c in o)), g)
    if k in (2.02, 2.08, 2.14):
        g = max(out(f, 56, 61, 2), .001); m = slab(f) @ T(.25, AY, 2.38) @ M.Scale(g, 4) @ T(-.25, -AY, -2.38)  # one piece, one scale
        if k != 2.02:
            e = -1 if k == 2.08 else 1; q = 1 - (settle(f, 76, 87))
            m = m @ T(-e * .03 * q, 0, 0) @ turn('Z', 90 * e * q, (.25 + e * 1.25, AY, 0))
        return m, f > 56
    if k in ('back', 'side'): return M.Scale(max(.001, ease(f, 9 if k == 'back' else 12, 25 if k == 'back' else 28, 2.4)), 4, (0, 1, 0)), 1
    if k == 'window': return T(0, 0, 0), out(f, 26, 32)
    if k == 'rail': return T(0, .8 * (1 - out(f, 44, 58)), 0), out(f, 43, 50)
    return M.Identity(4), 1

CEN = {k: sum((o.matrix_world @ V(c) for o in os_ for c in o.bound_box), V()) / (8 * len(os_)) for k, os_ in G.items()}
# ----------------------------------------------------------- light, camera
def light(kind, energy, pos, target=None, size=1, col='#ffffff', **kw):
    d = bpy.data.lights.new('l', kind); d.energy = energy; d.color = lin(col)[:3]
    if kind == 'AREA': d.size = size
    elif kind == 'SUN': d.angle = size
    else: d.shadow_soft_size = size
    for k, v in kw.items(): setattr(d, k, v)
    o = bpy.data.objects.new('l', d); sc.collection.objects.link(o); o.location = C @ V(pos)
    if target: o.rotation_euler = (C @ V(target) - o.location).to_track_quat('-Z', 'Y').to_euler()
    return d
key = light('AREA', 0, (5.5, 7, 7), (0, .6, 1.6), 3.2, '#fff4e6')
rim = light('AREA', 0, (-6, 6, -4), (0, 1, 1.5), 3, '#a9c4ff')
fill = light('AREA', 0, (-3, 5, 8), (0, .8, 1), 6, '#dbe6ff')
sun = light('SUN', 0, (-6, 4.2, 3.4), (0, .6, 1.4), .03, '#ffe3b8')
focus = light('SPOT', 0, (1.4, 5.5, 3.6), (.25, .9, 2.38), .5, '#fff1dc', spot_size=math.radians(38), spot_blend=1)
lamps = [light('POINT', 0, (x, y - .16, z), size=.1, col='#ffc98a') for x, y, z in data['meta']['pendants']]
under = [light('AREA', 0, u['pos'], (u['pos'][0], 0, u['pos'][2]), .25, '#ffd3a0') for u in data['meta']['under']]
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = sc.world.node_tree.nodes['Background']; bg.inputs[0].default_value = lin('#c9d6ee')

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 62
def camera(f):
    k = ease(f, 0, 74, 1.9); late = ease(f, 70, END, 1.7)
    az, el = math.radians(6 + 27 * k + 5 * late), math.radians(74 - 43 * k - 5 * late); r = 13.6 + .3 * k - .6 * late
    # keep the model centered and just inside the frame, whatever is standing
    e = V((math.sin(az) * math.cos(el), math.sin(el), math.cos(az) * math.cos(el))); right = V((math.cos(az), 0, -math.sin(az))); up = e.cross(right)
    h = 2.95 * max(ease(f, 5, 25, 2), .001) + .02
    pts = [V((x, y, z)) for x in (X0 - W - .1, X1 + .2) for z in (-W - .1, D + .1) for y in (-.2,)] + [V((X0 - W, h, -W)), V((X1 + .1, h, -W)), V((X0 - W, h, 3.2))]
    tg = V((0, .8, 1.6)); half = 18 / cam.data.lens; asp = 1120 / 1280
    for _ in range(12):
        q = [((v - tg).dot(right), (v - tg).dot(up), r - (v - tg).dot(e)) for v in pts]
        xs, ys = [a / d for a, _, d in q], [b / d for _, b, d in q]
        tg += right * ((max(xs) + min(xs)) / 2 * r) + up * ((max(ys) + min(ys)) / 2 * r)
        r *= max((max(xs) - min(xs)) / 2 / half, (max(ys) - min(ys)) / 2 / half / asp) / .955
    p = tg + r * e
    cam.location = C @ p; cam.rotation_euler = (C @ tg - C @ p).to_track_quat('-Z', 'Y').to_euler()

r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y, r.resolution_percentage = 1280, 1120, SCALE
r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.use_persistent_data = True
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .35
cy = sc.cycles; cy.samples = SAMPLES; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.use_denoising = True; cy.max_bounces = 6; cy.caustics_reflective = cy.caustics_refractive = False
try:
    pf = bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type = 'OPTIX'; pf.get_devices()
    for d in pf.devices: d.use = d.type == 'OPTIX'
    cy.device = 'GPU'; cy.denoiser = 'OPTIX'
except Exception as e: print('CPU', e)

os.makedirs(OUT, exist_ok=True)
E3 = lambda m, k, v: setattr(MAT[m].node_tree.nodes['Principled BSDF'].inputs[k], 'default_value', v)
for f in frames:
    for k, os_ in G.items():
        m, g = pose(k, f); mw = C @ m @ CI
        if g < .999: c = CEN[k]; mw = mw @ M.Translation(c) @ M.Scale(max(g, .001), 4) @ M.Translation(-c)
        for o in os_: o.matrix_world = mw; o.hide_render = g < .02
    for o, (a, b) in lines: o.data.bevel_factor_end = ease(f + 5, a * 14, b * 14 + 3, 1.5); o.hide_render = o.data.bevel_factor_end <= .001 or f > 80; o.data.bevel_depth = o['w'] * (1 - ease(f, 60, 80, 2))
    wipe.inputs[0].default_value = -3 * 6 + 1 + out(f, 13, 30, 1.6) * (10 * 6)
    E3('line', 'Emission Strength', 2.4 * (1 - .75 * ease(f, 22, 50)))
    on = ease(f, 80, 96, 2); day = ease(f, 6, 40, 1.6)
    key.energy = 230 + 330 * day - 330 * on; fill.energy = 70 + 60 * day - 70 * on; rim.energy = 420; sun.energy = 2.4 * day * (1 - .72 * on)
    focus.energy = 900 * ease(f, 56, 70) * (1 - .45 * on); bg.inputs[1].default_value = .2 + .12 * day - .17 * on
    for i, l in enumerate(lamps): l.energy = 42 * ease(f, 80 + i * 2.5, 91 + i * 2.5, 2)
    for l in under: l.energy = 13 * on
    E3('opal', 'Emission Strength', .01 + 5 * on); E3('led', 'Emission Strength', .01 + 9 * on)
    camera(f); r.filepath = f'{OUT}/{f:03d}.png'; bpy.ops.render.render(write_still=True)
