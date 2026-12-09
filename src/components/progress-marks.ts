/**
 * Progress marks island: shows the reader's own state on static pages.
 *
 * Pages are pre-rendered and identical for everyone; the reader's progress
 * lives only in this browser (`@/lib/store`). This island paints it onto two
 * kinds of hook, wherever they appear (track cards, catalog rows, subject
 * tiles, the map side panel):
 *
 *   [data-route-status="<route>"]     a status chip. Text and `--c` colour
 *                                     become "Review due" (warn), "Completed"
 *                                     or "Known" (ok; "Known" when completed
 *                                     through "I know this"), or "Not started"
 *                                     (muted); the chip is unhidden and gets
 *                                     `data-state`.
 *   [data-routes-progress="r1|r2|.."] a group meter. Its `[data-rp-text]`
 *                                     child reads "2 of 5 done", a `.meter > i`
 *                                     child gets `--p`, and it is unhidden once
 *                                     at least one route is done.
 *
 * Bound once on `astro:page-load` (so it survives View Transitions) and kept
 * live through the store's change events, including other tabs.
 */
import { isDone, isKnown, onChange } from '@/lib/progress';
import { getReview, onReviewChange } from '@/lib/review';

export type RouteState = 'due' | 'done' | 'todo';

/** The reader's state for one lesson route. */
export function routeState(route: string, now = Date.now()): RouteState {
  const item = getReview(route);
  if (item && item.due <= now) return 'due';
  return isDone(route) ? 'done' : 'todo';
}

const LABEL: Record<RouteState, string> = { due: 'Review due', done: 'Completed', todo: 'Not started' };
const COLOUR: Record<RouteState, string> = { due: 'var(--c-warn)', done: 'var(--c-ok)', todo: 'var(--c-fg-4)' };

function paint(): void {
  const now = Date.now();
  document.querySelectorAll<HTMLElement>('[data-route-status]').forEach((el) => {
    const route = el.dataset.routeStatus ?? '';
    const st = routeState(route, now);
    // A lesson completed through "I know this" is done, worded as "Known".
    el.textContent = st === 'done' && isKnown(route) ? 'Known' : LABEL[st];
    el.dataset.state = st;
    el.style.setProperty('--c', COLOUR[st]);
    el.hidden = false;
  });
  document.querySelectorAll<HTMLElement>('[data-routes-progress]').forEach((el) => {
    const routes = (el.dataset.routesProgress ?? '').split('|').filter(Boolean);
    const done = routes.filter((r) => isDone(r)).length;
    const text = el.querySelector<HTMLElement>('[data-rp-text]');
    if (text) text.textContent = `${done} of ${routes.length} done`;
    const fill = el.querySelector<HTMLElement>('.meter > i');
    if (fill) fill.style.setProperty('--p', routes.length ? `${Math.round((done / routes.length) * 100)}%` : '0%');
    if (done > 0) el.hidden = false;
  });
}

let bound = false;
function init(): void {
  paint();
  if (bound) return;
  bound = true;
  onChange(paint);
  onReviewChange(paint);
}

document.addEventListener('astro:page-load', init);
