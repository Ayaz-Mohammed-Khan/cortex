/**
 * Subject map island (`/<subject>/map`).
 *
 * The map SVG is static and the same for every reader; this island paints
 * the reader's state onto it from the local store and makes it explorable:
 *
 *   - pills (`[data-mp-route]`) get `done` / `due`; track nodes
 *     (`[data-mp-routes]`) get a progress ring, `started` / `done`, a
 *     `has-due` flag, and " · N DUE" in their meta line;
 *   - "your path so far": the solid spine runs from the first track to the
 *     last track with a completed lesson, with a slow pulse travelling it
 *     (omitted when the reader prefers reduced motion);
 *   - selecting a node or pill (click, Enter, Space) opens the side panel:
 *     its level and whether it is optional (chips), what it covers (concepts
 *     deep-linked to their headings), what to know first, its lessons with
 *     status, and the next action (a lesson topic also offers "I know this",
 *     from `./lesson-actions`). Escape or the close button dismisses it and
 *     returns focus to the map item;
 *   - "Planned topics" and "Optional topics" hide those pills (with their
 *     connector stubs); "Only what is due" dims the rest.
 *
 * Bound once on `document`; re-initialised on `astro:page-load`.
 */
import { isDone, isKnown, onChange } from '@/lib/progress';
import { getReview, onReviewChange } from '@/lib/review';
import { reviewUrl } from '@/lib/review-session';
import { routeState } from './progress-marks';
import { knownButtonHtml } from './lesson-actions';

interface Concept {
  text: string;
  href?: string;
}
interface Item {
  id: string;
  kind: 'track' | 'topic';
  label: string;
  href: string | null;
  linkKind: 'note' | 'category' | null;
  difficulty?: string;
  tier: string;
  prerequisites: { label: string; href: string | null }[];
  concepts: Concept[];
  track?: string;
  trackLabel?: string;
  topics?: string[];
  lessons?: { route: string; name: string }[];
  /** Tracks: how many of its lessons are optional. */
  optional?: number;
  no?: number;
  part?: number;
}
interface Payload {
  suggest: string;
  parts: string[];
  items: Record<string, Item>;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const STATUS: Record<string, [string, string]> = {
  due: ['Review due', 'var(--c-warn)'],
  done: ['Completed', 'var(--c-ok)'],
  todo: ['Not started', 'var(--c-fg-4)'],
};
let data: Payload | null = null;
let selected: string | null = null;
let lastFocus: Element | null = null;

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const pad = (n: number) => String(n).padStart(2, '0');
const svg = () => document.querySelector<SVGSVGElement>('[data-map]');

function readData(): Payload | null {
  const el = document.querySelector<HTMLScriptElement>('[data-map-data]');
  try {
    return el?.textContent ? (JSON.parse(el.textContent) as Payload) : null;
  } catch {
    return null;
  }
}

function rowCentre(node: SVGGElement): number {
  const r = node.querySelector('rect');
  return r ? r.y.baseVal.value + r.height.baseVal.value / 2 : 0;
}

/**
 * A track node's meta line must end before its progress ring. The reader's
 * " · N DUE" can make it too long; then the " · N OPTIONAL" part goes (the
 * pills beside the node still carry their OPTIONAL tags).
 */
function fitMeta(g: SVGGElement): void {
  const me = g.querySelector<SVGTextElement>('.mp-me');
  const opt = g.querySelector<SVGTSpanElement>('[data-mp-opt]');
  if (!me || !opt) return;
  opt.style.display = '';
  const ring = g.querySelector<SVGCircleElement>('.mp-ring-bg');
  const box = g.querySelector('rect');
  if (!box) return;
  const end = ring ? ring.cx.baseVal.value - 14 : box.x.baseVal.value + box.width.baseVal.value - 12;
  const start = me.x.baseVal.getItem(0).value;
  if (start + me.getComputedTextLength() > end) opt.style.display = 'none';
}

function paint(): void {
  const map = svg();
  if (!map) return;
  const now = Date.now();
  map.querySelectorAll<SVGGElement>('[data-mp-route]').forEach((g) => {
    const st = routeState(g.dataset.mpRoute ?? '', now);
    g.classList.toggle('done', st === 'done');
    g.classList.toggle('due', st === 'due');
  });
  let lastStarted: SVGGElement | null = null;
  const nodes = [...map.querySelectorAll<SVGGElement>('[data-mp-routes]')];
  for (const g of nodes) {
    const routes = (g.dataset.mpRoutes ?? '').split('|').filter(Boolean);
    const done = routes.filter((r) => isDone(r)).length;
    const due = routes.filter((r) => {
      const it = getReview(r);
      return !!it && it.due <= now;
    }).length;
    g.classList.toggle('started', done > 0 && done < routes.length);
    g.classList.toggle('done', routes.length > 0 && done === routes.length);
    g.classList.toggle('has-due', due > 0);
    const ring = g.querySelector<SVGCircleElement>('[data-mp-ring]');
    if (ring) {
      const c = Number(ring.dataset.c ?? '62.83');
      ring.setAttribute('stroke-dasharray', `${routes.length ? ((done / routes.length) * c).toFixed(1) : '0'} ${c.toFixed(1)}`);
    }
    const dueEl = g.querySelector('[data-mp-due]');
    if (dueEl) dueEl.textContent = due ? ` · ${due} DUE` : '';
    fitMeta(g);
    if (done > 0) lastStarted = g;
  }
  // Your path so far, from the first track to the last one with progress.
  const path = map.querySelector<SVGPathElement>('[data-map-path]');
  const first = nodes[0];
  if (path && first) {
    const d = lastStarted ? `M${map.viewBox.baseVal.width / 2} ${rowCentre(first)} V${rowCentre(lastStarted)}` : '';
    path.setAttribute('d', d);
    let pulse = map.querySelector('.mp-pulse');
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!d || still) pulse?.remove();
    else {
      if (!pulse) {
        pulse = document.createElementNS(SVG_NS, 'circle');
        pulse.setAttribute('class', 'mp-pulse');
        pulse.setAttribute('r', '4');
        const motion = document.createElementNS(SVG_NS, 'animateMotion');
        motion.setAttribute('dur', '7s');
        motion.setAttribute('repeatCount', 'indefinite');
        pulse.append(motion);
        path.after(pulse);
      }
      pulse.querySelector('animateMotion')?.setAttribute('path', d);
    }
  }
  if (selected) renderPanel(selected);
}

