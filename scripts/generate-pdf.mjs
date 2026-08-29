/**
 * Render /resume from the built site to public/resume.pdf.
 *
 * The PDF and the web page come from the same route and the same data file, so
 * the download can never fall out of date with the site. Run after `astro
 * build`; the output lands in public/ and is picked up by the next build.
 */
import { chromium } from 'playwright';
import { mkdir, access, copyFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDist } from './serve-dist.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = resolve(root, 'dist');
const outFile = resolve(root, 'public/resume.pdf');

async function launch() {
  try {
    return await chromium.launch();
  } catch (error) {
    // The environment may pin a Playwright version whose expected browser
    // revision is not the one installed; fall back to the known path.
    const explicit = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
    try {
      await access(explicit);
    } catch {
      throw error;
    }
    return chromium.launch({ executablePath: explicit });
  }
}

/**
 * Generated assets live in public/ (so they are committed and available to
 * `astro dev`) but must also land in dist/ for the current build. Copying
 * avoids a second full `astro build` purely to pick the file up.
 */
async function mirrorIntoDist(file) {
  const distFile = resolve(root, 'dist', file.slice(resolve(root, 'public').length + 1));
  try {
    await access(resolve(root, 'dist'));
  } catch {
    return;
  }
  await mkdir(dirname(distFile), { recursive: true });
  await copyFile(file, distFile);
  console.log(`  ↳ mirrored to ${distFile}`);
}

async function main() {
  try {
    await access(distDir);
  } catch {
    console.error('dist/ not found — run `pnpm build` first.');
    process.exit(1);
  }

  const server = await serveDist(distDir);
  const browser = await launch();

  try {
    const context = await browser.newContext({ colorScheme: 'light' });
    // The resume route has its own light print styling; pin the stored theme so
    // the page never renders against dark tokens.
    await context.addInitScript(() => {
      try {
        localStorage.setItem('theme', 'light');
      } catch {
        /* storage unavailable in this context — the print CSS still wins */
      }
    });

    const page = await context.newPage();
    const response = await page.goto(`${server.origin}/resume`, { waitUntil: 'load' });
    if (!response?.ok()) {
      throw new Error(`/resume returned ${response?.status() ?? 'no response'}`);
    }

    // Webfonts must be resolved before layout is measured for pagination.
    await page.evaluate(() => document.fonts.ready);

    await mkdir(dirname(outFile), { recursive: true });
    await page.pdf({
      path: outFile,
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: '14mm', right: '15mm', bottom: '14mm', left: '15mm' },
      tagged: true,
    });

    console.log(`✓ resume.pdf written to ${outFile}`);
    await mirrorIntoDist(outFile);
  } finally {
    await browser.close();
    await server.close();
  }
}

await main();
