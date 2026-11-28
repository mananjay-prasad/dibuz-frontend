/** Resolve local public assets correctly from the domain root and GitHub Pages subpaths. */
export function assetUrl(path) {
  if (typeof path !== 'string' || !path) return path;
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(path)) return path;

  const base = import.meta.env.BASE_URL || '/';
  const basePath = base.endsWith('/') ? base : `${base}/`;
  if (path.startsWith(basePath)) return path;

  return `${basePath}${path.replace(/^\/+/, '')}`;
}
