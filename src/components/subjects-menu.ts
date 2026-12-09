/**
 * Header dropdown island (the "Subjects" menu).
 *
 * Markup contract: a `[data-dd]` wrapper holding a `[data-dd-btn]` trigger and
 * `[role="menuitem"]` links. Opening sets `data-open` on the wrapper (CSS
 * animates it) and `aria-expanded="true"` on the trigger. It closes on an
 * outside click, on Escape (returning focus to the trigger), and before a View
 * Transition swap. Arrow keys move between items while it is open.
 *
 * Island pattern: one set of delegated listeners on `document`, so it survives
 * client-side navigation without rebinding.
 */
function menus(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[data-dd]')];
}

function close(dd: HTMLElement, returnFocus = false): void {
  dd.removeAttribute('data-open');
  const btn = dd.querySelector<HTMLElement>('[data-dd-btn]');
  btn?.setAttribute('aria-expanded', 'false');
  if (returnFocus) btn?.focus();
}

function open(dd: HTMLElement): void {
  dd.setAttribute('data-open', '');
  dd.querySelector('[data-dd-btn]')?.setAttribute('aria-expanded', 'true');
}

document.addEventListener('click', (event) => {
  const target = event.target as Element | null;
  if (!target) return;
  const btn = target.closest('[data-dd-btn]');
  if (btn) {
    const dd = btn.closest<HTMLElement>('[data-dd]');
    if (!dd) return;
    const wasOpen = dd.hasAttribute('data-open');
    menus().forEach((m) => close(m));
    if (!wasOpen) open(dd);
    return;
  }
  menus().forEach((m) => {
    if (!m.contains(target)) close(m);
  });
});

document.addEventListener('keydown', (event) => {
  const openMenu = menus().find((m) => m.hasAttribute('data-open'));
  if (!openMenu) return;
  if (event.key === 'Escape') {
    close(openMenu, true);
    return;
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  const items = [...openMenu.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  if (items.length === 0) return;
  event.preventDefault();
  const at = items.indexOf(document.activeElement as HTMLElement);
  const next =
    event.key === 'ArrowDown'
      ? (at + 1) % items.length
      : (at - 1 + items.length) % items.length;
  items[at === -1 ? 0 : next]?.focus();
});

document.addEventListener('astro:before-swap', () => menus().forEach((m) => close(m)));
