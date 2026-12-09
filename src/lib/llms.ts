/**
 * Plain-text access for AI agents: the text behind `/llms.txt`,
 * `/llms-full.txt`, and every lesson's `/notes/<track>/<lesson>.md` copy.
 *
 * Why: lessons are already Markdown, so a reader can point a coding agent at
 * Cortex ("quiz me on gradient descent", "plan my week") without the agent
 * scraping HTML. `llms.txt` follows the llmstxt.org convention: an H1, a short
 * blockquote, a few lines of guidance, then H2 sections of links (one per
 * track, in study order, each link to a lesson's Markdown copy) and a final
 * `## Optional` section an agent may skip. `llms-full.txt` is every lesson in
 * one file for agents that want the whole course in context at once.
 *
 * Pure string functions (no Astro imports), so they are unit-testable; the
 * prerendered endpoints in `src/pages/` gather the data and call them at
 * build time, so the files are rebuilt on every push like any other page.
 *
 * What the per-lesson copy changes from the source Markdown, and why:
 *   - frontmatter is replaced by a short header (title, subject, track, level,
 *     the lesson page's URL, the one-line summary, prerequisites, objectives),
 *     which is what an agent needs to place the lesson;
 *   - `[[wikilinks]]` become ordinary links to the target lesson's `.md` copy
 *     (absolute, so they work outside the site); unresolved ones become their
 *     plain label, as the site shows them;
 *   - images point at the built, optimized file when the caller can resolve
 *     it, else become `[Figure: alt]`, so no link is ever dead;
 *   - Obsidian block ids (` ^id`) are dropped, exactly as the site drops them.
 * Fenced code blocks and inline code are never touched.
 */

/** Turns a wikilink target name into a lesson route, if it resolves. */
export type ResolveName = (name: string) => string | undefined;
/** Turns a relative image path (as written in the note) into a URL, if known. */
export type ResolveImage = (src: string) => string | undefined;

export interface LlmsLesson {
  /** Absolute route, e.g. `/notes/regression/gradient-descent`. */
  route: string;
  name: string;
  /** Track display name (`''` when the lesson sits outside any track). */
  track: string;
  /** Position of the track in its subject's study order (0 when unknown). */
  trackNo: number;
  /** Subject name (`''` when the track belongs to no subject). */
  subject: string;
  level?: string;
  summary?: string;
  description?: string;
  objectives?: string[];
  /** Prerequisite display names (resolved to links when published). */
  prerequisites?: string[];
  /** Raw Markdown body, frontmatter already removed. */
  body: string;
}

export interface LlmsSite {
  /** Site origin without a trailing slash, e.g. `https://cortex-5om.pages.dev`. */
  origin: string;
  lessons: LlmsLesson[];
  /** Extra links for the `## Optional` section: [label, absolute URL, note]. */
  optional: [string, string, string][];
}

const WIKILINK = /\[\[([^\]|\n]+?)(?:\|([^\]\n]+?))?\]\]/g;
const EMBED = /!\[\[([^\]\n]+?)\]\]/g;
const IMAGE = /!\[([^\]\n]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"\n]*")?\s*\)/g;
const TRAILING_BLOCK_ID = /\s+\^[A-Za-z0-9_-]+\s*$/;
const WHOLE_BLOCK_ID = /^\s*\^[A-Za-z0-9_-]+\s*$/;
const FENCE = /^\s*(`{3,}|~{3,})/;

/** Same normalization the wikilink index uses (trim, lowercase, one space). */
export function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** The `.md` copy's absolute URL for a lesson route. */
export function mdUrl(origin: string, route: string): string {
  return `${origin}${route}.md`;
}

function oneLine(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}

/** Rewrite one line of prose (outside code) for agents. */
function rewriteProse(text: string, origin: string, resolve: ResolveName, image: ResolveImage): string {
  return text
    .replace(EMBED, (_m, target: string) => `[Figure: ${oneLine(target.split('|')[0] ?? '')}]`)
    .replace(IMAGE, (_m, alt: string, src: string) => {
      const url = /^https?:\/\//.test(src) ? src : image(src);
      // Root-relative build URLs become absolute, so the copy works anywhere.
      const abs = url?.startsWith('/') ? `${origin}${url}` : url;
      return abs ? `![${alt}](${abs})` : `[Figure${alt.trim() ? `: ${oneLine(alt)}` : ''}]`;
    })
    .replace(WIKILINK, (_m, rawTarget: string, rawAlias?: string) => {
      const target = rawTarget.trim();
      const label = (rawAlias?.trim() || target).trim();
      const route = resolve(normalizeName(target.split('#')[0] ?? ''));
      return route ? `[${label}](${mdUrl(origin, route)})` : label;
    });
}

/** Rewrite a line, leaving inline code spans exactly as written. */
function rewriteLine(line: string, origin: string, resolve: ResolveName, image: ResolveImage): string {
  if (WHOLE_BLOCK_ID.test(line)) return '';
  const parts = line.replace(TRAILING_BLOCK_ID, '').split(/(`+[^`]*`+)/);
  return parts.map((p, i) => (i % 2 === 1 ? p : rewriteProse(p, origin, resolve, image))).join('');
}

