"""ONE ROOM — the hero set. Run headless:
  blender -b -P tools/room/build_room.py -- --screen <png> --out <dir> [--frames 96] [--w 1600 --h 1000]
       [--still N] [--portrait] [--samples 48]
Everything here is modelled procedurally: no downloaded assets, no AI imagery.
Units are metres. Desk top at z=0.75. The camera ends square-on to the monitor with the
screen filling the frame exactly, so the website can cross-fade into the live screen.
"""
import bpy, bmesh, math, sys, os
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default=None, cast=str):
    if name in argv:
        i = argv.index(name)
        if cast is bool: return True
        return cast(argv[i + 1])
    return default

SCREEN = arg('--screen', '')
OUT = arg('--out', 'E:/earth-6754/masters/room/frames')
FRAMES = arg('--frames', 96, int)
W = arg('--w', 1600, int); H = arg('--h', 1000, int)
STILL = arg('--still', None, int)
PORTRAIT = arg('--portrait', False, bool)
SAMPLES = arg('--samples', 48, int)
SAVE = arg('--save', '')

# ------------------------------------------------------------------ reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene

def hexc(h, a=1.0):
    h = h.lstrip('#'); r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b), a)

# ------------------------------------------------------------------ materials
def mat(name, color='#222222', rough=0.5, metal=0.0, emit=None, estr=0.0, spec=0.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = hexc(color)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if 'Specular IOR Level' in p.inputs: p.inputs['Specular IOR Level'].default_value = spec
    if emit:
        p.inputs['Emission Color'].default_value = hexc(emit)
        p.inputs['Emission Strength'].default_value = estr
    return m

def noise_bump(m, scale=40.0, strength=0.08, detail=6.0):
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
    b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = strength
    nt.links.new(n.outputs['Fac'], b.inputs['Height']); nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    return m

def wood(name, dark='#2a1a10', light='#5a3a22'):
    m = mat(name, dark, rough=0.42, spec=0.45)
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.0, 14.0, 1.0)
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3.2; nz.inputs['Detail'].default_value = 9; nz.inputs['Distortion'].default_value = 2.4
    wv = nt.nodes.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 5.0; wv.inputs['Distortion'].default_value = 7.0; wv.inputs['Detail'].default_value = 3
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'FLOAT'; mix.inputs['Factor'].default_value = 0.5
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = hexc(dark); ramp.color_ramp.elements[1].color = hexc(light)
    ramp.color_ramp.elements[0].position = 0.25; ramp.color_ramp.elements[1].position = 0.85
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], nz.inputs['Vector']); nt.links.new(mp.outputs['Vector'], wv.inputs['Vector'])
    nt.links.new(nz.outputs['Fac'], mix.inputs['A']); nt.links.new(wv.outputs['Fac'], mix.inputs['B'])
    nt.links.new(mix.outputs['Result'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 0.05
    nt.links.new(mix.outputs['Result'], b.inputs['Height']); nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    return m

M = {
    'wall': noise_bump(mat('wall', '#1e1b19', rough=0.92, spec=0.2), 18, 0.06),
    'floor': mat('floor', '#14110f', rough=0.7),
    'desk': wood('desk'),
    'alu': mat('alu', '#1a1a1c', rough=0.32, metal=0.9),
    'alu_lt': mat('alu_lt', '#8a8a8e', rough=0.28, metal=1.0),
    'bezel': mat('bezel', '#0b0b0c', rough=0.35, spec=0.6),
    'key': mat('key', '#232120', rough=0.55),
    'key_lt': mat('key_lt', '#d9d2c6', rough=0.5),
    'key_ver': mat('key_ver', '#ff5b1f', rough=0.45, emit='#ff5b1f', estr=0.25),
    'paper': noise_bump(mat('paper', '#e8e1d4', rough=0.85, spec=0.2), 120, 0.02),
    'cover': mat('cover', '#121110', rough=0.7),
    'case': mat('case', '#0f0f10', rough=0.38, metal=0.6),
    'mesh': mat('mesh', '#050505', rough=0.6),
    'led': mat('led', '#ff5b1f', rough=0.3, emit='#ff5b1f', estr=40),
    'lamp': mat('lamp', '#e9e2d6', rough=0.4),
    'bulb': mat('bulb', '#fff1dc', emit='#ffdcae', estr=18),
    'slat': mat('slat', '#c9c5bd', rough=0.6),
    'pen': mat('pen', '#ff5b1f', rough=0.35),
    'ink': mat('ink', '#2a2622', rough=0.6),
    'mug': mat('mug', '#efe9df', rough=0.25),
    'glass': mat('glass', '#0a0a0a', rough=0.08, spec=0.9),
}

# notebook page drawing: pencil wireframes, made procedurally with a wave/brick pattern is too fake —
# instead draw a real image with Pillow-free numpy lines
def page_material():
    import random
    random.seed(7)
    w, h = 1024, 1400
    px = [0.91] * (w * h)
    def line(x0, y0, x1, y1, v=0.18, t=2):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n):
            x = int(x0 + (x1 - x0) * i / n); y = int(y0 + (y1 - y0) * i / n)
            for dx in range(-t // 2, t // 2 + 1):
                for dy in range(-t // 2, t // 2 + 1):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < w and 0 <= yy < h: px[yy * w + xx] = v
    # dot grid
    for y in range(60, h, 46):
        for x in range(60, w, 46):
            px[y * w + x] = 0.62
    # a wireframe: a dashboard sketch with boxes and a gauge-ish arc
    def box(x, y, bw, bh): line(x, y, x + bw, y); line(x + bw, y, x + bw, y + bh); line(x + bw, y + bh, x, y + bh); line(x, y + bh, x, y)
    box(110, 150, 800, 520); box(140, 190, 470, 220); box(640, 190, 240, 220)
    for i in range(5): line(160, 450 + i * 36, 160 + random.randint(200, 420), 450 + i * 36, 0.35, 1)
    for a in range(0, 180, 4):
        r = 80; cx, cy = 760, 330
        x0 = cx + r * math.cos(math.radians(180 + a)); y0 = cy + r * math.sin(math.radians(180 + a))
        x1 = cx + (r - 14) * math.cos(math.radians(180 + a)); y1 = cy + (r - 14) * math.sin(math.radians(180 + a))
        line(x0, y0, x1, y1, 0.3, 1)
    # arrows and notes
    line(150, 780, 520, 780); line(520, 780, 500, 765); line(520, 780, 500, 795)
    for i in range(6): line(150, 840 + i * 40, 150 + random.randint(300, 700), 840 + i * 40, 0.4, 1)
    box(600, 1080, 300, 200); line(600, 1080, 900, 1280, 0.3, 1); line(900, 1080, 600, 1280, 0.3, 1)
    img = bpy.data.images.new('page', w, h, alpha=False)
    flat = []
    for y in range(h - 1, -1, -1):
        row = px[y * w:(y + 1) * w]
        for v in row: flat.extend((v, v * 0.985, v * 0.955, 1.0))
    img.pixels.foreach_set(flat)
    m = mat('page', '#ffffff', rough=0.85, spec=0.2)
    nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = img
    nt.links.new(t.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    return m
M['page'] = page_material()

def screen_material(path):
    m = bpy.data.materials.new('screen'); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 1.0
    # a whisper of glass reflection over the emission
    gl = nt.nodes.new('ShaderNodeBsdfPrincipled'); gl.inputs['Base Color'].default_value = (0, 0, 0, 1); gl.inputs['Roughness'].default_value = 0.12
    add = nt.nodes.new('ShaderNodeAddShader')
    if path and os.path.exists(path):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path)
        t.interpolation = 'Cubic'
        nt.links.new(t.outputs['Color'], em.inputs['Color'])
    else:
        em.inputs['Color'].default_value = hexc('#0d0c0b')
    nt.links.new(em.outputs['Emission'], add.inputs[0]); nt.links.new(gl.outputs['BSDF'], add.inputs[1])
    nt.links.new(add.outputs['Shader'], out.inputs['Surface'])
    return m

# ------------------------------------------------------------------ geometry helpers
col = bpy.data.collections.new('room'); scn.collection.children.link(col)
def link(o): col.objects.link(o); return o

def box(name, size, loc, material, bevel=0.0, segs=3, rot=(0, 0, 0)):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); o.location = loc; o.rotation_euler = rot
    o.data.materials.append(material)
    if bevel > 0:
        md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = segs; md.limit_method = 'ANGLE'
    for p in o.data.polygons: p.use_smooth = True
    return o

def cyl(name, r, depth, loc, material, verts=48, rot=(0, 0, 0), bevel=0.0):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r, depth=depth)
    bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); o.location = loc; o.rotation_euler = rot
    o.data.materials.append(material)
    if bevel > 0:
        md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = 3; md.limit_method = 'ANGLE'
    for p in o.data.polygons: p.use_smooth = True
    return o

