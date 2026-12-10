/**
 * Force-directed knowledge graph island (the `/graph` page and the lesson
 * rail's "Connections" mini graph).
 *
 * Behaves like Obsidian's graph view: a live physics simulation (d3-force)
 * where lessons repel each other, links act as springs, and a gentle pull keeps
 * the whole graph centred. Grab any node and drag it: its neighbours follow
 * through the springs, and on release the graph settles again. The background
 * pans with a drag, the wheel (or a pinch) zooms around the pointer, hovering a
 * node lights up its neighbourhood, and a click selects it (full mode) or opens
 * the lesson (mini mode). Double-click always opens the lesson.
 *
 * Markup contract (rendered by the page):
 *   <div data-force-graph data-mode="full|mini" data-current="/notes/...">
 *     <svg data-fg-svg>...</svg>
 *     <script type="application/json" data-graph>{ nodes, links, gaps, phases }</script>
 *   </div>
 * Optional controls inside the root (full mode): `[data-fg-q]` search input,
 * `[data-fg-color]` buttons (phase | memory | difficulty), `[data-fg-gaps]`
 * checkbox, `[data-fg-zoom]` buttons (in | out | reset), and the selection
 * panel `[data-fg-panel]`.
 *
 * Memory colours come from the reader's own store (review schedule and
 * completion), so the same page shows each visitor their own state.
 *
 * Reduced motion: the layout is computed silently and drawn once; dragging
 * still works, because it is the reader's own gesture.
 */
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force';
import { getReview, DAY_MS } from '@/lib/review';
import { isDone } from '@/lib/progress';

interface RawNode {
  id: string;
  name: string;
  track: string;
  phase: number;
  difficulty?: string;
  deg: number;
  q: number;
  words: number;
}
interface RawData {
  nodes: RawNode[];
  links: { s: string; t: string }[];
  gaps: { id: string; name: string; from: string[] }[];
  phases: { name: string; hue: string }[];
}
interface N extends SimulationNodeDatum {
  id: string;
  name: string;
  track: string;
  phase: number;
  difficulty?: string;
  deg: number;
  q: number;
  gap: boolean;
  from: string[];
  r: number;
  /**
   * The colour this node's hover, selection, and highlighted edges use: the
   * node's own colour in the current "Colour by" mode (its part's hue, its
   * memory state, or its level), so the outline matches the dot. Unset for a
   * gap node, which falls back to a neutral grey.
   */
  hl?: string;
  el?: SVGGElement;
}
interface L extends SimulationLinkDatum<N> {
  gap: boolean;
  el?: SVGLineElement;
}
type ColorBy = 'phase' | 'memory' | 'difficulty';
type MemState = 'strong' | 'soon' | 'due' | 'done' | 'none';

const SVG_NS = 'http://www.w3.org/2000/svg';
const LABEL_ZOOM = 1.35;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function memoryOf(route: string): MemState {
  const item = getReview(route);
  if (!item) return isDone(route) ? 'done' : 'none';
  const days = (item.due - Date.now()) / DAY_MS;
  if (days <= 0) return 'due';
  if (days <= 3) return 'soon';
  return 'strong';
}

/** The outline colour for each memory state: the same colour its dot has. */
const MEMORY_HL: Record<MemState, string> = {
  strong: 'var(--c-ok)',
  soon: 'var(--c-accent)',
  due: 'var(--c-warn)',
  done: 'color-mix(in srgb, var(--c-ok) 45%, var(--c-fg-4))',
  none: 'var(--c-fg-3)',
};
const MEMORY_LABEL: Record<MemState, string> = {
  strong: 'Strong, next review in more than 3 days',
  soon: 'Fading, review due within 3 days',
  due: 'Due for review now',
  done: 'Completed, no quiz taken yet',
  none: 'Not started',
};

function reducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// ---- Rail label placement (screen px) ----------------------------------
/** The rail graph's label size (`.lg-wrap .fg-l`) and line pitch. */
const MINI_FONT = 10;
const MINI_LINE = 12;
type MiniSide = 'right' | 'left' | 'top' | 'bottom' | 'tr' | 'tl' | 'br' | 'bl';
/** Each side as a direction from the node: the four sides, then the four corners. */
const MINI_DIRS: Record<MiniSide, [number, number]> = {
  right: [1, 0],
  left: [-1, 0],
  top: [0, -1],
  bottom: [0, 1],
  tr: [0.72, -0.72],
  tl: [-0.72, -0.72],
  br: [0.72, 0.72],
  bl: [-0.72, 0.72],
};
const MINI_SIDES = Object.keys(MINI_DIRS) as MiniSide[];
interface MiniBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  id?: string;
}
/**
 * Where a label of `w` x `hgt` px sits on `side` of a node at `p`, `gap` px
 * from its centre: it starts at the gap and grows away from the node (to
 * the right of a right-hand spot, upwards from a top one), centred on the
 * node along any axis the side does not move on.
 */
