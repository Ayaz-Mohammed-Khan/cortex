/**
 * Build-time knowledge graph: every published lesson as a node, every resolved
 * wikilink as an edge, and every wikilink that names a lesson that does not
 * exist yet as a GAP (a hollow node). It feeds the `/graph` page, the
 * "Connections" mini graph in the lesson rail, and the learning log.
 *
 * Links are read from the same note records and name index the site's wikilink
 * resolver uses (`./markdown/wikilink-index`), so an edge exists here exactly
 * when the rendered page shows a working link. Code spans and fences are
 * stripped first so `[[...]]` inside code never counts. A link to a track (a
 * category name such as "NumPy & Pandas") is neither an edge nor a gap.
 *
 * Pure apart from reading the synced notes; memoized per build.
 */
import { readFileSync } from 'node:fs';
import type { LoadedSite } from './content';
import type { CategoryNode, TreeNode } from './ingest/types';
import { buildNoteRecords, buildWikilinkIndex } from './markdown/wikilink-index';
import { normalizeName } from './markdown/remark-wikilinks';
import { phases } from '@/data/roadmap';

export interface GraphNode {
  /** The lesson route, also the node id. */
  id: string;
  name: string;
  track: string;
  /** Index into `phases` (roadmap phase of the track), or -1 when unphased. */
  phase: number;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  /** Distinct neighbours (in + out). */
  deg: number;
  /** Questions in the lesson's bank (0 when none). */
  q: number;
  words: number;
}
export interface GraphLink {
  s: string;
  t: string;
}
export interface GraphGap {
  id: string;
  name: string;
  /** Routes of the lessons that link to the missing lesson. */
  from: string[];
}
export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
  gaps: GraphGap[];
  phases: { name: string; hue: string }[];
}

const WIKILINK = /\[\[([^\]|#\n]+)(?:#[^\]|\n]*)?(?:\|[^\]\n]*)?\]\]/g;
const stripCode = (s: string) => s.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]*`/g, ' ');

let cache: GraphData | null = null;

export function buildGraph(site: LoadedSite): GraphData {
  if (cache) return cache;
  const nameIndex = buildWikilinkIndex();
  const records = buildNoteRecords();
  const published = new Set(site.publishedNoteRoutes);

  // Track label and phase per lesson route, from the tree.
  const trackOf = new Map<string, string>();
  const categoryNames = new Set<string>();
  const walk = (nodes: readonly TreeNode[], track: string | null) => {
    for (const n of nodes) {
      if (n.kind === 'category') {
        categoryNames.add(normalizeName(n.displayName));
        walk(n.children, track ?? n.displayName);
      } else if (track) trackOf.set(n.route, track);
    }
  };
  walk(site.tree.children, null);
  const phaseOf = (track: string) => phases.findIndex((p) => p.tracks.includes(track));

  const out = new Map<string, Set<string>>();
  const gapFrom = new Map<string, { name: string; from: Set<string> }>();
  const words = new Map<string, number>();
  for (const rec of records) {
    if (!published.has(rec.route)) continue;
    let body = '';
    try {
      body = readFileSync(rec.realPath, 'utf8');
    } catch {
      continue;
    }
    body = body.replace(/^---[\s\S]*?---/, '');
    const prose = stripCode(body);
    words.set(rec.route, prose.split(/\s+/).filter(Boolean).length);
    const targets = new Set<string>();
    for (const m of prose.matchAll(WIKILINK)) {
      const raw = (m[1] ?? '').trim();
      if (!raw) continue;
      const key = normalizeName(raw);
      const route = nameIndex.get(key);
      if (route && published.has(route)) {
        if (route !== rec.route) targets.add(route);
      } else if (!route && !categoryNames.has(key)) {
        const g = gapFrom.get(key) ?? { name: raw, from: new Set<string>() };
        g.from.add(rec.route);
        gapFrom.set(key, g);
      }
    }
    out.set(rec.route, targets);
  }

  const seen = new Set<string>();
  const links: GraphLink[] = [];
  const nb = new Map<string, Set<string>>();
  const touch = (a: string, b: string) => {
    if (!nb.has(a)) nb.set(a, new Set());
    nb.get(a)!.add(b);
  };
  for (const [s, ts] of out) {
    for (const t of ts) {
      const key = s < t ? `${s}|${t}` : `${t}|${s}`;
      touch(s, t);
      touch(t, s);
      if (seen.has(key)) continue;
      seen.add(key);
      links.push({ s, t });
    }
  }

  const nodes: GraphNode[] = site.entries
    .filter((e) => published.has(e.route))
    .map((e) => {
      const track = trackOf.get(e.route) ?? e.ancestors.at(-1)?.displayName ?? '';
      const entry = site.byRoute.get(e.route);
      const difficulty = entry && entry.kind === 'note' ? entry.entry.data.difficulty : undefined;
      return {
        id: e.route,
        name: e.displayName,
        track,
        phase: phaseOf(track),
        difficulty,
        deg: nb.get(e.route)?.size ?? 0,
        q: site.quizzes.get(e.route)?.questions.length ?? 0,
        words: words.get(e.route) ?? 0,
      };
    });

  const gaps: GraphGap[] = [...gapFrom.entries()]
    .map(([key, g]) => ({ id: `gap:${key}`, name: g.name, from: [...g.from] }))
    .sort((a, b) => b.from.length - a.from.length || a.name.localeCompare(b.name));

  cache = { nodes, links, gaps, phases: phases.map((p) => ({ name: p.name, hue: p.hue })) };
  return cache;
}

/** The lesson's neighbourhood (itself, direct links, and second-degree links),
 *  for the mini graph in the lesson rail. */
export function neighbourhood(graph: GraphData, route: string, cap = 18): GraphData {
  const adj = new Map<string, Set<string>>();
  for (const l of graph.links) {
    if (!adj.has(l.s)) adj.set(l.s, new Set());
    if (!adj.has(l.t)) adj.set(l.t, new Set());
    adj.get(l.s)!.add(l.t);
    adj.get(l.t)!.add(l.s);
  }
  const first = [...(adj.get(route) ?? [])];
  const keep = new Set<string>([route, ...first]);
  for (const f of first) {
    for (const s of adj.get(f) ?? []) {
      if (keep.size >= cap) break;
      keep.add(s);
    }
  }
  const nodes = graph.nodes.filter((n) => keep.has(n.id));
  const links = graph.links.filter((l) => keep.has(l.s) && keep.has(l.t));
  const gaps = graph.gaps.filter((g) => g.from.includes(route)).map((g) => ({ ...g, from: [route] }));
  return { nodes, links, gaps, phases: graph.phases };
}

/** Used by the track listing for category-level counts. */
export function lessonsUnder(cat: CategoryNode): string[] {
  const out: string[] = [];
  const walk = (nodes: readonly TreeNode[]) => {
    for (const n of nodes) {
      if (n.kind === 'note') out.push(n.route);
      else walk(n.children);
    }
  };
  walk(cat.children);
  return out;
}