def cone(name, r1, r2, depth, loc, material, rot=(0, 0, 0)):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=48, radius1=r1, radius2=r2, depth=depth)
    bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); o.location = loc; o.rotation_euler = rot
    o.data.materials.append(material)
    s = o.modifiers.new('sol', 'SOLIDIFY'); s.thickness = 0.003
    for p in o.data.polygons: p.use_smooth = True
    return o

# ------------------------------------------------------------------ the room
DESK_Z = 0.75
box('floor', (8, 8, 0.02), (0, 0, -0.01), M['floor'])
box('wall_back', (8, 0.05, 4), (0, 0.9, 2), M['wall'])
box('wall_left', (0.05, 6, 4), (-1.9, -1, 2), M['wall'])

# window in the back wall, left: a dark opening with vertical blinds, lit from outside
WX0, WX1, WZ0, WZ1 = -1.75, -0.62, 0.95, 2.35
# cut the window by building the back wall in pieces instead of a boolean
bpy.data.objects.remove(bpy.data.objects['wall_back'])
box('wall_back_r', (8 - 2.0 - (WX1 + 2.0) + 2.0, 0.05, 4), ((WX1 + 4) / 2 + 0.0, 0.9, 2), M['wall'])
bpy.data.objects['wall_back_r'].dimensions = (4 - WX1, 0.05, 4); bpy.data.objects['wall_back_r'].location = ((4 + WX1) / 2, 0.9, 2)
box('wall_back_l', (1, 0.05, 4), (0, 0.9, 2), M['wall'])
bpy.data.objects['wall_back_l'].dimensions = (WX0 + 4, 0.05, 4); bpy.data.objects['wall_back_l'].location = ((-4 + WX0) / 2, 0.9, 2)
box('wall_back_b', (WX1 - WX0, 0.05, WZ0), ((WX0 + WX1) / 2, 0.9, WZ0 / 2), M['wall'])
box('wall_back_t', (WX1 - WX0, 0.05, 4 - WZ1), ((WX0 + WX1) / 2, 0.9, (4 + WZ1) / 2), M['wall'])
box('sill', (WX1 - WX0 + 0.08, 0.16, 0.025), ((WX0 + WX1) / 2, 0.84, WZ0), M['wall'], bevel=0.004)
# vertical blinds, slightly turned so light rakes through in stripes
n = 15
for i in range(n):
    x = WX0 + 0.04 + i * (WX1 - WX0 - 0.08) / (n - 1)
    box(f'slat{i}', (0.07, 0.004, WZ1 - WZ0 - 0.06), (x, 0.84, (WZ0 + WZ1) / 2), M['slat'], rot=(0, 0, math.radians(58)))
