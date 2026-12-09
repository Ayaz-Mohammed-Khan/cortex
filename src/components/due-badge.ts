/**
 * Header "due for review" badge island.
 *
 * Shows the number of lessons whose spaced-repetition review is due now, read
 * from the reader's own store (`src/lib/review.ts`), beside "My learning" in
 * the header. Hidden when nothing is due. It re-syncs after every page swap and
 * whenever the review schedule changes (same tab or another tab).
 */
import { dueCount, onReviewChange } from '@/lib/review';

function sync(): void {
  const n = dueCount();
  document.querySelectorAll<HTMLElement>('[data-due-badge]').forEach((badge) => {
    badge.textContent = String(n);
    badge.hidden = n === 0;
    badge.setAttribute('aria-label', `${n} ${n === 1 ? 'lesson' : 'lessons'} due for review`);
  });
}

let subscribed = false;
document.addEventListener('astro:page-load', () => {
  sync();
  if (!subscribed) {
    onReviewChange(sync);
    subscribed = true;
  }
});
sync();