function miniBox(side: MiniSide, p: { x: number; y: number }, gap: number, w: number, hgt: number): MiniBox {
  const [ax, ay] = MINI_DIRS[side];
  const x0 = ax > 0 ? p.x + ax * gap : ax < 0 ? p.x + ax * gap - w : p.x - w / 2;
  const y0 = ay > 0 ? p.y + ay * gap : ay < 0 ? p.y + ay * gap - hgt : p.y - hgt / 2;
  return { x0, y0, x1: x0 + w, y1: y0 + hgt };
}
const grow = (b: MiniBox, m: number): MiniBox => ({ x0: b.x0 - m, y0: b.y0 - m, x1: b.x1 + m, y1: b.y1 + m });
/** Distance from a point to the nearest point of a box (0 inside it). */
const boxDist = (b: MiniBox, x: number, y: number): number =>
  Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1));
/** Area two boxes share (0 when apart). */
const overlap = (a: MiniBox, b: MiniBox): number =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
/** Whether a line segment passes through a box (Liang-Barsky clipping). */
function crosses(e: { x1: number; y1: number; x2: number; y2: number }, b: MiniBox): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = e.x2 - e.x1;
  const dy = e.y2 - e.y1;
  const clip = (p: number, q: number): boolean => {
    if (p === 0) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };
  return clip(-dx, e.x1 - b.x0) && clip(dx, b.x1 - e.x1) && clip(-dy, e.y1 - b.y0) && clip(dy, b.y1 - e.y1) && t0 <= t1;
}

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

class ForceGraph {
  private root: HTMLElement;
  private svg: SVGSVGElement;
  private view: SVGGElement;
  private gLinks: SVGGElement;
  private gNodes: SVGGElement;
  private data: RawData;
  private mini: boolean;
  private current: string;
  private nodes: N[] = [];
  private links: L[] = [];
  private byId = new Map<string, N>();
  private adj = new Map<string, Set<string>>();
  private sim: Simulation<N, L> | null = null;
  private k = 1;
  private tx = 0;
  private ty = 0;
  private colorBy: ColorBy = 'phase';
  private showGaps = true;
  private selected: string | null = null;
  private hovered: string | null = null;
  private query = '';
  private fitted = false;
  private pointers = new Map<number, { x: number; y: number }>();
  /** Rail labels: the side and form each one took last frame, its wraps, and a text measurer. */
  private miniPlaced = new Map<string, { side: MiniSide; form: number }>();
  private miniForms = new Map<string, { lines: string[]; w: number }[]>();
  private measure: CanvasRenderingContext2D | null = null;
  private drag: { node: N | null; startX: number; startY: number; moved: boolean; tx0: number; ty0: number; pinch?: { d: number; k: number; cx: number; cy: number } } | null = null;
  private raf = 0;

  constructor(root: HTMLElement) {
    this.root = root;
    this.svg = root.querySelector<SVGSVGElement>('[data-fg-svg]')!;
    this.mini = root.dataset.mode === 'mini';
    this.current = root.dataset.current ?? '';
    const json = root.querySelector<HTMLScriptElement>('script[data-graph]')?.textContent ?? '{}';
    this.data = JSON.parse(json) as RawData;
    this.svg.innerHTML = '';
    this.view = el('g', { class: 'fg-view' });
    this.gLinks = el('g', { class: 'fg-links' });
    this.gNodes = el('g', { class: 'fg-nodes' });
    this.view.append(this.gLinks, this.gNodes);
    this.svg.append(this.view);
    this.build();
    this.bind();
    // Rail labels are measured in the site's face; once it has loaded,
    // measure and place them again (the fallback face is narrower).
    if (this.mini) {
      document.fonts?.ready.then(() => {
        this.measure = null;
        this.miniForms.clear();
        this.placeMiniLabels();
      });
    }
  }

  private size(): { w: number; h: number } {
    const r = this.svg.getBoundingClientRect();
    return { w: Math.max(200, r.width), h: Math.max(160, r.height) };
  }

  private radius(n: N): number {
    if (n.gap) return 4;
    const base = this.mini ? 3.4 : 3.2;
    return base + Math.sqrt(n.deg) * (this.mini ? 1.4 : 1.8) + (n.id === this.current ? 2.5 : 0);
  }

