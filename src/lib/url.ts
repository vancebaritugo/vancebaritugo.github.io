/**
 * Join a root-relative path onto Astro's configured `base`.
 *
 * With a GitHub user site `base` is '/', so this is close to a no-op — but
 * routing every internal href and asset through it means switching to a project
 * repo or a subpath deploy never produces a page of broken links.
 */
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL;
  const normalizedBase = base.endsWith('/') ? base.slice(0, -1) : base;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}
