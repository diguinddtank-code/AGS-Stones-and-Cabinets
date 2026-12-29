"""
Parts for the 3D Kitchen Studio (/kitchen-design), modelled at real size.

  python scripts/blender/kitchen_parts.py <out.glb>
  node scripts/pack-models.mjs <out.glb> public/models/kitchen-parts.glb

Runs on the `bpy` Python package, no Blender install needed.
Units are meters. Blender axes: x right, z up, and the front of every part
faces -y, which the glTF export turns into +z.

Object names are the API: components/kitchen-design/three/parts.ts looks parts
up by name, and material names by the MAT table there. Doors, drawer fronts and
bar pulls are stretched to size in the browser: everything past the middle
moves outward, so stiles, bevels and posts keep their true size.
"""
import bpy, bmesh, math, random, sys
from mathutils import Vector as V, Matrix as M

OUT = sys.argv[-1]
R = random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
COL = bpy.context.scene.collection


def mat(name):
    return bpy.data.materials.get(name) or bpy.data.materials.new(name)


def add(name, bm, material, smooth=35, bevel=0, seg=2, subsurf=0):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat(material))
    ob = bpy.data.objects.new(name, me)
    COL.objects.link(ob)
    if bevel:
        b = ob.modifiers.new('b', 'BEVEL')
        b.width, b.segments, b.limit_method, b.angle_limit = bevel, seg, 'ANGLE', math.radians(40)
        b.harden_normals = True
    if subsurf:
        s = ob.modifiers.new('s', 'SUBSURF')
        s.levels = s.render_levels = subsurf
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(smooth))
    return ob


def join(name, obs):
    """Apply modifiers and merge into one object with several materials."""
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    out = bmesh.new()
    mats = []
    for ob in obs:
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        me.transform(ob.matrix_world)
        # split where the shading is sharp so the merged mesh keeps its edges
        t = bmesh.new()
        t.from_mesh(me)
        bmesh.ops.split_edges(t, edges=[e for e in t.edges if not e.smooth])
        t.to_mesh(me)
        t.free()
        remap = []
        for m in me.materials:
            if m not in mats:
                mats.append(m)
            remap.append(mats.index(m))
        n = len(out.faces)
        out.from_mesh(me)
        out.faces.ensure_lookup_table()
        for f in out.faces[n:]:
            f.material_index = remap[f.material_index] if remap else 0
    for ob in obs:
        bpy.data.objects.remove(ob)
    me = bpy.data.meshes.new(name)
    out.to_mesh(me)
    out.free()
    for m in mats:
        me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    COL.objects.link(ob)
    return ob


