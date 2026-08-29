# vancebaritugo.github.io

Personal portfolio and resume site. Static, published to GitHub Pages at
**https://vancebaritugo.github.io**.

## Editing content

All resume content lives in one file: **`src/data/resume.ts`**.

The homepage, the `/resume` print route, the generated PDF and the page's
JSON-LD structured data all read from it, so they cannot drift apart. Editing
that file is normally the only thing you need to do.

Anything marked `TODO:` is a placeholder waiting for real content.

## Commands

| Command          | What it does                                                |
| ---------------- | ----------------------------------------------------------- |
| `pnpm install`   | Install dependencies (Node 22+, pnpm)                       |
| `pnpm dev`       | Dev server on http://localhost:4321                         |
| `pnpm build`     | Build to `dist/`, then regenerate `resume.pdf` and `og.png` |
| `pnpm preview`   | Serve the built output                                      |
| `pnpm typecheck` | `astro check`                                               |
| `pnpm format`    | Prettier write                                              |

`pnpm build` needs a Chromium for the PDF and OG card. Locally that is whatever
`playwright install chromium` gives you; CI installs it explicitly.

## How it is put together

- **Astro 7** — static output, zero JavaScript by default. Every section is a
  plain `.astro` component, so the whole page reads and prints with JS disabled.
- **Tailwind CSS 4** — theme tokens are defined once in `src/styles/global.css`
  under `@theme inline`. Colours are semantic (`--color-text-muted`, not a
  palette step), which is what lets a single class respond to a theme swap.
- **Interactivity is opt-in.** The only React island is the ⌘K command palette,
  hydrated with `client:idle`. The theme toggle, scroll reveals, pointer
  effects and smooth scrolling are small vanilla modules in `src/scripts/`.

### Deliberate decisions worth keeping

- **The theme is applied by a blocking inline script** in `src/layouts/Base.astro`,
  before first paint. Making it async or deferred reintroduces a flash of the
  wrong theme.
- **`client:idle` carries an explicit timeout.** The hero's WebGL loop runs a
  permanent `requestAnimationFrame`, which can starve `requestIdleCallback`
  indefinitely — without the timeout the palette may never hydrate, and on
  mobile the palette _is_ the navigation.
- **The hero canvas starts on idle**, after the interactive layer. Decorative
  animation must not delay the palette becoming usable.
- **Everything degrades.** No WebGL, no JavaScript, or `prefers-reduced-motion`
  each leave a complete, readable page — the CSS gradient stands in for the
  canvas, and reveals never leave content stuck at `opacity: 0`.
- **Print headings drop their letter-spacing.** Tracked-out uppercase makes
  Chromium emit one glyph run per letter, so a heading extracts from the PDF as
  `E X P E R I E N C E`, which résumé parsers cannot read.

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`: typecheck → format check
→ build → generate PDF and OG image → publish to Pages.

One-time setup in repo **Settings → Pages → Source: GitHub Actions**.

For a custom domain later: add `public/CNAME` containing the domain, point a
DNS `CNAME` at `vancebaritugo.github.io`, and set `SITE_URL` in the workflow.