  private build(): void {
    this.sim?.stop();
    const prev = new Map(this.nodes.map((n) => [n.id, n]));
    const raw = this.data;
    const nodes: N[] = raw.nodes.map((n) => {
      const p = prev.get(n.id);
      return { ...n, gap: false, from: [], r: 0, x: p?.x, y: p?.y, vx: p?.vx, vy: p?.vy };
    });
    if (this.showGaps) {
      for (const g of raw.gaps) {
        const p = prev.get(g.id);
        nodes.push({ id: g.id, name: g.name, track: '', phase: -1, deg: g.from.length, q: 0, gap: true, from: g.from, r: 0, x: p?.x, y: p?.y });
      }
    }
    // Deterministic seed: phases fan out around the centre, so the first frame
    // is already organised and every load starts from the same picture.
    const nPhases = Math.max(1, raw.phases.length);
    for (const n of nodes) {
      n.r = this.radius(n);
      if (n.x !== undefined && n.y !== undefined) continue;
      const a = ((n.phase < 0 ? nPhases : n.phase) / (nPhases + 1)) * Math.PI * 2 + hash(n.id) * 0.9;
      const d = (this.mini ? 40 : 160) + hash(n.id + '#') * (this.mini ? 30 : 120);
      n.x = Math.cos(a) * d;
      n.y = Math.sin(a) * d;
    }
    this.byId = new Map(nodes.map((n) => [n.id, n]));
    const links: L[] = raw.links
      .filter((l) => this.byId.has(l.s) && this.byId.has(l.t))
      .map((l) => ({ source: l.s, target: l.t, gap: false }) as unknown as L);
    if (this.showGaps) {
      for (const g of raw.gaps) for (const f of g.from) if (this.byId.has(f)) links.push({ source: f, target: g.id, gap: true } as unknown as L);
    }
    this.adj = new Map();
    for (const l of links) {
      const s = l.source as unknown as string;
      const t = l.target as unknown as string;
      if (!this.adj.has(s)) this.adj.set(s, new Set());
      if (!this.adj.has(t)) this.adj.set(t, new Set());
      this.adj.get(s)!.add(t);
      this.adj.get(t)!.add(s);
    }
    this.nodes = nodes;
    this.links = links;
    this.render();

    const sameTrack = (l: L) => {
      const s = l.source as N;
      const t = l.target as N;
      return s.track && s.track === t.track;
    };
    const sim = forceSimulation<N, L>(nodes)
      .force(
        'link',
        forceLink<N, L>(links)
          .id((d) => d.id)
          .distance((l) => (l.gap ? 34 : sameTrack(l) ? (this.mini ? 34 : 44) : this.mini ? 56 : 96))
          .strength((l) => (l.gap ? 0.5 : sameTrack(l) ? 0.6 : 0.18)),
      )
      .force('charge', forceManyBody<N>().strength(this.mini ? -160 : -150).distanceMax(this.mini ? 260 : 520))
      .force('center', forceCenter(0, 0))
      .force('x', forceX<N>(0).strength(this.mini ? 0.08 : 0.045))
      .force('y', forceY<N>(0).strength(this.mini ? 0.08 : 0.055))
      .force('collide', forceCollide<N>((d) => d.r + (this.mini ? 3 : 5)))
      .velocityDecay(0.38)
      .alphaDecay(0.028);
    this.sim = sim;
    if (reducedMotion()) {
      sim.stop();
      for (let i = 0; i < 320; i++) sim.tick();
      this.paint();
      this.fit();
    } else {
      sim.on('tick', () => this.schedule());
      sim.on('end', () => {
        if (!this.fitted) this.fit(true);
      });
      // Warm start: a few silent ticks so the first visible frame is not a burst.
      sim.tick(40);
      this.fit();
      this.paint();
    }
  }

  private render(): void {
    this.gLinks.textContent = '';
    this.gNodes.textContent = '';
    const top = new Set(
      [...this.nodes]
        .filter((n) => !n.gap)
        .sort((a, b) => b.deg - a.deg)
        // Label roughly one hub per 110px of width (3 on a phone, 12 on a
        // desktop), so permanent labels never pile on top of each other.
        .slice(0, this.mini ? 0 : Math.max(3, Math.min(12, Math.round((this.svg.clientWidth || 1200) / 110))))
        .map((n) => n.id),
    );
    for (const l of this.links) {
      const line = el('line', { class: l.gap ? 'fg-e gap' : 'fg-e' });
      l.el = line;
      this.gLinks.append(line);
    }
    for (const n of this.nodes) {
      const g = el('g', {
        class: `fg-n${n.gap ? ' gap' : ''}${n.id === this.current ? ' cur' : ''}${top.has(n.id) || n.id === this.current ? ' hub' : ''}`,
        tabindex: 0,
        role: 'button',
        'data-id': n.id,
        'aria-label': n.gap ? `${n.name}, not written yet` : n.name,
      });
      const c = el('circle', { r: n.r.toFixed(1) });
      const t = el('text', { class: 'fg-l', y: (-n.r - 6).toFixed(1), 'text-anchor': 'middle' });
      t.textContent = n.name;
      g.append(c, t);
      n.el = g;
      this.gNodes.append(g);
    }
    this.recolor();
    this.applyFocus();
  }

