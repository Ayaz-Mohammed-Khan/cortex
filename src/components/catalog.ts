/**
 * Catalog filter island (`/notes`).
 *
 * Filters the catalog table rendered by `Catalog.astro` by free text (lesson
 * and track names), level, tier ("Core only" hides optional lessons), and
 * the reader's status (from `./progress-marks`'
 * `routeState`, so "Completed" and "Due" match what the status chips show).
 * Group rows (one per track) hide when none of their lessons match, the
 * count label is announced politely, and an empty-state line appears when
 * nothing matches. The segmented buttons use `aria-pressed`.
 *
 * Delegated listeners are bound once on `document`; `astro:page-load`
 * re-applies the current filters after each View Transition.
 */
import { routeState } from './progress-marks';
import { onChange } from '@/lib/progress';
import { onReviewChange } from '@/lib/review';

const state = { q: '', level: '', tier: '', st: '' };

function apply(): void {
  const controls = document.querySelector('[data-catalog-controls]');
  if (!controls) return;
  const rows = document.querySelectorAll<HTMLTableRowElement>('tr[data-cat-row]');
  const shownByGroup = new Map<string, number>();
  const now = Date.now();
  let shown = 0;
  rows.forEach((row) => {
    const okText = !state.q || (row.dataset.text ?? '').includes(state.q);
    const okLevel = !state.level || row.dataset.level === state.level;
    const okTier = !state.tier || row.dataset.tier === state.tier;
    const okState = !state.st || routeState(row.dataset.route ?? '', now) === state.st;
    const visible = okText && okLevel && okTier && okState;
    row.hidden = !visible;
    if (visible) {
      shown++;
      const g = row.dataset.catGrpOf ?? '';
      shownByGroup.set(g, (shownByGroup.get(g) ?? 0) + 1);
    }
  });
  document.querySelectorAll<HTMLTableRowElement>('tr[data-cat-grp]').forEach((g) => {
    g.hidden = !shownByGroup.get(g.dataset.catGrp ?? '');
  });
  const count = document.querySelector<HTMLElement>('[data-cat-count]');
  if (count) count.textContent = `${shown} ${shown === 1 ? 'lesson' : 'lessons'}`;
  const empty = document.querySelector<HTMLElement>('[data-cat-empty]');
  if (empty) empty.hidden = shown > 0;
}

function press(group: string, btn: HTMLElement): void {
  document.querySelectorAll<HTMLElement>(`[${group}]`).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
}

function onInput(e: Event): void {
  const t = e.target as HTMLElement | null;
  if (!(t instanceof HTMLInputElement) || !t.matches('[data-cat-q]')) return;
  state.q = t.value.trim().toLowerCase();
  apply();
}

function onClick(e: MouseEvent): void {
  const t = e.target as Element | null;
  const lv = t?.closest<HTMLElement>('[data-cat-level]');
  if (lv) {
    state.level = lv.dataset.catLevel ?? '';
    press('data-cat-level', lv);
    apply();
    return;
  }
  const tier = t?.closest<HTMLElement>('[data-cat-tier]');
  if (tier) {
    state.tier = tier.dataset.catTier ?? '';
    press('data-cat-tier', tier);
    apply();
    return;
  }
  const st = t?.closest<HTMLElement>('[data-cat-st]');
  if (st) {
    state.st = st.dataset.catSt ?? '';
    press('data-cat-st', st);
    apply();
  }
}

let bound = false;
function init(): void {
  // A fresh page starts unfiltered; keep the input and buttons in step.
  state.q = '';
  state.level = '';
  state.tier = '';
  state.st = '';
  if (!bound) {
    bound = true;
    document.addEventListener('input', onInput);
    document.addEventListener('click', onClick);
    onChange(apply);
    onReviewChange(apply);
  }
  apply();
}

document.addEventListener('astro:page-load', init);
