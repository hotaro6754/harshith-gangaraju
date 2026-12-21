"""Behance / Dribbble / Awwwards kit builder.

Renders HTML boards with the portfolio's own fonts through Playwright.
usage: python -I tools/kit.py [slug ...]
out:   masters/submission/{behance,dribbble}/<slug>/
"""
import asyncio, html, os, sys
from playwright.async_api import async_playwright

ROOT = 'E:/earth-6754/'
OUT = ROOT + 'masters/submission/'
CHROME = 'C:/Users/Victus/AppData/Local/ms-playwright/chromium-1255/chrome-win64/chrome.exe'
FS = ROOT + 'node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-'
GV = ROOT + 'node_modules/@fontsource-variable/'


def u(p):
    p = p if ':' in p else ROOT + p
    return 'file:///' + p.replace('\\', '/')


C, L, P, M, F, IN, LV, R = 'masters/caps/', 'public/work/flat/', 'public/work/product/', 'public/work/mock/', 'public/work/film/', 'masters/submission/in/', 'masters/live/', 'masters/submission/raw/'

# block: (kind, data, caption)
# kinds: shot(img,url) pair([a,b]) bleed(img) phones([..]) grid([..]) text(label, body)
W = [
  dict(slug='panel', n='W01', title='Qyverix Panel', kicker='Every site, every disk, one room.', theme='dark', tone='#ff5b1f',
       role='Re-audit and full product redesign', disc='Product design · Interface · Systems', url='panel.qyverix.in', status='Live · operators only',
       argument='A control panel should tell you what needs you, not show you everything it can measure.',
       did='Built the panel: a dashboard that opens on what needs you, push-to-deploy per site with logs and history, storage, mail, databases and access in one place, in light and dark.',
       blocks=[('bleed', M+'panel-dark.webp', ''),
               ('shot', IN+'panel-dash-dark.jpg', 'Dashboard. The headline is the state of the server in one sentence.'),
               ('zoom', (IN+'panel-dash-dark.jpg', (.67, .15, .985, .64)), 'Processor headroom as a gauge, load averages underneath.'),
               ('shot', C+'in/panel-dash-light.jpg', 'The same room in light.'),
               ('shot', IN+'panel-fleet-a-safe.jpg', 'Fleet response over the last 48 probes, and what needs you. Client domains blurred.'),
               ('pair', [IN+'panel-site-overview-dark.jpg', IN+'panel-site-overview-light.jpg'], 'One site: status, last deploy, certificate, vulnerabilities.'),
               ('shot', IN+'panel-site-deploys-dark.jpg', 'Every deploy kept, with roll back one click away.'),
               ('pair', [IN+'panel-site-analytics-dark.jpg', IN+'panel-site-ssl-dark.jpg'], 'Traffic by status class and path; certificates with days left.'),
               ('bleed', M+'panel-light.webp', '')]),
  dict(slug='cloud', n='W02', title='Qyverix Cloud', kicker='Ship in minutes. Undo in seconds.', theme='dark', tone='#6a4cff',
       role='Re-audit and full product redesign', disc='Product design · Interface · Motion', url='cloud.qyverix.in', status='Live',
       argument='Hosting is sold on rollback, so the whole product is built around putting the last build back.',
       did='Built the whole product: push-to-deploy, every build kept for rollback, TLS issued and renewed, plans from ₹50, sign-in by emailed code, and Kip, the mascot who carries every empty and error state.',
       blocks=[('bleed', M+'cloud-dark.webp', ''),
               ('shot', C+'cloud-dark-d0.png', 'Ink theme. Ship in minutes, undo in seconds.'),
               ('shot', C+'cloud-d0.png', 'Paper theme.'),
               ('pair', [L+'cloud-kept.webp', L+'cloud-rollback.webp'], 'Every build kept; rollback is the product.'),
               ('shot', C+'cloud-d1.png', ''),
               ('pair', [C+'in/cloud-signin-light.jpg', L+'cloud-signin.webp'], 'Sign-in by emailed code. No passwords to forget.'),
               ('pair', [C+'in/cloud-404-dark.jpg', C+'in/cloud-404-light.jpg'], 'Kip carries the empty and error states.'),
               ('phones', [C+'cloud-dark-m0.png', C+'cloud-m0.png'], ''),
               ('bleed', M+'cloud-light.webp', '')]),
  dict(slug='businessos', n='W03', title='BusinessOS', kicker='Run the day, not the paperwork.', theme='light', tone='#e9431f',
       role='Re-audit, product feel and launch film', disc='Product design · Interface · Film', url='os.qyverix.in', status='Live · ₹499/month',
       argument='Each business already has a system on paper; the software should replace that exact bill book, KOT pad or register.',
       did='Built it so each business type gets the screens that replace its own bill book, KOT pad or register: bring the product list as a spreadsheet, plug in the scanner you own, ring up the first sale.',
       blocks=[('bleed', M+'os.webp', ''),
               ('shot', C+'os-d0.png', 'Run the day, not the paperwork.'),
               ('shot', L+'os-paper.webp', 'The paper systems it replaces.'),
               ('pair', [P+'bos-dash.webp', P+'bos-dk-dash.webp'], 'Dashboard in light and dark. Demo data.'),
               ('shot', P+'bos-sale-3-diya.webp', 'A sale, rung up from the keyboard.'),
               ('pair', [P+'bos-kot-board.webp', P+'bos-pharma-expiry.webp'], 'Restaurants get a kitchen board; pharmacies get expiry alerts.'),
               ('pair', [P+'bos-ledger.webp', P+'bos-palette-0-open.webp'], 'Stock ledger and the command palette.'),
               ('pair', [P+'bos-dues.webp', P+'bos-lab-label.webp'], 'Dues, and a lab label printed from the clinic screen.'),
               ('grid', [F+'bos/beat-01.webp', F+'bos/beat-04.webp', F+'bos/beat-07.webp', F+'bos/beat-10.webp'], 'Launch film, 45 s, 4K. Creative, art and motion direction through an AI-assisted code-to-video pipeline (HyperFrames + GSAP).'),
               ('phones', [C+'os-m0.png'], '')]),
  dict(slug='mail', n='W04', title='Qyverix Mail', kicker='Your domain’s email. Calm, fast, and yours.', theme='dark', tone='#7c8cff',
       role='Product and site, design and build', disc='Product design · Interface · Web', url='webmail.qyverix.in', status='Live · ₹19 a mailbox',
       argument='Email you read eight hours a day should be quiet: keyboard-first, one accent, nothing blinking.',
       did='Built the product and its site: a keyboard-first inbox, installable on every device, with DNS and security records set up for the customer.',
       blocks=[('bleed', M+'webmail.webp', ''),
               ('shot', IN+'mail-hero.webp', 'Business email on your own domain.'),
               ('shot', C+'webmail-d1.png', ''),
               ('pair', [IN+'mail-signin-dark.png', IN+'mail-signin-light.png'], 'Account chooser, dark and light.'),
               ('zoom', (IN+'mail-signin-dark.png', (.47, .07, .89, .93)), 'Inbound: a dithered planet, and the records that keep mail out of spam.'),
               ('shot', IN+'mail-inbox-light-safe.jpg', 'The inbox. Real mail blurred.'),
               ('shot', IN+'mail-inbox-dark-safe.jpg', ''),
               ('phones', [C+'webmail-m0.png'], '')]),
  dict(slug='qyverix-site', n='W05', title='qyverix.in', kicker='Engineering trust. Scaling innovation.', theme='dark', tone='#e6a93a',
       role='Design and build of the studio site', disc='Art direction · Web · 3D', url='qyverix.in', status='Live',
       argument='A studio site should behave like the work it sells: one trace from first call to launch, and a mark you can press.',
       did='Designed and built qyverix.in: the 3D Q mark, a work-led page flow, and two full themes, Paper and Ink, switchable by the visitor.',
       blocks=[('bleed', M+'qyverix-dark.webp', ''),
               ('shot', IN+'qyx-hero-dark.webp', 'Ink theme hero.'),
               ('shot', IN+'qyx-process.webp', 'From idea to live: one trace across a contour map.'),
               ('zoom', (IN+'qyx-process.webp', (.05, .22, .62, .62)), ''),
               ('shot', LV+'studio-dark-d-1.png', 'What we engineer.'),
               ('zoom', (IN+'qyx-hero-dark.webp', (.66, .14, .99, .76)), 'The Q mark, modelled in 3D: a circuit trace inside the counter.'),
               ('shot', LV+'studio-dark-d-6.png', 'Own products, shipped and run by the studio.'),
               ('pair', [IN+'qyx-cta-gold.webp', IN+'qyx-cta-red.webp'], 'The seal: press me. Ink and Paper.'),
               ('shot', IN+'qyx-footer-dark.webp', ''),
               ('shot', IN+'qyx-hero-light.webp', 'Paper theme.'),
               ('pair', [P+'private-signin.webp', IN+'qyx-footer-light.webp'], 'Operations sign-in, and the Paper footer.'),
               ('phones', [C+'qyverix-dark-m0.png', C+'qyverix-m0.png'], '')]),
  dict(slug='qyverix-film', n='W06', title='Qyverix showcase reel', kicker='One studio, one trace.', theme='dark', tone='#e6a93a',
       role='Creative, art and motion direction', disc='Film · Motion · Brand', url='qyverix.in', status='Film · 71.7 s · 1080p60',
       argument='Many products, one studio: a single gold trace runs through every real product screen.',
       did='Creative, art and motion direction through an AI-assisted code-to-video pipeline (HyperFrames + GSAP).',
       blocks=[('bleed', F+'qyx/v7-24.webp', ''),
               ('grid', [F+'qyx/v7-03.webp', F+'qyx/v7-07.webp', F+'qyx/v7-11.webp', F+'qyx/v7-15.webp'], ''),
               ('grid', [F+'qyx/v7-18.webp', F+'qyx/v7-20.webp', F+'qyx/v7-22.webp', F+'qyx/v7-cards.webp'], ''),
               ('grid', ['public/work/process/qyx-styleframe-s01.webp', 'public/work/process/qyx-styleframe-s05.webp', 'public/work/process/qyx-styleframe-s19.webp', 'public/work/process/qyx-styleframe-s27.webp'], 'Styleframes.')]),
  dict(slug='toniandguy', n='W07', title='TONI&GUY Vizianagaram', kicker='The art of your next identity.', theme='light', tone='#1f4a37',
       role='Concept, art direction, design and build', disc='Art direction · Editorial · Creative development', url='toniandguyvzm.com', status='Live',
       argument='A salon franchise site written as a fashion issue, where the brand is the protagonist and the local salon is the address.',
       did='Wrote the site as an editorial issue: magazine type, one hot colour, the brand as the protagonist and the local salon as the address.',
       blocks=[('bleed', M+'toni.webp', ''),
               ('shot', L+'toni-hero.webp', ''),
               ('shot', L+'toni-craft.webp', ''),
               ('shot', 'public/work/live/toni2.webp', ''),
               ('phones', [L+'toni-m.webp'], '')]),
  dict(slug='living-lines', n='W08', title='Living Lines', kicker='Surfaces that redefine spatial flow.', theme='dark', tone='#f08a24',
       role='Structure, visual experience, design and web flow', disc='Art direction · UX · Web', url='livinglines.in', status='Live',
       argument='A luxury showroom should feel like one online: dark, quiet, and lit by a single warm accent.',
       did='Gave the brand its structure and its way of showing itself: the whole design, the page flow and the web experience.',
       blocks=[('bleed', M+'living.webp', ''),
               ('shot', C+'living-hero-user.png', ''),
               ('shot', L+'living-collections.webp', ''),
               ('shot', L+'living-flow.webp', ''),
               ('pair', [L+'living-cta.webp', L+'living-footer.webp'], ''),
               ('phones', [C+'living-m0.png'], '')]),
  dict(slug='bandhan-ceramics', n='W09', title='Bandhan Ceramics', kicker='International quality. Indian price.', theme='light', tone='#e5202e',
       role='Structure, visual experience, design and web flow', disc='Art direction · Brand voice · Web', url='bandhanceramic.com', status='Live',
       argument='Two lines and one warm red do the selling; the product stays in the room.',
       did='Structured the catalogue and designed the whole experience and flow: collections, a catalogue visualiser, showrooms and a city-by-city index.',
       blocks=[('bleed', M+'bandhan.webp', ''),
               ('shot', L+'bandhan-hero.webp', ''),
               ('shot', L+'bandhan-roof.webp', ''),
               ('shot', 'public/work/live/bandhan2.webp', ''),
               ('shot', L+'bandhan-footer.webp', ''),
               ('phones', [C+'bandhan-m0.png'], '')]),
  dict(slug='om-sri-balaji', n='W10', title='Om Sri Balaji Electricals', kicker='The shop, online, in its own voice.', theme='light', tone='#c8102e',
       role='Built entirely: design and engineering', disc='Design · Web · Engineering', url='omsribalajielectrical.in', status='Live',
       argument='A neighbourhood electrical shop should sound like itself: quiet serif, real brands, one tap to WhatsApp.',
       did='Designed and built the whole site: brands, gallery, catalogues and a WhatsApp-first enquiry flow, set in a quiet serif that sounds like the shop.',
       blocks=[('bleed', M+'osb.webp', ''),
               ('shot', L+'osb-hero.webp', ''),
               ('shot', L+'osb-brands.webp', ''),
               ('pair', [L+'osb-counter.webp', L+'osb-promise.webp'], ''),
               ('phones', [C+'osb-m0.png'], '')]),
  dict(slug='rcmexcel', n='W11', title='RCMExcel', kicker='Learner to leader.', theme='light', tone='#1fae8c',
       role='E-learning platform and launch film', disc='Full-stack · Film direction · Product', url='rcmexcel.com', status='Live',
       argument='Revenue-cycle work is invisible, so the film follows one claim through ten stages and the platform teaches each one.',
       did='Built the learning platform and directed the film. Creative, art and motion direction through an AI-assisted code-to-video pipeline (HyperFrames + GSAP).',
       blocks=[('bleed', 'public/work/live/rcm.webp', ''),
               ('shot', 'public/work/rcms/home.webp', ''),
               ('pair', ['public/work/rcms/catalog.webp', 'public/work/rcms/learning-paths.webp'], 'Catalogue and learning paths.'),
               ('pair', ['public/work/rcms/course-foundation.webp', 'public/work/rcms/sign-in.webp'], ''),
               ('grid', [F+'rcm/shot-01.webp', F+'rcm/shot-02.webp', F+'rcm/shot-04.webp', F+'rcm/shot-06.webp'], 'Launch film, 57.5 s.'),
               ('grid', ['public/work/process/rcm-style-01-statement.webp', 'public/work/process/rcm-style-02-ten-stages.webp', 'public/work/process/rcm-style-06-three-levels.webp', 'public/work/process/rcm-style-10-lockup.webp'], 'Styleframes.')]),
  dict(slug='the-company', n='W12', title='The Company', kicker='Explain once.', theme='dark', tone='#6b5cff',
       role='Author: engine, office and economy', disc='AI systems · Agents · Open source', url='github.com/hotaro6754/the-company', status='Open source',
       argument='AI agents need an organisation, not a longer prompt: charters, a memory of your verdicts, and a cost for being confidently wrong.',
       did='Wrote the engine, the office and the economy: a pixel office where each Claude Code specialist has a desk.',
       blocks=[('bleed', 'public/work/live/company.webp', ''),
               ('shot', 'public/work/company/floor.webp', ''),
               ('pair', ['public/work/company/court.webp', 'public/work/company/pipeline.webp'], ''),
               ('pair', ['public/work/company/person.webp', 'public/work/company/limits.webp'], '')]),
  dict(slug='avirbhav', n='W13', title='Avirbhav 2K26', kicker='One pass per roll number.', theme='dark', tone='#e2262f',
       role='Design and engineering, built by Qyverix for the CS department', disc='Design · Engineering · Events', url='avirbhav2k26.qyverix.in', status='Nov 2026',
       argument='A department fest needs one honest gate: sign in once, carry one pass, get scanned once.',
       did='Gmail OTP sign-in, one digital pass with a QR per roll number, a volunteer scanner with atomic check-in, and an admin dashboard.',
       blocks=[('bleed', M+'avirbhav.webp', ''),
               ('shot', L+'avirbhav-hero.webp', ''),
               ('shot', L+'avirbhav-flow.webp', ''),
               ('pair', ['public/work/avirbhav/auth-stage.webp', 'public/work/avirbhav/ticket-backdrop.webp'], ''),
               ('phones', [L+'avirbhav-m.webp'], '')]),
  dict(slug='portfolio', n='W00', title='Harshith Gangaraju', kicker='Portfolio, 2026.', theme='light', tone='#2f6bff',
       role='Design and build', disc='Art direction · Creative development · Motion', url='harshith.qyverix.in', status='Live',
       argument='A portfolio should feel like a person: sky, a desk, the games and records behind the work, and the work itself up front.',
       did='Designed and built in Astro with GSAP, Motion and Lenis: a sky hero, a file-drawer of work, interactive cards for music, games, anime, sketches, photographs and films, and a sunset footer.',
       blocks=[('shot', R+'d01-hero.png', ''),
               ('shot', R+'d02-work.png', ''),
               ('shot', R+'d03-file-qyverix.png', ''),
               ('pair', [R+'d20-card-music.png', R+'d21-card-games.png'], ''),
               ('pair', [R+'d23-card-sketch.png', R+'d24-card-photo.png'], ''),
               ('shot', R+'d31-footer-end.png', ''),
               ('phones', [R+'m01-hero.png', R+'m04-games.png', R+'m06-footer.png'], '')]),
]

