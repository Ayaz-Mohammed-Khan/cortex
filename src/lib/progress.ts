/**
 * Progress store — which notes the reader has marked complete.
 *
 * As of v2 this is a THIN FACADE over the single versioned store in
 * `@/lib/store`: the `progress` slice of that document is the source of truth.
 * The public API here is unchanged, so every surface that already imports it —
 * the roadmap graph, the topic modal, the note "Mark as complete" button, the
 * sidebar ticks, and the progress meter — keeps working untouched.
 *
 * Completion is keyed by a note's ROUTE (e.g. `/notes/oop-advanced-python/
 * classes-objects`), the same string the roadmap resolves a node to and the
 * note page is served at, so a topic marked in one place lights up everywhere.
 *
 * Everything is SSR-safe and change-notifying by virtue of the underlying
 * store; state never leaves the browser.
 */

import { load, update, onStoreChange, type ReviewItem } from './store';
import { newItem, schedule } from './review';

/** Normalize a route so trailing-slash / casing differences never split a key. */
function normalizeRoute(route: string): string {
  let r = route.trim();
  if (r.length > 1 && r.endsWith('/')) r = r.slice(0, -1);
  return r.toLowerCase();
}

/** The current completion set (a fresh Set each call; safe to mutate locally). */
function readSet(): Set<string> {
  return new Set(load().progress);
}

/** Is this note route marked complete? */
export function isDone(route: string): boolean {
  return readSet().has(normalizeRoute(route));
}

/**
 * Mark a route complete (idempotent). A route the reader had only marked as
 * known stays complete but loses the "known" flag: passing the quiz is proof,
 * so the lesson now reads "Completed" with its review schedule.
 */
export function markDone(route: string): void {
  const key = normalizeRoute(route);
  update((doc) => {
    const known = doc.known ?? [];
    if (doc.progress.includes(key)) {
      return known.includes(key) ? { ...doc, known: known.filter((r) => r !== key) } : doc;
    }
    // Stamp the first-completion time once. The early return above guarantees
    // this branch runs only when the route is new, so an existing timestamp is
    // never overwritten — the anchor for weekly recall cycles stays stable.
    return {
      ...doc,
      progress: [...doc.progress, key],
      completedAt: { ...doc.completedAt, [key]: Date.now() },
    };
  });
}

/** Clear a route's completion, and its "known" flag with it (idempotent). */
export function markUndone(route: string): void {
  const key = normalizeRoute(route);
  update((doc) => ({
    ...doc,
    progress: doc.progress.filter((r) => r !== key),
    known: (doc.known ?? []).filter((r) => r !== key),
  }));
}

/** Flip a route's completion; returns the new state (`true` = now done). */
export function toggleDone(route: string): boolean {
  const key = normalizeRoute(route);
  const next = !readSet().has(key);
  update((doc) => {
    const has = doc.progress.includes(key);
    if (next && !has) return { ...doc, progress: [...doc.progress, key] };
    if (!next && has) {
      return {
        ...doc,
        progress: doc.progress.filter((r) => r !== key),
        known: (doc.known ?? []).filter((r) => r !== key),
      };
    }
    return doc;
  });
  return next;
}

/*
 * "Mark as known": the reader already knows a lesson and skips it. The route
 * joins `progress` like any completion (so maps, meters, and the next-lesson
 * pick treat it as done) and is also listed in `known`, which changes the
 * wording ("Marked as known") and makes the choice undoable.
 *
 * It also enters spaced repetition, as if the quiz had been passed once: the
 * first review is due a day later, so the reader's claim gets checked and the
 * knowledge kept like any other lesson's. The item is stamped as never
 * reviewed (`lastReviewed: 0`), which is how undoing "known" tells it apart
 * from a real attempt: undo removes an untouched item and keeps one a quiz
 * has since updated. A lesson that already has a review item (a failed
 * attempt, say) keeps it as it is.
 */

/** The review item "I know this" schedules: one passing rep, never actually reviewed. */
function knownReview(now: number): ReviewItem {
  return { ...schedule(newItem(now), 'good', now), lastReviewed: 0 };
}

/** Did the reader mark this route as already known? */
export function isKnown(route: string): boolean {
  return (load().known ?? []).includes(normalizeRoute(route));
}

/**
 * Mark a route as already known: complete it without the quiz and schedule
 * its first review (idempotent).
 */
export function markKnown(route: string): void {
  const key = normalizeRoute(route);
  update((doc) => {
    const known = doc.known ?? [];
    if (doc.progress.includes(key)) return doc; // already complete: nothing to skip
    const now = Date.now();
    return {
      ...doc,
      progress: [...doc.progress, key],
      completedAt: { ...doc.completedAt, [key]: now },
      known: known.includes(key) ? known : [...known, key],
      review: doc.review[key] ? doc.review : { ...doc.review, [key]: knownReview(now) },
    };
  });
}

/**
 * Undo "Mark as known": the route is no longer complete, and the review that
 * marking it scheduled goes too, unless a quiz has updated it since
 * (idempotent).
 */
export function unmarkKnown(route: string): void {
  const key = normalizeRoute(route);
  update((doc) => {
    if (!(doc.known ?? []).includes(key)) return doc;
    const item = doc.review[key];
    let review = doc.review;
    if (item && item.lastReviewed === 0) {
      review = { ...doc.review };
      delete review[key];
    }
    return {
      ...doc,
      progress: doc.progress.filter((r) => r !== key),
      known: (doc.known ?? []).filter((r) => r !== key),
      review,
    };
  });
}

/** The routes marked as known (a copy). */
export function knownRoutes(): Set<string> {
  return new Set(load().known ?? []);
}

/** How many routes are marked complete. */
export function doneCount(): number {
  return readSet().size;
}

/** The full set of completed routes (a copy; mutating it does nothing). */
export function doneRoutes(): Set<string> {
  return readSet();
}

/** Remove all completion state (leaves other store slices intact). */
export function resetProgress(): void {
  update((doc) => ({ ...doc, progress: [], known: [] }));
}

/**
 * Subscribe to changes from any surface, in this tab or another one. Returns an
 * unsubscribe function. Backed by the shared store's change notifications.
 */
export function onChange(listener: () => void): () => void {
  return onStoreChange(listener);
}
