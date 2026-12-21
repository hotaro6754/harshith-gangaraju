import sys, pathlib
from playwright.sync_api import sync_playwright
import glob, os
root = pathlib.Path(__file__).resolve().parent
out = pathlib.Path(sys.argv[1])
exe = sorted(glob.glob(os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-*\chrome-win64\chrome.exe")))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=exe[-1] if exe else None)
    pg = b.new_page(viewport={'width': 1600, 'height': 1000}, device_scale_factor=4/3)
    pg.goto((root / 'textures.html').as_uri()); pg.wait_for_timeout(600)
    pg.locator('#screen').screenshot(path=str(out / 'screen.png'))
    pg2 = b.new_page(viewport={'width': 600, 'height': 800}, device_scale_factor=2)
    pg2.goto((root / 'textures.html').as_uri()); pg2.wait_for_timeout(600)
    pg2.locator('#poster').screenshot(path=str(out / 'poster.png'))
    b.close()
print('ok')