box('blind_rail', (WX1 - WX0, 0.03, 0.03), ((WX0 + WX1) / 2, 0.84, WZ1 - 0.02), M['alu'])
# the sky outside: a large emissive plane, deep blue hour
sky = box('sky', (4, 0.01, 3), ((WX0 + WX1) / 2, 2.6, 1.8), mat('sky', '#0a1030', emit='#3b5bd6', estr=1.4))

# desk
box('desk_top', (1.9, 0.82, 0.04), (0.05, 0.36, DESK_Z - 0.02), M['desk'], bevel=0.006)
for sx in (-0.86, 0.96):
    box(f'leg{sx}', (0.04, 0.7, DESK_Z - 0.04), (sx, 0.36, (DESK_Z - 0.04) / 2), M['alu'], bevel=0.004)

# monitor: 16:10, screen 0.62 x 0.3875, centre at SX, SY, SZ, facing -Y
SW, SH = 0.62, 0.3875
SX, SY, SZ = 0.18, 0.47, 1.08
box('bezel', (SW + 0.024, 0.022, SH + 0.024), (SX, SY + 0.011, SZ), M['bezel'], bevel=0.005)
box('back', (SW - 0.04, 0.03, SH - 0.06), (SX, SY + 0.035, SZ + 0.01), M['alu'], bevel=0.01)
scr = box('screen', (SW, 0.001, SH), (SX, SY - 0.0005, SZ), screen_material(SCREEN))
# UVs for the screen front face: map x->u, z->v
me = scr.data
uvl = me.uv_layers.new(name='UVMap')
for poly in me.polygons:
    for li in poly.loop_indices:
        v = me.vertices[me.loops[li].vertex_index].co
        uvl.data[li].uv = (v.x / SW + 0.5, v.z / SH + 0.5)
