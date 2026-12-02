# Earth-6754 · Harshith Gangaraju

Portfolio of Harshith Gangaraju: designer, director and developer, CTO of Qyverix. Live at [harshith.qyverix.in](https://harshith.qyverix.in).

The site is built as a comic universe, Earth-6754. Every issue is a project. Everything here is original: the art plates, the spider mark, the webs and the sound are all generated in code.

## Stack

- **Astro 7** with the client router for page transitions
- **GSAP** (ScrollTrigger, SplitText, DrawSVG) owns timelines, scroll scenes and transitions
- **Motion** owns component interaction (hover, menu, cursor, form states)
- **Lenis** smooths scrolling and is driven by GSAP's ticker
- **Three.js** runs one GLSL "print press" shader: halftone, misregistration, a comic wipe and a web-shaped tear
- **WebAudio** synthesises every sound effect. Sound is off by default.

## Routes

`/` · `/work` · `/work/[slug]` (7 issues) · `/about` · `/experiments` · `/contact` · `404`

## Develop

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in dist/
npm run preview
```

## Contact form

Set one of these at build time (see `.env.example`):

- `PUBLIC_FORM_ENDPOINT` makes the form POST JSON to a form service or your own API.
- `PUBLIC_CONTACT_EMAIL` makes the form open the visitor's mail app with the message ready to send.

With neither set, the form says so and copies the message for the visitor.

## Art

`tools/gen-plates.mjs` renders the background plates in `public/art/` from code: cities, webs and the Earth-6754 mark. Run it from a folder that has `playwright-core` installed.

## Not in this repository

- `public/films/qyverix.mp4`, the Qyverix brand film. Its score is waiting on a licence for public release. Add the file locally to show the film; the player falls back to its poster without it.
- Full-resolution film masters.
