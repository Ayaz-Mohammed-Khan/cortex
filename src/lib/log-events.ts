/**
 * Learning log events: what the reader did and when, counted from the store.
 *
 * Pure functions (no DOM, no storage access) used by the `/log` island
 * (`@/components/log`), kept here so they can be tested on their own.
 *
 *   - `eventsOf` lists each completed lesson at its `completedAt` time
 *     ("Completed", or "Known" when marked with "I know this") and each
 *     lesson's latest review at its `lastReviewed` time ("Reviewed"). The
 *     store keeps one review time per lesson, not a history, so a lesson
 *     reviewed three times is one event, at its most recent review. "I know
 *     this" schedules a review stamped `lastReviewed: 0`; that is not a
 *     review, so it is skipped. Completions with no date (made before dates
 *     were stored) are returned last with `at: 0`.
 *   - `streakOf` counts consecutive local days with an event, ending today, or
 *     yesterday if today has none yet, so a streak is not shown as broken
 *     before the reader has had the chance to study today.
 *   - `dayKey` and `weekStart` use the reader's local calendar; weeks start
 *     on Monday.
 */
import type { StoreDoc } from './store';

export type LogKind = 'Completed' | 'Known' | 'Reviewed';
export interface LogEvent {
  route: string;
  /** Epoch ms, or 0 for a completion made before dates were stored. */
  at: number;
  kind: LogKind;
}

export const DAY_MS = 86_400_000;

/** The local calendar day of an instant, as `YYYY-MM-DD`. */
export function dayKey(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** The local midnight at the start of the Monday of `ms`'s week. */
export function weekStart(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

/** Every logged event for the published lessons, newest first (undated last). */
export function eventsOf(doc: StoreDoc, published: (route: string) => boolean): LogEvent[] {
  const known = new Set(doc.known ?? []);
  const out: LogEvent[] = [];
  for (const r of doc.progress) {
    if (!published(r)) continue;
    out.push({ route: r, at: doc.completedAt[r] ?? 0, kind: known.has(r) ? 'Known' : 'Completed' });
  }
  for (const [r, item] of Object.entries(doc.review)) {
    if (!published(r) || !(item.lastReviewed > 0)) continue;
    out.push({ route: r, at: item.lastReviewed, kind: 'Reviewed' });
  }
  return out.sort((a, b) => (b.at || -1) - (a.at || -1));
}

/** Consecutive days with an event, ending today (or yesterday if today has none). */
export function streakOf(days: Set<string>, now: number): number {
  let t = now;
  if (!days.has(dayKey(t))) t -= DAY_MS;
  let n = 0;
  while (days.has(dayKey(t))) {
    n += 1;
    t -= DAY_MS;
  }
  return n;
}
