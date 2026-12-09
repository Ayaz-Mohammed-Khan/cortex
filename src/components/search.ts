/**
 * Client-side search island (task 18.1; Req 6.2–6.7).
 *
 * Drives a modal search dialog backed by the Pagefind index that is built from
 * the static output after `astro build` (see the `postbuild` script). This
 * module owns the behavior that is *our* logic rather than the engine's:
 *
 *  - queries shorter than two characters are not run and show the min-length
 *    message (Req 6.4);
 *  - the ranked matches are capped with the pure `capResults` helper to the 50
 *    highest-ranked, preserving order (Req 6.3);
 *  - an empty match set shows the no-results message (Req 6.5);
 *  - each result renders the Note Display_Name and Category path and links to
 *    the Note (Req 6.6, 6.7).
 *
 * Pagefind is loaded lazily on first use. Its runtime lives at
 * `/pagefind/pagefind.js` in the built site and does not exist during `astro
 * dev`/build, so the import is hidden from Vite (`@vite-ignore`) and failures
 * degrade to an "unavailable" message rather than breaking the page.
 */

import { capResults, MAX_SEARCH_RESULTS } from '@/lib/search';
import { pinnedRoutes } from '@/lib/pins';

/** One matched SECTION of a page. Pagefind groups matches by heading and gives
 *  each group a `title` (the heading text), a `url` that already carries the
 *  `#anchor` (plus a `?highlight=` param, added via `options`), the heading
 *  `anchor` (or `null` for the note-intro region above the first heading), and
 *  the `locations` of every match inside that section. */
interface PagefindSubResult {
  title: string;
  url: string;
  excerpt: string;
  anchor: { element: string; id: string; text: string } | null;
  /** One entry per matched word occurrence within this section. */
  locations?: number[];
}
interface PagefindData {
  /** The page URL (no text fragment). */
  url: string;
  excerpt: string;
  meta: Record<string, string>;
  /** The note's full indexed text. Used to count exact-phrase / term
   *  occurrences for the count pill and the phrase-first tiering. */
  content?: string;
  /** Every matched word occurrence on the page; its length is the note's
   *  total match count shown as the count pill. */
  locations?: number[];
  /** Per-heading match groups; the section list rendered under each note. */
  sub_results?: PagefindSubResult[];
}
interface PagefindResult {
  data: () => Promise<PagefindData>;
}
interface PagefindApi {
  init?: () => Promise<void>;
  options?: (opts: Record<string, unknown>) => Promise<void>;
  search: (query: string) => Promise<{ results: PagefindResult[] }>;
}

/** Query parameter Pagefind appends to result URLs and that the destination
 *  page's PagefindHighlight reads to mark matched words. Both sides must match. */
const HIGHLIGHT_PARAM = 'highlight';

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 180;

/** Regex matching a single Pagefind `<mark>…</mark>` highlight, term captured. */
const MARK_RE = /<mark>([^<]*)<\/mark>/g;

/** Split a string into lowercased alphanumeric terms (mirrors how Pagefind
 *  tokenizes words), dropping punctuation and empties. */
function terms(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .filter(Boolean);
}

/**
 * Whether a highlighted term is a GENUINE match for the query, not a loose
 * fragment. Pagefind will happily match the leading "a" of "ayaz" and mark
 * every "a" in the corpus; that must not count. A marked term counts only when,
 * for some query term, either:
 *   - the marked term contains the whole query term (covers exact + the note
 *     containing a longer word, e.g. query "variance" -> marked "variance."), or
 *   - the query term is a PREFIX of the marked term and they share at least
 *     `min(queryTermLength, PREFIX_MIN)` leading characters (covers real prefix
 *     search like "statis" -> "statistics", while rejecting "ayaz" -> "a").
 */