  private recolor(): void {
    for (const n of this.nodes) {
      const c = n.el?.querySelector('circle');
      if (!c || !n.el) continue;
      n.el.classList.remove('m-strong', 'm-soon', 'm-due', 'm-done', 'm-none', 'd-1', 'd-2', 'd-3');
      c.style.removeProperty('fill');
      n.el.style.removeProperty('--hl');
      n.hl = undefined;
      if (n.gap) continue;
      if (this.colorBy === 'memory') {
        const m = memoryOf(n.id);
        n.el.classList.add('m-' + m);
        n.hl = MEMORY_HL[m];
      } else if (this.colorBy === 'difficulty') {
        const d = { beginner: 1, intermediate: 2, advanced: 3 }[n.difficulty ?? ''] ?? 1;
        n.el.classList.add('d-' + d);
        n.hl = `var(--lv-${d})`;
      } else {
        n.hl = this.data.phases[n.phase]?.hue ?? 'var(--c-fg-3)';
        c.style.fill = n.hl;
      }
      n.el.style.setProperty('--hl', n.hl);
    }
    // The edges lit for a hovered or selected node take that node's colour.
    this.applyFocus();
    this.root.querySelectorAll<HTMLElement>('[data-fg-legend]').forEach((lg) => (lg.hidden = lg.dataset.fgLegend !== this.colorBy));
  }

