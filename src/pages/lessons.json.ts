/**
 * `/lessons.json`: every published lesson's route mapped to its display name
 * and track, as `{ "<route>": { "name": "...", "track": "..." } }`.
 *
 * Why it exists: reader pins (`@/lib/pins`) store only routes, so a renamed
 * lesson shows its current name and an unpublished one simply drops out. The
 * search palette fetches this file lazily, and only when the reader has pins,
 * to name its "Pinned" rows; inlining the same map into every page would add
 * it to every download for the few readers who pin. Built once per deploy and
 * served as a static file. Keys are normalized like store keys (lowercase, no
 * trailing slash).
 */
import type { APIRoute } from 'astro';
import { loadSite } from '@/lib/content';

export const prerender = true;

export const GET: APIRoute = async () => {
  const site = await loadSite();
  const lessons: Record<string, { name: string; track: string }> = {};
  for (const e of site.entries) {
    lessons[e.route.toLowerCase().replace(/(.)\/$/, '$1')] = {
      name: e.displayName,
      track: e.ancestors[1]?.displayName ?? '',
    };
  }
  return new Response(JSON.stringify(lessons), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
