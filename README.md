# Earth-6754 · Harshith Gangaraju

Portfolio of Harshith Gangaraju: designer, director and developer, CTO of Qyverix. Live at [harshith.qyverix.in](https://harshith.qyverix.in).

The site is built as a comic universe, Earth-6754. Every project is an issue: films, products, platforms and art direction, each with its own cover and case study.

## Stack

- **Astro 7** with the client router for page transitions
- **GSAP** (ScrollTrigger, SplitText, DrawSVG) owns timelines, scroll scenes and transitions
- **Motion** owns component interaction (hover, menu, cursor, form states)
- **Lenis** smooths scrolling and is driven by GSAP's ticker
- **Three.js** runs one GLSL "print press" shader: halftone, misregistration, a comic wipe and a web-shaped tear
- **WebAudio** synthesises every sound effect. Sound is off by default.

## Routes

`/` · `/work` · `/work/[slug]` (8 issues) · `/about` · `/experiments` · `/contact` · `404`

The eight issues: RCMExcel, Qyverix, Avirbhav 2K26, Living Lines, Bandhan Ceramics, CyberOS, IdeaSpace and ZeroSlop. Their content lives in `src/data/projects.ts` (covers, roles, stacks) and `src/data/cases.ts` (case-study blocks).

## Develop

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in dist/
npm start        # serves dist/ on $PORT (default 3000); builds first if dist/ is missing
```

`server.mjs` is a dependency-free static server: `/health` for container checks, byte ranges for the films, security headers, and GET/HEAD only outside `/mcp`. A `Dockerfile` is included for stacks that build from it.

## MCP server

`https://harshith.qyverix.in/mcp` lets an AI assistant read the portfolio: who Harshith is, every work with its story and pictures, tastes and contact links. It is public, read-only and stores nothing.

```sh
claude mcp add --transport http harshith https://harshith.qyverix.in/mcp
```

- `mcp/catalog.ts` builds the content from `src/data/`, so editing the site's data updates the server too. Draft cases without a page, unconfirmed credits and the panel's address stay out.
- `mcp/server.ts` holds the tools (`get_profile`, `list_work`, `search`, `fetch`, `show_work`, `get_tastes`, `get_contact`), two prompts and the resources.
- `npm run build` bundles both into `dist-mcp/mcp.mjs`; `server.mjs` mounts it, and the site still runs if it is missing.
- `npm run test:mcp` checks it against a built site.

## Art

`src/data/art.ts` picks the art set at build time:

- **`PUBLIC_ART=verse`** (set in `.env`) uses the reference images in `public/verse/img/`.
- **Without it**, the build uses the original plates in `public/art/`, rendered from code by `tools/gen-plates.mjs` (cities, webs and the Earth-6754 mark). Run that script from a folder that has `playwright-core` installed.

The images in `public/verse/` are third-party artwork kept for personal reference. They are not covered by this repository's code and are not licensed for redistribution.

## Contact form

Set one of these at build time (see `.env.example`):

- `PUBLIC_FORM_ENDPOINT` makes the form POST JSON to a form service or your own API.
- `PUBLIC_CONTACT_EMAIL` makes the form open the visitor's mail app with the message ready to send.

With neither set, the form says so and copies the message for the visitor.

## Films

`public/films/` holds web cuts of the RCMExcel, Qyverix and BusinessOS films. The BusinessOS film is a 1440p web cut; its 4K master and other full-resolution masters stay out of the repository.
