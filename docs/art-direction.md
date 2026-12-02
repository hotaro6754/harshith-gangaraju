# EARTH-6754: art direction

> An unofficial, fan-inspired personal universe. Original characters, marks, art and sound only. No film frames, no official logos, no Marvel characters, no "Spider-Man" or "Spider-Verse" names on the site.

## 1. The universe

**Why 6754:** it is Harshith's own signature (GitHub `hotaro6754`). The universe is named after the person who builds it.

**The protagonist:** an original Spider-person variant, **the Weaver of Earth-6754**. The suit is graphic, not anatomical: black with a single red thread running from the left wrist across the chest. That thread is a web line he shot and never cut. The eyes are angular, offset-printed lenses. The emblem is a spider whose legs are **eight lines of a circuit trace**, because this spider builds systems.

**Narrative:** each discipline is a dimension, and the site travels between them. A web line always connects where you were to where you're going. That is the page-transition mechanic.

| Dimension | Graphic language | Carries |
|---|---|---|
| **D-01 INK** | Black ink, warm newsprint, spider red, heavy halftone, speed lines | Home, films (RCMExcel, Qyverix) |
| **D-02 SIGNAL** | Electric blue on ink, CMY misregistration, schematic lines | Engineering: Avirbhav, BusinessOS, SMS gateway, mail stack |
| **D-03 SKETCH** | Graphite on paper, construction lines, unfinished panels | Experiments and process |
| **D-04 PRINT** | Clean off-white editorial, one spot colour, offset grain | Art direction: Living Lines, Bandhan |
| **Δ RIFT** | Glitch, colour separation, torn panels | Transitions only, never a resting state |

## 2. Colour tokens
| Token | Hex | Use |
|---|---|---|
| ink | `#0B0A0C` | ground of D-01 / D-02 |
| ink-2 | `#17151A` | raised panels |
| paper | `#F3ECDD` | newsprint ground, D-04 |
| paper-2 | `#E7DCC6` | aged paper |
| red | `#E5202E` | spider red, primary action |
| red-deep | `#8E0E1A` | shadows in red areas |
| blue | `#1F4FFF` | D-02 signal, secondary action |
| cyan / magenta / yellow | `#00AEEF` `#EC008C` `#FFE600` | print separation, misregistration only |
| graphite | `#4A4740` | D-03 lines |
| focus | `#FFE600` | keyboard focus ring everywhere |

Rules: red is the voice and blue is the machine. CMY appear only as misregistration offsets (1–4 px), never as fills. Each dimension uses at most three of these at once.

## 3. Type (all SIL OFL)
| Role | Face | Notes |
|---|---|---|
| Display / hero / issue titles | **Anton** | condensed, cinematic, set huge and tight |
| Sound-effect lettering | **Bangers** | only for SFX bursts and the 404; never body |
| Body / UI | **Space Grotesk** (variable) | readable, slightly technical |
| Metadata / issue numbers / coordinates | **IBM Plex Mono** | `ISSUE #001 · D-01 · 17.6868° N 83.2185° E` |

Scale: display `clamp(64px, 14vw, 280px)`, 0.82 line-height, −0.01em tracking. h2 `clamp(40px, 6vw, 112px)`. Body 16/1.55. Meta 11px, +0.12em tracking, uppercase.

## 4. Graphic system
- **Panels:** 4 px ink borders, 10 px gutters, one diagonal cut per spread, never more.
- **Halftone:** generated (shader / SVG pattern) at 3 densities. Applied to shadows and fills, never over faces or UI text.
- **Webs:** procedural SVG with three variants (radial, strand, torn). Each is drawn live with GSAP DrawSVG.
- **SFX:** Bangers with an ink stroke and an offset shadow in the dimension's colour. One per screen at most.
- **Misregistration:** the cyan and magenta channels are offset 2–4 px on display type during rifts and on hover.
- **Coordinates:** each page carries a dimension ID and a page number like a comic: `D-01 · P.03`.

## 5. Motion grammar (GSAP owns time, Motion owns touch)
| Move | Spec | Where |
|---|---|---|
| **thwip** | web line DrawSVG, 0.35 s `power4.out`, then a 0.12 s anchor pulse | cursor click, links, page transitions |
| **swing** | an arc path (MotionPath) of 0.9 s `power2.inOut` with a 6° overshoot | section-to-section travel, menu |
| **panel** | clip-path from a hard diagonal, 0.6 s `expo.out` | reveals, case-study panels |
| **rift** | 3-frame CMY split + step-ease jitter, 0.24 s | dimension changes |
| **sense** | radial pulse 0.5 s, scale 0.6 → 1.4, opacity 0.6 → 0 | hover anticipation near targets |

Durations: 0.12 / 0.24 / 0.35 / 0.6 / 0.9 / 1.4 s. Eases: `power4.out` (impact), `expo.out` (reveal), `power2.inOut` (travel), `steps(3)` (animated-on-twos feel for the character only). The character animates **on twos** (12 fps steps); everything else is smooth. That contrast is the signature.

## 6. Sound (off by default, opt-in, all synthesized in code)
Web Audio, original: thwip (filtered noise burst with a pitch drop), swing (band-passed noise sweep), panel (short low thump), rift (bit-crushed blip), sense (soft sine ping), success (three-note rise), and a city bed (low-passed noise + distant tones) only when sound is on. Volume and mute persist across routes in `localStorage`.

## 7. Information architecture
| Route | Dimension | Composition |
|---|---|---|
| `/` | D-01 | Cold open → hero splash page → identity → issues → films → powers → about/experiments previews → contact → footer |
| `/work` | D-01 / D-02 | A spinner rack of comic issues; filter by dimension |
| `/work/rcmexcel` | D-01 | Film first: full-bleed player, storyboard panels, shot list |
| `/work/qyverix` | D-01 + D-02 | Brand film + ecosystem + BusinessOS launch film + the seven cuts |
| `/work/avirbhav` | D-02 | Schematic: OTP → registration lock → QR pass → volunteer scanner |
| `/work/living-lines` | D-04 | Editorial print spread |
| `/work/bandhan-ceramics` | D-04 | Poster series |
| `/about` | D-01 → D-03 | Origin told in panels: real story, real stack, CTO last |
| `/experiments` | D-03 | Live toys: web physics, halftone shader, SFX type, film-frame rift |
| `/contact` | D-02 | "Send a signal": working form with a mail-client handoff |
| `/404` | Δ RIFT | "Wrong universe." |

## 8. Asset inventory (original)
Vector (built in Figma / SVG by hand): emblem, character silhouettes (swing, crouch, perch, fall), webs ×3, city skyline ×3 depths, SFX bursts ×4, panel frames, issue cover template, nav glyphs, cursor states (idle, target, attached).
AI key art (Figma image generation, original prompts, no reference to existing characters): hero splash painting, city-at-dusk plate, two cover paintings. Each is cut into layers for parallax.
Code: halftone/ink shader, procedural webs, synthesized SFX.
Real work: the three films (original renders), product captures, storyboards, frames.

## 9. Tech
Astro 7 (real routes, static build) with `ClientRouter` view transitions. Nav, cursor, sound and Lenis are persisted across routes. GSAP + ScrollTrigger + SplitText + DrawSVG + MotionPath: scenes, transitions, scroll. Motion: nav, menu, buttons, toggles, form. Lenis: smooth scroll, synced to ScrollTrigger, off under reduced motion. Three.js: one halftone-shaded hero scene on desktop, static plate fallback. Every page registers a cleanup on `astro:before-swap` (kill triggers, timelines, listeners).
