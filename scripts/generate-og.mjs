/**
 * Render the Open Graph card to public/og.png (1200x630).
 *
 * Built from the resume data rather than hand-designed in an image editor, so
 * a name or headline change propagates to link previews on the next build.
 */
import { chromium } from 'playwright';
import { mkdir, readFile, access, copyFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outFile = resolve(root, 'public/og.png');

// Read the two display strings straight out of the data file. A regex keeps
// this script free of a TypeScript build step for two values.
async function readProfile() {
  const source = await readFile(resolve(root, 'src/data/resume.ts'), 'utf8');
  const pick = (key, fallback) => new RegExp(`${key}:\\s*'([^']+)'`).exec(source)?.[1] ?? fallback;
  return {
    name: pick('name', 'Vance Richiel Baritugo'),
    headline: pick('headline', 'Full-Stack Software Engineer'),
  };
}

async function launch() {
  try {
    return await chromium.launch();
  } catch (error) {
    const explicit = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';
    try {
      await access(explicit);
    } catch {
      throw error;
    }
    return chromium.launch({ executablePath: explicit });
  }
}

const template = ({ name, headline, serifBase64, sansBase64 }) => /* html */ `
<!doctype html>
<meta charset="utf-8" />
<style>
  @font-face {
    font-family: 'Fraunces Variable';
    font-weight: 100 900;
    src: url(data:font/woff2;base64,${serifBase64}) format('woff2');
  }
  @font-face {
    font-family: 'Archivo Variable';
    font-weight: 100 900;
    src: url(data:font/woff2;base64,${sansBase64}) format('woff2');
  }
  * { margin: 0; box-sizing: border-box; }
  body {
    width: 1200px; height: 630px;
    display: flex; flex-direction: column; justify-content: center;
    padding: 84px;
    font-family: 'Archivo Variable', system-ui, sans-serif;
    color: #f3ece0;
    background: #211a14;
  }
  .rule { width: 92px; height: 5px; border-radius: 2px; background: #c1502b; }
  h1 {
    font-family: 'Fraunces Variable', Georgia, serif;
    font-optical-sizing: auto;
    font-size: 80px; font-weight: 380; letter-spacing: -0.01em; line-height: 1.08;
    margin-top: 34px;
  }
  p  { font-size: 34px; font-weight: 450; color: #bdb0a0; margin-top: 22px; }
  .foot { position: absolute; bottom: 84px; left: 84px; right: 84px;
          display: flex; justify-content: space-between;
          font-size: 22px; color: #8c8072; font-family: ui-monospace, monospace; }
</style>
<div class="rule"></div>
<h1>${name}</h1>
<p>${headline}</p>
<div class="foot">
  <span>vancebaritugo.github.io</span>
  <span>github.com/vancebaritugo</span>
</div>
`;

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
  const profile = await readProfile();
  const serifBase64 = (await readFile(resolve(root, 'public/fonts/fraunces-var.woff2'))).toString(
    'base64',
  );
  const sansBase64 = (await readFile(resolve(root, 'public/fonts/archivo-var.woff2'))).toString(
    'base64',
  );

  const browser = await launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 1,
    });
    await page.setContent(template({ ...profile, serifBase64, sansBase64 }), {
      waitUntil: 'load',
    });
    await page.evaluate(() => document.fonts.ready);
    await mkdir(dirname(outFile), { recursive: true });
    await page.screenshot({ path: outFile });
    console.log(`✓ og.png written to ${outFile}`);
    await mirrorIntoDist(outFile);
  } finally {
    await browser.close();
  }
}

await main();
