/**
 * Lesson status island (the status bar and "Before you start" list in the
 * lesson header).
 *
 * Reads the reader's own store: completion from `src/lib/progress.ts` and the
 * review schedule from `src/lib/review.ts`. Its only write is the furthest
 * section reached (`sectionsRead`).
 *
 *   [data-lesson-status data-route]   "Completed · next review in 6 days",
 *                                     "Marked as known · first review
 *                                     tomorrow" (then "next review" once a
 *                                     quiz has been tried), "Quiz due today",
 *                                     or "Not completed yet"
 *   [data-read-dots] / [data-read-count]
 *                                     reading position, as in the design: one
 *                                     dot per main section, lit as the reader
 *                                     scrolls past it, and "3 of 10 sections
 *                                     read". The furthest point reached on any
 *                                     visit is kept, so it resumes there.
 *   [data-dep="<route>"]              each prerequisite's tick and "Covered"
 *
 * Re-syncs on every page load and whenever the store changes (another tab, or
 * a quiz finishing on this page).
 */
import { isDone, isKnown } from '@/lib/progress';
import { getReview, DAY_MS } from '@/lib/review';
import { load, onStoreChange, update } from '@/lib/store';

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
      label = done ? 'Completed · quiz due today' : 'Quiz due today';
      state = 'due';
    } else if (done && isKnown(route)) {
      // Completed through "I know this". Until a quiz is taken, the review
      // markKnown scheduled is the lesson's first (never reviewed, so
      // `lastReviewed` is 0); a failed attempt since then keeps the lesson
      // known and reschedules it, so the wording turns to "next review".
      const which = item?.lastReviewed === 0 ? 'first' : 'next';
      label = item ? `Marked as known · ${which} review ${relDays(item.due - now)}` : 'Marked as known';
      state = 'done';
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
    if (st) st.textContent = done ? 'Covered' : 'Not covered yet';
    li.dataset.state = done ? 'done' : 'todo';
  });
}

/**
 * Main sections (h2) read: the furthest the reader has got on any visit. Live,
 * a section counts once its top is above 40% of the viewport; the store keeps
 * the maximum per route (`sectionsRead`), written only when it grows, so the
 * dots resume where the reader left off.
 */
function paintReading(): void {
  const dots = document.querySelector<HTMLElement>('[data-read-dots]');
  if (!dots) return;
  const route = document.querySelector<HTMLElement>('[data-lesson-status]')?.dataset.route ?? '';
  const key = route.toLowerCase().replace(/(.)\/$/, '$1');
  const heads = [...document.querySelectorAll<HTMLElement>('.note-body h2')];
  const line = window.innerHeight * 0.4;
  const live = heads.filter((h) => h.getBoundingClientRect().top < line).length;
  const stored = Math.min(heads.length, load().sectionsRead?.[key] ?? 0);
  if (key && live > stored) {
    update((doc) => ({ ...doc, sectionsRead: { ...(doc.sectionsRead ?? {}), [key]: live } }));
  }
  const read = Math.max(live, stored);
  dots.querySelectorAll('i').forEach((d, k) => d.classList.toggle('on', k < read));
  const count = document.querySelector<HTMLElement>('[data-read-count]');
  if (count) {
    count.textContent = `${read} of ${heads.length} sections read`;
    count.hidden = heads.length === 0;
  }
}

let raf = 0;
function onScroll(): void {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    paintReading();
  });
}

let subscribed = false;
document.addEventListener('astro:page-load', () => {
  sync();
  paintReading();
  if (!subscribed) {
    onStoreChange(sync);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    subscribed = true;
  }
});
sync();
