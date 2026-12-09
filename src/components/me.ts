/**
 * My learning island (`/me`).
 *
 * Paints the static page from this browser's store and runs the data tools:
 *
 *   - stats (`[data-me-stat]`), the due list (`[data-me-due-list]`, most
 *     overdue first, each row opening that lesson's quiz in review mode), the
 *     reader's pins (`[data-me-pins]`, newest first, with each lesson's state),
 *     the 14-day "Coming up" chart (`[data-me-upc]`), and recently completed
 *     lessons (`[data-me-recent]`, "Known" when completed through "I know
 *     this"), with their empty states;
 *   - Back up: downloads the whole store as `cortex-backup-YYYY-MM-DD.json`;
 *   - Import: reads a file, shows what it holds next to what this browser
 *     holds, and imports it by merge (nothing lost) or replace, only after
 *     the reader confirms (`@/lib/store` `parseBackup`, `importJSON`);
 *   - Reset: erases the store only after the reader types RESET.
 *
 * Lesson names come from `[data-me-lessons]`; routes no longer published are
 * skipped so a renamed lesson never shows as a dead row. Every change is
 * announced in the `[data-me-data-status]` live region. Bound once on
 * `document`, re-painted on `astro:page-load` and on store changes.
 */
import { clearAll, exportJSON, importJSON, load, onStoreChange, parseBackup, type StoreDoc } from '@/lib/store';
import { DAY_MS } from '@/lib/review';
import { reviewUrl } from '@/lib/review-session';

type Lessons = Record<string, { name: string; track: string }>;
let lessons: Lessons = {};
let pending: { text: string; name: string } | null = null;

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel);
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

function readLessons(): Lessons {
  const el = $<HTMLScriptElement>('[data-me-lessons]');
  try {
    return el?.textContent ? (JSON.parse(el.textContent) as Lessons) : {};
  } catch {
    return {};
  }
}

function counts(doc: StoreDoc) {
  const published = (r: string) => r in lessons;
  return {
    done: doc.progress.filter(published).length,
    reviews: Object.keys(doc.review).filter(published).length,
    notes: Object.values(doc.scratchpad).filter((t) => t.trim() !== '').length,
    pins: (doc.pins ?? []).filter(published).length,
  };
}

function when(due: number, now: number): string {
  const days = Math.floor((now - due) / DAY_MS);
  return days <= 0 ? 'Due today' : `${plural(days, 'day')} overdue`;
}

