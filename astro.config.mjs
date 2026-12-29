// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// `site` and `base` are env-driven so the project stays portable. As a GitHub
// user site this deploys to the root URL; moving to a custom domain is a
// SITE_URL repository variable (see README).
const site = process.env.SITE_URL || 'https://vancebaritugo.github.io';
const base = process.env.SITE_BASE || '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  integrations: [
    sitemap({
      // Print layouts and link-preview cards are build inputs, not pages to land on.
      filter: (page) => !/\/(resume|og-card)(\/|$)/.test(new URL(page).pathname),
    }),
  ],
  build: {
    // Each page ships one small stylesheet; inlining it removes a
    // render-blocking request, which matters more than cross-page caching.
    inlineStylesheets: 'always',
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
});
