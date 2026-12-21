"""Blender hero renders, one art-directed world per work.

blender -b -P tools/hero3d.py -- jobs.json
job: {out, tone, word, screen, phone?, concept: engine|stack|planet|paper|default, w, h, samples}
"""
import bpy, bmesh, json, math, sys, os
from mathutils import Vector

FONT = 'C:/Windows/Fonts/seguibl.ttf'


def hexrgb(h, a=1.0):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]
    return (*c, a)


def mix(c, d, t):
    return tuple(c[i] * (1 - t) + d[i] * t for i in range(4))


def mat(name, color, rough=.5, metal=0., emit=None, es=0., coat=0., trans=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = color
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Transmission Weight'].default_value = trans
    if emit:
        p.inputs['Emission Color'].default_value = emit
        p.inputs['Emission Strength'].default_value = es
    return m


def img_mat(name, path, es=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); t.extension = 'EXTEND'
    nt.links.new(t.outputs['Color'], p.inputs['Base Color'])
    nt.links.new(t.outputs['Color'], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = es
    p.inputs['Roughness'].default_value = .32
    p.inputs['Coat Weight'].default_value = .35
    return m, t.image.size[0] / max(1, t.image.size[1])


def obj(o, m=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    if m:
        o.data.materials.append(m)
    o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]
    return o


def cyclorama(m):
    bm = bmesh.new(); prof = []
    for i in range(12):  # floor to wall, radius 3
        a = i / 11 * math.pi / 2
        prof.append((5 - 3 * math.cos(a) + 3 - 3, -1.8 + 3 - 3 * math.cos(a) * 0 - 3 * (1 - math.sin(a)) * 0))
    pts = [(-14, -1.8)] + [(8 + 3 * math.sin(i / 11 * math.pi / 2), -1.8 + 3 * (1 - math.cos(i / 11 * math.pi / 2))) for i in range(12)] + [(11, 22)]
    rows = []
    for x in (-30, 30):
        rows.append([bm.verts.new((x, y, z)) for y, z in pts])
    for i in range(len(pts) - 1):
        bm.faces.new((rows[0][i], rows[1][i], rows[1][i + 1], rows[0][i + 1]))
    me = bpy.data.meshes.new('cyc'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('cyc', me); bpy.context.collection.objects.link(o)
    for f in me.polygons:
        f.use_smooth = True
    o.data.materials.append(m)
    return o


def slab(name, w, h, d, r, body, screen=None, loc=(0, 0, 0), rot=(0, 0, 0), inset=.06):
    bpy.ops.mesh.primitive_cube_add(size=1)
    b = bpy.context.object; b.name = name; b.scale = (w, d, h)
    bpy.ops.object.transform_apply(scale=True)
    bv = b.modifiers.new('bv', 'BEVEL'); bv.width = r; bv.segments = 10; bv.affect = 'EDGES'
    b.data.materials.append(body)
    bpy.ops.object.shade_smooth()
    parts = [b]
    if screen:
        bpy.ops.mesh.primitive_plane_add(size=1)
        s = bpy.context.object; s.scale = (w - inset * 2, h - inset * 2, 1)
        s.rotation_euler = (math.radians(90), 0, 0); s.location = (0, -d / 2 - .002, 0)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        s.data.materials.append(screen); s.parent = b; parts.append(s)
    b.location = loc; b.rotation_euler = [math.radians(a) for a in rot]
    return b


def word(text, m, width, loc, extrude=.35):
    bpy.ops.object.text_add()
    t = bpy.context.object; t.data.body = text
    t.data.font = bpy.data.fonts.load(FONT)
    t.data.extrude = extrude; t.data.bevel_depth = .02; t.data.bevel_resolution = 3
    t.data.align_x = 'CENTER'; t.data.space_character = .92
    t.rotation_euler = (math.radians(90), 0, 0)
    bpy.context.view_layer.update()
    s = width / max(t.dimensions.x, .01); t.scale = (s, s, s)
    t.location = loc; t.data.materials.append(m)
    return t


def area(name, loc, target, size, power, color=(1, 1, 1)):
    bpy.ops.object.light_add(type='AREA', location=loc)
    l = bpy.context.object; l.data.size = size; l.data.energy = power; l.data.color = color
    d = Vector(target) - Vector(loc); l.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return l


def build(j):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = j.get('samples', 96); sc.cycles.use_denoising = True
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        pr.compute_device_type = 'OPTIX'; pr.get_devices()
        for d in pr.devices: d.use = True
        sc.cycles.device = 'GPU'
    except Exception:
        pass
    sc.render.resolution_x = j['w']; sc.render.resolution_y = j['h']
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.render.film_transparent = False

    tone = hexrgb(j['tone']); white = (1, 1, 1, 1); black = (0, 0, 0, 1)
    concept = j.get('concept', 'default')
    dark = concept in ('engine', 'planet', 'night')
    bg = (mix(tone, (.012, .012, .014, 1), .965) if concept == 'engine' else mix(tone, black, .93)) if dark else tone
    world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = mix(bg, white, .1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = .25 if dark else .6

    cyclorama(mat('cyc', bg, .75))
    wcol = mix(tone, white, .2) if not dark else mix(mix(tone, black, .9), white, .04)
    word(j['word'], mat('word', wcol, .55), j.get('ww', 19), (0, 7.2, -1.8), .1)

    body = mat('body', (.012, .012, .014, 1), .25, .6, coat=1)
    sm, ar = img_mat('screen', j['screen'], j.get('es', .8))
    W = 6.2; H = W / max(min(ar, 2.2), 1.2)
    scr = slab('screen', W + .14, H + .14, .14, .09, body, sm, (0.9, .2, .35 + H / 2 - 1.3), (8, 0, -16), inset=.07)

    if concept == 'stack':  # every build kept: ghost slabs below, glassy
        for i in range(1, 5):
            g = mat(f'g{i}', mix(tone, white, .55 + i * .08), .08, 0, trans=.85)
            slab(f'ghost{i}', W + .14, H + .14, .05, .09, g, None,
                 (0.9 + i * .42, .2 + i * .9, .35 + H / 2 - 1.3 + i * .38), (8, 0, -16 + i * 1.2))
    if concept == 'engine':  # one orange trace across the floor into the screen
        pts = [(-8, -7, -1.76), (-4.5, -5.6, -1.76), (-2.4, -3.4, -1.76), (-.6, -1.6, -1.76), (.2, -.4, -1.76), (.5, .1, -.9)]
        cu = bpy.data.curves.new('trace', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .045; cu.bevel_resolution = 4
        sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
        for bp, p in zip(sp.bezier_points, pts):
            bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
        o = bpy.data.objects.new('trace', cu); bpy.context.collection.objects.link(o)
        o.data.materials.append(mat('glow', tone, .3, emit=tone, es=4.5))
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.16, location=pts[0])
        bpy.context.object.data.materials.append(mat('dot', tone, .3, emit=tone, es=6))
    if concept == 'planet':  # the product's own planet, glowing
        bpy.ops.mesh.primitive_uv_sphere_add(radius=2.3, segments=96, ring_count=48, location=(-4.6, 3.2, 3.6))
        p = bpy.context.object; bpy.ops.object.shade_smooth()
        p.data.materials.append(mat('planet', (.9, .3, .08, 1), .6, emit=(1, .32, .08, 1), es=.55))
        bpy.ops.mesh.primitive_torus_add(major_radius=3.9, minor_radius=.03, location=(-4.6, 3.2, 3.6), rotation=(math.radians(76), math.radians(-18), 0))
        bpy.context.object.data.materials.append(mat('ring', (1, .45, .15, 1), .4, emit=(1, .4, .12, 1), es=2.5))
    if concept == 'paper':  # the bill books it replaces
        paper = mat('paper', (.93, .9, .84, 1), .85)
        for i in range(7):
            bpy.ops.mesh.primitive_cube_add(size=1, location=(-3.3 + (i % 2) * .06, -3.2, -1.72 + i * .11))
            c = bpy.context.object; c.scale = (2.4, 3.3, .09); c.rotation_euler = (0, 0, math.radians(18 + i * 3))
            c.data.materials.append(paper if i % 3 else mat(f'cov{i}', mix(tone, black, .2), .6))
    if j.get('phone'):
        pm, par = img_mat('phone', j['phone'], j.get('es', .8))
        slab('phone', 1.62, 1.62 / .46, .12, .2, body, pm, (-2.6, -1.7, -.05), (4, 0, 14), inset=.05)

    # camera
    cam = bpy.data.cameras.new('cam'); cam.lens = 58; co = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(co); sc.camera = co
    co.location = (0.3, -15.5, 2.3)
    co.rotation_euler = (Vector((0.1, 0, .9)) - co.location).to_track_quat('-Z', 'Y').to_euler()
    cam.dof.use_dof = True; cam.dof.focus_object = scr; cam.dof.aperture_fstop = 5.6

    k = .35 if dark else .8
    if concept == 'engine':
        area('glow', (0, 4, 1), (0, 8, 2), 6, 1800, (1, .4, .15))
    area('key', (-7, -9, 9), (0, 0, 0), 9, 2600 * k)
    area('fill', (9, -8, 3), (0, 0, 0), 7, 900 * k)
    area('rim', (4, 6, 7), (0, 0, 0), 5, 1500 * k)
    sc.render.filepath = j['out']
    bpy.ops.render.render(write_still=True)


jobs = json.load(open(sys.argv[sys.argv.index('--') + 1], encoding='utf-8'))
for j in jobs:
    build(j)
    print('rendered', j['out'], flush=True)