function paint(): void {
  if (!$('[data-me-stats]')) return;
  const doc = load();
  const now = Date.now();
  const c = counts(doc);
  const total = Number($('[data-me-stats]')?.getAttribute('data-total') ?? '0');

  const due = Object.entries(doc.review)
    .filter(([r, it]) => r in lessons && it.due <= now)
    .sort((a, b) => a[1].due - b[1].due);

  const stat = (k: string, v: string) => {
    const el = $(`[data-me-stat="${k}"]`);
    if (el) el.textContent = v;
  };
  stat('done', `${c.done} of ${total}`);
  stat('due', String(due.length));
  stat('scheduled', String(c.reviews));
  stat('notes', String(c.notes));

  // Due list.
  const list = $('[data-me-due-list]');
  if (list) {
    list.innerHTML = due
      .map(([r, it]) => {
        const l = lessons[r]!;
        return `<li><a href="${esc(reviewUrl(r))}"><span class="ck due" aria-hidden="true"></span><span class="ti">${esc(l.name)}</span><span class="when">${when(it.due, now)}</span><span class="su">${esc(l.track)}</span></a></li>`;
      })
      .join('');
  }
  const empty = $('[data-me-due-empty]');
  if (empty) empty.hidden = due.length > 0;
  const cap = $('[data-me-due-cap]');
  if (cap) cap.textContent = due.length ? `${plural(due.length, 'lesson')} ready` : 'Nothing due';

  // Coming up: reviews per day over the next 14 days.
  const upc = $('[data-me-upc]');
  if (upc) {
    // Day buckets from today (index 0) to 13 days out; what is already due
    // is in the list above, so only future reviews are counted here.
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const today = start.getTime();
    const days = Array.from({ length: 14 }, () => 0);
    for (const [r, it] of Object.entries(doc.review)) {
      if (!(r in lessons) || it.due <= now) continue;
      const d = Math.floor((it.due - today) / DAY_MS);
      if (d >= 0 && d < 14) days[d]! += 1;
    }
    const max = Math.max(1, ...days);
    upc.innerHTML = days
      .map((n, i) => {
        // Day-of-month labels stay short enough for a phone; today is marked.
        const day = new Date(today + i * DAY_MS);
        const full = day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
        const style = i === 0 ? ' style="color:var(--c-accent-fg)"' : '';
        return `<li title="${full}"><em>${n || ''}</em><i style="height:${(n / max) * 100}%"></i><span aria-hidden="true"${style}>${day.getDate()}</span><span class="sr-only-c">${i === 0 ? 'Today, ' : ''}${full}: ${plural(n, 'review')}</span></li>`;
      })
      .join('');
    const upCap = $('[data-me-up-cap]');
    const sum = days.reduce((a, b) => a + b, 0);
    if (upCap) upCap.textContent = sum ? `${plural(sum, 'review')} in the next 14 days` : 'Nothing scheduled in the next 14 days';
  }

  const known = new Set(doc.known ?? []);

  // Pinned: the reader's bookmarks, newest first, each with its state.
  const pinsEl = $('[data-me-pins]');
  if (pinsEl) {
    const done = new Set(doc.progress);
    const rows = (doc.pins ?? []).filter((r) => r in lessons);
    pinsEl.innerHTML = rows
      .map((r) => {
        const l = lessons[r]!;
        const it = doc.review[r];
        const [ck, label] =
          it && it.due <= now
            ? ['due', 'Review due']
            : known.has(r)
              ? ['on', 'Known']
              : done.has(r)
                ? ['on', 'Completed']
                : ['', 'Not started'];
        return `<li><a href="${esc(r)}"><span class="ck ${ck}" aria-hidden="true"></span><span class="ti">${esc(l.name)}</span><span class="when" style="color:var(--c-fg-3)">${label}</span><span class="su">${esc(l.track)}</span></a></li>`;
      })
      .join('');
    const pe = $('[data-me-pins-empty]');
    if (pe) pe.hidden = rows.length > 0;
    const pc = $('[data-me-pins-cap]');
    if (pc) pc.textContent = rows.length ? plural(rows.length, 'lesson') : 'Your bookmarks';
  }

  // Recently completed.
  const recent = $('[data-me-recent]');
  if (recent) {
    const rows = doc.progress
      .filter((r) => r in lessons)
      .map((r) => ({ r, at: doc.completedAt[r] ?? 0 }))
      .sort((a, b) => b.at - a.at)
      .slice(0, 6);
    recent.innerHTML = rows
      .map(({ r, at }) => {
        const l = lessons[r]!;
        const d = at ? new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';
        // Completed through "I know this" reads "Known · 9 Dec".
        const when = known.has(r) ? (d ? `Known · ${d}` : 'Known') : d;
        return `<li><a href="${esc(r)}"><span class="ck on" aria-hidden="true"></span><span class="ti">${esc(l.name)}</span><span class="when" style="color:var(--c-fg-3)">${when}</span><span class="su">${esc(l.track)}</span></a></li>`;
      })
      .join('');
    const re = $('[data-me-recent-empty]');
    if (re) re.hidden = rows.length > 0;
  }

  // Your data.
  const kv = (k: string, v: number) => {
    const el = $(`[data-me-kv="${k}"]`);
    if (el) el.textContent = String(v);
  };
  kv('done', c.done);
  kv('reviews', c.reviews);
  kv('notes', c.notes);
  const size = $('[data-me-size]');
  if (size) size.textContent = `${Math.max(1, Math.round(exportJSON().length / 1024))} KB in this browser`;
}

