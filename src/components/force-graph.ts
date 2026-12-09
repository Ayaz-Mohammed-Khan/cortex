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
      if (n.gap) continue;
      if (this.colorBy === 'memory') n.el.classList.add('m-' + memoryOf(n.id));
      else if (this.colorBy === 'difficulty') n.el.classList.add('d-' + ({ beginner: 1, intermediate: 2, advanced: 3 }[n.difficulty ?? ''] ?? 1));
      else c.style.fill = this.data.phases[n.phase]?.hue ?? 'var(--c-fg-3)';
    }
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
   * The rail graph labels every node, as in the design. To keep labels apart,
   * each one sits on the side facing away from the current lesson: left of
   * nodes to its left, right of nodes to its right, and above or below the
   * ones straight above or below it. The current lesson's label sits on top.
   */
  private placeMiniLabels(): void {
    const c = this.byId.get(this.current);
    const cx = c?.x ?? 0;
    const cy = c?.y ?? 0;
    for (const n of this.nodes) {
      const t = n.el?.querySelector('text');
      if (!t) continue;
      const dx = (n.x ?? 0) - cx;
      const dy = (n.y ?? 0) - cy;
      const gap = n.r + 5;
      let x = 0;
      let y = -gap - 1;
      let anchor = 'middle';
      if (n.id !== this.current) {
        if (Math.abs(dx) > Math.abs(dy) * 0.6) {
          x = dx < 0 ? -gap : gap;
          y = 3.5;
          anchor = dx < 0 ? 'end' : 'start';
        } else if (dy > 0) {
          y = gap + 9;
        }
      }
      t.setAttribute('x', x.toFixed(1));
      t.setAttribute('y', y.toFixed(1));
      t.setAttribute('text-anchor', anchor);
    }
  }

  private applyView(): void {
    this.view.setAttribute('transform', `translate(${this.tx.toFixed(1)},${this.ty.toFixed(1)}) scale(${this.k.toFixed(3)})`);
    this.svg.classList.toggle('zoomed', this.k >= LABEL_ZOOM);
    // Keep label text the same on-screen size at any zoom.
    this.svg.style.setProperty('--fg-ks', String(1 / this.k));
  }

  private fit(smooth = false): void {
    const { w, h } = this.size();
    const xs = this.nodes.map((n) => n.x ?? 0);
    const ys = this.nodes.map((n) => n.y ?? 0);
    if (!xs.length) return;
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    // The rail graph's labels sit beside nodes, so leave room on the sides.
    const pad = this.mini ? 22 : 70;
    const padX = this.mini ? 78 : pad;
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
    for (const l of this.links) {
      const s = (l.source as N).id;
      const t = (l.target as N).id;
      l.el?.classList.toggle('hi', !!focus && (s === focus || t === focus));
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
        <span class="label">${esc(this.data.phases[n.phase]?.name ?? '')} · ${esc(n.track)}</span><h2>${esc(n.name)}</h2>
        <dl class="fg-kv"><dt>Links</dt><dd>${n.deg}</dd><dt>Questions</dt><dd>${n.q || 'None yet'}</dd><dt>Level</dt><dd>${esc(n.difficulty ?? 'Not set')}</dd><dt>Your memory</dt><dd>${esc(MEMORY_LABEL[mem])}</dd></dl>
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
