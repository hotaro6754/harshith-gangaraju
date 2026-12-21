"""ONE ROOM — hero set, v2 (Cycles, PBR).

  blender -b -P tools/room/room.py -- [--screen PNG] [--poster PNG] [--out DIR]
      [--frames 84] [--w 1600 --h 1000] [--still N] [--portrait] [--samples 96] [--save BLEND]

Textures: CC0 scans from Poly Haven in masters/room/textures (walnut veneer, painted plaster,
caban wool, leather, painted concrete; HDRI modern_buildings_night). Everything else (monitor,
keyboard, lamp, server, notebook sketch, perforation, mug) is modelled and authored here.
Lighting narrative: blue hour outside the blinds, one warm practical, the screen as the third source.
The camera ends square-on with the screen filling the frame, so the site can cross-fade into it.
"""
import bpy, bmesh, math, sys, os, random
import numpy as np
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default=None, cast=str):
    if name not in argv: return default
    if cast is bool: return True
    return cast(argv[argv.index(name) + 1])

ROOT = 'E:/earth-6754/masters/room'
TEX = ROOT + '/textures'
SCREEN = arg('--screen', ROOT + '/screen.png')
POSTER = arg('--poster', ROOT + '/poster.png')
OUT = arg('--out', ROOT + '/frames')
FRAMES = arg('--frames', 84, int)
W = arg('--w', 1600, int); H = arg('--h', 1000, int)
STILL = arg('--still', None, int)
PORTRAIT = arg('--portrait', False, bool)
SAMPLES = arg('--samples', 96, int)
SAVE = arg('--save', '')
random.seed(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)

# ------------------------------------------------------------------ collections
COLS = {}
for n in ('ENVIRONMENT', 'DESK', 'MONITOR', 'PERIPHERALS', 'PROPS', 'LIGHTING', 'CAMERAS'):
    c = bpy.data.collections.new(n); scn.collection.children.link(c); COLS[n] = c
CUR = ['ENVIRONMENT']
def into(n): CUR[0] = n
def link(o): COLS[CUR[0]].objects.link(o); return o

# ------------------------------------------------------------------ material helpers
def new_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes['Principled BSDF']

def basic(name, color, rough=0.5, metal=0.0, coat=0.0, coat_rough=0.05, spec=0.5, aniso=0.0):
    m, nt, p = new_mat(name)
    p.inputs['Base Color'].default_value = srgb(color)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Specular IOR Level'].default_value = spec
    if coat: p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = coat_rough
    if aniso: p.inputs['Anisotropic'].default_value = aniso
    return m

def img(path, colorspace='sRGB'):
    i = bpy.data.images.load(path, check_existing=True)
    i.colorspace_settings.name = colorspace
    return i

def pbr(name, folder, scale=1.0, rot=0.0, tint=None, rough_mul=1.0, bump=1.0, disp=None, box=True, sat=1.0, val=1.0):
    """Image-based PBR with object-space box projection at physical scale (metres per tile = 1/scale)."""
    m, nt, p = new_mat(name)
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (scale, scale, scale)
    mp.inputs['Rotation'].default_value = (0, 0, rot)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    def tex(file, cs):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(f'{TEX}/{folder}/{file}', cs)
        if box: t.projection = 'BOX'; t.projection_blend = 0.18
        nt.links.new(mp.outputs['Vector'], t.inputs['Vector']); return t
    d = tex('Diffuse.jpg', 'sRGB')
    col = d.outputs['Color']
    if tint or sat != 1.0 or val != 1.0:
        hsv = nt.nodes.new('ShaderNodeHueSaturation'); hsv.inputs['Saturation'].default_value = sat; hsv.inputs['Value'].default_value = val
        nt.links.new(col, hsv.inputs['Color']); col = hsv.outputs['Color']
        if tint:
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1.0
            mx.inputs[7].default_value = srgb(tint)
            nt.links.new(col, mx.inputs[6]); col = mx.outputs[2]
    nt.links.new(col, p.inputs['Base Color'])
    r = tex('Rough.jpg', 'Non-Color')
    if rough_mul != 1.0:
        mm = nt.nodes.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = rough_mul; mm.use_clamp = True
        nt.links.new(r.outputs['Color'], mm.inputs[0]); nt.links.new(mm.outputs[0], p.inputs['Roughness'])
    else:
        nt.links.new(r.outputs['Color'], p.inputs['Roughness'])
    n = tex('nor_gl.jpg', 'Non-Color')
    nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = bump
    nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], p.inputs['Normal'])
    return m

def brushed(name, color, rough=0.28, rot=0.0):
    """Brushed aluminium: anisotropic metal, with stretched noise breaking up the roughness."""
    m, nt, p = new_mat(name)
    p.inputs['Base Color'].default_value = srgb(color); p.inputs['Metallic'].default_value = 1.0
    p.inputs['Anisotropic'].default_value = 0.7; p.inputs['Anisotropic Rotation'].default_value = rot
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (600, 2, 2)
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.0; nz.inputs['Detail'].default_value = 8
    rp = nt.nodes.new('ShaderNodeMapRange'); rp.inputs['To Min'].default_value = rough - 0.08; rp.inputs['To Max'].default_value = rough + 0.08
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
    nt.links.new(nz.outputs['Fac'], rp.inputs['Value']); nt.links.new(rp.outputs['Result'], p.inputs['Roughness'])
    tg = nt.nodes.new('ShaderNodeTangent'); tg.direction_type = 'RADIAL'; tg.axis = 'Z'
    return m

