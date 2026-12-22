"""Sculpts the hero controller as signed distance fields and writes one GLB with named parts.
x right, y up, z towards the viewer. Normals come from the field itself, so highlights stay clean."""
import json, struct, sys
import numpy as np
from skimage.measure import marching_cubes

F = np.float32
def L(*a): return np.sqrt(sum(q * q for q in a))
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def box(x, y, z, hx, hy, hz, r):
    qx, qy, qz = np.abs(x) - hx + r, np.abs(y) - hy + r, np.abs(z) - hz + r
    return L(np.maximum(qx, 0), np.maximum(qy, 0), np.maximum(qz, 0)) + np.minimum(np.maximum(qx, np.maximum(qy, qz)), 0) - r
def cyl(x, y, z, rad, h, r):  # axis z
    dx, dz = L(x, y) - rad + r, np.abs(z) - h + r
    return np.minimum(np.maximum(dx, dz), 0) + L(np.maximum(dx, 0), np.maximum(dz, 0)) - r
def cone(x, y, z, a, b, ra, rb):  # tapered capsule
    ab = np.array(b) - np.array(a); t = np.clip(((x-a[0])*ab[0]+(y-a[1])*ab[1]+(z-a[2])*ab[2]) / (ab @ ab), 0, 1)
    return L(x-a[0]-t*ab[0], y-a[1]-t*ab[1], z-a[2]-t*ab[2]) - (ra + (rb-ra)*t)

ST = (0.43, -0.13); DP = (-0.86, 0.33); BT = (0.86, 0.33); BO = 0.165; ZS = 1.32
def body(x, y, z):
    ax, zz = np.abs(x), z * ZS
    d = box(x, y - .20, zz, .95, .49, .46, .36)
    d = smin(d, cone(ax, y, zz, (.92, .21, 0), (1.24, -.72, -.16), .50, .385), .30)
    d = smin(d, cyl(ax - ST[0], y - ST[1], z - .07, .35, .31, .10), .20)
    return d / 1.08
def surf(x, y):  # front surface height at a point
    z = np.linspace(.6, 0, 1201); d = body(np.full_like(z, x), np.full_like(z, y), z); return float(z[np.argmax(d < 0)])
def plus(x, y, z, a, w, h, r): return np.minimum(box(x, y, z, a, w, h, r), box(x, y, z, w, a, h, r))
SCREWS = [(-1.17, -.52), (1.17, -.52), (-.62, .50), (.62, .50)]
BTN = [(BT[0], BT[1]+BO), (BT[0]+BO, BT[1]), (BT[0], BT[1]-BO), (BT[0]-BO, BT[1])]
T = .055
def shell(x, y, z):
    d = body(x, y, z); return smax(d, -(d + T), .012)
def front(x, y, z):
    s = smax(shell(x, y, z), -(z - .004), .015)
    holes = cyl(np.abs(x)-ST[0], y-ST[1], z-.3, .235, .6, .01)
    holes = np.minimum(holes, plus(x-DP[0], y-DP[1], z-.4, .225, .092, .6, .02))
    for bx, by in BTN: holes = np.minimum(holes, cyl(x-bx, y-by, z-.4, .102, .6, .01))
    holes = np.minimum(holes, box(x, y-.44, z-.4, .135, .047, .6, .045))
    return smax(s, -holes, .035)
def back(x, y, z):
    s = smax(shell(x, y, z), z + .004, .015); d = body(x, y, z)
    for sx, sy in SCREWS:
        post = smax(cyl(x-sx, y-sy, z+.25, .055, .25, .01), -cyl(x-sx, y-sy, z, .026, .12, .004), .01)
        s = np.minimum(s, smax(post, d + .01, .01))
    rib = np.minimum(np.abs(np.abs(x)-.30)-.012, np.abs(y-.12)-.012)
    rib = np.maximum.reduce([rib, np.abs(x)-.72, np.abs(y-.2)-.34, z+.17, d+.01])
    return np.minimum(s, rib)
def board(x, y, z):
    prof = np.maximum(body(x, y, np.zeros_like(z)) + .11, np.abs(x) - 1.18)
    d = smax(smax(prof, np.abs(z-.015)-.020, .008), -(y + .56), .05)
    for sx, sy in SCREWS[2:]: d = smax(d, -cyl(x-sx, y-sy, z, .07, .3, .01), .01)
    d = smax(d, -box(x, y+.36, z, .13, .14, .3, .05), .02)
    return d
