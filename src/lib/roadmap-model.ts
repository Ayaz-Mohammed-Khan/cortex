/**
 * Roadmap model: a subject's syllabus resolved against the published notes.
 *
 * The syllabus is declared as data (`src/data/roadmap.ts`: a spine of tracks,
 * each with topics and concept bullets, grouped into phases). This module
 * turns that declaration into what the subject page and its map render:
 *
 *   - every track and topic resolved to the page it should open (a note, or
 *     for a track its category), matched case-insensitively by Display_Name
 *     with the optional `match` override, so a topic lights up as soon as a
 *     note with that name is published, with no edit here;
 *   - every concept bullet deep-linked to the heading that covers it, using
 *     the subject-agnostic matcher in `@/lib/syllabus` over the real heading
 *     slugs (each note is rendered once to read them);
 *   - prerequisites from the single source of truth (`@/data/prerequisites`);
 *   - the map geometry: one row per track down a central spine, its topics
 *     as pills balanced left and right, part headings between phases.
 *
 *   - each published lesson's tier and level (`lessonMeta`): optional when
 *     every topic that opens it is `tier: 'advanced'`, and its level from
 *     its own frontmatter `difficulty` when set, else from its topic. The
 *     map, curriculum tiles, track page, lesson header, and catalog all read
 *     this one map, so a lesson shows the same level and tier everywhere.
 *
 * It replaces the computation that used to live in the old `/roadmap` page,
 * keeping its guarantees: a phase naming an unknown track, or a track in two
 * phases, fails the build; an explicit `match` or `at` override that matches
 * nothing is reported in the build log, as is the matcher's reach, and so is
 * a lesson whose frontmatter `difficulty` disagrees with its roadmap topic.
 *
 * The result is memoized per roadmap, so the subject and map pages share one
 * pass over the notes.
 */
import { renderNote, type LoadedSite } from '@/lib/content';
import { MIN_HEADING_DEPTH } from '@/lib/toc';
import { matchTopicPrepared, preparePool } from '@/lib/syllabus/match';
import type { Candidate, PreparedPool } from '@/lib/syllabus/match';
import { conceptLabel } from '@/data/roadmap';
import type { Difficulty, Phase, Step, Tier, Topic } from '@/data/roadmap';
import { prerequisitesFor } from '@/data/prerequisites';
import type { CategoryNode, TreeNode } from '@/lib/ingest/types';

export interface ConceptLink {
  text: string;
  /** `route#heading` when the matcher placed the bullet in a real section. */
  href?: string;
}
export interface PrereqRef {
  label: string;
  href: string | null;
}
/** One clickable thing on the map: a track or one of its topics. */
export interface MapItem {
  id: string;
  kind: 'track' | 'topic';
  label: string;
  /** The page it opens: a note route, or a category route for a track. */
  href: string | null;
  linkKind: 'note' | 'category' | null;
  tier: Tier;
  difficulty?: Difficulty;
  prerequisites: PrereqRef[];
  concepts: ConceptLink[];
  /** Topics only: the id of the track it belongs to. */
  track?: string;
}
export interface MapTrack extends MapItem {
  kind: 'track';
  /** 1-based position in study order. */
  no: number;
  /** 0-based index of its phase ("Part n" is `part + 1`). */
  part: number;
  /** The track's published lessons, in nav order. */
  lessons: { route: string; name: string }[];
  /** How many of those lessons are optional (see `LessonMeta.tier`). */
  optional: number;
  topics: MapItem[];
}
/** What the roadmap says about one published lesson. */
export interface LessonMeta {
  /** `'advanced'` is shown to readers as "Optional": safe to skip on a first pass. */
  tier: Tier;
  /** Its frontmatter `difficulty` when set (what the lesson page shows), else its topic's. */
  difficulty?: Difficulty;
}
export interface MapPill {
  item: MapItem;
  x: number;
  y: number;
  w: number;
  side: -1 | 1;
}
export interface MapRow {
  track: MapTrack;
  cy: number;
  pills: MapPill[];
  /** True when the title is long enough to need the compact size. */
  longTitle: boolean;
}
export interface MapLayout {
  W: number;
  H: number;
  sx: number;
  nodeW: number;
  nodeH: number;
  pillH: number;
  busOff: number;
  rows: MapRow[];
  heads: { y: number; name: string; part: number }[];
}
export interface RoadmapModel {
  parts: { name: string; hue: string; tracks: MapTrack[] }[];
  tracks: MapTrack[];
  /** Every map item by id, for the side panel's JSON payload. */
  items: Record<string, MapItem>;
  layout: MapLayout;
  /** Distinct note routes the syllabus links to (the progress denominator). */
  lessonRoutes: string[];
  /** Tier and level of every published lesson on the map, by route. */
  lessonMeta: Record<string, LessonMeta>;
}

