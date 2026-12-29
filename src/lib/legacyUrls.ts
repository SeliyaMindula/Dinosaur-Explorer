/**
 * The site used hash routing (#/dinosaurs/triceratops) before it moved to real
 * paths (/dinosaurs/triceratops/) for search engines. Old links, bookmarks and
 * shares keep working: a "#/..." URL is rewritten to its path form before the
 * app renders. In-page anchors such as "#main-content" are left alone.
 */
export function legacyHashToPath(hash: string, basePath: string): string | null {
  if (!hash.startsWith('#/')) return null;
  const route = hash.slice(1); // "/dinosaurs/x?y=1"
  return basePath.replace(/\/$/, '') + route;
}

export function migrateLegacyHashUrl(): void {
  if (typeof window === 'undefined') return;
  const next = legacyHashToPath(window.location.hash, process.env.PUBLIC_URL || '');
  if (next) window.history.replaceState(null, '', next);
}
