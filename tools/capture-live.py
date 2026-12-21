"""Capture crisp screenshots of Harshith's live products for the portfolio.

Usage: python -I tools/capture-live.py <outdir>
Every image is a real capture of a public, signed-out page.
"""
import sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "masters/live")
OUT.mkdir(parents=True, exist_ok=True)

SITES = {
    "toni": "https://toniandguyvzm.com/",
    "living": "https://livinglines.in/",
    "rcm": "https://rcmexcel.com/",
    "bandhan": "https://bandhanceramic.com/",
    "studio": "https://qyverix.in/",
    "os": "https://os.qyverix.in/",
    "cloud": "https://cloud.qyverix.in/",
    "panel": "https://panel.qyverix.in/",
    "webmail": "https://webmail.qyverix.in/",
    "private": "https://private.qyverix.in/",
}

def settle(page, ms=4500):
    page.wait_for_timeout(ms)

with sync_playwright() as p:
    import os, glob
    exe = sorted(glob.glob(os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright\chromium-*\chrome-win64\chrome.exe")))
    b = p.chromium.launch(executable_path=exe[-1] if exe else None)
    import os as _o
    only=_o.environ.get("ONLY","").split(",") if _o.environ.get("ONLY") else None
    for name, url in SITES.items():
        if only and name not in only: continue
        for vw, vh, tag in ((1440, 900, "d"), (390, 844, "m")):
            ctx = b.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=2,
                                reduced_motion="no-preference",
                                color_scheme=_o.environ.get("SCHEME","light"))
            page = ctx.new_page()
            try:
                page.goto(url, wait_until="networkidle", timeout=45000)
            except Exception as e:
                print("WARN", name, e)
            settle(page)
            sfx=_o.environ.get("SFX","")
            page.screenshot(path=str(OUT / f"{name}{sfx}-{tag}-0.png"))
            if tag == "d":
                h = page.evaluate("document.documentElement.scrollHeight")
                for i, frac in enumerate((0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8), start=1):
                    y = int(h * frac)
                    # scroll gradually so scroll-driven reveals fire
                    page.evaluate(f"window.scrollTo({{top:{y}, behavior:'instant'}})")
                    page.wait_for_timeout(1800)
                    page.screenshot(path=str(OUT / f"{name}{sfx}-{tag}-{i}.png"))
            print("ok", name, tag)
            ctx.close()
    b.close()
