/**
 * Build-time data for the agent endpoints: `/llms.txt`, `/llms-full.txt`, and
 * every lesson's `.md` copy (`src/pages/llms.txt.ts`, `llms-full.txt.ts`,
 * `notes/[...slug].md.ts`). The text itself is shaped by the pure helpers in
 * `./llms`; this module gathers what they need, once per build (memoized):
 *
 *   - every published lesson in study order (`loadSite().entries` follow the
 *     nav tree), with its track, the track's subject and number, its level,
 *     summary, objectives, and prerequisites (the single source of truth in
 *     `src/data/prerequisites.ts`, as on the lesson page);
 *   - a wikilink resolver built from the very index `remark-wikilinks` uses,
 *     so a link resolves in the `.md` copy exactly when it does on the site;
 *   - per lesson, the URL of each figure's optimized image, from the same
 *     `getImage` pipeline the pages use, so `.md` copies link real files.
 */
import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import { loadSite } from './content';
import { buildWikilinkIndex } from './markdown/wikilink-index';
import { prerequisitesFor } from '@/data/prerequisites';
import { subjectForTrack, trackNumber } from '@/data/subjects';
import type { LlmsLesson, ResolveImage, ResolveName } from './llms';

export interface LlmsData {
  lessons: LlmsLesson[];
  resolve: ResolveName;
  /** Image resolver for one lesson route (unknown images resolve to nothing). */
  imagesFor: (route: string) => ResolveImage;
}

const IMAGES = import.meta.glob<ImageMetadata>('/src/content/notes/**/ASSETS/*.{png,jpg,jpeg,webp}', {
  eager: true,
  import: 'default',
});
// Ingestion re-anchors every note under a synthetic root (see `./content`).
const SYNTHETIC_ROOT = /^\/__notes_root__\//;
const RELATIVE_IMAGE = /!\[[^\]\n]*\]\(\s*<?(\.\/ASSETS\/[^)\s>]+)>?/g;

let memo: Promise<LlmsData> | null = null;

export function llmsData(): Promise<LlmsData> {
  memo ??= gather();
  return memo;
}

async function gather(): Promise<LlmsData> {
  const site = await loadSite();
  const index = buildWikilinkIndex();
  const resolve: ResolveName = (name) => index.get(name);
  const images = new Map<string, Map<string, string>>();
  const lessons: LlmsLesson[] = [];

  for (const e of site.entries) {
    const data = site.byRoute.get(e.route);
    const fm = data && data.kind === 'note' ? data.entry.data : undefined;
    const track = e.ancestors[1]?.displayName ?? '';
    const subject = track ? subjectForTrack(track) : undefined;
    lessons.push({
      route: e.route,
      name: e.displayName,
      track,
      trackNo: subject ? trackNumber(subject, track) : 0,
      subject: subject?.name ?? '',
      ...(fm?.difficulty ? { level: fm.difficulty } : {}),
      ...(fm?.summary ? { summary: fm.summary } : {}),
      ...(e.description ? { description: e.description } : {}),
      ...(fm?.objectives?.length ? { objectives: fm.objectives } : {}),
      prerequisites: prerequisitesFor(e.displayName),
      body: e.body,
    });

    // Figures: `./ASSETS/x.png` relative to the note's folder.
    const rel = e.sourcePath.replace(/\\/g, '/').replace(SYNTHETIC_ROOT, '');
    const dir = rel.includes('/') ? rel.replace(/\/[^/]+$/, '') : '';
    const found = new Map<string, string>();
    for (const m of e.body.matchAll(RELATIVE_IMAGE)) {
      const src = m[1]!;
      if (found.has(src)) continue;
      const key = `/src/content/notes/${dir ? dir + '/' : ''}${decodeURIComponent(src.slice(2))}`;
      const meta = IMAGES[key];
      if (!meta) continue;
      const img = await getImage({ src: meta, format: 'webp' });
      found.set(src, img.src);
    }
    images.set(e.route, found);
  }

  return {
    lessons,
    resolve,
    imagesFor: (route) => {
      const m = images.get(route);
      return (src) => m?.get(src);
    },
  };
}