CSS = '''
@font-face{font-family:IS;src:url(%snormal.woff2)}
@font-face{font-family:IS;font-style:italic;src:url(%sitalic.woff2)}
@font-face{font-family:G;src:url(%sgeist/files/geist-latin-wght-normal.woff2);font-weight:100 900}
@font-face{font-family:GM;src:url(%sgeist-mono/files/geist-mono-latin-wght-normal.woff2);font-weight:100 900}
''' % (u(FS), u(FS), u(GV), u(GV)) + '''
*{box-sizing:border-box;margin:0}
html,body{background:var(--bg);color:var(--fg);font-family:G,sans-serif}
body{width:var(--w)}
.b{padding:110px 120px;background:var(--bg)}
.dark{--bg:color-mix(in oklab,var(--t) 9%,#0b0c0e);--fg:#f2ede4;--mut:#9a958c;--card:#15161a;--bar:#1d1e23}
.light{--bg:color-mix(in oklab,var(--t) 7%,#f3eee4);--fg:#141414;--mut:#6d675e;--card:#fff;--bar:#ebe6dc}
.mono{font-family:GM;font-size:20px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
.acc{color:var(--t)}
.f{border-radius:16px;overflow:hidden;background:var(--card);box-shadow:0 40px 80px -30px rgba(0,0,0,.45),0 0 0 1px rgba(127,127,127,.18)}
.f .bar{height:40px;background:var(--bar);display:flex;align-items:center;gap:8px;padding:0 16px}
.f .bar i{width:11px;height:11px;border-radius:50%;background:rgba(127,127,127,.4)}
.f .bar span{margin:0 auto;font-family:GM;font-size:14px;color:var(--mut);background:rgba(127,127,127,.12);padding:4px 18px;border-radius:7px;transform:translateX(-20px)}
.f img{display:block;width:100%}
.cap{margin-top:34px;font-family:GM;font-size:19px;color:var(--mut);letter-spacing:.02em}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:start}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:28px}
.grid img{width:100%;display:block;border-radius:12px;aspect-ratio:16/9;object-fit:cover}
.zoom{width:100%;border-radius:18px;background-repeat:no-repeat;box-shadow:0 40px 80px -30px rgba(0,0,0,.45),0 0 0 1px rgba(127,127,127,.18)}
.ct{position:absolute;left:58px;top:58px;right:58px}
.ct .l1{font-family:G;font-weight:650;letter-spacing:-.045em;line-height:.95}
.ct .l2{font-family:IS;font-style:italic;color:var(--t);line-height:.95;letter-spacing:-.01em}
.ct .m{position:absolute;left:58px;bottom:44px;font-family:GM;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--mut)}
.bleed img{display:block;width:100%}
.phones{display:flex;justify-content:center;gap:70px;padding:30px 0}
.ph{width:360px;border-radius:52px;padding:11px;background:#0e0e10;box-shadow:0 40px 80px -30px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.08)}
.ph img{display:block;width:100%;aspect-ratio:9/19.5;object-fit:cover;object-position:top;border-radius:42px}
h1{font-family:IS;font-weight:400;font-size:190px;line-height:.92;letter-spacing:-.02em}
.kick{font-family:IS;font-style:italic;font-size:64px;line-height:1.05;margin-top:30px;color:var(--t)}
.meta{display:grid;grid-template-columns:repeat(4,1fr);gap:40px;margin-top:110px;padding-top:34px;border-top:1px solid rgba(127,127,127,.3)}
.meta div p{font-size:26px;line-height:1.35;margin-top:12px}
.txt{display:grid;grid-template-columns:300px 1fr;gap:60px}
.txt p:not(.mono){font-family:IS;font-size:58px;line-height:1.12}
.txt p.s{font-family:G;font-size:30px;line-height:1.5;color:var(--mut);margin-top:40px}
.end{text-align:center;padding:170px 120px}
.end h2{font-family:IS;font-weight:400;font-size:120px;margin:26px 0}
.cv{width:var(--w);height:var(--h);overflow:hidden;position:relative;background:var(--bg)}

'''


