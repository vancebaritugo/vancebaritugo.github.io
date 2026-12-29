# vancebaritugo.github.io

Portfolio of Vance Baritugo: a home page, four case studies and a two-page
résumé, built with [Astro](https://astro.build) as a fully static site.

The look is called _Kinetic_. It is loud: a letter-by-letter name, a pointer
spotlight, scroll-driven reveals, animated diagrams. It is also fast. Every
animation is CSS. The only JavaScript is about 4 KB for the ⌘K palette,
the preference toggles and the pointer glow.

## Editing content

All the words live in `src/data`. Pages only lay them out.

| File                       | What it holds                                                           |
| -------------------------- | ----------------------------------------------------------------------- |
| `src/data/profile.ts`      | Name, headline, links, the hero pitch, stats, stack, after-hours builds |
| `src/data/experience.ts`   | Every job, with the full bullets, the `key` bullets and résumé bullets  |
| `src/data/case-studies.ts` | The four case studies, including their diagrams as data                 |

Some notes on these files:

- **`key` in experience.ts** lists the bullet indexes shown in the timeline and in
  recruiter mode. Everything else appears under _Full history_.
- **Diagrams** are boxes and arrows on a 1000×480 grid. The helpers are in
  `src/lib/diagram.ts`. Keep them generic: no hostnames, server or database
  names, customer brands or ports.
- **`tradeoffsDraft: true`** and a timeline's **`draft: true`** mark text that
  still needs a personal pass. They show a _Draft_ tag in `pnpm dev` only and
  never in the built site.

## Commands

| Command              | What it does                                                    |
| -------------------- | --------------------------------------------------------------- |
| `pnpm dev`           | Local dev server at http://localhost:4321                       |
| `pnpm build`         | Build, then render the PDFs and OG cards, then check the budget |
| `pnpm preview`       | Serve `dist/`                                                   |
| `pnpm typecheck`     | `astro check`                                                   |
| `pnpm format`        | Prettier (with the Astro plugin)                                |
| `pnpm budget`        | Re-run the performance budget against an existing `dist/`       |
| `pnpm github`        | Fetch GitHub activity into `.cache/github.json` (needs a token) |
| `pnpm github:sample` | Write made-up activity, marked as sample, for local work        |

`pnpm build` needs Chromium. Locally, `pnpm exec playwright install chromium`
once.

## How it is put together

- **No framework runtime.** There's no React, Tailwind or animation library.
  Components are `.astro` files with scoped CSS. The design tokens are
  in `src/styles/global.css`.
- **Interactivity without JavaScript.** These are all radio or checkbox inputs
  styled with `:has()`:
  - the work tabs
  - the timeline stops
  - _Timeline / Full history_
  - _Show all highlights_
  - the diagram's _Current / Target_ toggle

  Browsers without `:has()` just show everything.

- **Motion is CSS only:**
  - Scroll-driven animations (`animation-timeline: view()`)
  - `@property` counters
  - `offset-path` packets moving along the diagram wires
  - Cross-page View Transitions

  Content always starts visible and only animates _from_ a hidden state, so
  nothing gets stuck at `opacity: 0`.

- **Preferences** are classes on `<html>`, set before first paint:
  - `calm`: motion off. Set by the Motion toggle or `prefers-reduced-motion`.
  - `recruiter`: key results only, motion off.

  Both are stored in `localStorage`. `?view=recruiter` and `?view=full` set
  recruiter mode from a link.

- **⌘K / Ctrl+K** opens the command palette. Type `>` to switch it into a small
  terminal (`help`, `ls`, `cat`, `open`, …). The interpreter is a pure
  function in `src/lib/terminal.ts`.
- **Résumé.** `/resume` (US Letter) and `/resume/a4` are fixed-size print
  pages, rendered to `public/resume.pdf` and `public/resume-a4.pdf` by
  `scripts/generate-assets.mjs`. If either sheet overflows its page, the
  build fails. The same script screenshots `/og-card/*` into `public/og*.png`,
  then removes those pages from the output.
- **Performance budget.** `scripts/check-budget.mjs` fails the build if any
  page goes over these limits (all gzipped):

  | What                       | Limit  |
  | -------------------------- | ------ |
  | HTML, including inline CSS | 32 KB  |
  | JavaScript                 | 12 KB  |
  | Fonts                      | 80 KB  |
  | Total                      | 120 KB |

  Pages currently come in at about 88–95 KB.

- **GitHub activity.** `scripts/fetch-github.mjs` runs first in `pnpm build`
  and writes `.cache/github.json` (not committed). The home page's Activity
  section and the terminal's `gh stats` read it at build time, so visitors'
  browsers never call GitHub.
  - It needs `GITHUB_TOKEN` or `GH_TOKEN`. Without one, or if GitHub errors,
    it keeps the last cached data; with none at all, the section is left out.
    It never fails the build. Locally: `GH_TOKEN=$(gh auth token) pnpm github`,
    or `pnpm github:sample`.
  - Private work appears only as counts in the calendar, and only if
    **Private contributions** is on in your GitHub profile settings.
    Languages and recent pushes come from public, non-fork repositories.
  - `GITHUB_HIDDEN_REPOS` (comma-separated, default `config-tool`) leaves
    public repositories out of languages and recent pushes.
- **Achievements.** An optional game layer in `src/data/achievements.ts` and
  `src/scripts/achievements.ts`. Hidden in recruiter mode.

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which does these steps
in order:

1. typecheck
2. format check
3. fetch GitHub activity, build, render the PDFs and OG cards, check the budget
4. publish to GitHub Pages

It also runs daily on a schedule, so the GitHub activity stays current.

The generated PDFs and images are committed too, so `pnpm dev` has them.

One-time setup: **Settings → Pages → Source: GitHub Actions**.

These are optional repository variables, under **Settings → Secrets and
variables → Actions → Variables**:

| Variable      | Effect                                                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SITE_URL`    | A custom domain, e.g. `https://example.com`. Also add `public/CNAME` containing the bare domain, and point a DNS `CNAME` at `vancebaritugo.github.io`. |
| `GOATCOUNTER` | A [GoatCounter](https://www.goatcounter.com) site code. This turns on cookie-less analytics. Leave it unset for no analytics.                          |

The activity section uses the workflow's built-in `GITHUB_TOKEN`. If that
can't read your contribution calendar, add a repository secret named
`GH_STATS_TOKEN`: a fine-grained personal access token with no repository
access, which is enough to read public profile data.
