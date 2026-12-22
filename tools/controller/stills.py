"""Still renders of the controller and its craft parts, for phones, reduced motion and the first paint.
Needs `astro dev` running and a /lab page that exposes the rig (copy lab.astro.txt to src/pages/lab.astro while rendering)."""
import io
from playwright.sync_api import sync_playwright
from PIL import Image
O='E:/earth-6754/public/model/'
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11'])
    def shot(q,w,h,name,size):
        pg=b.new_page(viewport={'width':w,'height':h}); pg.goto('http://localhost:4321/lab?t=1&d=12&'+q); pg.wait_for_function("document.title.startsWith('ready')",timeout=15000)
        im=Image.open(io.BytesIO(pg.screenshot(omit_background=True))).convert('RGBA'); im.resize(size,1).save(O+name,quality=86,method=6); pg.close()
    shot('rx=.2&ry=-.24&rz=-.055&s=1.81',1400,933,'whole.webp',(1400,933))
    for u in ['product','art','flow','structure','engineering','interaction','systems']: shot(f'rx=.22&ry=-.42&rz=-.12&only={u}',840,840,f'part-{u}.webp',(420,420))
    b.close()