def zw(src, fw, fh):
    from PIL import Image
    w, h = Image.open(src if ':' in src else ROOT + src).size
    return f'{w * fw:.0f}/{h * fh:.0f}'


def frame(src, url):
    return f'<div class="f"><div class="bar"><i></i><i></i><i></i><span>{html.escape(url)}</span></div><img src="{u(src)}"></div>'


def page(w, theme, tone, body, width=1600, h=None):
    hh = f';--h:{h}px' if h else ''
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body class="{theme}" style="--t:{tone};--w:{width}px{hh}">{body}</body></html>'


def blocks(w):
    t, out = w, []
    meta = ''.join(f'<div><span class="mono">{k}</span><p>{html.escape(v)}</p></div>' for k, v in
                   [('Role', t['role']), ('Disciplines', t['disc']), ('Year', '2026' if t['slug'] != 'avirbhav' else 'Nov 2026'), ('Live', t['url'])])
    out.append(('01-title', f'<section class="b" style="padding:150px 120px 130px"><p class="mono"><span class="acc">{t["n"]}</span> &nbsp;·&nbsp; {html.escape(t["status"])}</p><h1 style="margin-top:60px">{html.escape(t["title"])}</h1><p class="kick">{html.escape(t["kicker"])}</p><div class="meta">{meta}</div></section>'))
    out.append(('02-brief', f'<section class="b"><div class="txt"><p class="mono acc">The argument</p><div><p>{html.escape(t["argument"])}</p><p class="s">{html.escape(t["did"])}</p></div></div></section>'))
    for i, (k, d, cap) in enumerate(t['blocks']):
        c = f'<p class="cap">{html.escape(cap)}</p>' if cap else ''
        if k == 'bleed':
            b = f'<section class="bleed"><img src="{u(d)}"></section>'
        elif k == 'shot':
            b = f'<section class="b">{frame(d, t["url"])}{c}</section>'
        elif k == 'pair':
            b = f'<section class="b"><div class="pair">{frame(d[0], t["url"])}{frame(d[1], t["url"])}</div>{c}</section>'
        elif k == 'zoom':
            src, (x0, y0, x1, y1) = d
            bw, bh = 100 / (x1 - x0), 100 / (y1 - y0)
            px = 0 if x1 - x0 >= 1 else x0 / (1 - (x1 - x0)) * 100
            py = 0 if y1 - y0 >= 1 else y0 / (1 - (y1 - y0)) * 100
            b = f'<section class="b"><div class="zoom" style="background-image:url({u(src)});background-size:{bw}% {bh}%;background-position:{px}% {py}%;aspect-ratio:{zw(src, x1 - x0, y1 - y0)}"></div>{c}</section>'
        elif k == 'grid':
            b = f'<section class="b"><div class="grid">{"".join(f"<img src={chr(34)}{u(x)}{chr(34)}>" for x in d)}</div>{c}</section>'
        elif k == 'phones':
            b = f'<section class="b"><div class="phones">{"".join(f"<div class=ph><img src={chr(34)}{u(x)}{chr(34)}></div>" for x in d)}</div>{c}</section>'
        out.append((f'{i+3:02d}-{k}', b))
    if t['slug'] in PERSONAL:
        end = f'<section class="b end"><p class="mono acc">{html.escape(t["title"])}</p><h2>Harshith Gangaraju</h2><p class="mono">Product engineer · Visakhapatnam · harshith.qyverix.in</p></section>'
    else:
        logo = 'public/logos/qyverix.webp' if t['theme'] == 'dark' else 'public/logos/qyverix-light.webp'
        end = f'<section class="b end"><img src="{u(logo)}" style="width:120px;display:block;margin:0 auto 34px"><p class="mono">Qyverix · Engineering trust. Scaling innovation.</p><h2 style="font-family:G;font-weight:650;letter-spacing:-.05em;margin:28px 0 0;line-height:1">Have something to build?</h2><p style="font-family:IS;font-style:italic;font-size:64px;color:var(--t);margin:10px 0 56px">A founder replies within a working day.</p><div style="display:flex;gap:18px;justify-content:center;flex-wrap:wrap"><span style="background:var(--fg);color:var(--bg);border-radius:99px;padding:20px 38px;font-size:28px;font-weight:600">Brief us at qyverix.in</span><span style="border:1px solid rgba(127,127,127,.5);border-radius:99px;padding:20px 38px;font-size:28px">enquire@qyverix.in</span><span style="border:1px solid rgba(127,127,127,.5);border-radius:99px;padding:20px 38px;font-size:28px">WhatsApp +91 80746 41368</span></div><p class="mono" style="margin-top:56px">Websites · CMS &amp; admin · E-commerce · Portals &amp; ERP · Automation</p></section>'
    out.append((f'{len(out)+1:02d}-end', end))
    return out