SCREEN_FRONT_Y = SY - 0.001
box('neck', (0.05, 0.03, 0.24), (SX, SY + 0.07, DESK_Z + 0.12), M['alu_lt'], bevel=0.008)
box('foot', (0.24, 0.17, 0.008), (SX, SY + 0.02, DESK_Z + 0.004), M['alu_lt'], bevel=0.004)

# keyboard: 15 x 5 low-profile keys, one vermilion Escape
KX, KY = 0.16, 0.08
box('kb', (0.36, 0.125, 0.012), (KX, KY, DESK_Z + 0.006), M['alu'], bevel=0.004)
kw = 0.0205; gap = 0.0035
for r in range(5):
    for c in range(15):
        x = KX - 0.165 + c * (kw + gap) + kw / 2 - 0.0005
        y = KY + 0.045 - r * (kw + gap)
        if r == 4 and 4 <= c <= 10:
            if c == 4:
                box('space', (7 * kw + 6 * gap, kw, 0.006), (KX - 0.165 + 4 * (kw + gap) + (7 * kw + 6 * gap) / 2, y, DESK_Z + 0.015), M['key'], bevel=0.0025)
            continue
        m_ = M['key_ver'] if (r == 0 and c == 0) else M['key']
        box(f'k{r}{c}', (kw, kw, 0.006), (x, y, DESK_Z + 0.015), m_, bevel=0.0025)

# trackpad / mouse
box('pad', (0.11, 0.09, 0.006), (0.5, 0.07, DESK_Z + 0.003), M['alu'], bevel=0.003)

# notebook, open, with the sketch, and a vermilion pen
NX, NY = -0.36, 0.1
box('nb_cover', (0.42, 0.29, 0.006), (NX, NY, DESK_Z + 0.003), M['cover'], bevel=0.002, rot=(0, 0, math.radians(-7)))
box('nb_l', (0.2, 0.275, 0.006), (NX - 0.103, NY + 0.012, DESK_Z + 0.008), M['paper'], bevel=0.001, rot=(0, 0, math.radians(-7)))
pg = box('nb_r', (0.2, 0.275, 0.006), (NX + 0.096, NY - 0.012, DESK_Z + 0.009), M['page'], bevel=0.001, rot=(0, 0, math.radians(-7)))
me = pg.data; uvl = me.uv_layers.new(name='UVMap')
for poly in me.polygons:
    for li in poly.loop_indices:
        v = me.vertices[me.loops[li].vertex_index].co
        uvl.data[li].uv = (v.x / 0.2 + 0.5, v.y / 0.275 + 0.5)
cyl('pen', 0.0045, 0.15, (NX + 0.08, NY - 0.16, DESK_Z + 0.006), M['pen'], rot=(0, math.radians(90), math.radians(18)))

# server box: the small tower that runs everything, right of the monitor
TX, TY = 0.74, 0.42
box('tower', (0.2, 0.38, 0.4), (TX, TY, DESK_Z + 0.2), M['case'], bevel=0.008)
box('tower_mesh', (0.17, 0.004, 0.33), (TX, TY - 0.191, DESK_Z + 0.2), M['mesh'])
cyl('tower_led', 0.004, 0.004, (TX + 0.06, TY - 0.193, DESK_Z + 0.375), M['led'], rot=(math.radians(90), 0, 0))
box('tower_strip', (0.004, 0.003, 0.3), (TX - 0.07, TY - 0.192, DESK_Z + 0.2), M['led'])
bpy.data.objects['tower_strip'].active_material = mat('strip', '#ff5b1f', emit='#ff5b1f', estr=6)