interface Roadmap {
  spine: Step[];
  phases: Phase[];
}

const cache = new Map<Roadmap, Promise<RoadmapModel>>();

/** Build (once per roadmap) the resolved model for a subject's roadmap. */
export function buildRoadmapModel(site: LoadedSite, roadmap: Roadmap): Promise<RoadmapModel> {
  let p = cache.get(roadmap);
  if (!p) {
    p = build(site, roadmap);
    cache.set(roadmap, p);
  }
  return p;
}

async function build(site: LoadedSite, { spine, phases }: Roadmap): Promise<RoadmapModel> {
  // ---- Name -> route indexes over the published tree (notes win for topics,
  // categories win for tracks; see `targetFor`).
  const categoryRoutes = new Map<string, string>();
  const categoryNodes = new Map<string, CategoryNode>();
  const noteRoutes = new Map<string, string>();
  const noteNameByRoute = new Map<string, string>();
  const indexTree = (nodes: readonly TreeNode[]) => {
    for (const node of nodes) {
      const key = node.displayName.trim().toLowerCase();
      if (node.kind === 'category') {
        if (!categoryRoutes.has(key)) {
          categoryRoutes.set(key, node.route);
          categoryNodes.set(key, node);
        }
        indexTree(node.children);
      } else {
        if (!noteRoutes.has(key)) noteRoutes.set(key, node.route);
        noteNameByRoute.set(node.route, node.displayName);
      }
    }
  };
  indexTree(site.tree.children);

  // ---- Heading pools, from each note's real rendered heading slugs.
  const sectionsByRoute = new Map<string, Candidate<string>[]>();
  for (const data of site.byRoute.values()) {
    if (data.kind !== 'note') continue;
    const rendered = await renderNote(data.entry);
    sectionsByRoute.set(
      data.route,
      rendered.headings
        .filter((h) => h.depth >= MIN_HEADING_DEPTH)
        .map((h) => ({
          text: h.text,
          ref: `${data.route}#${h.slug}`,
          group: data.route,
          groupTitle: data.content.displayName,
          depth: h.depth,
        })),
    );
  }
  const poolByRoute = new Map<string, PreparedPool<string>>();
  const poolByCategory = new Map<string, PreparedPool<string>>();
  const collect = (node: CategoryNode): Candidate<string>[] => {
    const acc: Candidate<string>[] = [];
    for (const child of node.children) {
      if (child.kind === 'category') {
        acc.push(...collect(child));
        continue;
      }
      const own = sectionsByRoute.get(child.route) ?? [];
      poolByRoute.set(child.route, preparePool(own));
      acc.push(...own);
    }
    poolByCategory.set(node.route, preparePool(acc));
    return acc;
  };
  collect(site.tree);

  const unresolved: string[] = [];
  const deadAnchors: string[] = [];
  let linkable = 0;
  let deepLinked = 0;

  const targetFor = (t: { label: string; match?: string }, preferCategory: boolean) => {
    const key = (t.match ?? t.label).trim().toLowerCase();
    const note = noteRoutes.get(key);
    const category = categoryRoutes.get(key);
    if (preferCategory ? category : note) {
      return preferCategory
        ? { href: category!, linkKind: 'category' as const }
        : { href: note!, linkKind: 'note' as const };
    }
    if (preferCategory ? note : category) {
      return preferCategory
        ? { href: note!, linkKind: 'note' as const }
        : { href: category!, linkKind: 'category' as const };
    }
    if (t.match) unresolved.push(`${t.label} -> ${t.match}`);
    return { href: null, linkKind: null };
  };
  const prereqs = (name: string, isTrack: boolean): PrereqRef[] =>
    prerequisitesFor(name, isTrack).map((label) => {
      const key = label.trim().toLowerCase();
      return { label, href: noteRoutes.get(key) ?? categoryRoutes.get(key) ?? null };
    });
  const conceptsFor = (
    label: string,
    concepts: Step['concepts'],
    target: { href: string | null; linkKind: 'note' | 'category' | null },
  ): ConceptLink[] => {
    const pool =
      target.linkKind === 'note'
        ? poolByRoute.get(target.href!)
        : target.linkKind === 'category'
          ? poolByCategory.get(target.href!)
          : undefined;
    return concepts.map((c) => {
      const text = conceptLabel(c);
      if (!pool) return { text };
      linkable++;
      const query = typeof c === 'string' ? text : c.at;
      const hit = matchTopicPrepared(query, pool, { requireUnique: target.linkKind === 'category' });
      if (!hit) {
        if (typeof c !== 'string') deadAnchors.push(`${label}: "${c.label}" -> at "${c.at}"`);
        return { text };
      }
      deepLinked++;
      return { text, href: hit.ref };
    });
  };

  // ---- Phases must cover the spine exactly once each.
  const partOf = new Map<string, number>();
  phases.forEach((p, i) => {
    for (const label of p.tracks) {
      if (!spine.some((s) => s.label === label)) throw new Error(`[roadmap] phase "${p.name}" names unknown track "${label}"`);
      if (partOf.has(label)) throw new Error(`[roadmap] track "${label}" is in two phases`);
      partOf.set(label, i);
    }
  });
  const missing = spine.filter((s) => !partOf.has(s.label));
  if (missing.length > 0) {
    throw new Error(`[roadmap] ${missing.length} track(s) missing from phases: ${missing.map((s) => s.label).join(', ')}`);
  }

  // ---- Tracks and topics.
  const items: Record<string, MapItem> = {};
  const notesUnder = (cat: CategoryNode | undefined) => {
    const out: { route: string; name: string }[] = [];
    const walk = (nodes: readonly TreeNode[]) => {
      for (const n of nodes) {
        if (n.kind === 'note') out.push({ route: n.route, name: n.displayName });
        else walk(n.children);
      }
    };
    if (cat) walk(cat.children);
    return out;
  };
  const tracks: MapTrack[] = spine.map((step, i) => {
    const id = `t${i + 1}`;
    const target = targetFor(step, true);
    const cat = categoryNodes.get((step.match ?? step.label).trim().toLowerCase());
    const topicOf = (t: Topic, j: number): MapItem => {
      const tt = targetFor(t, false);
      return {
        id: `${id}-${j + 1}`,
        kind: 'topic',
        label: t.label,
        ...tt,
        tier: t.tier ?? 'core',
        difficulty: t.difficulty,
        prerequisites: prereqs(t.match ?? t.label, false),
        concepts: conceptsFor(t.label, t.concepts, tt),
        track: id,
      };
    };
    const declared = [...(step.left ?? []), ...(step.right ?? [])].map(topicOf);
    // Lessons published in the track's folder but not named by the syllabus
    // still belong on the map, so nothing written is ever left off it.
    const lessons = notesUnder(cat);
    const covered = new Set(declared.map((t) => t.href));
    const extra: MapItem[] = lessons
      .filter((l) => !covered.has(l.route))
      .map((l, k) => ({
        id: `${id}-x${k + 1}`,
        kind: 'topic',
        label: l.name,
        href: l.route,
        linkKind: 'note',
        tier: 'core',
        prerequisites: prereqs(l.name, false),
        concepts: [],
        track: id,
      }));
    const track: MapTrack = {
      id,
      kind: 'track',
      label: step.label,
      ...target,
      tier: step.tier ?? 'core',
      difficulty: step.difficulty,
      prerequisites: prereqs(step.label, true),
      concepts: conceptsFor(step.label, step.concepts, target),
      no: i + 1,
      part: partOf.get(step.label)!,
      lessons,
      optional: 0,
      topics: [...declared, ...extra],
    };
    items[id] = track;
    for (const t of track.topics) items[t.id] = t;
    return track;
  });

  // ---- Each published lesson's tier and level. A lesson is optional only
  // when every item that opens it is optional (one core topic is enough to
  // make it core). Its own frontmatter `difficulty` wins over the roadmap's,
  // because the lesson page shows the frontmatter; the item then shows that
  // level too, and any disagreement is named in the build log.
  const lessonMeta: Record<string, LessonMeta> = {};
  const levelMismatch: string[] = [];
  const ownLevel = (route: string): Difficulty | undefined => {
    const d = site.byRoute.get(route);
    return d && d.kind === 'note' ? d.entry.data.difficulty : undefined;
  };
  for (const it of Object.values(items)) {
    if (it.linkKind !== 'note' || !it.href) continue;
    const own = ownLevel(it.href);
    if (own && it.difficulty && own !== it.difficulty) {
      levelMismatch.push(`${noteNameByRoute.get(it.href) ?? it.href}: roadmap ${it.difficulty}, frontmatter ${own}`);
    }
    const prev = lessonMeta[it.href];
    lessonMeta[it.href] = {
      tier: prev?.tier === 'core' ? 'core' : it.tier,
      difficulty: own ?? prev?.difficulty ?? it.difficulty,
    };
  }
  for (const t of tracks) {
    for (const l of t.lessons) lessonMeta[l.route] ??= { tier: 'core', difficulty: ownLevel(l.route) };
    t.optional = t.lessons.filter((l) => lessonMeta[l.route]!.tier === 'advanced').length;
  }
  for (const it of Object.values(items)) {
    if (it.linkKind === 'note' && it.href) it.difficulty = lessonMeta[it.href]!.difficulty;
  }
  if (levelMismatch.length > 0) {
    console.warn(
      `[roadmap] ${levelMismatch.length} lesson(s) set a different difficulty in frontmatter than their roadmap topic (the lesson's own value is shown):\n  ${[...new Set(levelMismatch)].join('\n  ')}`,
    );
  }

  if (unresolved.length > 0) {
    console.warn(`[roadmap] ${unresolved.length} topic(s) have a "match" that resolves to no note or category:\n  ${[...new Set(unresolved)].join('\n  ')}`);
  }
  if (deadAnchors.length > 0) {
    console.warn(`[roadmap] ${deadAnchors.length} concept(s) declare an "at" override that matches nothing:\n  ${deadAnchors.join('\n  ')}`);
  }
  const all = Object.values(items);
  const pct = linkable > 0 ? Math.round((deepLinked / linkable) * 100) : 0;
  console.log(
    `[roadmap] ${all.length} items, ${all.filter((n) => n.href).length} linked ` +
      `(${all.filter((n) => n.linkKind === 'note').length} to a note). ` +
      `${deepLinked}/${linkable} bullets auto-linked to a heading (${pct}%). ` +
      'Run `npm run audit:syllabus` for the mapping report.',
  );

  const lessonRoutes = [
    ...new Set([...tracks.flatMap((t) => t.lessons.map((l) => l.route)), ...all.filter((n) => n.linkKind === 'note' && n.href).map((n) => n.href!)]),
  ];
  return {
    parts: phases.map((p, i) => ({ name: p.name, hue: p.hue, tracks: tracks.filter((t) => t.part === i) })),
    tracks,
    items,
    layout: layoutFor(phases, tracks),
    lessonRoutes,
    lessonMeta,
  };
}