def hero_src(w):
    for k, d, _ in w['blocks']:
        if k == 'shot':
            return d
    return w['blocks'][0][1]


def shots(w):
    s = [d for k, d, _ in w['blocks'] if k == 'shot'] + [x for k, d, _ in w['blocks'] if k == 'pair' for x in d]
    return s[:4]


COVER = {'panel': ('9 sites answering.', 'Four things need you.'), 'cloud': ('Ship in minutes.', 'Undo in seconds.'), 'businessos': ('Run the day,', 'not the paperwork.'), 'mail': ('Your domain’s email.', 'Calm, fast, and yours.'), 'qyverix-site': ('Engineering trust.', 'Scaling innovation.'), 'qyverix-film': ('One studio,', 'one trace.'), 'toniandguy': ('The art of your', 'next identity.'), 'living-lines': ('Surfaces that redefine', 'spatial flow.'), 'bandhan-ceramics': ('International quality.', 'Indian price.'), 'om-sri-balaji': ('The shop, online,', 'in its own voice.'), 'rcmexcel': ('Learner', 'to leader.'), 'the-company': ('Explain', 'once.'), 'avirbhav': ('One pass per', 'roll number.'), 'portfolio': ('Harshith', 'Gangaraju.')}
PERSONAL = {'portfolio', 'the-company'}


