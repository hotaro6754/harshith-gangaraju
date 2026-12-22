"""Trim the captured site layers (masters/layers, cut from the live public sites) and write webp + a manifest.
Every box is a percentage of the 1440x900 page it was cut from, so the layers rebuild the real page exactly."""
import json
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
SRC = 'masters/layers/'; OUT = 'public/work/world/'
SITES = {
    'site': ('qyverix', ['bg', 'q', 'type', 'ui']), 'siteD': ('qyverixD', ['bg', 'q', 'type', 'ui']),
    'cloud': ('cloud', ['stack', 'type', 'ui']), 'cloudD': ('cloudD', ['stack', 'type', 'ui']),
    'os': ('os', ['p1', 'p2', 'p3', 'p4', 'type', 'ui']), 'mail': ('mail', ['bg', 'app', 'type', 'ui']),
    'toni': ('toni', ['bg', 'word', 'girl', 'type', 'ui']), 'living': ('living', ['type', 'ui']),
    'bandhan': ('bandhan', ['bg', 'type', 'ui']), 'osb': ('osb', ['type', 'ui']),
    'avirbhav': ('avirbhav', ['bg', 'type', 'date', 'cta', 'tape', 'ui']),
}
FRAMES = {'living': 'v-living-6', 'osb': 'v-osb-1'}
man = {}
pool = ThreadPoolExecutor(4)
def put(world, layer, im, box, q):
    name = f'{world}-{layer}.webp'; pool.submit(im.save, OUT + name, quality=q, method=4)
    man.setdefault(world, {})[layer] = dict(src='/' + OUT[7:] + name, x=box[0], y=box[1], w=box[2], h=box[3], pw=im.width, ph=im.height)
for world, (src, layers) in SITES.items():
    for l in layers:
        im = Image.open(f'{SRC}{src}-{l}.png')
        if l == 'bg':
            im = im.convert('RGB')
            if world == 'bandhan': im = im.crop((0, 0, im.width, im.height * 720 // 900))
            im = im.resize((1600, round(1600 * im.height / im.width)), 1)
            put(world, l, im, (0, 0, 100, 100), 74); continue
        im = im.convert('RGBA'); a = im.getchannel('A').point(lambda v: 255 if v > 6 else 0); b = a.getbbox(); W = im.width; H = W * 900 / 1440  # a layer may run below the fold
        put(world, l, im.crop(b), [round(v, 3) for v in (b[0] / W * 100, b[1] / H * 100, (b[2] - b[0]) / W * 100, (b[3] - b[1]) / H * 100)], 80)
for world, f in FRAMES.items():
    im = Image.open(f'{SRC}{f}.png').convert('RGB'); put(world, 'bg', im.resize((1600, 1000), 1), (0, 0, 100, 100), 70)
# Qyverix Panel is private, so it is cut from the published dashboard capture (1488x687, centred on a 1488x930 page)
from PIL import ImageDraw
CARDS = {'side': (0, 0, 70, 610), 'head': (100, 24, 1444, 108), 'room': (110, 120, 993, 464), 'cpu': (1007, 120, 1440, 464), 'mem': (110, 480, 430, 640), 'disk': (446, 480, 767, 640), 'heat': (783, 480, 993, 640)}
for world, f in (('panel', 'panel-dash-dark'), ('panelL', 'panel-dash-light')):
    full = Image.open(f'masters/caps/in/{f}.jpg').convert('RGBA')
    for l, b in CARDS.items():
        im = full.crop(b)
        if l not in ('side', 'head'):
            mask = Image.new('L', (im.width * 4, im.height * 4), 0); ImageDraw.Draw(mask).rounded_rectangle((4, 4, im.width * 4 - 5, im.height * 4 - 5), 104, fill=255); im.putalpha(mask.resize(im.size, 1))
        put(world, l, im, [round(v, 3) for v in (b[0] / 14.88, (b[1] + 120) / 9.3, (b[2] - b[0]) / 14.88, (b[3] - b[1]) / 9.3)], 88)
pool.shutdown()
json.dump(man, open('src/data/worlds.json', 'w'), indent=1)