function statusChip(route: string): string {
  const st = routeState(route);
  const [label, colour] = STATUS[st]!;
  return `<span class="status" style="--c:${colour}">${st === 'done' && isKnown(route) ? 'Known' : label}</span>`;
}

function conceptList(items: Concept[]): string {
  return items
    .slice(0, 10)
    .map((c) => `<li>${c.href ? `<a href="${esc(c.href)}">${esc(c.text)}</a>` : esc(c.text)}</li>`)
    .join('');
}

const LEVELS: Record<string, [number, string]> = {
  beginner: [1, 'Beginner'],
  intermediate: [2, 'Intermediate'],
  advanced: [3, 'Advanced'],
};

/** The item's level, and whether it (or how much of a track) is optional. */
function chips(it: Item): string {
  const out: string[] = [];
  const lv = it.difficulty ? LEVELS[it.difficulty] : undefined;
  if (lv) {
    out.push(`<span class="map-chip"><span class="diff" data-l="${lv[0]}"><i aria-hidden="true"><b></b><b></b><b></b></i>${lv[1]}</span></span>`);
  }
  if (it.tier === 'advanced') out.push('<span class="map-chip opt">Optional · safe to skip</span>');
  else if (it.kind === 'track' && it.optional) {
    out.push(`<span class="map-chip opt">${it.optional} optional ${it.optional === 1 ? 'lesson' : 'lessons'}</span>`);
  }
  if (!out.length) return '';
  const why =
    it.tier === 'advanced'
      ? `<p class="map-why">Skip it on a first pass if you are short on time: nothing core later in the ${it.kind === 'track' ? 'subject' : 'track'} depends on it.</p>`
      : '';
  return `<p class="map-chips">${out.join('')}</p>${why}`;
}

function prereqList(it: Item): string {
  if (!it.prerequisites.length) return '';
  const lis = it.prerequisites
    .map((p) => `<li>${p.href ? `<a href="${esc(p.href)}">${esc(p.label)}</a>` : `<span>${esc(p.label)}</span>`}</li>`)
    .join('');
  return `<p class="label">Know these first</p><ul class="map-cc">${lis}</ul>`;
}

