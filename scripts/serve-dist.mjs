import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

/**
 * Minimal static server for the built output.
 *
 * `astro preview` would work too, but driving a child process and parsing its
 * stdout for a ready signal is more failure modes than this needs — asset
 * generation only has to serve files off disk on a known port.
 */
export async function serveDist(root, port = 0) {
  const server = createServer(async (req, res) => {
    try {
      // Reject traversal before it reaches the filesystem.
      const url = new URL(req.url ?? '/', 'http://localhost');
      const rel = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
      let filePath = join(root, rel);

      let info = await stat(filePath).catch(() => null);
      if (info?.isDirectory()) {
        filePath = join(filePath, 'index.html');
        info = await stat(filePath).catch(() => null);
      }
      if (!info) {
        // Astro emits `resume/index.html` for `/resume`; try that shape too.
        const alt = join(root, rel, 'index.html');
        info = await stat(alt).catch(() => null);
        if (info) filePath = alt;
      }
      if (!info) {
        res.writeHead(404, { 'content-type': 'text/plain' });
        res.end('Not found');
        return;
      }

      const body = await readFile(filePath);
      res.writeHead(200, {
        'content-type': TYPES[extname(filePath)] ?? 'application/octet-stream',
        'content-length': body.length,
      });
      res.end(body);
    } catch (error) {
      res.writeHead(500, { 'content-type': 'text/plain' });
      res.end(String(error));
    }
  });

  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  const address = server.address();
  return {
    origin: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