  private schedule(): void {
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.paint();
    });
  }

  private paint(): void {
    for (const l of this.links) {
      const s = l.source as N;
      const t = l.target as N;
      if (!l.el) continue;
      l.el.setAttribute('x1', (s.x ?? 0).toFixed(1));
      l.el.setAttribute('y1', (s.y ?? 0).toFixed(1));
      l.el.setAttribute('x2', (t.x ?? 0).toFixed(1));
      l.el.setAttribute('y2', (t.y ?? 0).toFixed(1));
    }
    for (const n of this.nodes) n.el?.setAttribute('transform', `translate(${(n.x ?? 0).toFixed(1)},${(n.y ?? 0).toFixed(1)})`);
    if (this.mini) this.placeMiniLabels();
  }

  /**
   * The rail graph labels every node, as in the design, in a rail about
   * 220px wide with names up to 46 characters long. So each label is placed,
   * not just set beside its node: the current lesson's first (it always
   * shows, preferring the top), then the others by number of links. Each
   * label tries eight spots around its node (four sides, four corners) and
   * up to three forms (one line, or wrapped onto two or three lines at the
   * spaces that make it narrowest), and keeps the spot that best avoids, in
   * order of cost: running past the rail's edge, covering a label already
   * placed, covering another node's dot, sitting nearer another node than
   * its own (so it would read as that node's), and lying across an edge. It
   * prefers fewer lines, a side over a corner, the side facing away from the
   * current lesson, and the spot it had on the last frame (so labels do not
   * flicker while the graph settles). A label that still cannot sit clear is
   * hidden until its node is hovered or focused; its name stays in the
   * node's accessible name either way. Measured over all 59 lessons: no
   * label runs past the rail or onto another, and about 6% wait for hover.
   */
  private placeMiniLabels(): void {
    const { w, h } = this.size();
    const k = this.k || 1;
    const at = (n: N) => ({ x: this.tx + (n.x ?? 0) * k, y: this.ty + (n.y ?? 0) * k });
    const dots: MiniBox[] = this.nodes.map((n) => {
      const p = at(n);
      const r = n.r * k + 1.5;
      return { x0: p.x - r, y0: p.y - r, x1: p.x + r, y1: p.y + r, id: n.id };
    });
    const edges = this.links.map((l) => {
      const s = at(l.source as N);
      const t = at(l.target as N);
      return { x1: s.x, y1: s.y, x2: t.x, y2: t.y };
    });
    const cur = this.byId.get(this.current);
    const cp = cur ? at(cur) : { x: w / 2, y: h / 2 };
    const order = [...this.nodes].sort((a, b) =>
      a.id === this.current ? -1 : b.id === this.current ? 1 : b.deg - a.deg || a.name.localeCompare(b.name),
    );
    const placed: MiniBox[] = [];
    for (const n of order) {
      const t = n.el?.querySelector('text');
      if (!t) continue;
      const p = at(n);
      const gap = n.r * k + 4;
      const isCur = n.id === this.current;
      // The direction away from the current lesson (straight up for its own label).
      const dx = p.x - cp.x;
      const dy = p.y - cp.y;
      const len = Math.hypot(dx, dy);
      const [ux, uy] = isCur || len < 1 ? [0, -1] : [dx / len, dy / len];
      const prev = this.miniPlaced.get(n.id);
      const forms = this.labelForms(n);
      let best: { side: MiniSide; form: number; box: MiniBox; score: number; out: number; hit: number; dot: number; misread: number } | null = null;
      for (let fi = 0; fi < forms.length; fi++) {
        const f = forms[fi]!;
        for (const side of MINI_SIDES) {
          const box = miniBox(side, p, gap, f.w, f.lines.length * MINI_LINE);
          const out = Math.max(0, 3 - box.x0) + Math.max(0, box.x1 - (w - 3)) + Math.max(0, 3 - box.y0) + Math.max(0, box.y1 - (h - 3));
          const padded = grow(box, 2);
          let hit = 0;
          for (const q of placed) hit += overlap(padded, q);
          const near = grow(box, 1);
          let dot = 0;
          // A label must read as its own node's: no other dot may sit
          // nearer to it (within 4px of its own node's distance).
          const own = boxDist(box, p.x, p.y);
          let misread = 0;
          for (const d of dots) {
            if (d.id === n.id) continue;
            dot += overlap(near, d);
            const other = boxDist(box, (d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2);
            if (other < own + 4) misread += own + 4 - other;
          }
          let score = out * 400 + hit * 6 + dot * 8 + (misread > 0 ? 60 + misread * 12 : 0);
          for (const e of edges) if (crosses(e, box)) score += 40;
          // Prefer the side facing away from the current lesson (0 to 28),
          // a plain side over a corner, one line over a wrap, and last
          // frame's spot.
          const [ax, ay] = MINI_DIRS[side];
          score += (1 - (ax * ux + ay * uy) / Math.hypot(ax, ay)) * (isCur ? 20 : 14) + (ax && ay ? 6 : 0) + fi * 30;
          if (prev && prev.side === side && prev.form === fi) score -= 25;
          if (!best || score < best.score) best = { side, form: fi, box, score, out, hit, dot, misread };
        }
      }
      if (!best) continue;
      // No label may run past the rail, onto another label, over a dot, or
      // nearer another node than its own; the current lesson's always shows.
      const hidden = !isCur && (best.out > 1 || best.hit > 3 || best.dot > 6 || best.misread > 2);
      this.miniPlaced.set(n.id, { side: best.side, form: best.form });
      t.classList.toggle('off', hidden);
      if (!hidden) placed.push(best.box);
      const lines = forms[best.form]!.lines;
      const key = `${best.side}|${lines.join('\n')}|${k.toFixed(3)}|${gap.toFixed(1)}`;
      if (t.dataset.place !== key) {
        t.dataset.place = key;
        this.writeLabel(t, lines, best.side, gap, k);
      }
    }
  }

  /** A label's forms: one line, then the narrowest two- and three-line wraps. Widths are on-screen px. */
  private labelForms(n: N): { lines: string[]; w: number }[] {
    const cached = this.miniForms.get(n.id);
    if (cached) return cached;
    // Wrap points are the spaces, except around a lone "&" (kept with the
    // word after it) or a spaced dash (kept with the word before it), so no
    // line is just a symbol: "Assumptions" / "& Diagnostics", "Matrices -" / "Computation".
    const words: string[] = [];
    for (const tok of n.name.split(/\s+/).filter(Boolean)) {
      const last = words.length - 1;
      if (last >= 0 && (words[last] === '&' || /^[-–]$/.test(tok))) words[last] += ` ${tok}`;
      else words.push(tok);
    }
    const width = (s: string) => this.textWidth(s);
    const forms: string[][] = [[n.name]];
    const join = (a: number, b: number) => words.slice(a, b).join(' ');
    let two: string[] | null = null;
    for (let i = 1; i < words.length; i++) {
      const c = [join(0, i), join(i, words.length)];
      if (!two || Math.max(...c.map(width)) < Math.max(...two.map(width))) two = c;
    }
    if (two) forms.push(two);
    let three: string[] | null = null;
    for (let i = 1; i < words.length - 1; i++) {
      for (let j = i + 1; j < words.length; j++) {
        const c = [join(0, i), join(i, j), join(j, words.length)];
        if (!three || Math.max(...c.map(width)) < Math.max(...three.map(width))) three = c;
      }
    }
    if (three) forms.push(three);
    const out = forms.map((lines) => ({ lines, w: Math.max(...lines.map(width)) }));
    this.miniForms.set(n.id, out);
    return out;
  }

  /** On-screen width of a rail label line (canvas, in the label's own face). */
  private textWidth(s: string): number {
    if (!this.measure) {
      const ctx = document.createElement('canvas').getContext('2d');
      if (!ctx) return s.length * 5.4;
      const probe = this.gNodes.querySelector('text');
      ctx.font = `500 ${MINI_FONT}px ${probe ? getComputedStyle(probe).fontFamily : 'system-ui, sans-serif'}`;
      this.measure = ctx;
    }
    return this.measure.measureText(s).width;
  }

  /** Write a placed label as one tspan per line, offsets in graph units (matches `miniBox`). */
  private writeLabel(t: SVGTextElement, lines: string[], side: MiniSide, gap: number, k: number): void {
    const n = lines.length;
    const [ax, ay] = MINI_DIRS[side];
    const anchor = ax > 0 ? 'start' : ax < 0 ? 'end' : 'middle';
    const x = ax * gap;
    // Baselines in screen px (a 12px line puts a 10px baseline 9px down):
    // stacked upwards from the gap above the node, downwards from the gap
    // below it, or centred on it.
    const base = (i: number) =>
      ay < 0 ? ay * gap - 2.5 - (n - 1 - i) * MINI_LINE : ay > 0 ? ay * gap + 9 + i * MINI_LINE : 3.5 + (i - (n - 1) / 2) * MINI_LINE;
    t.setAttribute('text-anchor', anchor);
    t.removeAttribute('x');
    t.removeAttribute('y');
    t.textContent = '';
    lines.forEach((line, i) => {
      const s = el('tspan', { x: (x / k).toFixed(2), y: (base(i) / k).toFixed(2) });
      s.textContent = line;
      t.append(s);
    });
  }

  private applyView(): void {
    this.view.setAttribute('transform', `translate(${this.tx.toFixed(1)},${this.ty.toFixed(1)}) scale(${this.k.toFixed(3)})`);
    this.svg.classList.toggle('zoomed', this.k >= LABEL_ZOOM);
    // Keep label text the same on-screen size at any zoom.
    this.svg.style.setProperty('--fg-ks', String(1 / this.k));
    // Rail labels are placed in screen space, so a new view places them again.
    if (this.mini) this.placeMiniLabels();
  }

  private fit(smooth = false): void {
    const { w, h } = this.size();
    const xs = this.nodes.map((n) => n.x ?? 0);
    const ys = this.nodes.map((n) => n.y ?? 0);
    if (!xs.length) return;
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    // The rail graph places each label on the freest side of its node
    // (placeMiniLabels), so its nodes can spread across most of the rail;
    // the margin keeps a one-line label beside an edge node legible.
    const pad = this.mini ? 26 : 70;
    const padX = this.mini ? 36 : pad;
    const reserve = !this.mini && w > 900 ? 300 : 0;
    const k = Math.min((w - reserve - padX * 2) / Math.max(1, maxX - minX), (h - pad * 2) / Math.max(1, maxY - minY), this.mini ? 1.3 : 1.6);
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    const target = { k, tx: (w - reserve) / 2 + reserve - cx * k, ty: h / 2 - cy * k };
    if (!smooth || reducedMotion()) {
      this.k = target.k;
      this.tx = target.tx;
      this.ty = target.ty;
      this.applyView();
    } else {
      const from = { k: this.k, tx: this.tx, ty: this.ty };
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / 420);
        const e = 1 - Math.pow(1 - p, 3);
        this.k = from.k + (target.k - from.k) * e;
        this.tx = from.tx + (target.tx - from.tx) * e;
        this.ty = from.ty + (target.ty - from.ty) * e;
        this.applyView();
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    this.fitted = true;
  }

  private toGraph(px: number, py: number): { x: number; y: number } {
    const r = this.svg.getBoundingClientRect();
    return { x: (px - r.left - this.tx) / this.k, y: (py - r.top - this.ty) / this.k };
  }

  private zoomAt(factor: number, px: number, py: number): void {
    const r = this.svg.getBoundingClientRect();
    const k = Math.min(4, Math.max(0.25, this.k * factor));
    const f = k / this.k;
    const sx = px - r.left, sy = py - r.top;
    this.tx = sx - (sx - this.tx) * f;
    this.ty = sy - (sy - this.ty) * f;
    this.k = k;
    this.applyView();
  }

  private nodeFromEvent(e: Event): N | null {
    const g = (e.target as Element | null)?.closest?.('.fg-n');
    return g ? (this.byId.get(g.getAttribute('data-id') ?? '') ?? null) : null;
  }

  private bind(): void {
    const svg = this.svg;
    svg.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      svg.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const node = this.nodeFromEvent(e);
      if (this.pointers.size === 2 && !this.mini) {
        const [a, b] = [...this.pointers.values()];
        this.drag = { node: null, startX: 0, startY: 0, moved: true, tx0: this.tx, ty0: this.ty, pinch: { d: Math.hypot(a!.x - b!.x, a!.y - b!.y), k: this.k, cx: (a!.x + b!.x) / 2, cy: (a!.y + b!.y) / 2 } };
        return;
      }
      this.drag = { node, startX: e.clientX, startY: e.clientY, moved: false, tx0: this.tx, ty0: this.ty };
      if (node) {
        node.fx = node.x;
        node.fy = node.y;
        this.sim?.alphaTarget(0.28).restart();
        svg.classList.add('dragging');
      } else svg.classList.add('panning');
    });
    svg.addEventListener('pointermove', (e) => {
      if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const d = this.drag;
      if (!d) {
        const n = this.nodeFromEvent(e);
        this.setHover(n ? n.id : null);
        return;
      }
      if (d.pinch && this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        const target = Math.min(4, Math.max(0.25, d.pinch.k * (dist / Math.max(1, d.pinch.d))));
        this.zoomAt(target / this.k, d.pinch.cx, d.pinch.cy);
        return;
      }
      if (Math.abs(e.clientX - d.startX) + Math.abs(e.clientY - d.startY) > 3) d.moved = true;
      if (d.node) {
        const p = this.toGraph(e.clientX, e.clientY);
        d.node.fx = p.x;
        d.node.fy = p.y;
        if (reducedMotion()) {
          d.node.x = p.x;
          d.node.y = p.y;
          this.paint();
        }
      } else if (!this.mini) {
        this.tx = d.tx0 + (e.clientX - d.startX);
        this.ty = d.ty0 + (e.clientY - d.startY);
        this.applyView();
      }
    });
    const end = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      const d = this.drag;
      if (!d) return;
      if (d.pinch) {
        if (this.pointers.size === 0) this.drag = null;
        return;
      }
      this.drag = null;
      svg.classList.remove('dragging', 'panning');
      if (d.node) {
        d.node.fx = null;
        d.node.fy = null;
        this.sim?.alphaTarget(0);
        if (!d.moved) this.activate(d.node);
      } else if (!d.moved && !this.mini) this.select(null);
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
    svg.addEventListener('pointerleave', () => {
      if (!this.drag) this.setHover(null);
    });
    svg.addEventListener('dblclick', (e) => {
      const n = this.nodeFromEvent(e);
      if (n && !n.gap) window.location.href = n.id;
    });
    if (!this.mini) {
      svg.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          this.zoomAt(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY);
        },
        { passive: false },
      );
    }
    svg.addEventListener('keydown', (e) => {
      const n = this.nodeFromEvent(e);
      if (!n) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.activate(n);
      }
    });
    svg.addEventListener('focusin', (e) => {
      const n = this.nodeFromEvent(e);
      if (n) this.setHover(n.id);
    });
    svg.addEventListener('focusout', () => this.setHover(null));

    // Full-mode controls.
    const q = this.root.querySelector<HTMLInputElement>('[data-fg-q]');
    q?.addEventListener('input', () => {
      this.query = q.value.trim().toLowerCase();
      this.applyFocus();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-fg-color]').forEach((b) =>
      b.addEventListener('click', () => {
        this.colorBy = (b.dataset.fgColor as ColorBy) ?? 'phase';
        this.root.querySelectorAll('[data-fg-color]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        this.recolor();
      }),
    );
    const gaps = this.root.querySelector<HTMLInputElement>('[data-fg-gaps]');
    gaps?.addEventListener('change', () => {
      this.showGaps = gaps.checked;
      if (this.selected?.startsWith('gap:')) this.select(null);
      this.build();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-fg-zoom]').forEach((b) =>
      b.addEventListener('click', () => {
        const r = this.svg.getBoundingClientRect();
        const z = b.dataset.fgZoom;
        if (z === 'reset') {
          this.select(null);
          this.fit(true);
        } else this.zoomAt(z === 'in' ? 1.25 : 0.8, r.left + r.width / 2, r.top + r.height / 2);
      }),
    );
    this.root.querySelector('[data-fg-panel]')?.addEventListener('click', (e) => {
      const t = (e.target as Element).closest<HTMLElement>('[data-fg-pick]');
      if (t) {
        e.preventDefault();
        this.select(t.dataset.fgPick ?? null);
      }
      if ((e.target as Element).closest('[data-fg-close]')) this.select(null);
    });

    const focus = new URLSearchParams(window.location.search).get('focus');
    if (focus && this.byId.has(focus)) this.select(focus);
  }

  private activate(n: N): void {
    if (this.mini) {
      if (!n.gap && n.id !== this.current) window.location.href = n.id;
      return;
    }
    this.select(this.selected === n.id ? null : n.id);
  }

  private setHover(id: string | null): void {
    if (this.hovered === id) return;
    this.hovered = id;
    this.applyFocus();
  }

  private applyFocus(): void {
    const focus = this.hovered ?? this.selected;
    const nb = focus ? new Set([focus, ...(this.adj.get(focus) ?? [])]) : null;
    this.svg.classList.toggle('focusing', !!nb);
    this.svg.classList.toggle('searching', !!this.query && !nb);
    for (const n of this.nodes) {
      const g = n.el;
      if (!g) continue;
      g.classList.toggle('hi', !!nb && nb.has(n.id));
      g.classList.toggle('sel', n.id === this.selected);
      g.classList.toggle('match', !!this.query && n.name.toLowerCase().includes(this.query));
    }
    const hl = focus ? this.byId.get(focus)?.hl : undefined;
    for (const l of this.links) {
      const s = (l.source as N).id;
      const t = (l.target as N).id;
      const lit = !!focus && (s === focus || t === focus);
      l.el?.classList.toggle('hi', lit);
      // A lit edge is drawn in the focused node's colour, never the site accent.
      if (lit && hl) l.el?.style.setProperty('--hl', hl);
      else l.el?.style.removeProperty('--hl');
    }
  }

  private select(id: string | null): void {
    this.selected = id;
    this.applyFocus();
    const panel = this.root.querySelector<HTMLElement>('[data-fg-panel]');
    if (!panel) return;
    if (!id) {
      panel.hidden = true;
      return;
    }
    const n = this.byId.get(id);
    if (!n) return;
    const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
    const nbs = [...(this.adj.get(id) ?? [])].map((x) => this.byId.get(x)).filter((x): x is N => !!x);
    const list = nbs
      .slice(0, 14)
      .map((m) => `<li><button type="button" data-fg-pick="${esc(m.id)}"><span class="sw" style="--c:${m.gap ? 'transparent' : this.data.phases[m.phase]?.hue ?? 'var(--c-fg-3)'}"></span>${esc(m.name)}${m.gap ? '<span class="label">not written</span>' : ''}</button></li>`)
      .join('');
    if (n.gap) {
      panel.innerHTML = `<button type="button" class="ib fg-x" data-fg-close aria-label="Close">×</button>
        <span class="label">Gap · not written yet</span><h2>${esc(n.name)}</h2>
        <p class="fg-p">Linked from ${n.from.length} ${n.from.length === 1 ? 'lesson' : 'lessons'}, but no lesson exists yet. Writing it connects them.</p>
        <ul class="fg-list">${list}</ul>`;
    } else {
      const mem = memoryOf(n.id);
      panel.innerHTML = `<button type="button" class="ib fg-x" data-fg-close aria-label="Close">×</button>
        <span class="label">${esc(this.data.phases[n.phase]?.name ?? '')}</span><h2>${esc(n.name)}</h2>
        <dl class="fg-kv"><dt>Track</dt><dd>${esc(n.track)}</dd><dt>Links</dt><dd>${n.deg}</dd><dt>Questions</dt><dd>${n.q || 'None yet'}</dd><dt>Level</dt><dd>${esc(n.difficulty ?? 'Not set')}</dd><dt>Your memory</dt><dd>${esc(MEMORY_LABEL[mem])}</dd></dl>
        ${list ? `<p class="label">Connected</p><ul class="fg-list">${list}</ul>` : ''}
        <a class="btn pri" href="${esc(n.id)}">Open lesson →</a>`;
    }
    panel.hidden = false;
  }

  destroy(): void {
    this.sim?.stop();
    if (this.raf) cancelAnimationFrame(this.raf);
  }
}

const live: ForceGraph[] = [];

function init(): void {
  document.querySelectorAll<HTMLElement>('[data-force-graph]:not([data-fg-ready])').forEach((root) => {
    root.setAttribute('data-fg-ready', '');
    try {
      live.push(new ForceGraph(root));
    } catch (err) {
      console.warn('[force-graph] could not start', err);
    }
  });
}

document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', () => {
  live.splice(0).forEach((g) => g.destroy());
});
