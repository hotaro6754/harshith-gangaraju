"""Build favicon SVGs from real font glyphs (paths, so no font needed at render time).
usage: favicon.py font.woff2 text out.svg bg fg [dot]"""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen

font_p, text, out, bg, fg = sys.argv[1:6]
dot = sys.argv[6] if len(sys.argv) > 6 else ''
f = TTFont(font_p); gs = f.getGlyphSet(); cmap = f.getBestCmap()
# lay glyphs out on one baseline, collect path + bounds
x = 0; parts = []; bp = BoundsPen(gs)
for ch in text:
    g = cmap[ord(ch)]
    parts.append((g, x))
    TransformPenB = TransformPen(bp, (1, 0, 0, 1, x, 0)); gs[g].draw(TransformPenB)
    x += gs[g].width - 20
xmin, ymin, xmax, ymax = bp.bounds
w, h = xmax - xmin, ymax - ymin
S = 64; pad = 13 if not dot else 12
room_w = S - pad * 2 - (8 if dot else 0)
k = min(room_w / w, (S - pad * 2) / h)
ox = (S - (w * k + (8 if dot else 0))) / 2 - xmin * k
oy = (S + h * k) / 2 + ymin * k
sp = SVGPathPen(gs)
for g, gx in parts:
    gs[g].draw(TransformPen(sp, (k, 0, 0, -k, ox + gx * k, oy)))
dot_svg = ''
if dot:
    cx = ox + xmax * k + 5.5; cy = oy - 3.8
    dot_svg = f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="3.9" fill="{dot}"/>'
bg_svg = (f'<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fc0f2"/><stop offset="1" stop-color="#e7effb"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#s)"/>'
          if bg == 'sky' else f'<rect width="64" height="64" rx="15" fill="{bg}"/>')
open(out, 'w', encoding='utf-8').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{bg_svg}<path fill="{fg}" d="{sp.getCommands()}"/>{dot_svg}</svg>\n')
print(out)