def chips(x, y, z):
    b = lambda cx, cy, w, h, t, r=.012: box(x-cx, y-cy, z-.035-t, w, h, t, r)
    d = b(0, .13, .135, .135, .026)
    for c in [(-.27, .35, .05, .075, .02), (.27, .35, .075, .05, .02), (-.62, .02, .07, .05, .02), (.74, .02, .05, .035, .02), (0, -.12, .075, .03, .016)]: d = np.minimum(d, b(*c))
    for s in (-1, 1): d = np.minimum(d, b(s*ST[0], ST[1], .15, .15, .045, .02))
    return d
def gold(x, y, z):
    d = np.full_like(x, 9)
    for i in range(9):
        o = -.108 + i*.027
        for q in (box(x-o, y-.285, z-.040, .006, .016, .006, .002), box(x-o, y+.025, z-.040, .006, .016, .006, .002), box(x-.155, y-.13-o, z-.040, .016, .006, .006, .002), box(x+.155, y-.13-o, z-.040, .016, .006, .006, .002)): d = np.minimum(d, q)
    for bx, by in BTN: d = np.minimum(d, smax(cyl(x-bx, y-by, z-.037, .060, .006, .002), -cyl(x-bx, y-by, z, .032, .2, .002), .004))
    for a, b in ((0, .15), (.15, 0), (0, -.15), (-.15, 0)): d = np.minimum(d, cyl(x-DP[0]-a, y-DP[1]-b, z-.037, .042, .006, .002))
    for i in range(6): d = np.minimum(d, box(x+.45-i*.055, y-.545, z-.040, .012, .03, .006, .002))
    return d
def pads(x, y, z):  # silicone membranes
    d = np.minimum(cyl(x-BT[0], y-BT[1], z-.075, .285, .012, .010), cyl(x-DP[0], y-DP[1], z-.075, .265, .012, .010))
    for bx, by in BTN: d = smin(d, cyl(x-bx, y-by, z-.115, .066, .04, .02), .04)
    for a, b in ((0, .15), (.15, 0), (0, -.15), (-.15, 0)): d = smin(d, cyl(x-DP[0]-a, y-DP[1]-b, z-.115, .05, .04, .02), .04)
    return d
zs = surf(*ST)
def stick(x, y, z):  # centred on its pivot
    d = cyl(x, y, z - .07, .088, .16, .02)
    d = smin(d, cyl(x, y, z - .235, .232, .062, .05), .05)
    d = smax(d, -(L(x, y, z - .92) - .662), .02)
    d = smin(d, L(L(x, y) - .206, z - .284) - .019, .03)
    return smin(d, L(x, y, (z + .06) * 1.1) - .17, .03)
def ring(x, y, z):
    d = body(x + ST[0], y + ST[1], z); r = L(x, y)
    return smax(smax(np.abs(d + .004) - .022, r - .325, .02), .243 - r, .02)
zd, zl = surf(*DP), surf(0, .44)
def dpad(x, y, z):
    d = plus(x, y, z, .205, .074, .085, .028); return smax(d, -(L(x, y, z - .62) - .555), .03)
def button(x, y, z): return smax(cyl(x, y, z, .088, .085, .032), -(L(x, y, z - .87) - .79), .02)
def light(x, y, z): return box(x, y, z, .125, .037, .05, .035)
def bumper(x, y, z):
    d = body(x, y, z); reg = box(x - .93, y - .72, z + .03, .40, .24, .165, .09)
    return smax(smax(d - .058, -(d - .004), .022), reg, .035)
def grip(x, y, z):
    d = body(x, y, z); reg = box(x - 1.66, y + .32, z + .02, .30, .27, .115, .11)
    return smax(smax(d - .012, -(d + .015), .012), reg, .02)
def battery(x, y, z): return box(x, y, z, .27, .27, .062, .05)
def motor(x, y, z):
    d = cyl(x, y, z, .115, .075, .02); w = smax(cyl(x, y, z - .12, .125, .032, .01), -(y + .02), .012)
    return np.minimum(np.minimum(d, w), cyl(x, y, z - .08, .022, .09, .005))
def screw(x, y, z):
    h = smax(cyl(x, y, z, .052, .022, .012), -plus(x, y, z + .024, .034, .009, .016, .002), .004)
    a = np.arctan2(y, x); return np.minimum(h, cyl(x, y, z - .11, .024 + .005*np.sin(a + z*190), .11, .004))