def cover(w, W_, H_):
    a, b = COVER[w['slug']]
    fs = 74 if max(len(a), len(b)) <= 18 else 60
    who = 'Harshith Gangaraju' if w['slug'] in PERSONAL else 'Qyverix'
    return (f'<div class="cv"><div class="ct"><div class="l1" style="font-size:{fs}px">{html.escape(a)}</div>'
            f'<div class="l2" style="font-size:{fs * 1.08:.0f}px">{html.escape(b)}</div></div>'
            f'<div style="position:absolute;left:{W_ * .36:.0f}px;top:{H_ * .47:.0f}px;width:{W_ * .74:.0f}px">{frame(hero_src(w), w["url"])}</div>'
            f'<div class="m">{html.escape(w["title"])} · {who}</div></div>')


WORD = {'panel': 'PANEL', 'cloud': 'CLOUD', 'businessos': 'OS', 'mail': 'MAIL', 'qyverix-site': 'QYVERIX', 'qyverix-film': 'REEL',
        'toniandguy': 'TONI&GUY', 'living-lines': 'LIVING', 'bandhan-ceramics': 'BANDHAN', 'om-sri-balaji': 'BALAJI', 'rcmexcel': 'RCM',
        'the-company': 'COMPANY', 'avirbhav': 'AVIRBHAV', 'portfolio': 'HARSHITH'}
