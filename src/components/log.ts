/**
 * Learning log island (`/log`).
 *
 * Paints the static page from this browser's store, so every number and row is
 * something this reader did, and a reset empties it:
 *
 *   - events: each completed lesson at its `completedAt` time ("Completed", or
 *     "Known" when it was marked with "I know this"), and each lesson's latest
 *     review at its `lastReviewed` time ("Reviewed"). The store keeps one
 *     review time per lesson, not a history, so a lesson reviewed three times
 *     appears once, at its most recent review. "I know this" schedules a
 *     review stamped `lastReviewed: 0`; that is not a review and is skipped;
 *   - completions with no date (made before dates were stored) are listed at
 *     the end under "Earlier" and are not counted in the dated numbers;
 *   - stats: lessons completed, lessons reviewed, active days (days with at
 *     least one dated event), and the day streak (consecutive days with an
 *     event, ending today, or yesterday if today has none yet);
 *   - chart: dated events per week for the last 8 weeks (weeks start Monday).
 *
 * Days are the reader's local days. Routes that are no longer published are
 * skipped so a renamed lesson never shows as a dead row. Bound once, painted
 * on `astro:page-load` and on every store change (this tab or another).
 * The event, streak, and week logic is in `@/lib/log-events` (tested alone).
 */
import { load, onStoreChange } from '@/lib/store';
import { DAY_MS, dayKey, eventsOf, streakOf, weekStart, type LogEvent } from '@/lib/log-events';

type Lessons = Record<string, { name: string; track: string; minutes: number }>;

const WEEKS = 8;
let lessons: Lessons = {};

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel);
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
function readLessons(): Lessons {
  const el = $<HTMLScriptElement>('[data-log-lessons]');
  try {
    return el?.textContent ? (JSON.parse(el.textContent) as Lessons) : {};
  } catch {
    return {};
  }
}

const monthLabel = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
const shortDate = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

function row(e: LogEvent): string {
  const l = lessons[e.route]!;
  const d = e.at ? shortDate(e.at) : '';
  return `<li><a href="${esc(e.route)}"><span class="d">${d}</span><span class="ti">${esc(l.name)}</span><span class="mn">${e.kind}</span><span class="su"><span class="sw" style="--c:var(--s-ds)"></span>${esc(l.track)} · ${l.minutes} min</span></a></li>`;
}

function paint(): void {
  if (!$('[data-log-stats]')) return;
  const now = Date.now();
  const events = eventsOf(load(), (r) => r in lessons);
  const dated = events.filter((e) => e.at > 0);

  const days = new Set(dated.map((e) => dayKey(e.at)));
  const stat = (k: string, v: number) => {
    const el = $(`[data-log-stat="${k}"]`);
    if (el) el.textContent = String(v);
  };
  stat('completed', events.filter((e) => e.kind !== 'Reviewed').length);
  stat('reviewed', events.filter((e) => e.kind === 'Reviewed').length);
  stat('days', days.size);
  stat('streak', streakOf(days, now));

  // Activity per week, the current week last.
  const chart = $('[data-log-chart]');
  if (chart) {
    const thisWeek = weekStart(now);
    const counts = Array.from({ length: WEEKS }, () => 0);
    for (const e of dated) {
      const w = Math.round((thisWeek - weekStart(e.at)) / (7 * DAY_MS));
      if (w >= 0 && w < WEEKS) counts[WEEKS - 1 - w]! += 1;
    }
    const max = Math.max(1, ...counts);
    chart.innerHTML = counts
      .map((n, i) => {
        const start = new Date(thisWeek);
        start.setDate(start.getDate() - (WEEKS - 1 - i) * 7);
        const short = start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
        return `<li style="--i:${i}"><em>${n || ''}</em><i style="height:${(n / max) * 100}%"></i><span aria-hidden="true">${short}</span><span class="sr-only-c">Week of ${short}: ${plural(n, 'event')}</span></li>`;
      })
      .join('');
  }

  // Months, newest first; the undated completions last.
  const groups = new Map<string, { label: string; rows: LogEvent[] }>();
  for (const e of events) {
    const key = e.at ? dayKey(e.at).slice(0, 7) : 'earlier';
    const g = groups.get(key) ?? { label: e.at ? monthLabel(e.at) : 'Earlier, no date', rows: [] };
    g.rows.push(e);
    groups.set(key, g);
  }
  const months = $('[data-log-months]');
  if (months) {
    months.innerHTML = [...groups.entries()]
      .map(
        ([key, g]) =>
          `<section class="log-month" aria-labelledby="log-${key}"><h2 id="log-${key}" class="label"><b>${esc(g.label)}</b> · ${plural(g.rows.length, 'entry', 'entries')}</h2><ul class="tl">${g.rows.map(row).join('')}</ul></section>`,
      )
      .join('');
  }
  const empty = $('[data-log-empty]');
  if (empty) empty.hidden = events.length > 0;
}

let bound = false;
function init(): void {
  if (!$('[data-log-stats]')) return;
  lessons = readLessons();
  paint();
  if (bound) return;
  bound = true;
  onStoreChange(paint);
}

document.addEventListener('astro:page-load', init);