def place(ob, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    ob.location, ob.rotation_euler, ob.scale = loc, rot, scale
    bpy.context.view_layer.update()
    return ob


# ---------- primitives ----------
def box(name, m, size, at, bevel=0.0015, seg=2):
    """at = center"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bmesh.ops.translate(bm, vec=at, verts=bm.verts)
    return add(name, bm, m, bevel=min(bevel, min(size) * .45), seg=seg)


def lathe(name, m, pts, at=(0, 0, 0), n=48, axis='z', smooth=40):
    """pts = (radius, height) from bottom to top"""
    bm = bmesh.new()
    rings = []
    for r, h in pts:
        if r < 1e-6:
            rings.append([bm.verts.new((0, 0, h))])
        else:
            rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), h)) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            q = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            q = list(dict.fromkeys(q))
            if len(q) > 2:
                bm.faces.new(q)
    if axis == 'y':
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=M.Rotation(math.pi / 2, 3, 'X'))   # height -> -y (toward the room)
    if axis == 'x':
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=M.Rotation(math.pi / 2, 3, 'Y'))
    bmesh.ops.translate(bm, vec=at, verts=bm.verts)
    return add(name, bm, m, smooth=smooth)


def tube(name, m, pts, r, n=20, smooth_path=True, res=10):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = r, max(2, n // 4), True
    if smooth_path:
        s = cu.splines.new('BEZIER')
        s.bezier_points.add(len(pts) - 1)
        for bp, p in zip(s.bezier_points, pts):
            bp.co = p
            bp.handle_left_type = bp.handle_right_type = 'AUTO'
        s.resolution_u = res
    else:
        s = cu.splines.new('POLY')
        s.points.add(len(pts) - 1)
        for sp, p in zip(s.points, pts):
            sp.co = (*p, 1)
    tmp = bpy.data.objects.new(name, cu)
    COL.objects.link(tmp)
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    bpy.data.objects.remove(tmp)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    return add(name, bm, m, smooth=50)


def arc(c, r, a0, a1, n, plane='yz'):
    out = []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n)
        p, q = r * math.cos(a), r * math.sin(a)
        out.append((c[0], c[1] + p, c[2] + q) if plane == 'yz' else (c[0] + p, c[1], c[2] + q) if plane == 'xz' else (c[0] + p, c[1] + q, c[2]))
    return out


# ---------- door and drawer fronts ----------
DW, DH, DT = .6, .8, .02


def front(name, profile, panel=None):
    """Mitered frame: `profile` = (inset from the outer edge, height above the back)."""
    bm = bmesh.new()
    rings = []
    for ins, h in profile:
        x, z = DW / 2 - ins, DH / 2 - ins
        rings.append([bm.verts.new((sx * x, -h, sz * z)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for a, b in zip(rings, rings[1:]):
        for i in range(4):
            j = (i + 1) % 4
            bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(rings[-1])
    return add(name, bm, 'cabinet', smooth=28)


def rnd(ins, h, r, a0, a1, n=4):
    """quarter round in profile space around (ins, h)"""
    return [(ins + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), h + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def edge(r=.0016):   # softened outer edge
    return [(0, 0), (0, DT - r)] + rnd(r, DT - r, r, 180, 90)[1:]


front('door_shaker', edge() + rnd(.0685 - .001, DT - .001, .001, 90, 0, 3) + [(.0687, .0105), (.0695, .0098), (.071, .0096)])
front('door_slim', edge() + rnd(.0225 - .0008, DT - .0008, .0008, 90, 0, 3) + [(.0227, .0125), (.0233, .0121), (.0245, .012)])
front('door_slab', edge(.0022) + [(.02, DT)])
# beaded frame with a raised center field
front('door_raised', edge()
      + [(.052, DT)] + [(.0535, DT - .0024)] + rnd(.0565, DT - .0024, .003, 180, 0, 6) + [(.0598, DT - .0034), (.0625, DT - .0066), (.0665, DT - .0092), (.070, DT - .0098)]
      + [(.074, DT - .0098), (.0745, DT - .009), (.108, DT - .0034), (.1088, DT - .0018), (.110, DT - .0014)])
# glass door: frame only
bm = bmesh.new()
prof = edge() + rnd(.0585 - .001, DT - .001, .001, 90, 0, 3) + [(.0587, .006), (.0587, 0)]
rs = [[bm.verts.new((sx * (DW / 2 - i), -h, sz * (DH / 2 - i))) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for i, h in prof]
for a, b in zip(rs, rs[1:]):
    for i in range(4):
        bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
add('door_glass', bm, 'cabinet', smooth=28)


# ---------- hardware (origin on the door face) ----------
L = .16
join('pull_bar', [
    tube('a', 'hardware', [(-L / 2 - .018, -.033, 0), (L / 2 + .018, -.033, 0)], .0058, 20, False),
    *[lathe('p', 'hardware', [(.0078, 0), (.0078, .0016), (.0046, .0042), (.0042, .03)], (s * L / 2, 0, 0), 20, 'y') for s in (-1, 1)],
])
# squared, tapered pull
bm = bmesh.new()
sec = [(-.005, -.0055), (.005, -.0055), (.005, .0055), (-.005, .0055)]
path = [(-L / 2, 0), (-L / 2, -.024), (-L / 2 + .012, -.031), (L / 2 - .012, -.031), (L / 2, -.024), (L / 2, 0)]
rs = []
for k, (x, y) in enumerate(path):
    nx, ny = [(1, 0), (1, 0), (.55, .84), (-.55, .84), (-1, 0), (-1, 0)][k]
    if k in (2, 3):
        nx, ny = (.38, .92) if k == 2 else (-.38, .92)
    rs.append([bm.verts.new((x + a * nx, y + a * ny, b)) for a, b in sec])
for a, b in zip(rs, rs[1:]):
    for i in range(4):
        bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
bm.faces.new(rs[0]); bm.faces.new(rs[-1])
join('pull_square', [add('q', bm, 'hardware', bevel=.0012, seg=3)])
lathe('knob', 'hardware', [(0, 0), (.0105, 0), (.0105, .0014), (.0058, .0034), (.0052, .012), (.0075, .0165), (.0138, .0195), (.0155, .0225), (.0152, .0255), (.0125, .0282), (.007, .0297), (0, .03)], n=32, axis='y')
# cup pull
bm = bmesh.new()
n, k = 24, 10
rows = []
for j in range(k + 1):
    t = j / k * math.pi / 2
    rows.append([bm.verts.new((.046 * math.cos(math.pi * i / n) * (1 if j < k else 1), -.026 * math.sin(t) - .001, .034 * math.sin(math.pi * i / n) * math.cos(t * .92))) for i in range(n + 1)])
for a, b in zip(rows, rows[1:]):
    for i in range(n):
        bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
cup = add('c', bm, 'hardware', smooth=60)
so = cup.modifiers.new('t', 'SOLIDIFY'); so.thickness = .0022
join('pull_cup', [cup])


# ---------- faucets (origin on the counter, spout toward -y) ----------
def spray(at, m='hardware'):
    x, y, z = at
    return lathe('sp', m, [(0, -.092), (.0135, -.092), (.0165, -.089), (.0165, -.05), (.0148, -.045), (.0148, -.004), (.0128, 0), (0, 0)], at, 28)


hc = .30
join('faucet_arc', [
    lathe('b', 'hardware', [(0, 0), (.029, 0), (.029, .005), (.024, .009), (.0215, .012), (.0215, .115), (.019, .121), (.0135, .126), (.0135, .13)], n=40),
    tube('n', 'hardware', [(0, 0, .12), (0, 0, .2), (0, 0, hc)] + arc((0, -.1, hc), .1, 0, 180, 14)[1:] + [(0, -.2, hc - .015)], .0125, 24, False),
    spray((0, -.2, hc - .012)),
    lathe('v', 'hardware', [(0, .0), (.0125, 0), (.0125, .03), (.011, .033), (0, .033)], (.018, 0, .08), 24, 'x'),
    tube('l', 'hardware', [(.045, 0, .08), (.062, 0, .1), (.082, 0, .145)], .0052, 14),
])
# squared modern faucet
join('faucet_square', [
    lathe('b', 'hardware', [(0, 0), (.026, 0), (.026, .004), (.019, .006), (.019, .06)], n=40),
    tube('n', 'hardware', [(0, 0, .05), (0, 0, .335)] + arc((0, -.022, .335), .022, 0, 90, 8) + [(0, -.21, .357)] + arc((0, -.21, .345), .012, 90, 180, 6), .0125, 24, False),
    lathe('t', 'hardware', [(0, -.024), (.0105, -.024), (.0125, -.022), (.0125, 0), (0, 0)], (0, -.222, .345), 28),
    lathe('v', 'hardware', [(0, 0), (.0115, 0), (.0115, .022), (0, .022)], (.017, 0, .1), 24, 'x'),
    box('l', 'hardware', (.006, .012, .085), (.047, 0, .137), .002),
])
# two-handle bridge faucet
join('faucet_bridge', [
    *[lathe('b', 'hardware', [(0, 0), (.027, 0), (.027, .004), (.02, .008), (.015, .02), (.0135, .06), (.017, .066), (.017, .1), (.011, .106), (.0075, .118), (0, .12)], (s * .1, 0, 0), 32) for s in (-1, 1)],
    tube('br', 'hardware', [(-.1, 0, .083), (.1, 0, .083)], .0088, 20, False),
    lathe('c', 'hardware', [(0, .066), (.0165, .068), (.018, .083), (.0165, .1), (.0125, .108), (.0125, .13)], n=32),
    tube('n', 'hardware', [(0, 0, .1), (0, 0, .24)] + arc((0, -.085, .24), .085, 0, 175, 14)[1:] + [(0, -.171, .215)], .0112, 24, False),
    lathe('t', 'hardware', [(0, -.024), (.0125, -.024), (.0145, -.019), (.0125, 0), (0, 0)], (0, -.171, .22), 24),
    *[tube('x', 'hardware', [(s * .1 - .034 * c, .034 * d, .124), (s * .1 + .034 * c, -.034 * d, .124)], .0042, 12, False) for s in (-1, 1) for c, d in ((1, 0), (0, 1))],
])


# ---------- sinks (origin at the underside of the counter, centered) ----------
def rrect(w, d, r, n=6):
    pts = []
    for cx, cy, a in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
        pts += [(cx + r * math.cos(math.radians(a + 90 * i / n)), cy + r * math.sin(math.radians(a + 90 * i / n))) for i in range(n + 1)]
    return pts


def loft(bm, loops, cap_last=True):
    rs = [[bm.verts.new(p) for p in l] for l in loops]
    for a, b in zip(rs, rs[1:]):
        for i in range(len(a)):
            j = (i + 1) % len(a)
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if cap_last:
        bm.faces.new(rs[-1])
    return rs


SW, SD, SH = .74, .44, .23
bm = bmesh.new()
loops = [[(x, y, z) for x, y in rrect(SW + o, SD + o, .018 + max(o, 0) / 2)] for o, z in ((.05, 0), (.004, 0), (0, -.003), (-.004, -SH + .03))]
for i in range(1, 6):
    t = i / 5 * math.pi / 2
    loops.append([(x, y, -SH + .03 - .03 * math.sin(t)) for x, y in rrect(SW - .004 - .05 * (1 - math.cos(t)), SD - .004 - .05 * (1 - math.cos(t)), .02)])
loops.append([(x, y, -SH - .004) for x, y in rrect(.12, .12, .058)])
loft(bm, loops)
join('sink_under', [
    add('s', bm, 'steel', smooth=40),
    lathe('d', 'steel', [(0, -.012), (.03, -.012), (.036, -.004), (.05, .0015), (.057, .0015), (.058, 0)], (0, .02, -SH - .002), 40),
    *[tube('g', 'steel', [(x, -SD / 2 + .035, -SH + .016), (x, SD / 2 - .035, -SH + .016)], .0022, 8, False) for x in [-SW / 2 + .05 + i * (SW - .1) / 14 for i in range(15)] if abs(x) > .05],
    *[tube('g', 'steel', [(-SW / 2 + .05, y, -SH + .012), (SW / 2 - .05, y, -SH + .012)], .0028, 8, False) for y in (-SD / 2 + .035, SD / 2 - .035)],
])
# fireclay apron sink, .84 wide, front face .04 proud of the doors
AW, AD, AH = .836, .5, .25
bm = bmesh.new()
o = [(x, y, 0) for x, y in rrect(AW, AD, .012)]
loops = [[(x, y, -AH) for x, y in rrect(AW - .012, AD - .012, .012)], [(x, y, -AH + .006) for x, y in rrect(AW, AD, .014)],
         [(x, y, -.008) for x, y in rrect(AW, AD, .014)], [(x, y, -.0024) for x, y in rrect(AW - .0048, AD - .0048, .013)], [(x, y, 0) for x, y in rrect(AW - .016, AD - .016, .012)],
         [(x, y, 0) for x, y in rrect(AW - .044, AD - .044, .03)], [(x, y, -.006) for x, y in rrect(AW - .056, AD - .056, .034)], [(x, y, -AH + .05) for x, y in rrect(AW - .066, AD - .066, .036)]]
for i in range(1, 5):
    t = i / 4 * math.pi / 2
    loops.append([(x, y, -AH + .05 - .026 * math.sin(t)) for x, y in rrect(AW - .066 - .06 * (1 - math.cos(t)), AD - .066 - .06 * (1 - math.cos(t)), .036)])
loops.append([(x, y, -AH + .021) for x, y in rrect(.12, .12, .058)])
loft(bm, loops)
join('sink_apron', [add('s', bm, 'ceramic', smooth=40), lathe('d', 'steel', [(0, -.008), (.03, -.008), (.036, -.002), (.05, .002), (.056, .002), (.057, 0)], (0, 0, -AH + .022), 40)])


# ---------- 36" pro range (origin: floor, center of the back) ----------
W, D, H = .912, .66, .915
P = []
P.append(box('body', 'steel', (W, D - .03, H - .12), (0, -(D - .03) / 2, .11 + (H - .12) / 2), .003))
P.append(box('kick', 'black', (W - .04, D - .1, .1), (0, -(D - .1) / 2, .055), .001))
P.append(box('top', 'steel', (W, D, .03), (0, -D / 2, H - .012), .006, 3))
P.append(box('well', 'black', (W - .05, D - .13, .006), (0, -D / 2 + .02, H + .004), .002))
P.append(box('riser', 'steel', (W, .035, .07), (0, -.02, H + .03), .004, 3))
P.append(box('panel', 'steel', (W, .05, .105), (0, -D - .003, H - .075), .008, 3))
P.append(box('door', 'steel', (W - .012, .04, .52), (0, -D + .002, .46), .006, 3))
P.append(box('glass', 'darkglass', (W - .24, .006, .25), (0, -D - .0205, .47), .003))
P.append(box('drawer', 'steel', (W - .012, .036, .085), (0, -D + .004, .15), .005, 3))
P.append(tube('handle', 'hardware', [(-W / 2 + .07, -D - .065, .672), (W / 2 - .07, -D - .065, .672)], .0125, 24, False))
for s in (-1, 1):
    P.append(lathe('hp', 'hardware', [(.017, 0), (.017, .004), (.011, .008), (.011, .05)], (s * (W / 2 - .12), -D - .018, .672), 24, 'y'))
for i in range(7):
    x = -W / 2 + .1 + i * (W - .2) / 6
    P.append(lathe('kb', 'black', [(.031, 0), (.031, .003), (.026, .006)], (x, -D - .028, H - .075), 32, 'y'))
    P.append(lathe('kn', 'hardware', [(0, .038), (.018, .038), (.0205, .035), (.0225, .008), (.0225, .003)][::-1], (x, -D - .028, H - .075), 32, 'y'))
    P.append(box('kl', 'black', (.003, .003, .015), (x, -D - .067, H - .066), .0005))
for gx in (-1, 0, 1):
    cx, gw = gx * .286, .27
    for y in (-.1, -.335, -.57):
        P.append(box('gr', 'iron', (gw, .013, .013), (cx, y, H + .032), .003))
    for x in (-gw / 2 + .0065, gw / 2 - .0065):
        P.append(box('gs', 'iron', (.013, .483, .013), (cx + x, -.335, H + .032), .003))
    for by in (-.2175, -.4525):
        P.append(lathe('bn', 'iron', [(0, .0), (.05, 0), (.05, .008), (.043, .011), (.043, .016), (.03, .019), (0, .0195)], (cx, by, H + .005), 32))
        for a in range(4):
            c, s_ = math.cos(a * math.pi / 2), math.sin(a * math.pi / 2)
            P.append(box('f', 'iron', (.075 if c else .009, .009 if c else .06, .013), (cx + c * .095, by + s_ * .078, H + .032), .002))
    for x in (-gw / 2 + .012, gw / 2 - .012):
        for y in (-.1, -.57):
            P.append(box('ft', 'iron', (.012, .012, .024), (cx + x, y, H + .018), .001))
join('range', P)

# wall oven stack face, .74 wide x .70 tall (origin: lower center, front plane)
P = [box('b', 'steel', (.74, .024, .7), (0, -.012, .35), .003), box('c', 'darkglass', (.72, .006, .11), (0, -.026, .632), .002),
     box('g', 'darkglass', (.6, .006, .36), (0, -.026, .29), .004), tube('h', 'hardware', [(-.32, -.068, .53), (.32, -.068, .53)], .011, 24, False)]
for s in (-1, 1):
    P.append(lathe('hp', 'hardware', [(.015, 0), (.015, .004), (.0095, .008), (.0095, .046)], (s * .28, -.024, .53), 24, 'y'))
join('oven', P)


# ---------- hoods (origin: wall, center, bottom) ----------
def hood(name, prof, m, extra=()):
    """prof = (half width, depth, height) rings, back stays on the wall"""
    bm = bmesh.new()
    rs = []
    for w, d, z in prof:
        r = min(.03, d * .2)
        ring = [(-w, 0, z), (-w, -d + r, z)] + [(-w + r - r * math.cos(t), -d + r - r * math.sin(t), z) for t in (math.pi / 8, math.pi / 4, 3 * math.pi / 8)] + [(-w + r, -d, z)]
        ring += [(-x, y, zz) for x, y, zz in reversed(ring)]
        rs.append([bm.verts.new(p) for p in ring])
    for a, b in zip(rs, rs[1:]):
        for i in range(len(a) - 1):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    bm.faces.new(rs[0]); bm.faces.new(rs[-1])
    return join(name, [add('h', bm, m, smooth=32), *extra])


sweep = [(.53, .56, 0), (.53, .56, .13)]
for i in range(15):
    t = i / 14
    e = (1 - t) ** 2.6
    sweep.append((.30 + .215 * e, .30 + .245 * e, .135 + .885 * t))
sweep.append((.30, .30, 1.4))
hood('hood_plaster', sweep, 'plaster', [box('in', 'steel', (.86, .44, .012), (0, -.28, -.001), .002), box('band', 'hardware', (1.064, .006, .022), (0, -.5625, .025), .001),
                                          *[box('bs', 'hardware', (.006, .53, .022), (s * .5325, -.29, .025), .001) for s in (-1, 1)]])
hood('hood_box', [(.55, .5, 0), (.55, .5, .32)], 'hoodface', [box('in', 'steel', (.9, .4, .012), (0, -.25, -.001), .002), box('fl', 'hoodface', (.32, .28, 1.1), (0, -.14, .86), .003)])


# ---------- lights (origin: ceiling; 0.8 m drop) ----------
DROP = .8
def canopy(m='hardware'):
    return lathe('ca', m, [(0, -.026), (.012, -.026), (.05, -.022), (.06, -.014), (.06, 0)], n=40)


g = [(.0, -.17)]
join('pendant_globe', [canopy(), tube('r', 'hardware', [(0, 0, -.02), (0, 0, -DROP + .02)], .0042, 12, False),
     lathe('cap', 'hardware', [(.0, .055), (.012, .055), (.016, .045), (.045, .036), (.052, .024), (.052, .0), (.048, 0)], (0, 0, -DROP - .03), 40),
     lathe('g', 'opal', [(.155 * math.sin(math.radians(a)), -.155 * math.cos(math.radians(a))) for a in range(0, 163, 6)], (0, 0, -DROP - .17), 56)])
dome = [(.225 * math.sin(math.radians(a)), .155 * math.cos(math.radians(a))) for a in range(6, 91, 6)]
join('pendant_dome', [canopy(), tube('r', 'hardware', [(0, 0, -.02), (0, 0, -DROP + .05)], .0042, 12, False),
     lathe('cap', 'hardware', [(.0, .2), (.014, .2), (.02, .185), (.024, .155)], (0, 0, -DROP - .13), 32),
     lathe('d', 'hardware', [(.03, .154)] + dome + [(.229, -.004), (.225, -.007)], (0, 0, -DROP - .13), 64),
     lathe('i', 'white', [(r * .985, z * .975 - .003) for r, z in dome][::-1], (0, 0, -DROP - .13), 64),
     lathe('bulb', 'glow', [(0, -.045), (.022, -.038), (.032, -.018), (.03, .004), (.016, .03), (.012, .06)], (0, 0, -DROP - .09), 28)])
join('pendant_linear', [box('ca', 'black', (.9, .05, .022), (0, 0, -.011), .003), *[tube('w', 'black', [(s * .42, 0, -.02), (s * .8, 0, -DROP - .06)], .0014, 6, False) for s in (-1, 1)],
     box('bar', 'black', (1.9, .034, .052), (0, 0, -DROP - .085), .004, 3), box('led', 'glow', (1.86, .02, .004), (0, 0, -DROP - .112), .001)])


# ---------- counter stool (origin: floor; the seat faces -y) ----------
def cushion(name, w, d, h, at, m, r=.05):
    bm = bmesh.new()
    loops = []
    for k in range(9):
        t = -1 + 2 * k / 8
        s = (1 - abs(t) ** 3.2) ** .5 if abs(t) < 1 else 0
        o = -.05 * (1 - s)
        loops.append([(x, y, h / 2 * t) for x, y in rrect(w + 2 * o, d + 2 * o, r + o * .4, 5)])
    rs = loft(bm, loops)
    bm.faces.new(rs[0])
    bmesh.ops.translate(bm, vec=at, verts=bm.verts)
    return add(name, bm, m, smooth=60)


SH_ = .655
P = [cushion('seat', .45, .43, .085, (0, 0, SH_ - .035), 'fabric')]
# wrapped low back
bm = bmesh.new()
rows = []
for i in range(25):
    a = math.radians(-18 + 216 * i / 24)
    top = .2 - .075 * abs(math.cos(a)) ** 2.5
    ring = []
    for k in range(14):
        t = 2 * math.pi * k / 14
        rr = .231 + .017 * math.cos(t)
        z = SH_ + .05 + (top + .03) / 2 + (top + .06) / 2 * math.copysign(abs(math.sin(t)) ** .55, math.sin(t))
        ring.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a) * .98, z)))
    rows.append(ring)
for a, b in zip(rows, rows[1:]):
    for i in range(14):
        bm.faces.new((a[i], a[(i + 1) % 14], b[(i + 1) % 14], b[i]))
bm.faces.new(rows[0]); bm.faces.new(rows[-1])
P.append(add('back', bm, 'fabric', smooth=60))
P.append(box('fr', 'stoolwood', (.38, .36, .026), (0, 0, SH_ - .09), .006, 3))
for sx in (-1, 1):
    for sy in (-1, 1):
        P.append(tube('leg', 'stoolwood', [(sx * .165, sy * .155, SH_ - .09), (sx * .205, sy * .195, .004)], .0145, 14, False))
        P.append(lathe('ferr', 'hardware', [(0, 0), (.0152, 0), (.0152, .05), (.0148, .052)], (sx * .2045, sy * .1945, 0), 20))
f = .235
for a, b in (((-.189, -.179), (.189, -.179)), ((-.189, .179), (.189, .179)), ((-.189, -.179), (-.189, .179)), ((.189, -.179), (.189, .179))):
    P.append(tube('ft', 'hardware' if a[1] == b[1] == -.179 else 'stoolwood', [(*a, f), (*b, f)], .009, 12, False))
join('stool', P)


# ---------- window, 1.5 x 1.25 opening (origin: wall face, lower center) ----------
def window(name, w, h, cols, rows, m, casing=True):
    P = []
    dpt = .13
    for x in (-w / 2 - .009, w / 2 + .009):
        P.append(box('j', 'trim', (.018, dpt, h + .036), (x, dpt / 2, h / 2), .001))
    P.append(box('jh', 'trim', (w, dpt, .018), (0, dpt / 2, h + .009), .001))
    if casing:
        for x in (-w / 2 - .045, w / 2 + .045):
            P.append(box('c', 'trim', (.09, .018, h + .004), (x, -.009, h / 2), .002))
        P.append(box('ch', 'trim', (w + .2, .022, .11), (0, -.011, h + .057), .002))
        P.append(box('cc', 'trim', (w + .24, .036, .022), (0, -.018, h + .122), .003))
    P.append(box('sill', 'trim', (w + .22, .19, .026), (0, .035, -.013), .004, 3))
    y = dpt - .04
    for x in (-w / 2 + .022, w / 2 - .022):
        P.append(box('s', m, (.044, .036, h), (x, y, h / 2), .002))
    for z in (.024, h - .022):
        P.append(box('r', m, (w, .036, .048), (0, y, z), .002))
    for i in range(1, cols):
        P.append(box('mv', m, (.02, .028, h - .08), (-w / 2 + w * i / cols, y, h / 2), .002))
    for i in range(1, rows):
        P.append(box('mh', m, (w - .08, .028, .02), (0, y, h * i / rows), .002))
    P.append(box('gl', 'glass', (w - .06, .003, h - .06), (0, y, h / 2), 0))
    return join(name, P)


window('window_classic', 1.5, 1.2, 4, 2, 'trim')
window('window_steel', 1.5, 1.2, 3, 1, 'black', False)
window('window_tall', 1.9, 2.25, 3, 3, 'black', False)


# ---------- styling ----------
join('bowl', [lathe('b', 'ceramic2', [(0, .006), (.045, .006), (.05, 0), (.058, 0), (.062, .008), (.1, .03), (.138, .066), (.15, .098), (.147, .1), (.132, .068), (.095, .036), (.05, .018), (0, .016)], n=56),
     *[place(lathe('f', 'fruit', [(0, -.046), (.006, -.043), (.012, -.036), (.026, -.024), (.034, -.006), (.034, .008), (.025, .024), (.011, .035), (.005, .042), (0, .044)], n=24), p, r) for p, r in
       [((.055, .02, .068), (1.3, .2, .4)), ((-.045, .045, .066), (1.5, .1, 1.9)), ((-.03, -.055, .068), (1.4, .4, 3.0)), ((.01, .0, .108), (1.2, .2, 5.1)), ((.05, -.058, .07), (1.6, 0, 4.2))]]])
join('board', [place(lathe('r', 'boardwood', [(0, 0), (.166, 0), (.17, .004), (.17, .018), (.166, .022), (0, .022)], n=64), (0, -.012, .17), (math.pi / 2 - .13, 0, 0)),
     place(box('q', 'boardwood2', (.27, .02, .42), (0, 0, .21), .006, 3), (-.1, .012, 0), (-.07, 0, 0))])
jar = [(0, 0), (.05, 0), (.054, .004), (.054, .12), (.05, .126), (.05, .13)]
lid = [(.056, .128), (.056, .14), (.052, .146), (.012, .148), (.01, .156), (.016, .164), (.014, .17), (0, .172)]
join('canisters', [o for x, s in ((-.13, 1.25), (0, 1.0), (.115, .78)) for o in (place(lathe('j', 'ceramic', jar, n=40), (x, 0, 0), (0, 0, 0), (s, s, s)), place(lathe('l', 'boardwood', lid, n=40), (x, 0, 0), (0, 0, 0), (s, s, s)))])
P = []
x = -.09
for w, h, d, m in ((.032, .25, .19, 'book1'), (.024, .27, .2, 'book2'), (.038, .235, .18, 'book3'), (.028, .26, .19, 'book1'), (.02, .24, .18, 'book2')):
    P.append(box('c', m, (w, d, h), (x + w / 2, 0, h / 2), .002)); P.append(box('p', 'paper', (w - .006, d - .004, h - .01), (x + w / 2, -.004, h / 2 + .0055), 0)); x += w + .001
join('books', P)
join('plates', [lathe('p', 'ceramic', [(0, 0), (.07, 0), (.075, .003), (.118, .012), (.13, .017), (.129, .0185), (.115, .0145), (.073, .006), (0, .005)], (0, 0, i * .0095), 48) for i in range(6)])
join('glasses', [lathe('g', 'glass', [(0, 0), (.028, 0), (.031, .003), (.036, .1), (.0345, .1), (.03, .008), (0, .007)], (x, y, 0), 28) for x, y in ((-.09, .03), (0, .03), (.09, .03), (-.045, -.05), (.045, -.05))])
# kettle
join('kettle', [lathe('b', 'steel', [(0, 0), (.09, 0), (.1, .006), (.103, .03), (.092, .075), (.066, .112), (.05, .122), (.046, .128), (.02, .134), (.012, .14), (.017, .15), (.012, .16), (0, .162)], n=48),
     tube('s', 'steel', [(.08, 0, .055), (.125, 0, .085), (.15, 0, .125)], .011, 16), tube('h', 'black', [(-.075, 0, .1), (-.08, 0, .19), (0, 0, .235), (.08, 0, .19), (.075, 0, .1)], .0065, 14)])


def leaf(bm, p, d, up, l, w):
    d = d.normalized(); side = d.cross(up).normalized(); n = side.cross(d)
    pts = []
    for t, k in ((0, .12), (.22, .75), (.5, 1), (.78, .62), (1, .02)):
        c = p + d * l * t + n * (-.16 * l * t * t)
        pts.append((c - side * w * k + n * .12 * w * k, c, c + side * w * k + n * .12 * w * k))
    vs = [[bm.verts.new(q) for q in row] for row in pts]
    for a, b in zip(vs, vs[1:]):
        bm.faces.new((a[0], a[1], b[1], b[0])); bm.faces.new((a[1], a[2], b[2], b[1]))


def branches(stems, base, ln, lf):
    obs, bm = [], bmesh.new()
    for k in range(stems):
        a = 2 * math.pi * k / stems + R.uniform(-.3, .3)
        lean = R.uniform(.18, .5)
        pts = [V((0, 0, base)) + V((math.cos(a) * lean * t ** 1.5 * ln, math.sin(a) * lean * t ** 1.5 * ln, t * ln * R.uniform(.92, 1.0))) for t in (0, .25, .5, .75, 1)]
        obs.append(tube('st', 'stem', pts, .0022, 6, True, 5))
        for i in range(1, 15):
            t = .2 + .8 * i / 14
            j = min(3, int(t * 4)); f_ = t * 4 - j
            p = pts[j].lerp(pts[j + 1], f_)
            dr = (pts[j + 1] - pts[j]).normalized()
            for s in (-1, 1):
                az = i * 2.4 + (0 if s < 0 else math.pi)
                sd = dr.cross(V((math.cos(az), math.sin(az), .1))).normalized()
                leaf(bm, p, sd * .85 + dr * .55, dr, R.uniform(*lf), R.uniform(*lf) * .19)
    obs.append(add('lv', bm, 'leaf', smooth=80))
    return obs


vase = [(0, .004), (.045, .004), (.05, 0), (.056, .004), (.082, .06), (.092, .12), (.082, .18), (.05, .222), (.036, .24), (.036, .262), (.042, .272), (.039, .274), (.031, .262), (.031, .24), (.044, .218), (.074, .176), (0, .17)]
join('vase', [lathe('v', 'ceramic2', vase, n=56), *branches(7, .2, .5, (.05, .085))])
join('plant', [lathe('p', 'ceramic', [(0, .0), (.05, 0), (.054, .004), (.066, .1), (.066, .108), (.061, .108), (.058, .09), (0, .088)], n=40), *branches(9, .085, .2, (.03, .05))])

for ob in list(bpy.data.objects):
    ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True, export_texcoords=False, export_materials='EXPORT', export_animations=False, use_selection=False)
tot = 0
for ob in bpy.data.objects:
    n = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    tot += n
    print(f'{ob.name:16s} {n:6d} tris  ' + ' x '.join(f'{d:.3f}' for d in ob.dimensions))
print('total', tot)