DARK3 = {'panel', 'mail', 'qyverix-site', 'qyverix-film', 'living-lines', 'the-company', 'avirbhav', 'toniandguy'}
HERO_BG = {'portfolio': '#8fb6f0', 'toniandguy': '#1f4a37', 'qyverix-site': '#e6a93a', 'qyverix-film': '#e6a93a'}


def lum(hx):
    r, g, b = (int(hx[i:i + 2], 16) / 255 for i in (1, 3, 5))
    return .2126 * r + .7152 * g + .0722 * b


def phone_src(w):
    for k, d, _ in w['blocks']:
        if k == 'phones':
            return d[0]


def hero(w, W_, H_):
    bg = HERO_BG.get(w['slug'], w['tone'])
    ink = '#111' if lum(bg) > .55 else '#fff'
    word = WORD[w['slug']]
    fs = min(W_ * 1.25 / max(len(word) * .62, 1), H_ * .62)
    ph = phone_src(w)
    qy = w['slug'] not in PERSONAL
    logo = ('public/logos/qyverix-light.webp' if ink == '#111' else 'public/logos/qyverix.webp') if qy else None
    a, b = COVER[w['slug']]
    k = W_ / 800
    tags = ''.join(f'<span style="border:1px solid {ink}55;color:{ink};border-radius:99px;padding:{5*k:.0f}px {12*k:.0f}px;font-family:GM;font-size:{10*k:.0f}px;letter-spacing:.08em;text-transform:uppercase">{html.escape(t.strip())}</span>' for t in w['disc'].split('·'))
    r3 = OUT + f'3d/{w["slug"]}.png'
    if os.path.exists(r3):
        dark3 = w['slug'] in DARK3
        ink = '#fff' if dark3 else ink
        logo = ('public/logos/qyverix.webp' if dark3 else 'public/logos/qyverix-light.webp') if qy else None
        tags = tags.replace(f'border:1px solid {"#111" if ink == "#fff" else "#fff"}55;color:{"#111" if ink == "#fff" else "#fff"}', f'border:1px solid {ink}55;color:{ink}')
        out = (f'<div class="cv" style="background:url({u(r3)}) center 62%/cover">'
               f'<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,{.28 if dark3 else .06}) 0%,transparent 32%)"></div>')
        ph = None
    else:
        out = (f'<div class="cv" style="background:radial-gradient(120% 90% at 70% 60%, color-mix(in oklab,{bg} 88%,#fff) 0%, {bg} 45%, color-mix(in oklab,{bg} 78%,#000) 100%)">'
           f'<div style="position:absolute;left:-2%;top:{H_*.02:.0f}px;font-family:G;font-weight:800;font-size:{fs:.0f}px;letter-spacing:-.07em;line-height:.8;color:{ink};opacity:.13;white-space:nowrap">{html.escape(word)}</div>'
           f'<div style="position:absolute;inset:0;perspective:{2200*k:.0f}px">'
           f'<div style="position:absolute;left:{W_*.2:.0f}px;top:{H_*.25:.0f}px;width:{W_*.84:.0f}px;transform:rotateX(16deg) rotateY(-20deg) rotateZ(7deg);transform-origin:30% 40%;filter:drop-shadow(0 {40*k:.0f}px {50*k:.0f}px rgba(0,0,0,.45))">{frame(hero_src(w), w["url"])}</div></div>')
    if ph:
        out += (f'<div style="position:absolute;left:{W_*.08:.0f}px;top:{H_*.34:.0f}px;width:{W_*.2:.0f}px;transform:rotate(-8deg);filter:drop-shadow(0 {30*k:.0f}px {40*k:.0f}px rgba(0,0,0,.5))">'
                f'<div class="ph" style="width:100%;padding:{5*k:.0f}px;border-radius:{26*k:.0f}px"><img src="{u(ph)}" style="border-radius:{21*k:.0f}px"></div></div>')
    out += (f'<div style="position:absolute;left:{30*k:.0f}px;top:{28*k:.0f}px;color:{ink};font-family:G;font-weight:650;font-size:{17*k:.0f}px;letter-spacing:-.02em;display:flex;align-items:center;gap:{10*k:.0f}px">'
            + (f'<img src="{u(logo)}" style="height:{26*k:.0f}px">' if logo else '') + f'{html.escape(w["title"])}</div>'
            f'<div style="position:absolute;right:{30*k:.0f}px;top:{30*k:.0f}px;text-align:right;color:{ink}"><div style="font-family:G;font-weight:650;font-size:{20*k:.0f}px;letter-spacing:-.03em">{html.escape(a)}</div><div style="font-family:IS;font-style:italic;font-size:{23*k:.0f}px">{html.escape(b)}</div></div>'
            f'<div style="position:absolute;left:{30*k:.0f}px;bottom:{26*k:.0f}px;display:flex;gap:{6*k:.0f}px">{tags}</div></div>')
    return out


