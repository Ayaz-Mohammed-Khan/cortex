/**
 * Publishing history: when each lesson was written, from its `created`
 * frontmatter date.
 *
 * Used by the home page ("Built in public"). It is the AUTHOR's history and
 * is the same for every visitor; the reader's own activity is `/log`, built
 * in the browser from the local store (`@/components/log`). Lessons without a
 * `created` date are left out rather than guessed, so the log only states
 * what the notes themselves record. Months are counted in UTC so a date
 * written as `2026-09-01` never slips into August on a build machine in a
 * western time zone.
 */
import type { LoadedSite } from '@/lib/content';

export interface LogEntry {
  route: string;
  name: string;
  track: string;
  minutes: number;
  created: Date;
}
export interface LogMonth {
  /** `YYYY-MM`. */
  key: string;
  /** "September 2026". */
  label: string;
  /** "Sep". */
  short: string;
  entries: LogEntry[];
}

const WPM = 230;
const words = (body: string) =>
  body
    .replace(/^---[\s\S]*?---/, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;

/** Whole minutes to read a lesson body at the site's reading pace (at least 1). */
export function readMinutes(body: string): number {
  return Math.max(1, Math.round(words(body) / WPM));
}

/** Every dated lesson, newest first. */
export function logEntries(site: LoadedSite): LogEntry[] {
  const out: LogEntry[] = [];
  for (const d of site.byRoute.values()) {
    if (d.kind !== 'note') continue;
    const created = d.entry.data.created;
    if (!(created instanceof Date) || Number.isNaN(created.getTime())) continue;
    out.push({
      route: d.route,
      name: d.content.displayName,
      track: d.content.ancestors[1]?.displayName ?? '',
      minutes: readMinutes(d.content.body),
      created,
    });
  }
  return out.sort((a, b) => b.created.getTime() - a.created.getTime() || a.name.localeCompare(b.name));
}

/** The entries grouped by month, newest month first. */
export function logMonths(entries: LogEntry[]): LogMonth[] {
  const byKey = new Map<string, LogEntry[]>();
  for (const e of entries) {
    const key = e.created.toISOString().slice(0, 7);
    byKey.set(key, [...(byKey.get(key) ?? []), e]);
  }
  return [...byKey.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([key, list]) => {
      const d = new Date(`${key}-15T00:00:00Z`);
      return {
        key,
        label: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
        short: d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }),
        entries: list,
      };
    });
}

/** "23 Sep" (UTC, matching the month grouping). */
export function shortDate(d: Date): string {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}