# desk lamp, articulated, warm pool over the notebook
LX, LY = -0.66, 0.5
cyl('lamp_base', 0.075, 0.018, (LX, LY, DESK_Z + 0.009), M['lamp'], bevel=0.004)
a1 = cyl('lamp_arm1', 0.006, 0.42, (LX + 0.06, LY - 0.02, DESK_Z + 0.2), M['lamp'], rot=(math.radians(8), math.radians(18), 0))
a2 = cyl('lamp_arm2', 0.006, 0.36, (LX + 0.24, LY - 0.08, DESK_Z + 0.43), M['lamp'], rot=(math.radians(-22), math.radians(-62), 0))
head = cone('lamp_head', 0.06, 0.022, 0.1, (LX + 0.38, LY - 0.16, DESK_Z + 0.46), M['lamp'], rot=(math.radians(-24), math.radians(-28), 0))
cyl('lamp_bulb', 0.018, 0.01, (LX + 0.385, LY - 0.17, DESK_Z + 0.43), M['bulb'])

# mug, ivory, left of the keyboard behind the notebook
cyl('mug', 0.04, 0.095, (-0.1, 0.36, DESK_Z + 0.0475), M['mug'], bevel=0.003)
cyl('mug_in', 0.036, 0.002, (-0.1, 0.36, DESK_Z + 0.08), mat('coffee', '#1b0f08', rough=0.15))

# two books under the lamp
box('book1', (0.24, 0.17, 0.03), (-0.66, 0.62, DESK_Z + 0.015), mat('b1', '#20232b', rough=0.7), bevel=0.002, rot=(0, 0, math.radians(4)))
box('book2', (0.22, 0.155, 0.026), (-0.65, 0.61, DESK_Z + 0.043), mat('b2', '#d6cfc2', rough=0.7), bevel=0.002, rot=(0, 0, math.radians(-3)))

# ------------------------------------------------------------------ light
def light(name, kind, loc, energy, color, size=0.1, rot=(0, 0, 0), spot=None, blend=0.3):
    d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = hexc(color)[:3]
    if kind == 'AREA': d.size = size
    if kind in ('POINT', 'SPOT'): d.shadow_soft_size = size
    if kind == 'SPOT' and spot: d.spot_size = math.radians(spot); d.spot_blend = blend
    if kind == 'SUN': d.angle = math.radians(size)
    o = link(bpy.data.objects.new(name, d)); o.location = loc; o.rotation_euler = rot
    return o

# blue hour through the blinds: a sun raking in from behind-left
light('moon', 'SUN', (0, 0, 5), 2.6, '#6f8dff', size=1.2, rot=(math.radians(62), math.radians(-24), math.radians(200)))
# window glow fill
light('window_fill', 'AREA', ((WX0 + WX1) / 2, 0.7, 1.65), 30, '#5a77ff', size=1.0, rot=(math.radians(90), 0, 0))
# the lamp: warm key on the notebook
lamp = light('lamp_key', 'SPOT', (LX + 0.385, LY - 0.17, DESK_Z + 0.43), 34, '#ffc98a', size=0.03, spot=78, blend=0.6)
lamp.rotation_euler = (math.radians(24), math.radians(-30), 0)
# the screen spills light on the desk and keyboard
light('screen_spill', 'AREA', (SX, SY - 0.06, SZ), 6, '#d8d2ff', size=0.5, rot=(math.radians(-90), 0, 0))
# the tower glows a little vermilion from inside the mesh
light('tower_glow', 'POINT', (TX, TY - 0.24, DESK_Z + 0.25), 1.6, '#ff5b1f', size=0.05)
# rim on the monitor edge
light('rim', 'AREA', (0.9, 0.75, 1.6), 12, '#8fa6ff', size=0.6, rot=(math.radians(120), 0, math.radians(140)))