async def render(pg, htmlstr, path, full=True):
    tmp = OUT + '_tmp.html'
    open(tmp, 'w', encoding='utf-8').write(htmlstr)
    await pg.goto(u(tmp))
    await pg.evaluate('document.fonts.ready')
    await pg.wait_for_timeout(250)
    await pg.screenshot(path=path, full_page=full, type='jpeg', quality=90)


async def main():
    only = sys.argv[1:]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--allow-file-access-from-files'])
        big = await b.new_page(viewport={'width': 1600, 'height': 400}, device_scale_factor=1.5)
        sm = await b.new_page(viewport={'width': 808, 'height': 632}, device_scale_factor=2)
        dr = await b.new_page(viewport={'width': 800, 'height': 600}, device_scale_factor=2)
        hp = await b.new_page(viewport={'width': 1600, 'height': 1000}, device_scale_factor=1.5)
        for w in W:
            if only and w['slug'] not in only:
                continue
            bd = OUT + f'behance/{w["slug"]}/'; dd = OUT + f'dribbble/{w["slug"]}/'
            os.makedirs(bd, exist_ok=True); os.makedirs(dd, exist_ok=True)
            for name, body in blocks(w):
                await render(big, page(w, w['theme'], w['tone'], body), bd + name + '.jpg')
            # Behance cover 1616x1264: framed hero bleeding off bottom-right
            await render(sm, page(w, w['theme'], w['tone'], hero(w, 808, 632), 808, 632), bd + '00-cover.jpg', False)
            await render(dr, page(w, w['theme'], w['tone'], hero(w, 800, 600), 800, 600), dd + '00-cover.jpg', False)
            await render(hp, page(w, w['theme'], w['tone'], hero(w, 1600, 1000), 1600, 1000), bd + '00-hero.jpg', False)
            # Dribbble 1600x1200: one framed screen per shot, centred
            for i, s in enumerate(shots(w)):
                body = f'<div class="cv" style="display:grid;place-items:center"><div style="width:680px">{frame(s, w["url"])}</div></div>'
                await render(dr, page(w, w['theme'], w['tone'], body, 800, 600), dd + f'{i+1:02d}.jpg', False)
            print('done', w['slug'], flush=True)
        await b.close()

asyncio.run(main())