function status(msg: string, tone: 'ok' | 'bad' | '' = ''): void {
  const el = $('[data-me-data-status]');
  if (!el) return;
  el.textContent = msg;
  el.dataset.tone = tone;
}

function backup(): void {
  const blob = new Blob([exportJSON()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cortex-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status('Backup downloaded. Keep the file somewhere safe.', 'ok');
}

function openImport(file: File): void {
  void file.text().then((text) => {
    const incoming = parseBackup(text);
    if (!incoming) {
      status(`"${file.name}" is not a Cortex backup. Nothing was changed.`, 'bad');
      return;
    }
    pending = { text, name: file.name };
    const here = counts(load());
    const there = counts(incoming);
    const rows = $('[data-me-imp-rows]');
    if (rows) {
      rows.innerHTML = (
        [
          ['Completed lessons', here.done, there.done],
          ['Review schedules', here.reviews, there.reviews],
          ['Pinned lessons', here.pins, there.pins],
          ['Notes', here.notes, there.notes],
        ] as const
      )
        .map(([k, a, b]) => `<tr><td class="tt">${k}</td><td class="rn">${a}</td><td class="rn">${b}</td></tr>`)
        .join('');
    }
    const name = $('[data-me-imp-file]');
    if (name) name.textContent = file.name;
    $<HTMLDialogElement>('[data-me-import-dialog]')?.showModal();
  });
}

function onClick(e: MouseEvent): void {
  const t = e.target as Element | null;
  if (!t || !$('[data-me-stats]')) return;
  if (t.closest('[data-me-export]')) backup();
  else if (t.closest('[data-me-import]')) $<HTMLInputElement>('[data-me-file]')?.click();
  else if (t.closest('[data-me-reset]')) {
    const input = $<HTMLInputElement>('[data-me-reset-in]');
    if (input) input.value = '';
    $<HTMLButtonElement>('[data-me-reset-go]')?.setAttribute('disabled', '');
    $<HTMLDialogElement>('[data-me-reset-dialog]')?.showModal();
    input?.focus();
  }
}

function onChange(e: Event): void {
  const t = e.target as HTMLInputElement | null;
  if (!t?.matches?.('[data-me-file]')) return;
  const file = t.files?.[0];
  t.value = '';
  if (file) openImport(file);
}

function onInput(e: Event): void {
  const t = e.target as HTMLInputElement | null;
  if (!t?.matches?.('[data-me-reset-in]')) return;
  $<HTMLButtonElement>('[data-me-reset-go]')?.toggleAttribute('disabled', t.value.trim() !== 'RESET');
}

function onClose(e: Event): void {
  const d = e.target as HTMLDialogElement | null;
  if (!d || d.tagName !== 'DIALOG') return;
  if (d.matches('[data-me-import-dialog]')) {
    if (d.returnValue === 'import' && pending) {
      const mode = (d.querySelector<HTMLInputElement>('input[name="mode"]:checked')?.value ?? 'merge') as 'merge' | 'replace';
      const ok = importJSON(pending.text, mode);
      status(ok ? `Imported "${pending.name}" (${mode}).` : 'That file could not be imported. Nothing was changed.', ok ? 'ok' : 'bad');
    }
    pending = null;
  } else if (d.matches('[data-me-reset-dialog]')) {
    if (d.returnValue === 'reset' && $<HTMLInputElement>('[data-me-reset-in]')?.value.trim() === 'RESET') {
      clearAll();
      status('Everything in this browser was erased.', 'ok');
    }
  }
}

let bound = false;
function init(): void {
  if (!$('[data-me-stats]')) return;
  lessons = readLessons();
  paint();
  if (bound) return;
  bound = true;
  document.addEventListener('click', onClick);
  document.addEventListener('change', onChange);
  document.addEventListener('input', onInput);
  // `close` does not bubble; capture it on the way down instead.
  document.addEventListener('close', onClose, true);
  onStoreChange(paint);
}

document.addEventListener('astro:page-load', init);
