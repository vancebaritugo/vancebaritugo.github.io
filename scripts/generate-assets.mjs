/**
 * Render the build's binary assets from the built site, with headless Chromium:
 *
 *   /resume     → public/resume.pdf      (US Letter)
 *   /resume/a4  → public/resume-a4.pdf   (A4)
 *   /og-card/*  → public/og.png, public/og/<case-study>.png   (1200×630)
 *
 * Everything comes from the same routes and data as the site, so the downloads
 * and link previews can't drift from it. Outputs land in public/ (committed, so
 * `astro dev` has them) and are mirrored into dist/ for the current build.
 *
 * The résumé is checked before printing: if any sheet's content overflows its
 * page, the build fails instead of shipping a clipped PDF.
 */
import { chromium } from 'playwright';
import { access, copyFile, mkdir, readdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDist } from './serve-dist.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const pub = resolve(root, 'public');

async function launch() {
  try {
    return await chromium.launch();
  } catch (error) {
    // The environment may pin a Playwright whose browser revision isn't installed.
    const explicit = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
    await access(explicit).catch(() => {
      throw error;
    });
    return chromium.launch({ executablePath: explicit });
  }
}

async function mirror(rel) {
  const to = resolve(dist, rel);
  await mkdir(dirname(to), { recursive: true });
  await copyFile(resolve(pub, rel), to);
}

async function resumes(page, origin) {
  const papers = [
    { route: '/resume', file: 'resume.pdf' },
    { route: '/resume/a4', file: 'resume-a4.pdf' },
  ];
  for (const { route, file } of papers) {
    const res = await page.goto(origin + route, { waitUntil: 'load' });
    if (!res?.ok()) throw new Error(`${route} returned ${res?.status()}`);
    await page.evaluate(() => document.fonts.ready);

    const overflow = await page.$$eval('.sheet', (sheets) =>
      sheets
        .map((s, i) => ({ page: i + 1, over: s.scrollHeight - s.clientHeight }))
        .filter((s) => s.over > 0),
    );
    if (overflow.length) {
      const list = overflow.map((o) => `page ${o.page} by ${o.over}px`).join(', ');
      throw new Error(`${route}: content overflows ${list}. Trim the résumé text.`);
    }

    await page.pdf({
      path: resolve(pub, file),
      preferCSSPageSize: true,
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      tagged: true,
    });
    await mirror(file);
    console.log(`✓ ${file}`);
  }
}

async function ogCards(page, origin) {
  const slugs = (await readdir(resolve(dist, 'og-card'), { withFileTypes: true }))
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  await page.setViewportSize({ width: 1200, height: 630 });
  for (const slug of slugs) {
    await page.goto(`${origin}/og-card/${slug}`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const file = slug === 'home' ? 'og.png' : `og/${slug}.png`;
    await mkdir(dirname(resolve(pub, file)), { recursive: true });
    await page.locator('.card').screenshot({ path: resolve(pub, file) });
    await mirror(file);
    console.log(`✓ ${file}`);
  }
  // The cards are build inputs, not pages.
  await rm(resolve(dist, 'og-card'), { recursive: true, force: true });
}

await access(dist).catch(() => {
  console.error('dist/ not found — run `astro build` first.');
  process.exit(1);
});

const server = await serveDist(dist);
const browser = await launch();
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await resumes(page, server.origin);
  await ogCards(page, server.origin);
} finally {
  await browser.close();
  await server.close();
}
