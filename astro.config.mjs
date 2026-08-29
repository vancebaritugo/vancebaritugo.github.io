// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// `site` and `base` are env-driven so the project stays portable. As a GitHub
// *user site* this deploys to the root URL, so `base` is '/' — but keeping the
// indirection means moving to a project repo or a custom domain is a one-line
// env change rather than a hunt for hardcoded paths.
const site = process.env.SITE_URL ?? 'https://vancebaritugo.github.io';
const base = process.env.SITE_BASE ?? '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  integrations: [react(), sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
  build: {
    inlineStylesheets: 'auto',
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'viewport',
  },
});