const PREFIX_MIN = 3;
function markedTermIsRelevant(marked: string, queryTerms: string[]): boolean {
  return queryTerms.some((q) => {
    if (q.length < 2) return false;
    if (marked.includes(q)) return true;
    const need = Math.min(q.length, PREFIX_MIN);
    return marked.startsWith(q.slice(0, need)) && marked.length >= need && q.startsWith(marked.slice(0, need));
  });
}

/** Collect the highlighted terms across a result's excerpt and its sections. */
function markedTerms(item: PagefindData): string[] {
  const excerpts = [item.excerpt ?? '', ...(item.sub_results ?? []).map((s) => s.excerpt ?? '')];
  const out: string[] = [];
  for (const html of excerpts) {
    for (const m of html.matchAll(MARK_RE)) {
      for (const t of terms(m[1] ?? '')) out.push(t);
    }
  }
  return out;
}

/**
 * A result is real when at least one of its highlighted terms genuinely matches
 * a query term. This filters out Pagefind's loose single-letter/fragment
 * fallback matches (the "ayaz" -> "a" problem) so a query with no true hit
 * correctly shows "No results".
 */
function isRealMatch(item: PagefindData, query: string): boolean {
  const queryTerms = terms(query);
  if (queryTerms.length === 0) return false;
  const marks = markedTerms(item);
  // No highlights at all: nothing to trust, treat as not relevant.
  if (marks.length === 0) return false;
  return marks.some((mark) => markedTermIsRelevant(mark, queryTerms));
}

/** Normalize note text / a query for phrase counting: lowercase and collapse
 *  every run of whitespace to a single space, so a phrase split across a line
 *  break in the source still counts as contiguous. */
