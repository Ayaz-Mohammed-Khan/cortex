/**
 * Lesson actions island: the "I know this" and "Pin" toggle buttons.
 *
 * Both are plain `<button aria-pressed>` toggles whose state lives only in the
 * reader's store, so the static page renders them unpressed and this island
 * paints the real state on every page load and store change (another tab, a
 * quiz finishing, an import):
 *
 *   [data-known-toggle data-route]  "I know this": completes a lesson the
 *                                   reader already knows, without the quiz
 *                                   (`markKnown`); pressing it again undoes
 *                                   that (`unmarkKnown`). Hidden once the
 *                                   lesson is complete some other way (a passed
 *                                   quiz or "Mark as complete"), because then
 *                                   there is nothing left to skip.
 *   [data-pin-toggle data-route]    "Pin": a private bookmark (`togglePin`),
 *                                   listed under "Pinned" in search and on My
 *                                   learning. Its label says the state: "Pin"
 *                                   until pressed, then "Pinned".
 *
 * "I know this" keeps one label and carries its state in `aria-pressed` (the
 * ARIA toggle-button rule), with the lesson status line ("Marked as known")
 * saying it in words. The pin button changes its label instead, as the owner
 * asked, so it is a plain button rather than an `aria-pressed` toggle (a
 * toggle whose label also flips reads as "Pinned, pressed"). Its accessible
 * name says what a press does next: "Pin this lesson", or "Pinned, select to
 * unpin"; both contain the visible label. `data-pinned` drives the look. The
 * subject map's side panel builds the same known button with
 * {@link knownButtonHtml}, and the delegated listener here serves it too.
 *
 * One delegated click listener on `document`, bound once, so the buttons keep
 * working across View Transitions and in panels rendered later.
 */
import { isDone, isKnown, markKnown, unmarkKnown } from '@/lib/progress';
import { isPinned, togglePin } from '@/lib/pins';
import { onStoreChange } from '@/lib/store';

/** Same glyph as the lesson page's button (NoteContent.astro). */
const ICON_KNOWN =
  '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="m8.4 12.3 2.4 2.4 4.8-5.2"/></svg>';

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** The "I know this" button for `route`, in its current state (map panel). */
export function knownButtonHtml(route: string, cls = 'btn'): string {
  const known = isKnown(route);
  const hidden = isDone(route) && !known ? ' hidden' : '';
  return `<button type="button" class="${cls} known-btn" data-known-toggle data-route="${esc(route)}" aria-pressed="${known}"${hidden}>${ICON_KNOWN}I know this</button>`;
}

/** Paint every known and pin toggle from the store. */
export function syncLessonActions(root: ParentNode = document): void {
  root.querySelectorAll<HTMLButtonElement>('[data-known-toggle]').forEach((b) => {
    const route = b.dataset.route ?? '';
    const known = isKnown(route);
    b.setAttribute('aria-pressed', String(known));
    b.hidden = isDone(route) && !known;
  });
  root.querySelectorAll<HTMLButtonElement>('[data-pin-toggle]').forEach((b) => {
    const pinned = isPinned(b.dataset.route ?? '');
    b.dataset.pinned = String(pinned);
    const label = b.querySelector('[data-pin-label]');
    const hint = b.querySelector('[data-pin-hint]');
    if (label) label.textContent = pinned ? 'Pinned' : 'Pin';
    if (hint) hint.textContent = pinned ? ', select to unpin' : ' this lesson';
  });
}

function onClick(e: MouseEvent): void {
  const t = e.target as Element | null;
  const known = t?.closest<HTMLButtonElement>('[data-known-toggle]');
  if (known) {
    const route = known.dataset.route ?? '';
    if (!route) return;
    if (isKnown(route)) unmarkKnown(route);
    else if (!isDone(route)) markKnown(route);
    return;
  }
  const pin = t?.closest<HTMLButtonElement>('[data-pin-toggle]');
  if (pin?.dataset.route) togglePin(pin.dataset.route);
}

let bound = false;
document.addEventListener('astro:page-load', () => {
  syncLessonActions();
  if (bound) return;
  bound = true;
  document.addEventListener('click', onClick);
  onStoreChange(() => syncLessonActions());
});
