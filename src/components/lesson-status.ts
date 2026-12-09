/**
 * Lesson status island (the status bar and "Before you start" list in the
 * lesson header).
 *
 * Reads only the reader's own store: completion from `src/lib/progress.ts` and
 * the review schedule from `src/lib/review.ts`. It writes nothing.
 *
 *   [data-lesson-status data-route]   "Completed · next review in 6 days",
 *                                     "Review due now", or "Not completed yet"
 *   [data-dep="<route>"]              each prerequisite's tick and state
 *
 * Re-syncs on every page load and whenever the store changes (another tab, or
 * a quiz finishing on this page).
 */
import { isDone } from '@/lib/progress';
import { getReview, DAY_MS } from '@/lib/review';
import { onStoreChange } from '@/lib/store';

function relDays(ms: number): string {
  const d = Math.round(ms / DAY_MS);
  if (d <= 0) return 'today';
  if (d === 1) return 'tomorrow';
  return `in ${d} days`;
}

function sync(): void {
  document.querySelectorAll<HTMLElement>('[data-lesson-status]').forEach((el) => {
    const route = el.dataset.route ?? '';
    const box = el.querySelector<HTMLElement>('[data-lesson-status-box]');
    const text = el.querySelector<HTMLElement>('[data-lesson-status-text]');
    if (!text) return;
    const done = isDone(route);
    const item = getReview(route);
    const now = Date.now();
    let label = el.dataset.hasQuiz ? 'Not completed yet' : 'Not marked complete';
    let state = 'none';
    if (item && item.due <= now) {
      label = done ? 'Completed · review due now' : 'Review due now';
      state = 'due';
    } else if (done) {
      label = item ? `Completed · next review ${relDays(item.due - now)}` : 'Completed';
      state = 'done';
    }
    text.textContent = label;
    el.dataset.state = state;
    box?.classList.toggle('on', state === 'done');
    box?.classList.toggle('due', state === 'due');
  });

  document.querySelectorAll<HTMLElement>('[data-dep]').forEach((li) => {
    const route = li.dataset.dep ?? '';
    const done = isDone(route);
    li.querySelector('[data-dep-box]')?.classList.toggle('on', done);
    const st = li.querySelector<HTMLElement>('[data-dep-status]');
    if (st) st.textContent = done ? 'Completed' : 'Not completed';
    li.dataset.state = done ? 'done' : 'todo';
  });
}

let subscribed = false;
document.addEventListener('astro:page-load', () => {
  sync();
  if (!subscribed) {
    onStoreChange(sync);
    subscribed = true;
  }
});
sync();