// ---- Map geometry (SVG user units; the viewBox scales it) -----------------
const W = 1180;
const SX = W / 2;
/** Wide enough for the longest meta line, "10 LESSONS · INTERMEDIATE · 2 OPTIONAL", before the ring. */
const NODE_W = 372;
const NODE_H = 66;
const PILL_H = 30;
const PITCH = 38;
const BUS_OFF = 202;
const PILL_GAP = 232;
/** Widest pill: the label, the dashed OPTIONAL tag, and the level bars; ends 28 units inside the map. */
const PILL_MAX = 330;
/** Room the level bars take at a pill's right end, and the OPTIONAL tag before them. */
export const PILL_LEVEL_W = 22;
export const PILL_TAG_W = 66;
/** Average advance of the UI face at 12.5px / 500 and 15px / 600, generous so text never overruns. */
const PILL_CHAR = 7.1;
const TITLE_CHAR = 8.3;
const TITLE_ROOM = NODE_W - 50 - 46;

function layoutFor(phases: Phase[], tracks: MapTrack[]): MapLayout {
  let y = 24;
  const rows: MapRow[] = [];
  const heads: MapLayout['heads'] = [];
  phases.forEach((p, pi) => {
    heads.push({ y, name: p.name, part: pi });
    y += 74;
    for (const track of tracks.filter((t) => t.part === pi)) {
      // Balance the topics left and right so long tracks stay compact.
      const L = track.topics.filter((_, i) => i % 2 === 0);
      const R = track.topics.filter((_, i) => i % 2 === 1);
      const span = Math.max(NODE_H, Math.max(L.length, R.length) * PITCH - (PITCH - PILL_H));
      const cy = y + span / 2;
      const place = (arr: MapItem[], side: -1 | 1): MapPill[] =>
        arr.map((item, i) => {
          const extra = (item.difficulty ? PILL_LEVEL_W : 0) + (item.tier === 'advanced' ? PILL_TAG_W : 0);
          const w = Math.min(PILL_MAX, Math.ceil(item.label.length * PILL_CHAR) + 46 + extra);
          const py = cy - ((arr.length - 1) * PITCH) / 2 + i * PITCH;
          const x = side < 0 ? SX - PILL_GAP - w : SX + PILL_GAP;
          return { item, x, y: py, w, side };
        });
      rows.push({
        track,
        cy,
        pills: [...place(L, -1), ...place(R, 1)],
        longTitle: track.label.length * TITLE_CHAR > TITLE_ROOM,
      });
      y += span + 46;
    }
    y += 10;
  });
  return { W, H: y + 20, sx: SX, nodeW: NODE_W, nodeH: NODE_H, pillH: PILL_H, busOff: BUS_OFF, rows, heads };
}