def mesh(f, lo, hi, h):
    ax = [np.arange(l - 2*h, u + 3*h, h, dtype=F) for l, u in zip(lo, hi)]
    g = np.meshgrid(*ax, indexing='ij'); v = f(*g).astype(F)
    p, t, _, _ = marching_cubes(v, 0, spacing=(h,)*3); p = (p + [a[0] for a in ax]).astype(np.float64)
    e = h * .35
    n = np.stack([f(*(p + np.eye(3)[i]*e).T) - f(*(p - np.eye(3)[i]*e).T) for i in range(3)], 1)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    c = np.cross(p[t[:,1]]-p[t[:,0]], p[t[:,2]]-p[t[:,0]])
    if (c * n[t[:,0]]).sum() < 0: t = t[:, ::-1]
    return p.astype(F), n.astype(F), t.astype(np.uint32)

H = .0125
P = {}  # name: (mesh args, node position)
P['shellF'] = (front, (-1.75,-1.2,-.02), (1.75,.78,.56), H), (0,0,0)
P['shellB'] = (back, (-1.75,-1.2,-.56), (1.75,.78,.02), H), (0,0,0)
P['board'] = (board, (-1.4,-.62,-.02), (1.4,.7,.05), .01), (0,0,0)
P['chips'] = (chips, (-.72,-.3,.02), (.82,.45,.14), .0085), (0,0,0)
P['gold'] = (gold, (-1.1,-.2,.025), (1.1,.6,.05), .0045), (0,0,0)
P['pads'] = (pads, (-1.15,.02,.05), (1.17,.64,.17), .009), (0,0,0)
P['stick'] = (stick, (-.27,-.27,-.24), (.27,.27,.33), .0065), None
P['dpad'] = (dpad, (-.21,-.21,-.09), (.21,.21,.09), .008), (DP[0], DP[1], zd - .01)
P['button'] = (button, (-.1,-.1,-.09), (.1,.1,.09), .006), None
P['light'] = (light, (-.13,-.05,-.05), (.13,.05,.05), .006), (0,.44, zl - .043)
P['battery'] = (battery, (-.28,-.28,-.07), (.28,.28,.07), .009), (0,.17,-.10)
P['motor'] = (motor, (-.13,-.13,-.08), (.13,.13,.18), .007), None
P['screw'] = (screw, (-.056,-.056,-.03), (.056,.056,.23), .0036), None
P['ringR'] = (ring, (-.34,-.34,.1), (.34,.34,.5), .009), (ST[0], ST[1], 0)
P['bumperR'] = (bumper, (.45,.4,-.27), (1.45,.88,.22), .009), (0,0,0)
P['gripR'] = (grip, (1.2,-.7,-.22), (1.82,.05,.22), .0085), (0,0,0)
inst = {'stick': [('stickL', (-ST[0], ST[1], zs-.16)), ('stickR', (ST[0], ST[1], zs-.16))],
        'button': [(f'btn{i}', (b[0], b[1], surf(*b) - .012)) for i, b in enumerate(BTN)],
        'motor': [('motorL', (-1.10,-.36,-.10)), ('motorR', (1.10,-.36,-.10))],
        'screw': [(f'screw{i}', (s[0], s[1], -surf(*s) + .004)) for i, s in enumerate(SCREWS)]}
mirror = {'ringR': 'ringL', 'bumperR': 'bumperL', 'gripR': 'gripL'}
out = {}
for k, (a, pos) in P.items():
    m = mesh(*a); print(k, len(m[0]), len(m[2])); out[k] = (m, inst.get(k) or [(k, pos)])
    if k in mirror:
        p, n, t = m; s = np.array([-1,1,1], F); out[mirror[k]] = ((p*s, n*s, t[:, ::-1]), [(mirror[k], (-pos[0], pos[1], pos[2]))])

blob, views, accs, meshes, nodes = b'', [], [], [], []
def add(a, target, typ, ct, mm=False):
    global blob
    b = a.tobytes(); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b), 'target': target}); blob += b + b'\0' * (-len(b) % 4)
    acc = {'bufferView': len(views)-1, 'componentType': ct, 'count': a.size if typ == 'SCALAR' else len(a), 'type': typ}
    if mm: acc |= {'min': a.min(0).tolist(), 'max': a.max(0).tolist()}
    accs.append(acc); return len(accs) - 1
for k, ((p, n, t), ns) in out.items():
    meshes.append({'name': k, 'primitives': [{'attributes': {'POSITION': add(p, 34962, 'VEC3', 5126, True), 'NORMAL': add(n, 34962, 'VEC3', 5126)}, 'indices': add(t.ravel(), 34963, 'SCALAR', 5125)}]})
    for name, pos in ns: nodes.append({'name': name, 'mesh': len(meshes)-1, 'translation': [float(q) for q in pos]})
g = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}
j = json.dumps(g).encode(); j += b' ' * (-len(j) % 4)
open(sys.argv[1], 'wb').write(struct.pack('<4sII', b'glTF', 2, 28+len(j)+len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