/**
 * The lesson body for agents: wikilinks and images rewritten, block ids
 * dropped, fenced code untouched.
 */
export function agentBody(
  body: string,
  origin: string,
  resolve: ResolveName,
  image: ResolveImage = () => undefined,
): string {
  const out: string[] = [];
  let fence: string | null = null;
  for (const line of body.replace(/\r\n?/g, '\n').split('\n')) {
    const m = FENCE.exec(line);
    if (fence !== null) {
      out.push(line);
      if (m && m[1]![0] === fence[0] && m[1]!.length >= fence.length) fence = null;
      continue;
    }
    if (m) {
      fence = m[1]!;
      out.push(line);
      continue;
    }
    out.push(rewriteLine(line, origin, resolve, image));
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "Data Science · Track 08 Regression · Intermediate". */
function placeLine(l: LlmsLesson): string {
  const level = l.level ? l.level[0]!.toUpperCase() + l.level.slice(1) : '';
  const track = l.track ? (l.trackNo ? `Track ${pad(l.trackNo)} ${l.track}` : l.track) : '';
  return [l.subject, track, level].filter(Boolean).join(' · ');
}

/** One lesson as a self-contained Markdown document (the `.md` copy). */
export function lessonMarkdown(
  l: LlmsLesson,
  origin: string,
  resolve: ResolveName,
  image?: ResolveImage,
): string {
  const head: string[] = [`# ${l.name}`, ''];
  const place = placeLine(l);
  if (place) head.push(place);
  head.push(`Lesson page: ${origin}${l.route}`, '');
  const gist = l.summary ?? l.description;
  if (gist) head.push(`> ${oneLine(gist)}`, '');
  if (l.prerequisites?.length) {
    const list = l.prerequisites.map((n) => {
      const r = resolve(normalizeName(n));
      return r ? `[${n}](${mdUrl(origin, r)})` : n;
    });
    head.push(`Before you start: ${list.join(', ')}`, '');
  }
  if (l.objectives?.length) {
    head.push('What you will be able to do:', ...l.objectives.map((o) => `- ${oneLine(o)}`), '');
  }
  head.push('---', '');
  return `${head.join('\n')}\n${agentBody(l.body, origin, resolve, image)}\n`;
}

/** The shared opening of both index files. */
function preamble(origin: string, count: number): string {
  return [
    '# Cortex',
    '',
    `> Cortex is an open learning notebook: ${count} original lessons that teach data science from first principles to practice, in study order. Every lesson is plain Markdown; on the site each one also has a quiz and spaced review.`,
    '',
    'Each link below opens a lesson as Markdown. Math is LaTeX between `$` signs; callouts are `> [!note]`, `> [!tip]`, `> [!warning]`, and `> [!example]` blocks; figures link to their images and carry their description as alt text. A lesson\'s header names its track, level, prerequisites, and objectives, which is enough to quiz a reader on it or plan what to study next.',
    '',
    `- [Every lesson in one file](${origin}/llms-full.txt): the full text of the course, in study order`,
    `- [Subject map](${origin}/data-science/map): every track and topic, including the ones not written yet`,
    '',
    'Notes are shared under the MIT License.',
  ].join('\n');
}

/** `/llms.txt`: the index, one `##` section per track in study order. */
export function llmsIndex(site: LlmsSite): string {
  const sections: string[] = [];
  let current = '\u0000';
  for (const l of site.lessons) {
    const heading = l.track ? (l.trackNo ? `${pad(l.trackNo)} ${l.track}` : l.track) : 'More lessons';
    const key = `${l.subject}|${heading}`;
    if (key !== current) {
      current = key;
      sections.push('', `## ${l.subject ? `${l.subject} · ` : ''}${heading}`, '');
    }
    const gist = l.summary ?? l.description;
    sections.push(`- [${l.name}](${mdUrl(site.origin, l.route)})${gist ? `: ${oneLine(gist)}` : ''}`);
  }
  const optional = site.optional.map(([label, url, note]) => `- [${label}](${url}): ${note}`);
  return `${preamble(site.origin, site.lessons.length)}\n${sections.join('\n')}\n\n## Optional\n\n${optional.join('\n')}\n`;
}

/** `/llms-full.txt`: the preamble, then every lesson's `.md` copy in order. */
export function llmsFull(
  site: LlmsSite,
  resolve: ResolveName,
  imagesFor: (route: string) => ResolveImage = () => () => undefined,
): string {
  const docs = site.lessons.map((l) => lessonMarkdown(l, site.origin, resolve, imagesFor(l.route)).trim());
  return `${preamble(site.origin, site.lessons.length)}\n\n${docs.map((d) => `---\n\n${d}`).join('\n\n')}\n`;
}