function renderPanel(id: string): void {
  const side = document.querySelector<HTMLElement>('[data-map-side]');
  const it = data?.items[id];
  if (!side || !it || !data) return;
  const close = '<button type="button" class="ib map-x" data-map-close aria-label="Close">×</button>';
  const concepts = it.concepts.length ? `<p class="label">What it covers</p><ul class="map-cc">${conceptList(it.concepts)}</ul>` : '';
  let html = '';
  if (it.kind === 'track') {
    const lessons = it.lessons ?? [];
    const done = lessons.filter((l) => isDone(l.route)).length;
    const part = data.parts[it.part ?? 0] ?? '';
    const next = lessons.find((l) => routeState(l.route) === 'due') ?? lessons.find((l) => !isDone(l.route));
    const nextHref = next ? (routeState(next.route) === 'due' ? reviewUrl(next.route) : next.route) : null;
    const list = lessons.length
      ? `<p class="label">Lessons</p><ul class="map-ls">${lessons
          .map((l) => `<li><a href="${esc(l.route)}">${esc(l.name)}${statusChip(l.route)}</a></li>`)
          .join('')}</ul>`
      : '';
    const actions = lessons.length
      ? `<div class="map-acts">${nextHref ? `<a class="btn pri" href="${esc(nextHref)}">${done ? 'Continue' : 'Start the track'}</a>` : ''}${it.href ? `<a class="btn" href="${esc(it.href)}">Track page</a>` : ''}</div>`
      : `<p class="map-hint">Planned. Its lessons appear here once they are written.</p><div class="map-acts"><a class="btn" href="${esc(data.suggest)}" target="_blank" rel="noopener noreferrer">Suggest what it should cover</a></div>`;
    html = `${close}<p class="label">Track ${pad(it.no ?? 0)} · ${esc(part)}</p><h2>${esc(it.label)}</h2>${chips(it)}
      ${lessons.length ? `<div class="map-prog"><span class="meter" aria-hidden="true"><i style="--p:${Math.round((done / lessons.length) * 100)}%"></i></span><span class="label">${done} of ${lessons.length} done</span></div>` : ''}
      ${concepts}${prereqList(it)}${list}${actions}`;
  } else {
    const live = it.linkKind === 'note' && it.href;
    const st = live ? routeState(it.href!) : null;
    const go = live ? (st === 'due' ? reviewUrl(it.href!) : it.href!) : null;
    html = `${close}<p class="label">${esc(it.trackLabel ?? '')} · ${live ? 'lesson' : it.href ? 'track' : 'planned topic'}</p><h2>${esc(it.label)}</h2>${chips(it)}
      ${live ? `<p class="map-prog">${statusChip(it.href!)}</p>` : ''}
      ${concepts}${prereqList(it)}
      <div class="map-acts">${
        go
          ? `<a class="btn pri" href="${esc(go)}">${st === 'due' ? 'Review it now' : 'Open lesson'}</a>${knownButtonHtml(it.href!)}`
          : it.href
            ? `<a class="btn" href="${esc(it.href)}">Open the track</a>`
            : `<a class="btn" href="${esc(data.suggest)}" target="_blank" rel="noopener noreferrer">Ask for this lesson</a>`
      }</div>
      ${live ? '' : '<p class="map-hint">On the syllabus, not written yet. It appears here the moment the lesson is published.</p>'}`;
  }
  // A store change re-renders the open panel; keep focus on the "I know this"
  // button when that is what the reader just pressed.
  const keepKnownFocus = !!document.activeElement?.closest?.('[data-map-side] [data-known-toggle]');
  side.innerHTML = html;
  side.hidden = false;
  if (keepKnownFocus) side.querySelector<HTMLElement>('[data-known-toggle]:not([hidden])')?.focus();
}

function select(id: string | null, from?: Element | null): void {
  const map = svg();
  selected = id;
  map?.querySelectorAll('[data-mp].sel').forEach((g) => g.classList.remove('sel'));
  const side = document.querySelector<HTMLElement>('[data-map-side]');
  if (!id) {
    if (side) side.hidden = true;
    if (lastFocus instanceof SVGElement || lastFocus instanceof HTMLElement) lastFocus.focus();
    lastFocus = null;
    return;
  }
  lastFocus = from ?? null;
  map?.querySelector(`[data-mp="${CSS.escape(id)}"]`)?.classList.add('sel');
  renderPanel(id);
}

function onClick(e: MouseEvent): void {
  const t = e.target as Element | null;
  if (!t || !document.querySelector('[data-map-root]')) return;
  if (t.closest('[data-map-close]')) {
    select(null);
    return;
  }
  const g = t.closest<SVGGElement>('[data-mp]');
  if (g) {
    const id = g.dataset.mp ?? null;
    select(selected === id ? null : id, g);
  }
}

function onKey(e: KeyboardEvent): void {
  if (!document.querySelector('[data-map-root]')) return;
  if (e.key === 'Escape' && selected) {
    select(null);
    return;
  }
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const g = (e.target as Element | null)?.closest?.<SVGGElement>('[data-mp]');
  if (!g) return;
  e.preventDefault();
  const id = g.dataset.mp ?? null;
  select(selected === id ? null : id, g);
}

function onChangeInput(e: Event): void {
  const t = e.target as HTMLInputElement | null;
  const map = svg();
  if (!t || !map) return;
  if (t.matches('[data-map-planned]')) map.toggleAttribute('data-hide-planned', !t.checked);
  if (t.matches('[data-map-optional]')) map.toggleAttribute('data-hide-optional', !t.checked);
  if (t.matches('[data-map-due]')) map.toggleAttribute('data-due-only', t.checked);
}

let bound = false;
function init(): void {
  if (!document.querySelector('[data-map-root]')) return;
  data = readData();
  selected = null;
  paint();
  if (bound) return;
  bound = true;
  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  document.addEventListener('change', onChangeInput);
  onChange(paint);
  onReviewChange(paint);
}

document.addEventListener('astro:page-load', init);
