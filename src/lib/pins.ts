/**
 * Reader pins: lessons this reader keeps coming back to.
 *
 * A thin facade over the `pins` slice of the single versioned store in
 * `@/lib/store` (added by schema version 5), in the same style as
 * `./progress`. Pins are private bookmarks: they live only in this browser,
 * travel in the backup file with the rest of the reader's data, and are shown
 * at the top of the search palette ("Pinned") and on My learning. The site's
 * pages never change for them.
 *
 * Keyed by lesson ROUTE, normalized exactly as progress keys are, so the same
 * lesson pinned from two URLs (trailing slash, casing) is one pin. Newest
 * first, so the list reads as "most recently pinned on top".
 */

import { load, update, onStoreChange } from './store';

/** Normalize a route so trailing-slash / casing differences never split a key. */
function normalizeRoute(route: string): string {
  let r = route.trim();
  if (r.length > 1 && r.endsWith('/')) r = r.slice(0, -1);
  return r.toLowerCase();
}

/** Is this lesson route pinned? */
export function isPinned(route: string): boolean {
  return (load().pins ?? []).includes(normalizeRoute(route));
}

/** Pin or unpin a route; returns the new state (`true` = now pinned). */
export function togglePin(route: string): boolean {
  const key = normalizeRoute(route);
  const next = !isPinned(key);
  update((doc) => {
    const rest = (doc.pins ?? []).filter((r) => r !== key);
    return { ...doc, pins: next ? [key, ...rest] : rest };
  });
  return next;
}

/** Pinned routes, newest first (a copy; mutating it does nothing). */
export function pinnedRoutes(): string[] {
  return [...(load().pins ?? [])];
}

/** Subscribe to pin changes from any surface or tab; returns an unsubscribe. */
export function onPinsChange(listener: () => void): () => void {
  return onStoreChange(listener);
}