def emissive(name, color, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = srgb(color); e.inputs['Strength'].default_value = strength
    nt.links.new(e.outputs[0], o.inputs[0]); return m

def image_mat(name, path, rough=0.8, emit=0.0, coat=0.0):
    m, nt, p = new_mat(name)
    t = nt.nodes.new('ShaderNodeTexImage')
    if path and os.path.exists(path): t.image = img(path)
    t.interpolation = 'Cubic'
    nt.links.new(t.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = rough
    if emit:
        nt.links.new(t.outputs['Color'], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = emit
    if coat: p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = 0.03
    return m

# ------------------------------------------------------------------ generated textures (numpy)
def np_image(name, arr):
    h, w = arr.shape[:2]
    im = bpy.data.images.new(name, w, h, alpha=True)
    rgba = np.ones((h, w, 4), np.float32)
    if arr.ndim == 2: rgba[..., 0] = rgba[..., 1] = rgba[..., 2] = arr
    else: rgba[..., :arr.shape[2]] = arr
    im.pixels.foreach_set(np.flipud(rgba).ravel())
    im.pack()
    return im

def perforation(n=1024, pitch=18, r=6.2):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    row = (y // pitch).astype(int)
    xs = x + (row % 2) * pitch / 2
    cx = (xs % pitch) - pitch / 2; cy = (y % pitch) - pitch / 2
    d = np.sqrt(cx * cx + cy * cy)
    return np.clip((d - r) / 1.2, 0, 1)  # 0 = hole

def sketch_page(w=1400, h=1900):
    """A real page from the notebook: dot grid, a dashboard wireframe, a gauge, arrows and notes, in graphite."""
    a = np.full((h, w), 0.93, np.float32)
    yy, xx = np.mgrid[0:h, 0:w]
    a -= 0.012 * np.sin(xx * 0.9 + yy * 0.37)  # paper tooth
    for y in range(70, h, 56):
        for x in range(70, w, 56):
            a[y - 1:y + 2, x - 1:x + 2] = 0.72
    def ln(x0, y0, x1, y1, v=0.22, t=3, wob=1.2):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n):
            f = i / n
            x = x0 + (x1 - x0) * f + random.uniform(-wob, wob) * 0.3
            y = y0 + (y1 - y0) * f + random.uniform(-wob, wob) * 0.3
            xi, yi = int(x), int(y)
            a[max(0, yi - t // 2):yi + t // 2 + 1, max(0, xi - t // 2):xi + t // 2 + 1] = v + random.uniform(-0.04, 0.06)
    def bx(x, y, bw, bh, v=0.22, t=3):
        ln(x, y, x + bw, y, v, t); ln(x + bw, y, x + bw, y + bh, v, t); ln(x + bw, y + bh, x, y + bh, v, t); ln(x, y + bh, x, y, v, t)
    bx(140, 190, 1120, 700)
    bx(180, 240, 640, 300); bx(860, 240, 360, 300)
    for i in range(4): bx(180 + i * 265, 590, 235, 250, 0.3, 2)
    for i in range(5): ln(210, 300 + i * 44, 210 + random.randint(240, 520), 300 + i * 44, 0.38, 2)
    cx, cy, R = 1040, 430, 120
    for k in range(0, 181, 5):
        t = math.radians(180 + k); ln(cx + R * math.cos(t), cy + R * math.sin(t), cx + (R - 22) * math.cos(t), cy + (R - 22) * math.sin(t), 0.3, 2, 0)
    ln(cx, cy, cx + 70, cy - 70, 0.18, 4)
    ln(180, 1040, 720, 1040, 0.2, 3); ln(720, 1040, 690, 1018, 0.2, 3); ln(720, 1040, 690, 1062, 0.2, 3)
    for i in range(7): ln(180, 1130 + i * 52, 180 + random.randint(380, 940), 1130 + i * 52, 0.42, 2)
    bx(820, 1520, 420, 280, 0.25, 3); ln(820, 1520, 1240, 1800, 0.35, 2); ln(1240, 1520, 820, 1800, 0.35, 2)
    # one vermilion circle: the note that matters
    for k in range(0, 360, 2):
        t = math.radians(k); r = 70 + 6 * math.sin(k * 0.05)
        x, y = int(500 + r * math.cos(t)), int(1600 + r * 0.8 * math.sin(t))
        a[y - 2:y + 3, x - 2:x + 3] = -1
    rgb = np.stack([a, a * 0.985, a * 0.95], -1)
    red = a < 0
    rgb[red] = (0.95, 0.27, 0.08)
    return np.clip(rgb, 0, 1)

# ------------------------------------------------------------------ geometry helpers
def mesh_obj(name, bm, material=None, smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me))
    if material: o.data.materials.append(material)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o

def bevel(o, w, segs=3, angle=40):
    m = o.modifiers.new('Bevel', 'BEVEL'); m.width = w; m.segments = segs; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(angle)
    m.harden_normals = True
    return o

def box(name, size, loc, material, bev=0.0, segs=3, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    o = mesh_obj(name, bm, material); o.location = loc; o.rotation_euler = rot
    if bev: bevel(o, bev, segs)
    return o

def cyl(name, r, depth, loc, material, segs=64, rot=(0, 0, 0), bev=0.0, r2=None, caps=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=caps, segments=segs, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    o = mesh_obj(name, bm, material); o.location = loc; o.rotation_euler = rot
    if bev: bevel(o, bev, 3, 30)
    return o

def between(name, a, b, r, material, segs=32):
    a, b = Vector(a), Vector(b); d = b - a
    o = cyl(name, r, d.length, (a + b) / 2, material, segs)
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return o

def sphere(name, r, loc, material, scale=(1, 1, 1)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=r)
    o = mesh_obj(name, bm, material); o.location = loc; o.scale = scale
    return o

def uv_planar(o, axes=('x', 'z'), size=(1, 1), center=(0, 0)):
    me = o.data; uv = me.uv_layers.new(name='UVMap')
    ia = 'xyz'.index(axes[0]); ib = 'xyz'.index(axes[1])
    for poly in me.polygons:
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = ((v[ia] - center[0]) / size[0] + 0.5, (v[ib] - center[1]) / size[1] + 0.5)

def curve(name, pts, r, material):
    cd = bpy.data.curves.new(name, 'CURVE'); cd.dimensions = '3D'; cd.bevel_depth = r; cd.bevel_resolution = 6
    sp = cd.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = link(bpy.data.objects.new(name, cd)); o.data.materials.append(material)
    return o

# ------------------------------------------------------------------ materials
MAT = {
    'walnut': pbr('Walnut', 'american_walnut_veneer', scale=0.9, rot=math.radians(90), rough_mul=0.85, bump=0.6, val=0.9),
    'plaster': pbr('Plaster', 'painted_plaster_wall', scale=0.55, tint='#5a554f', bump=0.9, sat=0.2, val=0.55),
    'floor': pbr('Floor', 'concrete_floor_painted', scale=0.4, tint='#3a3633', sat=0.2, val=0.4),
    'felt': pbr('Felt', 'caban', scale=6.0, tint='#4a4744', sat=0.15, val=0.55, bump=0.8),
    'leather': pbr('Leather', 'fabric_leather_01', scale=5.0, tint='#2a2420', sat=0.6, val=0.6, bump=0.6),
    'steel': basic('Steel powder coat', '#121212', rough=0.55, metal=0.2, spec=0.4),
    'alu': brushed('Brushed aluminium', '#b9b9bd', rough=0.26),
    'alu_dark': brushed('Anodised space grey', '#3a3a3e', rough=0.32),
    'bezel': basic('Bezel black glass', '#050505', rough=0.04, spec=0.7),
    'housing': basic('Monitor housing', '#151517', rough=0.42, metal=0.0, spec=0.45),
    'keycap': basic('Keycap PBT', '#1f1e1d', rough=0.62, spec=0.35),
    'keycap_mod': basic('Keycap PBT modifier', '#34312e', rough=0.62, spec=0.35),
    'keycap_esc': basic('Keycap vermilion', '#ff5b1f', rough=0.55, spec=0.35),
    'mouse': basic('Mouse soft touch', '#141414', rough=0.48, coat=0.2, coat_rough=0.3),
    'ceramic': basic('Glazed ceramic', '#e8e1d5', rough=0.18, coat=0.6, coat_rough=0.06),
    'coffee': basic('Coffee', '#120904', rough=0.04, spec=0.8),
    'powder_ivory': basic('Lamp powder coat', '#ddd5c8', rough=0.45, metal=0.0, spec=0.4),
    'brass': basic('Brass joint', '#b48a4a', rough=0.3, metal=1.0),
    'case': brushed('Server case', '#2a2a2d', rough=0.34),
    'paper': basic('Paper', '#e7e0d3', rough=0.88, spec=0.25),
    'cable': basic('Braided cable', '#0e0e0e', rough=0.65),
    'blind': basic('Blind slat', '#b9b6b0', rough=0.45, metal=0.6),
    'frame': basic('Frame black oak', '#0e0d0c', rough=0.55),
    'book_a': basic('Cloth cover graphite', '#25272c', rough=0.8),
    'book_b': basic('Cloth cover bone', '#cfc7b9', rough=0.82),
    'pen': basic('Pen vermilion lacquer', '#ff5b1f', rough=0.25, coat=0.8),
    'led': emissive('LED vermilion', '#ff5b1f', 60),
    'bulb': emissive('Bulb', '#ffd9a8', 25),
}
# perforated front: alpha holes over the dark interior
def perf_mat():
    m, nt, p = new_mat('Server mesh front')
    p.inputs['Base Color'].default_value = srgb('#1c1c1e'); p.inputs['Metallic'].default_value = 0.9; p.inputs['Roughness'].default_value = 0.4
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = np_image('perforation', perforation())
    t.interpolation = 'Cubic'
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.4, 1.4 * (0.31 / 0.146), 1)
    nt.links.new(tc.outputs['UV'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], t.inputs['Vector'])
    out = nt.nodes['Material Output']
    hole = nt.nodes.new('ShaderNodeEmission'); hole.inputs['Color'].default_value = srgb('#3a1206'); hole.inputs['Strength'].default_value = 0.35
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(t.outputs['Color'], mix.inputs[0]); nt.links.new(hole.outputs[0], mix.inputs[1]); nt.links.new(p.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    return m
MAT['perf'] = perf_mat()
def page_mat():
    m, nt, p = new_mat('Notebook page sketch')
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = np_image('sketch', sketch_page()); t.interpolation = 'Cubic'
    nt.links.new(t.outputs['Color'], p.inputs['Base Color']); p.inputs['Roughness'].default_value = 0.88; p.inputs['Specular IOR Level'].default_value = 0.25
    return m
MAT['page'] = page_mat()

def screen_mat(path):
    """Display: the image is emission under a thin anti-glare glass layer (coat), so the room reflects faintly."""
    m, nt, p = new_mat('Display')
    p.inputs['Base Color'].default_value = (0, 0, 0, 1); p.inputs['Roughness'].default_value = 0.35
    p.inputs['Coat Weight'].default_value = 1.0; p.inputs['Coat Roughness'].default_value = 0.06; p.inputs['Coat IOR'].default_value = 1.5
    t = nt.nodes.new('ShaderNodeTexImage'); t.interpolation = 'Cubic'
    if path and os.path.exists(path): t.image = img(path)
    nt.links.new(t.outputs['Color'], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = 1.0
    if not (path and os.path.exists(path)): p.inputs['Emission Color'].default_value = srgb('#0d0c0b')
    return m

# ------------------------------------------------------------------ ENVIRONMENT
into('ENVIRONMENT')
DZ = 0.75  # desk height
BACK = 0.92
T = 0.12
LEFT = -1.45
box('Floor', (8, 8, 0.02), (0, 0, -0.01), MAT['floor'])
box('Wall back', (6, T, 3.2), (0, BACK + T / 2, 1.6), MAT['plaster'])
box('Ceiling', (8, 8, 0.05), (0, 0, 3.2), MAT['plaster'])
box('Wall right', (T, 6, 3.2), (2.0, -1.0, 1.6), MAT['plaster'])
fw = box('Wall front (camera-transparent)', (8, T, 3.2), (0, -2.9, 1.6), MAT['plaster']); fw.visible_camera = False
# left wall with a window: the venetian blinds throw the stripes onto the back wall
WY0, WY1, WZ0, WZ1 = -0.9, 0.55, 0.95, 2.35
def lwall(name, y0, y1, z0, z1):
    return box(name, (T, y1 - y0, z1 - z0), (LEFT - T / 2, (y0 + y1) / 2, (z0 + z1) / 2), MAT['plaster'])
lwall('Wall left front', -3.0, WY0, 0, 3.2); lwall('Wall left back', WY1, BACK, 0, 3.2)
lwall('Wall left below window', WY0, WY1, 0, WZ0); lwall('Wall left above window', WY0, WY1, WZ1, 3.2)
box('Window sill', (0.2, WY1 - WY0 + 0.1, 0.03), (LEFT + 0.03, (WY0 + WY1) / 2, WZ0 - 0.015), MAT['plaster'], bev=0.006)
n = 44
for i in range(n):
    z = WZ1 - 0.06 - i * (WZ1 - WZ0 - 0.08) / (n - 1)
    box(f'Blind slat {i:02d}', (0.026, WY1 - WY0 - 0.03, 0.0012), (LEFT + 0.03, (WY0 + WY1) / 2, z), MAT['blind'], rot=(0, math.radians(-34), 0))
box('Blind headrail', (0.04, WY1 - WY0 - 0.02, 0.035), (LEFT + 0.03, (WY0 + WY1) / 2, WZ1 - 0.025), MAT['blind'], bev=0.004)
# skirting along the back wall: the small detail that makes a room a room
box('Skirting', (6, 0.012, 0.08), (0, BACK - 0.006, 0.04), MAT['plaster'], bev=0.002)

# ------------------------------------------------------------------ DESK
into('DESK')
DW, DD, DT = 1.8, 0.78, 0.034
DCX, DCY = 0.22, 0.46
top = box('Desk top · walnut', (DW, DD, DT), (DCX, DCY, DZ - DT / 2), MAT['walnut'], bev=0.005, segs=4)
# steel frame: two A-legs and a rear rail, 40 mm square tube
for sx in (-DW / 2 + 0.09, DW / 2 - 0.09):
    x = DCX + sx
    box('Leg front', (0.04, 0.04, DZ - DT), (x, DCY - DD / 2 + 0.08, (DZ - DT) / 2), MAT['steel'], bev=0.003)
    box('Leg back', (0.04, 0.04, DZ - DT), (x, DCY + DD / 2 - 0.08, (DZ - DT) / 2), MAT['steel'], bev=0.003)
    box('Leg rail', (0.04, DD - 0.12, 0.04), (x, DCY, DZ - DT - 0.06), MAT['steel'], bev=0.003)
    box('Leg foot', (0.06, DD - 0.1, 0.02), (x, DCY, 0.01), MAT['steel'], bev=0.003)
box('Rear rail', (DW - 0.2, 0.04, 0.06), (DCX, DCY + DD / 2 - 0.08, DZ - DT - 0.06), MAT['steel'], bev=0.003)
# felt desk mat under keyboard and mouse
mat_ = box('Desk mat · wool felt', (0.72, 0.3, 0.004), (0.29, 0.16, DZ + 0.002), MAT['felt'], bev=0.0015, segs=2)

# ------------------------------------------------------------------ MONITOR
into('MONITOR')
SW, SH = 0.62, 0.3875          # active area, 16:10
SX, SY, SZ = 0.22, 0.56, 1.095  # centre of the display surface
BZ = 0.0065                     # bezel
PT = 0.007                      # panel thickness at the edge
panel = box('Monitor panel', (SW + 2 * BZ, PT, SH + 2 * BZ + 0.004), (SX, SY + PT / 2, SZ - 0.002), MAT['housing'], bev=0.0028, segs=4)
glass = box('Monitor cover glass', (SW + 2 * BZ - 0.0016, 0.0008, SH + 2 * BZ + 0.0024), (SX, SY - 0.0004, SZ - 0.002), MAT['bezel'], bev=0.0004, segs=2)
disp = box('Monitor display', (SW, 0.0004, SH), (SX, SY - 0.0010, SZ), screen_mat(SCREEN))
uv_planar(disp, ('x', 'z'), (SW, SH), (0, 0))
SCREEN_Y = SY - 0.0012
# rear housing: a thicker rounded body behind the lower two thirds
box('Monitor rear housing', (SW - 0.06, 0.022, SH * 0.62), (SX, SY + PT + 0.011, SZ - 0.05), MAT['housing'], bev=0.009, segs=5)
box('Monitor VESA boss', (0.12, 0.012, 0.12), (SX, SY + PT + 0.026, SZ - 0.03), MAT['alu_dark'], bev=0.004)
# stand: hinge, slanted arm, base plate (brushed aluminium)
box('Stand hinge', (0.08, 0.026, 0.026), (SX, SY + 0.05, SZ - 0.03), MAT['alu_dark'], bev=0.012, segs=5)
arm = box('Stand arm', (0.06, 0.009, 0.36), (SX, SY + 0.085, DZ + 0.16), MAT['alu_dark'], bev=0.0035, segs=3, rot=(math.radians(-14), 0, 0))
base = box('Stand base', (0.21, 0.17, 0.006), (SX, SY + 0.06, DZ + 0.003), MAT['alu_dark'], bev=0.003, segs=4)
cyl('Stand cable hole', 0.011, 0.014, (SX, SY + 0.09, DZ + 0.06), MAT['bezel'], rot=(math.radians(76), 0, 0))
# a few ports on the underside edge
for i in range(4):
    box(f'Port {i}', (0.012, 0.004, 0.003), (SX + 0.06 + i * 0.018, SY + PT + 0.02, SZ - SH * 0.31 - 0.004), MAT['bezel'])

# ------------------------------------------------------------------ PERIPHERALS
into('PERIPHERALS')
U = 0.019        # key pitch
KX, KY = 0.2, 0.15
rows = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
    [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
    [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
    [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25],
]
KW = 15 * U; KD = 5 * U
case = box('Keyboard case · anodised', (KW + 0.014, KD + 0.016, 0.014), (KX, KY, DZ + 0.004 + 0.007), MAT['alu_dark'], bev=0.0025, segs=3, rot=(math.radians(3), 0, 0))
plate_z = DZ + 0.004 + 0.014
def keycap(name, wu, loc, material):
    w = wu * U - 0.0024; d = U - 0.0024
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(w, d, 0.0075), verts=bm.verts)
    top = [v for v in bm.verts if v.co.z > 0]
    bmesh.ops.scale(bm, vec=((w - 0.0034) / w, (d - 0.0034) / d, 1), verts=top)
    o = mesh_obj(name, bm, material); o.location = loc; o.rotation_euler = (math.radians(3), 0, 0)
    bevel(o, 0.0012, 3, 30)
    return o
for r, row in enumerate(rows):
    x = KX - KW / 2
    y = KY + KD / 2 - U / 2 - r * U
    for c, wu in enumerate(row):
        m_ = MAT['keycap_esc'] if (r == 0 and c == 0) else (MAT['keycap_mod'] if wu > 1.2 else MAT['keycap'])
        keycap(f'Key r{r}c{c:02d}', wu, (x + wu * U / 2, y, plate_z + 0.0036 + (2 - r) * 0.0004), m_)
        x += wu * U
# mouse: a soft pebble on the mat
ms = sphere('Mouse', 0.03, (0.56, 0.13, DZ + 0.004 + 0.011), MAT['mouse'], scale=(1.0, 1.85, 0.42))
sub = ms.modifiers.new('Subd', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2
# cables: keyboard USB-C to the back, monitor power down through the grommet
curve('Cable keyboard', [(KX + 0.06, KY + KD / 2 + 0.01, DZ + 0.01), (KX + 0.1, KY + 0.16, DZ + 0.004), (SX + 0.03, SY + 0.02, DZ + 0.004), (SX + 0.02, SY + 0.12, DZ + 0.005), (SX + 0.05, DCY + DD / 2 - 0.02, DZ + 0.004)], 0.0016, MAT['cable'])
curve('Cable monitor', [(SX, SY + 0.09, DZ + 0.06), (SX + 0.01, SY + 0.12, DZ + 0.02), (SX + 0.03, SY + 0.16, DZ + 0.004), (SX + 0.06, DCY + DD / 2 - 0.03, DZ + 0.004)], 0.0024, MAT['cable'])

# ------------------------------------------------------------------ PROPS
into('PROPS')
# the server: a small brushed case that runs every site
TX, TY = 0.82, 0.6
TWID, TDEP, THGT = 0.17, 0.33, 0.36
srv = box('Server case', (TWID, TDEP, THGT), (TX, TY, DZ + THGT / 2 + 0.006), MAT['case'], bev=0.006, segs=4)
front = box('Server front perforated', (TWID - 0.024, 0.002, THGT - 0.05), (TX, TY - TDEP / 2 - 0.0008, DZ + THGT / 2 + 0.012), MAT['perf'])
uv_planar(front, ('x', 'z'), (TWID - 0.024, THGT - 0.05), (0, 0))
for sx in (-1, 1):
    box('Server foot', (0.03, 0.06, 0.006), (TX + sx * 0.055, TY, DZ + 0.003), MAT['steel'], bev=0.002)
cyl('Server power button', 0.0055, 0.003, (TX + 0.045, TY - TDEP / 2 - 0.0015, DZ + THGT - 0.012), MAT['alu'], rot=(math.radians(90), 0, 0), bev=0.0008)
cyl('Server power LED', 0.0012, 0.002, (TX + 0.03, TY - TDEP / 2 - 0.0016, DZ + THGT - 0.012), MAT['led'], rot=(math.radians(90), 0, 0))

# notebook: leather hardcover, open, sketch on the right page, a vermilion pen
NX, NY, NR = -0.36, 0.19, math.radians(-6)
cover = box('Notebook cover · leather', (0.43, 0.3, 0.005), (NX, NY, DZ + 0.0025), MAT['leather'], bev=0.0015, rot=(0, 0, NR))
def page(name, cx, material, curl):
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=24, y_segments=8, size=0.5)
    bmesh.ops.scale(bm, vec=(0.205, 0.288, 1), verts=bm.verts)
    for v in bm.verts:  # pages rise toward the spine and droop at the edge
        t = (v.co.x / 0.205 + 0.5) if curl > 0 else (0.5 - v.co.x / 0.205)
        v.co.z = 0.009 * math.sin(math.pi * min(1, (1 - t) * 1.1)) * 0.6 + 0.002 * t
    o = mesh_obj(name, bm, material)
    s = o.modifiers.new('Thickness', 'SOLIDIFY'); s.thickness = 0.006; s.offset = -1
    o.location = (NX + math.cos(NR) * cx, NY + math.sin(NR) * cx, DZ + 0.011); o.rotation_euler = (0, 0, NR)
    return o
pl = page('Notebook page left', -0.106, MAT['paper'], -1)
pr = page('Notebook page right · sketch', 0.106, MAT['page'], 1)
uv_planar(pr, ('x', 'y'), (0.205, 0.288), (0, 0))
pen = cyl('Pen', 0.0048, 0.142, (NX + 0.12, NY - 0.2, DZ + 0.0048), MAT['pen'], segs=32, rot=(0, math.radians(90), math.radians(14)), bev=0.001)
cyl('Pen clip', 0.0012, 0.04, (NX + 0.165, NY - 0.188, DZ + 0.0095), MAT['alu'], segs=12, rot=(0, math.radians(90), math.radians(14)))

# mug with handle
MX, MY = -0.04, 0.47
mug = cyl('Mug', 0.041, 0.092, (MX, MY, DZ + 0.046), MAT['ceramic'], bev=0.003)
cyl('Mug inner', 0.037, 0.002, (MX, MY, DZ + 0.08), MAT['coffee'])
bm = bmesh.new(); bmesh.ops.create_circle(bm, segments=32, radius=1)
hd = bpy.data.objects.new('Mug handle', bpy.data.curves.new('Mug handle', 'CURVE')); link(hd)
hd.data.dimensions = '3D'; hd.data.bevel_depth = 0.0055; hd.data.bevel_resolution = 6
sp = hd.data.splines.new('BEZIER'); sp.bezier_points.add(2)
for bp, p in zip(sp.bezier_points, [(MX + 0.038, MY, DZ + 0.075), (MX + 0.072, MY, DZ + 0.048), (MX + 0.038, MY, DZ + 0.02)]):
    bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
hd.data.materials.append(MAT['ceramic']); bm.free()

# architect lamp: base, post, two arms through brass joints, cone head with a warm bulb
LB = Vector((-0.6, 0.68, DZ))
J0 = LB + Vector((0, 0, 0.05)); J1 = J0 + Vector((0.07, -0.05, 0.36)); J2 = J1 + Vector((0.28, -0.2, -0.02))
cyl('Lamp base', 0.085, 0.022, LB + Vector((0, 0, 0.011)), MAT['powder_ivory'], bev=0.005)
between('Lamp post', LB + Vector((0, 0, 0.02)), J0, 0.008, MAT['powder_ivory'])
between('Lamp arm lower', J0, J1, 0.0065, MAT['powder_ivory'])
between('Lamp arm upper', J1, J2, 0.0065, MAT['powder_ivory'])
for j, nm in ((J0, 'Lamp joint 0'), (J1, 'Lamp joint 1'), (J2, 'Lamp joint 2')):
    sphere(nm, 0.012, j, MAT['brass'])
HEAD_DIR = Vector((0.25, -0.35, -1.0)).normalized()
H0 = J2 + HEAD_DIR * 0.02
head = cyl('Lamp head', 0.02, 0.11, H0 + HEAD_DIR * 0.055, MAT['powder_ivory'], segs=64, r2=0.05, caps=False)
head.rotation_euler = HEAD_DIR.to_track_quat('Z', 'Y').to_euler()
sol = head.modifiers.new('Shell', 'SOLIDIFY'); sol.thickness = 0.0025
bulb_pos = H0 + HEAD_DIR * 0.075
sphere('Lamp bulb', 0.016, bulb_pos, MAT['bulb'])

# books under the lamp
box('Book graphite', (0.25, 0.18, 0.032), (-0.5, 0.75, DZ + 0.016), MAT['book_a'], bev=0.002, rot=(0, 0, math.radians(5)))
box('Book bone', (0.22, 0.16, 0.026), (-0.49, 0.745, DZ + 0.045), MAT['book_b'], bev=0.002, rot=(0, 0, math.radians(-4)))
# framed print on the wall, right: "Understand. Break. Build better." — the only words in the room
PX, PZ = 0.86, 1.68
box('Print frame', (0.42, 0.024, 0.56), (PX, BACK - 0.012, PZ), MAT['frame'], bev=0.003)
pp = box('Print', (0.34, 0.002, 0.48), (PX, BACK - 0.0245, PZ), image_mat('Print', POSTER, rough=0.7, coat=0.25))
uv_planar(pp, ('x', 'z'), (0.34, 0.48), (0, 0))

# ------------------------------------------------------------------ LIGHTING
into('LIGHTING')
def light(name, kind, loc, energy, color, size=0.1, rot=(0, 0, 0), spot=None, blend=0.4, shape=None, sy=None):
    d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = srgb(color)[:3]
    if kind == 'AREA':
        d.size = size
        if shape: d.shape = shape; d.size_y = sy or size
    if kind in ('POINT', 'SPOT'): d.shadow_soft_size = size
    if kind == 'SPOT': d.spot_size = math.radians(spot); d.spot_blend = blend
    if kind == 'SUN': d.angle = math.radians(size)
    o = link(bpy.data.objects.new(name, d)); o.location = loc; o.rotation_euler = rot
    return o
def aim(o, direction): o.rotation_euler = Vector(direction).normalized().to_track_quat('-Z', 'Y').to_euler(); return o
# 1. blue hour through the blinds: a hard, low, cool sun rakes stripes across the back wall
aim(light('Blue-hour sun', 'SUN', (0, 0, 4), 3.2, '#9fb4ec', size=0.25), (1.0, 0.62, -0.32))
# 2. the sky itself: soft cool fill entering the window
aim(light('Window sky', 'AREA', (LEFT - 0.5, (WY0 + WY1) / 2, 1.65), 60, '#7f97da', size=1.4, shape='RECTANGLE', sy=1.4), (1, 0.2, -0.15))
# 3. the practical: warm lamp onto the notebook
lamp = light('Lamp bulb light', 'SPOT', tuple(bulb_pos + HEAD_DIR * 0.01), 36, '#ffc98c', size=0.02, spot=86, blend=0.9)
aim(lamp, HEAD_DIR)
# 4. the display's own spill on the keyboard and mug (invisible in reflections)
ds = light('Display spill', 'AREA', (SX, SY - 0.03, SZ), 2.6, '#e6e4f2', size=SW, shape='RECTANGLE', sy=SH, rot=(math.radians(90), 0, 0))
ds.visible_glossy = False; ds.visible_camera = False
# 5. a large overhead softbox, dim: shapes the walnut and the desk edge without flattening the night
top = light('Overhead soft', 'AREA', (SX, 0.1, 2.6), 22, '#d8d2c8', size=1.6, shape='RECTANGLE', sy=1.0)
top.visible_glossy = True
# 6. kicker from behind-right so the monitor and server separate from the wall
aim(light('Rim right', 'AREA', (1.4, 0.85, 1.5), 10, '#a8b6e8', size=0.5), (-1, -0.6, -0.3))
# 7. server breathes a little vermilion through its mesh
light('Server interior', 'POINT', (TX, TY - TDEP / 2 + 0.03, DZ + THGT / 2), 0.25, '#ff6a2a', size=0.04)

world = bpy.data.worlds.new('Blue hour'); scn.world = world; world.use_nodes = True
wnt = world.node_tree; bg = wnt.nodes['Background']
hdri = f'{TEX}/modern_buildings_night_2k.exr'
if os.path.exists(hdri):
    env = wnt.nodes.new('ShaderNodeTexEnvironment'); env.image = img(hdri, 'Linear Rec.709')
    mp = wnt.nodes.new('ShaderNodeMapping'); tc = wnt.nodes.new('ShaderNodeTexCoord')
    mp.inputs['Rotation'].default_value = (0, 0, math.radians(110))
    wnt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); wnt.links.new(mp.outputs['Vector'], env.inputs['Vector'])
    wnt.links.new(env.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 0.55

# ------------------------------------------------------------------ CAMERAS
into('CAMERAS')
cd = bpy.data.cameras.new('Hero camera'); cam = link(bpy.data.objects.new('Hero camera', cd)); scn.camera = cam
cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 36
tgt = link(bpy.data.objects.new('Camera aim', None))
tc_ = cam.constraints.new('TRACK_TO'); tc_.target = tgt; tc_.track_axis = 'TRACK_NEGATIVE_Z'; tc_.up_axis = 'UP_Y'
cd.dof.use_dof = True; cd.dof.focus_object = tgt
END_LENS = 50.0
end_d = (SW / 2) / math.tan(math.atan(18 / END_LENS))
if PORTRAIT:
    cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36
    end_d_p = (SW / 2) / math.tan(math.atan((18 * W / H) / END_LENS))  # fill width in portrait
    START = dict(loc=(SX, -1.25, 1.3), tgt=(SX, 0.5, 0.98), lens=26.0, fstop=5.6)
    END = dict(loc=(SX, SCREEN_Y - end_d_p, SZ), tgt=(SX, SCREEN_Y, SZ), lens=END_LENS, fstop=16)
else:
    START = dict(loc=(SX, -1.05, 1.2), tgt=(SX, 0.55, 1.0), lens=38.0, fstop=5.6)
    END = dict(loc=(SX, SCREEN_Y - end_d, SZ), tgt=(SX, SCREEN_Y, SZ), lens=END_LENS, fstop=16)

def ease(t): return t * t * t * (t * (6 * t - 15) + 10)
def lerp(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3)) if isinstance(a, tuple) else a + (b - a) * t
scn.frame_start, scn.frame_end = 1, FRAMES
for fr in range(1, FRAMES + 1):
    t = (fr - 1) / (FRAMES - 1)
    e = ease(t); et = ease(min(1.0, t * 1.12))
    cam.location = lerp(START['loc'], END['loc'], e)
    cam.location.z += math.sin(math.pi * e) * 0.035
    tgt.location = lerp(START['tgt'], END['tgt'], et)
    cd.lens = lerp(START['lens'], END['lens'], e); cd.dof.aperture_fstop = lerp(START['fstop'], END['fstop'], e)
    cam.keyframe_insert('location', frame=fr); tgt.keyframe_insert('location', frame=fr)
    cd.keyframe_insert('lens', frame=fr); cd.dof.keyframe_insert('aperture_fstop', frame=fr)

# ------------------------------------------------------------------ RENDER
r = scn.render; r.engine = 'CYCLES'
cy = scn.cycles
prefs = bpy.context.preferences.addons['cycles'].preferences
for dev in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = dev; prefs.get_devices()
        for d in prefs.devices: d.use = d.type == dev
        cy.device = 'GPU'; break
    except Exception: continue
cy.samples = SAMPLES; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.02
cy.use_denoising = True
try: cy.denoiser = 'OPTIX'
except Exception: cy.denoiser = 'OPENIMAGEDENOISE'
cy.max_bounces = 10; cy.diffuse_bounces = 4; cy.glossy_bounces = 4; cy.transmission_bounces = 6
cy.caustics_reflective = False; cy.caustics_refractive = False
cy.light_sampling_threshold = 0.01
scn.view_settings.view_transform = 'AgX'
looks = [i.identifier for i in scn.view_settings.bl_rna.properties['look'].enum_items]
scn.view_settings.look = next((l for l in looks if 'Medium High Contrast' in l), 'None')
scn.view_settings.exposure = 0.0
r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100
r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '8'
r.use_persistent_data = True

if SAVE:
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=SAVE, compress=True)
    print('SAVED', SAVE)
os.makedirs(OUT, exist_ok=True)
if STILL is not None:
    scn.frame_set(STILL); r.filepath = os.path.join(OUT, f'still-{STILL:03d}.png')
    bpy.ops.render.render(write_still=True)
elif not arg('--no-render', False, bool):
    r.filepath = os.path.join(OUT, 'f-'); bpy.ops.render.render(animation=True)
print('DONE', OUT)