world = bpy.data.worlds.new('w'); scn.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = hexc('#06070d')
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.4

# ------------------------------------------------------------------ camera
cam_d = bpy.data.cameras.new('cam'); cam = link(bpy.data.objects.new('cam', cam_d)); scn.camera = cam
cam_d.sensor_fit = 'HORIZONTAL'; cam_d.sensor_width = 36
tgt = link(bpy.data.objects.new('tgt', None))
c = cam.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
cam_d.dof.use_dof = True; cam_d.dof.focus_object = tgt

END_LENS = 50.0
# distance so the screen exactly fills the horizontal field of view
end_d = (SW / 2) / math.tan(math.atan(18 / END_LENS))
if PORTRAIT:
    START = dict(loc=(0.12, -1.55, 1.55), tgt=(0.12, 0.38, 0.96), lens=26.0, fstop=4.0)
    END = dict(loc=(SX, SCREEN_FRONT_Y - end_d * 1.0, SZ), tgt=(SX, SCREEN_FRONT_Y, SZ), lens=END_LENS, fstop=11)
else:
    START = dict(loc=(-0.34, -1.62, 1.34), tgt=(0.0, 0.42, 0.98), lens=30.0, fstop=3.2)
    END = dict(loc=(SX, SCREEN_FRONT_Y - end_d, SZ), tgt=(SX, SCREEN_FRONT_Y, SZ), lens=END_LENS, fstop=11)

def ease(t):  # slow start, long settle: like a dolly on a rail
    return t * t * t * (t * (6 * t - 15) + 10)
def lerp(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(len(a))) if isinstance(a, tuple) else a + (b - a) * t

scn.frame_start = 1; scn.frame_end = FRAMES
for f in range(1, FRAMES + 1):
    t = (f - 1) / (FRAMES - 1)
    e = ease(t)
    # the target arrives a little earlier than the camera, so the frame turns to the screen first
    et = ease(min(1.0, t * 1.15))
    cam.location = lerp(START['loc'], END['loc'], e)
    # slight arc: rise then settle
    cam.location.z += math.sin(math.pi * e) * 0.04
    tgt.location = lerp(START['tgt'], END['tgt'], et)
    cam_d.lens = lerp(START['lens'], END['lens'], e)
    cam_d.dof.aperture_fstop = lerp(START['fstop'], END['fstop'], e)
    cam.keyframe_insert('location', frame=f); tgt.keyframe_insert('location', frame=f)
    cam_d.keyframe_insert('lens', frame=f); cam_d.dof.keyframe_insert('aperture_fstop', frame=f)

# ------------------------------------------------------------------ render
r = scn.render
for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
    try:
        r.engine = eng; break
    except TypeError:
        continue
ee = scn.eevee
for k, v in (('taa_render_samples', SAMPLES), ('use_raytracing', True), ('use_shadows', True), ('shadow_ray_count', 2), ('shadow_step_count', 8), ('use_gtao', True), ('use_bloom', True)):
    if hasattr(ee, k):
        try: setattr(ee, k, v)
        except Exception: pass
if hasattr(ee, 'ray_tracing_options'):
    try:
        ee.ray_tracing_options.resolution_scale = '1'
        ee.ray_tracing_method = 'SCREEN'
    except Exception: pass
scn.view_settings.view_transform = 'AgX'
scn.view_settings.look = 'AgX - Medium High Contrast' if 'AgX - Medium High Contrast' in [i.identifier for i in scn.view_settings.bl_rna.properties['look'].enum_items] else 'None'
scn.view_settings.exposure = 0.35
r.resolution_x = W; r.resolution_y = H; r.resolution_percentage = 100
r.film_transparent = False
r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'
r.use_motion_blur = False

if SAVE:
    bpy.ops.wm.save_as_mainfile(filepath=SAVE)

os.makedirs(OUT, exist_ok=True)
if STILL is not None:
    scn.frame_set(STILL)
    r.filepath = os.path.join(OUT, f'still-{STILL:03d}.png')
    bpy.ops.render.render(write_still=True)
else:
    r.filepath = os.path.join(OUT, 'f-')
    bpy.ops.render.render(animation=True)
print('DONE', OUT)
