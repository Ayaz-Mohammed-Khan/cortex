/**
 * Subject progress island: the "Your progress" strip on a subject page.
 *
 * Reads the subject's lesson routes (study order) from
 * `[data-subject-progress][data-routes]` and their names from
 * `[data-sp-names]`, then paints, from the local store:
 *   - a sentence: how many lessons are complete and how many are due;
 *   - a meter of completed lessons;
 *   - the next step: the most overdue review first (opened in review mode),
 *     else the first lesson not yet completed, else My learning.
 *
 * With no JavaScript, or for a first visit, the strip keeps its server text
 * and a "Start" link to the first lesson. Bound on `astro:page-load`; kept
 * live through store change events.
 */
import { isDone, onChange } from '@/lib/progress';
import { getReview, onReviewChange } from '@/lib/review';
import { reviewUrl } from '@/lib/review-session';

function names(): Record<string, string> {
  const el = document.querySelector<HTMLScriptElement>('[data-sp-names]');
  try {
    return el?.textContent ? (JSON.parse(el.textContent) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function paint(): void {
  const wrap = document.querySelector<HTMLElement>('[data-subject-progress]');
  if (!wrap) return;
  const routes = (wrap.dataset.routes ?? '').split('|').filter(Boolean);
  if (routes.length === 0) return;
  const label = names();
  const now = Date.now();
  const done = routes.filter((r) => isDone(r));
  const due = routes
    .map((r) => ({ r, item: getReview(r) }))
    .filter((x) => x.item && x.item.due <= now)
    .sort((a, b) => a.item!.due - b.item!.due)
    .map((x) => x.r);

  const text = wrap.querySelector<HTMLElement>('[data-sp-text]');
  if (text && (done.length > 0 || due.length > 0)) {
    const dueText = due.length ? `, ${due.length} due for review` : '';
    text.innerHTML = `<b>Your progress</b> is saved in this browser. ${done.length} of ${routes.length} lessons complete${dueText}.`;
  }
  const meter = wrap.querySelector<HTMLElement>('[data-sp-meter]');
  const fill = wrap.querySelector<HTMLElement>('[data-sp-fill]');
  if (meter && fill) {
    meter.hidden = done.length === 0;
    fill.style.setProperty('--p', `${Math.round((done.length / routes.length) * 100)}%`);
  }

  const next = wrap.querySelector<HTMLAnchorElement>('[data-sp-next]');
  const nextLabel = wrap.querySelector<HTMLElement>('[data-sp-next-label]');
  if (!next || !nextLabel) return;
  const firstDue = due[0];
  const firstTodo = routes.find((r) => !isDone(r));
  if (firstDue) {
    next.href = reviewUrl(firstDue);
    nextLabel.textContent = `Review: ${label[firstDue] ?? 'next lesson'}`;
  } else if (firstTodo) {
    next.href = firstTodo;
    nextLabel.textContent = `${done.length ? 'Continue' : 'Start'}: ${label[firstTodo] ?? 'next lesson'}`;
  } else {
    next.href = '/me';
    nextLabel.textContent = 'Every lesson complete. Open My learning';
  }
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
