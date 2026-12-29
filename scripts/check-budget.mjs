/**
 * Performance budget. Fails the build if any page ships more than its budget,
 * gzipped. "Flashy but fast" stays true only if someone checks.
 *
 * Counted per page: the HTML (which includes the inlined CSS), every JS module
 * it loads (following static imports), and every font file the CSS references.
 * Images aren't counted: the site has none above the fold.
 */
import { readFile, readdir } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const KB = 1024;
const BUDGET = {
  html: 32 * KB, // HTML + inlined CSS
  js: 12 * KB, // all JavaScript a page loads
  fonts: 80 * KB, // woff2 is already compressed; counted as-is
  total: 120 * KB,
};

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const gz = (buf) => gzipSync(buf, { level: 9 }).length;

async function htmlFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const fromSite = (url) => join(dist, decodeURIComponent(url.split(/[?#]/)[0]));

async function jsClosure(entry, seen = new Set()) {
  if (seen.has(entry)) return seen;
  seen.add(entry);
  const src = await readFile(entry, 'utf8');
  for (const m of src.matchAll(/(?:import|from)\s*["']([^"']+\.js)["']/g)) {
    await jsClosure(resolve(dirname(entry), m[1]), seen);
  }
  return seen;
}

const pages = (await htmlFiles(dist)).filter((p) => !/[\\/](resume|og-card)[\\/]/.test(p));
let failed = false;
const fmt = (n) => `${(n / KB).toFixed(1)} KB`;
console.log(
  'page'.padEnd(34),
  'html'.padStart(9),
  'js'.padStart(9),
  'fonts'.padStart(9),
  'total'.padStart(9),
);

for (const page of pages) {
  const html = await readFile(page, 'utf8');
  const htmlSize = gz(html);

  const js = new Set();
  for (const m of html.matchAll(/<script[^>]+src="([^"]+\.js)"/g))
    await jsClosure(fromSite(m[1]), js);
  let jsSize = 0;
  for (const f of js) jsSize += gz(await readFile(f));

  const fonts = new Set(
    [...html.matchAll(/url\(([^)]+\.woff2)\)/g)].map((m) => fromSite(m[1].replace(/["']/g, ''))),
  );
  let fontSize = 0;
  for (const f of fonts) fontSize += (await readFile(f)).length;

  const total = htmlSize + jsSize + fontSize;
  const over = [
    htmlSize > BUDGET.html && 'html',
    jsSize > BUDGET.js && 'js',
    fontSize > BUDGET.fonts && 'fonts',
    total > BUDGET.total && 'total',
  ].filter(Boolean);
  if (over.length) failed = true;
  const name =
    '/' +
    relative(dist, page)
      .replace(/index\.html$/, '')
      .replace(/\\/g, '/');
  console.log(
    name.padEnd(34),
    fmt(htmlSize).padStart(9),
    fmt(jsSize).padStart(9),
    fmt(fontSize).padStart(9),
    fmt(total).padStart(9),
    over.length ? `  ✗ over budget: ${over.join(', ')}` : '',
  );
}

console.log(
  `budget: html ${fmt(BUDGET.html)} · js ${fmt(BUDGET.js)} · fonts ${fmt(BUDGET.fonts)} · total ${fmt(BUDGET.total)}`,
);
if (failed) {
  console.error('✗ Performance budget exceeded.');
  process.exit(1);
}
console.log('✓ All pages within budget.');