function normalizeForPhrase(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Count how many times the exact query PHRASE occurs in a note's content, in
 * order and contiguous (interpretation A: "normal distribution" also counts
 * inside "standard normal distribution"). Only meaningful for multi-word
 * queries; a single word is handled by {@link termCount}.
 */
function phraseCount(item: PagefindData, query: string): number {
  const needle = normalizeForPhrase(query).trim();
  if (!needle.includes(' ')) return 0; // single word: not a phrase
  const hay = normalizeForPhrase(item.content ?? '');
  if (!hay) return 0;
  let count = 0;
  let i = hay.indexOf(needle);
  while (i !== -1) {
    count += 1;
    i = hay.indexOf(needle, i + needle.length);
  }
  return count;
}

/**
 * Count whole-word occurrences of a single query TERM in a note's content
 * (word-boundary, so "normal" counts "normal" but not "normally"'s stem noise
 * beyond the word). Used for the single-term count pill.
 */
function termCount(item: PagefindData, query: string): number {
  const q = terms(query)[0];
  if (!q) return 0;
  const words = (item.content ?? '').toLowerCase().match(/[a-z0-9]+/g);
  if (!words) return 0;
  let n = 0;
  for (const w of words) if (w === q) n += 1;
  return n;
}

/** A Pagefind result paired with the "what the user typed" count we display. */
interface RankedNote {
  data: PagefindData;
  /** Phrase-occurrence count when the query is a phrase found in this note;
   *  otherwise the single-term occurrence count. Shown in the pill. */
  count: number;
  /** True when this note contains the exact query phrase (drives the tier). */
  isPhraseMatch: boolean;
}

let pagefind: PagefindApi | null = null;
let loadFailed = false;
let debounceTimer: number | undefined;

async function loadPagefind(): Promise<PagefindApi | null> {
  if (pagefind || loadFailed) return pagefind;
  // Use a pre-initialized instance when one is already present on the global
  // (e.g. provided by the host page, or injected by tests) instead of loading
  // the runtime twice. In production this is normally absent and we fall
  // through to the dynamic import below.
  const injected = (globalThis as unknown as { pagefind?: PagefindApi }).pagefind;
  if (injected) {
    pagefind = injected;
    return pagefind;
  }
  try {
    // Load Pagefind's runtime, which only exists in the BUILT site at
    // `/pagefind/pagefind.js` (emitted by the `postbuild` step) and is absent
    // during `astro dev`.
    //
    // This import MUST stay invisible to Vite/Rollup. Every form of the static
    // `import()` syntax gets rewritten by Vite: a literal specifier is wrapped
    // in the preload helper (leaving an unresolved `__VITE_PRELOAD__` token that
    // throws at runtime), and a variable specifier caused Rollup to drop this
    // whole island from the build. The reliable escape hatch is to construct the
    // dynamic import through `new Function`, so the bundler sees only an opaque
    // string and emits a genuine native browser `import()` — no preload wrapper,
    // no placeholder, no tree-shaking of this module.
    const dynamicImport = new Function('u', 'return import(u)') as (
      u: string,
    ) => Promise<PagefindApi>;
    const module = await dynamicImport('/pagefind/pagefind.js');
    await module.init?.();
    // Ask Pagefind to append `?highlight=<query>` to result URLs so the
    // destination note page (which loads pagefind-highlight.js, see Layout)
    // can mark the matched words. Must match the param used by PagefindHighlight.
    await module.options?.({ highlightParam: HIGHLIGHT_PARAM });
    pagefind = module;
  } catch (error) {
    loadFailed = true;
    // Surface the real reason during development so a genuine breakage isn't
    // hidden behind the "unavailable" message. In dev the index doesn't exist,
    // so this is expected; in prod it should never fire.
    if (import.meta.env?.DEV) {
      console.warn('[search] Pagefind failed to load:', error);
    }
  }
  return pagefind;
}

function dialog(): HTMLDialogElement | null {
  return document.querySelector<HTMLDialogElement>('[data-search-dialog]');
}

function setStatus(message: string): void {
  const status = document.querySelector<HTMLElement>('[data-search-status]');
  if (status) status.textContent = message;
}

function clearResults(): void {
  const list = document.querySelector<HTMLElement>('[data-search-results]');
  if (list) list.innerHTML = '';
}

function escapeHtml(value: string): string {
  const div = document.createElement('div');
  div.textContent = value;
  return div.innerHTML;
}

/** How many matched sections to list per note before collapsing the rest into
 *  a "+N more" line. A note can match a dozen-plus headings; showing them all
 *  would bury the other notes and make the dropdown scroll forever. */
const MAX_SECTIONS_PER_NOTE = 5;

/** Build the "N matches" pill text from the note's count of the typed
 *  phrase/term (falls back to Pagefind's location count if unknown). */
function matchCountLabel(note: RankedNote): string {
  const n = note.count > 0 ? note.count : (note.data.locations?.length ?? 0);
  return `${n} ${n === 1 ? 'match' : 'matches'}`;
}

/** The heading label a section row should show. Prefer the anchor's own text;
 *  fall back to the sub_result title. */
function sectionLabel(sub: PagefindSubResult): string {
  return (sub.anchor?.text ?? sub.title ?? '').trim();
}

/**
 * Carry the exact phrase to the destination page for a phrase-tier match, so
 * its highlighter marks the whole contiguous phrase rather than each word
 * separately (Pagefind's own highlighter is word-by-word only, and it even
 * splits the URL into repeated `?highlight=word` params, so we cannot rebuild
 * the phrase there). We add a single `&phrase=<full phrase>` param carrying the
 * query verbatim. Left untouched for single-term / fallback matches, which keep
 * the default word highlighting.
 */
function withPhraseFlag(url: string, isPhrase: boolean, phrase: string): string {
  if (!isPhrase) return url;
  // The url already has `?highlight=…` and maybe a `#anchor`; insert the flag
  // into the query string, before any hash.
  const hashAt = url.indexOf('#');
  const hash = hashAt >= 0 ? url.slice(hashAt) : '';
  const base = hashAt >= 0 ? url.slice(0, hashAt) : url;
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}phrase=${encodeURIComponent(phrase)}${hash}`;
}

const ICON_LESSON =
  '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10.5A.5.5 0 0 1 6.5 20V4a.5.5 0 0 1 .5-.5z"/><path d="M14 3.5V8h4"/><path d="M9.5 12.5h5M9.5 16h5"/></svg>';
const ICON_HEADING =
  '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/></svg>';

/** Headings shown across all lessons, as in the design's "Headings" group. */
const MAX_HEADINGS = 8;

/**
 * One matched HEADING row (the design's palette item): the heading text,
 * linking to its anchor, with "in <lesson>" as the sub-line.
 */
function renderSection(sub: PagefindSubResult, isPhrase: boolean, phrase: string, lesson: string): string {
  return `
    <li class="pal-head">
      <a href="${escapeHtml(withPhraseFlag(sub.url, isPhrase, phrase))}" class="pal-it" data-pal-item role="option" aria-selected="false">
        ${ICON_HEADING}
        <span class="tx"><span class="ti">${escapeHtml(sectionLabel(sub))}</span><span class="su"><span class="sw"></span>in ${escapeHtml(lesson)}</span></span>
        <span class="kind">Heading</span>
      </a>
    </li>`;
}

/**
 * Results in the design's two groups: LESSONS (icon, title, track as the
 * sub-line, match count on the right) and then HEADINGS (each matched heading,
 * linking to its anchor, "in <lesson>" beneath). Headings follow the lessons'
 * ranking, up to {@link MAX_HEADINGS}. The destination page then highlights the
 * hits (`search-highlight`). Group labels are list items with
 * `role="presentation"`, so each lesson stays one `.pal-note` row.
 */
function renderResults(notes: RankedNote[], query: string): void {
  const list = document.querySelector<HTMLElement>('[data-search-results]');
  if (!list) return;
  const headings: string[] = [];
  const lessons = notes
    .map((note) => {
      const item = note.data;
      const displayName = item.meta.displayName ?? item.meta.title ?? item.url;
      const categoryPath = item.meta.categoryPath ?? '';
      const noteHref = withPhraseFlag(item.sub_results?.[0]?.url ?? item.url, note.isPhraseMatch, query);

      // Drop the intro sub-result that merely echoes the lesson title: it adds
      // no navigational value beyond the lesson row itself.
      const subs = (item.sub_results ?? []).filter(
        (sub) => sectionLabel(sub).toLowerCase() !== displayName.trim().toLowerCase(),
      );
      for (const sub of subs.slice(0, MAX_SECTIONS_PER_NOTE)) {
        if (headings.length < MAX_HEADINGS) headings.push(renderSection(sub, note.isPhraseMatch, query, displayName));
      }

      return `
        <li class="pal-note">
          <a href="${escapeHtml(noteHref)}" class="pal-it" data-pal-item role="option" aria-selected="false">
            ${ICON_LESSON}
            <span class="tx">
              <span class="ti">${escapeHtml(displayName)}</span>
              ${categoryPath ? `<span class="su"><span class="sw"></span>${escapeHtml(categoryPath)}</span>` : ''}
            </span>
            <span class="kind">${escapeHtml(matchCountLabel(note))}</span>
          </a>
        </li>`;
    })
    .join('');
  list.innerHTML =
    '<li class="pal-g pal-g-lessons" role="presentation">Lessons</li>' +
    lessons +
    (headings.length ? '<li class="pal-g pal-g-heads" role="presentation">Headings</li>' + headings.join('') : '');
  select(0);
}
/** Show the "Jump to" list while the query is short, and hide it otherwise. */
function showMode(mode: 'jump' | 'results' | 'none'): void {
  const jump = document.querySelector<HTMLElement>('[data-search-jump]');
  if (jump) jump.hidden = mode !== 'jump';
  if (mode === 'jump') select(0);
}

/** The visible, selectable rows in order (hidden scopes are skipped). */
function items(): HTMLElement[] {
  const dlg = dialog() ?? document;
  return [...dlg.querySelectorAll<HTMLElement>('[data-pal-item]')].filter((el) => el.getClientRects().length > 0);
}

/** Mark row `i` as the active option, as in the design (arrow keys and hover). */
function select(i: number): void {
  const all = items();
  if (all.length === 0) return;
  const k = Math.max(0, Math.min(all.length - 1, i));
  all.forEach((el, n) => el.setAttribute('aria-selected', String(n === k)));
  all[k]?.scrollIntoView({ block: 'nearest' });
}

async function runSearch(query: string): Promise<void> {
  const trimmed = query.trim();

  if (trimmed.length < MIN_QUERY_LENGTH) {
    clearResults();
    setStatus(`Type at least ${MIN_QUERY_LENGTH} characters to search.`);
    showMode('jump');
    return;
  }

  const pf = await loadPagefind();
  if (!pf) {
    clearResults();
    setStatus('Search is unavailable. It works on the built site.');
    showMode('none');
    return;
  }

  setStatus('Searching…');
  const { results } = await pf.search(trimmed);
  // Cap to the 50 highest-ranked, preserving ranking order (Req 6.3).
  const capped = capResults(results);
  const data = await Promise.all(capped.map((result) => result.data()));

  // Drop junk matches. Pagefind matches loosely: a query with no real hit (e.g.
  // "ayaz") still returns notes because it matches a leading fragment like the
  // single letter "a", highlighting it everywhere. Keep only notes where a
  // highlighted term genuinely corresponds to a query term (see `isRealMatch`).
  const relevant = data.filter((item) => isRealMatch(item, trimmed));

  // Two tiers.
  //   - EXACT PHRASE: notes that contain the typed multi-word phrase verbatim
  //     (in order, contiguous). When ANY exist, show ONLY those, ranked by how
  //     often the phrase appears. This is what makes "normal distribution" show
  //     the Normal Distribution note, not every note stuffed with "distribution".
  //   - FALLBACK: no note has the phrase (or it is a single word), so fall back
  //     to Pagefind's all-terms matches. The pill then counts the single term.
  // In both tiers the count reflects EXACTLY what the user typed, never a sum of
  // separately-matched words.
  const phraseMatches: RankedNote[] = relevant
    .map((item) => ({ data: item, count: phraseCount(item, trimmed), isPhraseMatch: true }))
    .filter((n) => n.count > 0)
    .sort((a, b) => b.count - a.count);

  const notes: RankedNote[] =
    phraseMatches.length > 0
      ? phraseMatches
      : relevant.map((item) => ({
          data: item,
          count: termCount(item, trimmed),
          isPhraseMatch: false,
        }));

  if (notes.length === 0) {
    clearResults();
    setStatus(`No results found for "${trimmed}".`);
    showMode('none');
    return;
  }

  showMode('results');
  renderResults(notes, trimmed);
  const shown = notes.length;
  const suffix = shown > MAX_SEARCH_RESULTS ? ` (showing top ${MAX_SEARCH_RESULTS})` : '';
  // Each result is a note now, so count notes rather than "results".
  setStatus(`${shown} note${shown === 1 ? '' : 's'} matched${suffix}.`);
}

type LessonIndex = Record<string, { name: string; track: string }>;
let lessonIndex: Promise<LessonIndex> | null = null;

/** `/lessons.json` (route -> name and track), fetched once, and only for pins. */
function loadLessonIndex(): Promise<LessonIndex> {
  lessonIndex ??= fetch('/lessons.json')
    .then((r) => (r.ok ? (r.json() as Promise<LessonIndex>) : Promise.reject(new Error(String(r.status)))))
    .catch(() => {
      lessonIndex = null; // try again next time the palette opens
      return {};
    });
  return lessonIndex;
}

const ICON_PIN =
  '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6l-1 5 3.5 3.5v1.5h-11v-1.5L10 9z"/><path d="M12 14v6"/></svg>';
const MAX_PINS = 6;

/**
 * The design's "Pinned" group above "Jump to": the reader's pins, newest
 * first, named from the lesson index. Routes no longer published are skipped,
 * and the group stays hidden when nothing is pinned.
 */
async function renderPins(): Promise<void> {
  const box = document.querySelector<HTMLElement>('[data-search-pins]');
  const list = box?.querySelector<HTMLElement>('[data-search-pins-list]');
  if (!box || !list) return;
  const pins = pinnedRoutes();
  if (pins.length === 0) {
    box.hidden = true;
    list.innerHTML = '';
    return;
  }
  const index = await loadLessonIndex();
  const rows = pins
    .filter((r) => index[r])
    .slice(0, MAX_PINS)
    .map((r) => {
      const l = index[r]!;
      return `<li><a class="pal-it" href="${escapeHtml(r)}" data-pal-item role="option" aria-selected="false">${ICON_PIN}<span class="tx"><span class="ti">${escapeHtml(l.name)}</span>${l.track ? `<span class="su"><span class="sw"></span>${escapeHtml(l.track)}</span>` : ''}</span><span class="kind">Lesson</span></a></li>`;
    });
  list.innerHTML = rows.join('');
  box.hidden = rows.length === 0;
  const jump = document.querySelector<HTMLElement>('[data-search-jump]');
  if (jump && !jump.hidden) select(0);
}

function openDialog(): void {
  const dlg = dialog();
  if (!dlg) return;
  if (!dlg.open) dlg.showModal();
  const input = dlg.querySelector<HTMLInputElement>('[data-search-input]');
  input?.focus();
  if (!input?.value.trim()) showMode('jump');
  void renderPins();
  // Warm the index so the first keystroke is responsive.
  void loadPagefind();
}

function onClick(event: MouseEvent): void {
  const target = event.target as Element | null;
  if (!target) return;
  if (target.closest('[data-search-open]')) {
    openDialog();
    return;
  }
  if (target.closest('[data-search-close]')) {
    dialog()?.close();
    return;
  }
  // Scope chips, as in the design: All, Lessons, or Headings.
  const scope = target.closest<HTMLElement>('[data-search-scope]');
  if (scope) {
    const dlg = dialog();
    if (dlg) dlg.dataset.scope = scope.dataset.searchScope ?? 'all';
    dlg?.querySelectorAll('[data-search-scope]').forEach((b) => b.setAttribute('aria-pressed', String(b === scope)));
    select(0);
    dlg?.querySelector<HTMLInputElement>('[data-search-input]')?.focus();
  }
}

/** Hovering a row makes it the active option, so arrows continue from there. */
function onPointerMove(event: PointerEvent): void {
  const row = (event.target as Element | null)?.closest?.<HTMLElement>('[data-pal-item]');
  if (!row || row.getAttribute('aria-selected') === 'true') return;
  select(items().indexOf(row));
}

function onInput(event: Event): void {
  const target = event.target as Element | null;
  if (!target?.closest('[data-search-input]')) return;
  const value = (target as HTMLInputElement).value;
  if (debounceTimer) window.clearTimeout(debounceTimer);
  debounceTimer = window.setTimeout(() => void runSearch(value), DEBOUNCE_MS);
}

function onKeydown(event: KeyboardEvent): void {
  // Ctrl/Cmd+K opens search from anywhere.
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openDialog();
    return;
  }
  // Inside the open dialog: arrows move the active row, Enter opens it.
  const dlg = dialog();
  if (!dlg?.open) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    const all = items();
    if (all.length === 0) return;
    event.preventDefault();
    const cur = all.findIndex((el) => el.getAttribute('aria-selected') === 'true');
    select(cur + (event.key === 'ArrowDown' ? 1 : -1));
    return;
  }
  if (event.key === 'Enter' && (event.target as Element | null)?.closest?.('[data-search-input]')) {
    const active = items().find((el) => el.getAttribute('aria-selected') === 'true');
    if (active instanceof HTMLAnchorElement) {
      event.preventDefault();
      active.click();
    }
  }
}

document.addEventListener('click', onClick);
document.addEventListener('input', onInput);
document.addEventListener('keydown', onKeydown);
document.addEventListener('pointermove', onPointerMove);
