"""Composite sharp screenshots into a generated scene's green screens.
usage: mock.py scene.png out.webp big_capture [small_capture]
Largest green region gets big_capture, the next gets small_capture."""
import sys
import cv2
import numpy as np

UP = 2  # upscale the scene so the composited UI keeps its detail
import os
NOCROP = os.environ.get("NOCROP") == "1"

scene_p, out_p, big = sys.argv[1], sys.argv[2], sys.argv[3]
small = sys.argv[4] if len(sys.argv) > 4 else None

scene = cv2.imread(scene_p, cv2.IMREAD_COLOR)
scene = cv2.resize(scene, None, fx=UP, fy=UP, interpolation=cv2.INTER_LANCZOS4)
b, g, r = [scene[..., i].astype(np.float32) for i in range(3)]
greenness = np.clip((g - np.maximum(r, b) - 40) / 80, 0, 1)
mask = (greenness > 0.5).astype(np.uint8)
mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
n, lab, stats, _ = cv2.connectedComponentsWithStats(mask)
regions = sorted(range(1, n), key=lambda i: -stats[i, cv2.CC_STAT_AREA])[:2]


def corners(m):
    ys, xs = np.nonzero(m)
    pts = np.stack([xs, ys], 1).astype(np.float32)
    s, d = pts.sum(1), pts[:, 0] - pts[:, 1]
    return np.array([pts[s.argmin()], pts[d.argmax()], pts[s.argmax()], pts[d.argmin()]], np.float32)  # tl tr br bl


out = scene.astype(np.float32)
for idx, cap_p in zip(regions, [big, small]):
    if not cap_p:
        continue
    reg = (lab == idx).astype(np.uint8)
    q = corners(reg)
    # grow the quad 2px so no green fringe survives
    c = q.mean(0)
    q = c + (q - c) * (1 + 3 / max(1.0, np.linalg.norm(q[0] - q[2])) * 2)
    cap = np.vstack([cv2.imread(x, cv2.IMREAD_COLOR) for x in cap_p.split('+')])
    qw = np.linalg.norm(q[1] - q[0]); qh = np.linalg.norm(q[3] - q[0])
    # crop the capture to the screen's aspect (top-anchored) so nothing is squashed
    ch, cw = cap.shape[:2]
    want = qw / qh
    if NOCROP: pass
    elif cw / ch > want:
        nw = int(ch * want); x0 = (cw - nw) // 2; cap = cap[:, x0:x0 + nw]
    else:
        nh = int(cw / want); cap = cap[:nh]
    ch, cw = cap.shape[:2]
    src = np.array([[0, 0], [cw, 0], [cw, ch], [0, ch]], np.float32)
    M = cv2.getPerspectiveTransform(src, q)
    H, W = scene.shape[:2]
    warped = cv2.warpPerspective(cap, M, (W, H), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_CONSTANT)
    cover = cv2.warpPerspective(np.full((ch, cw), 255, np.uint8), M, (W, H), flags=cv2.INTER_LINEAR)
    # alpha = this screen's green region, grown 2px and feathered: handles rounded corners + occluders
    region = cv2.dilate(reg * 255, np.ones((5, 5), np.uint8)).astype(np.float32) / 255
    a = np.minimum(cover.astype(np.float32) / 255, region)
    a = cv2.GaussianBlur(a, (5, 5), 0)[..., None]
    # despill: kill green cast on the bezel ring just outside the screen
    avg = (out[..., 0] + out[..., 2]) / 2
    spill = out[..., 1] - avg
    near = cv2.dilate(reg, np.ones((161, 161), np.uint8)) > 0
    far = cv2.dilate(reg, np.ones((601, 601), np.uint8)) > 0
    ring = (near & (spill > 4)) | (far & (spill > 4) & (spill < 70))
    gch = np.minimum(out[..., 1], avg + 2)
    out[..., 1] = np.where(ring, gch, out[..., 1])
    # gentle screen glow: a diagonal sheen
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    sheen = np.clip(1 - ((xx - q[0][0]) / max(W, 1) + (yy - q[0][1]) / max(H, 1)) * 1.4, 0, 1)[..., None] * 10
    comp = np.clip(warped.astype(np.float32) * 0.97 + sheen, 0, 255)
    out = out * (1 - a) + comp * a

out = np.clip(out, 0, 255).astype(np.uint8)
# final size: 2400 wide
h, w = out.shape[:2]
out = cv2.resize(out, (2400, int(h * 2400 / w)), interpolation=cv2.INTER_AREA)
cv2.imwrite(out_p, out, [cv2.IMWRITE_WEBP_QUALITY, 88])
print(out_p, out.shape)
