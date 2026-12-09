/**
 * Generated artwork for subjects and the home page, rendered at build time.
 *
 * Each subject gets a "folder" cover: a tabbed card in the subject's colour
 * with a small generative motif (scatter plot and fit line for data science,
 * a mesh for networking, a stack for systems, rings for MLOps, a grid for
 * software design) and the subject name set in a typeface that suits it. The
 * motif is drawn from a seeded random generator, so the same subject always
 * gets the same picture and builds are reproducible.
 *
 * `forgettingCurve()` draws the home page's memory chart: retention without
 * review against retention with reviews spaced further apart each time.
 *
 * Everything returns an SVG string for `set:html`, coloured through CSS
 * custom properties (`--cv-*`, `--ink-*`, theme tokens) so both themes work
 * without a second render. All text is escaped by the caller's data, never
 * by user input: the inputs are compile-time constants.
 */

/** Subjects that have cover artwork (matches `Subject.id`). */
export type CoverId = 'ds' | 'net' | 'sys' | 'mlo' | 'sw';

/** Mulberry32: a tiny deterministic PRNG returning floats in [0, 1). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f1 = (n: number) => n.toFixed(1);

/** The motif drawn inside a cover (and on lesson cards without a figure). */
export function coverArt(id: CoverId, seed = 3): string {
  const R = rng(seed);
  if (id === 'ds') {
    let dots = '';
    for (let i = 0; i < 38; i++) {
      const x = 22 + R() * 140;
      const t = (x - 22) / 140;
      const y = 214 - t * 130 + (R() - 0.5) * 60;
      dots += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(1.6 + R() * 2.4)}"/>`;
    }
    return `<g fill="currentColor" opacity=".6">${dots}</g><path d="M18 222 L170 84" stroke="currentColor" stroke-width="2.2" fill="none"/>`;
  }
  if (id === 'net') {
    const p = Array.from({ length: 15 }, () => [18 + R() * 146, 92 + R() * 140] as const);
    let lines = '';
    p.forEach((a, i) => {
      for (const b of [p[(i * 5 + 3) % 15]!, p[(i * 3 + 1) % 15]!]) {
        lines += `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}"/>`;
      }
    });
    const nodes = p.map((a) => `<circle cx="${f1(a[0])}" cy="${f1(a[1])}" r="3.2"/>`).join('');
    return `<g stroke="currentColor" stroke-width="1" opacity=".45">${lines}</g><g fill="currentColor">${nodes}</g>`;
  }
  if (id === 'sys') {
    return Array.from(
      { length: 9 },
      (_, i) =>
        `<rect x="${22 + i * 4}" y="${92 + i * 15}" width="${136 - i * 8}" height="10" rx="2" fill="currentColor" opacity="${(0.18 + i * 0.08).toFixed(2)}"/>`,
    ).join('');
  }
  if (id === 'mlo') {
    return (
      Array.from(
        { length: 7 },
        (_, i) =>
          `<ellipse cx="92" cy="162" rx="${18 + i * 11}" ry="${11 + i * 8}" fill="none" stroke="currentColor" stroke-width="1.4" opacity="${(0.85 - i * 0.1).toFixed(2)}"/>`,
      ).join('') + '<circle cx="92" cy="162" r="5" fill="currentColor"/>'
    );
  }
  let grid = '';
  for (let x = 22; x < 168; x += 14) grid += `<line x1="${x}" y1="96" x2="${x}" y2="232"/>`;
  for (let y = 96; y < 236; y += 14) grid += `<line x1="22" y1="${y}" x2="164" y2="${y}"/>`;
  return `<g stroke="currentColor" opacity=".22">${grid}</g><text x="92" y="188" text-anchor="middle" font-size="58" fill="currentColor" style="font-family:var(--cover-mono)">{ }</text>`;
}

const COVER_TITLE: Record<CoverId, [string, string, string]> = {
  ds: ['Data', 'Science', 'font-family:var(--cover-serif);font-style:italic;font-size:31px;font-weight:500'],
  net: ['NETWORK', 'ING', 'font-family:var(--cover-pixel);font-size:25px;letter-spacing:.02em'],
  sys: ['Systems', '&amp; OS', 'font-family:var(--cover-grotesk);font-weight:700;font-size:28px;letter-spacing:-.04em'],
  mlo: ['MLOps &amp;', 'Infra', 'font-family:var(--cover-mono);font-weight:700;font-size:22px'],
  sw: ['Software', 'Design', 'font-family:var(--cover-serif);font-size:30px;font-weight:600'],
};

/** True when `id` has cover artwork. */
export function hasCover(id: string): id is CoverId {
  return id in COVER_TITLE;
}

/**
 * A subject's folder cover. Decorative by default (`aria-hidden`), because
 * the card it sits on already names the subject; pass `label` to expose it.
 */
export function cover(id: CoverId, label?: string): string {
  const [a, b, style] = COVER_TITLE[id];
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="cov" viewBox="0 0 200 252" ${a11y} focusable="false">
<path d="M10 2H170Q176 2 176 8V26H188Q194 26 194 32V112Q194 118 188 118H176V244Q176 250 170 250H10Q4 250 4 244V8Q4 2 10 2Z" style="fill:var(--cv-${id})"/>
<path d="M176 26H188Q194 26 194 32V112Q194 118 188 118H176Z" style="fill:var(--ink-${id});opacity:.16"/>
<rect x="12" y="10" width="156" height="232" rx="3" fill="none" style="stroke:var(--ink-${id});opacity:.3"/>
<g style="color:var(--ink-${id})">${coverArt(id)}</g>
<text x="22" y="46" style="${style};fill:var(--ink-${id})">${a}</text><text x="22" y="78" style="${style};fill:var(--ink-${id})">${b}</text>
<text x="22" y="236" style="font-family:var(--cover-pixel);font-size:10px;fill:var(--ink-${id});opacity:.7">cortex</text>
</svg>`;
}

/** A small motif for a lesson card that has no figure of its own. */
export function cardPattern(id: CoverId, seedText: string): string {
  let h = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `<svg viewBox="0 0 184 160" aria-hidden="true" focusable="false"><g transform="translate(0,-80)">${coverArt(id, (h >>> 0) % 97)}</g></svg>`;
}

/**
 * The forgetting curve: retention decays fast with no review (dashed) and
 * more slowly after each review, because every review lengthens the memory's
 * stability. The model is illustrative (exponential decay with stability
 * multiplied by 2.6 per review), not fitted to the reader's data.
 */
export function forgettingCurve(): string {
  const W = 560;
  const H = 230;
  const pl = 34;
  const pr = 14;
  const pt = 16;
  const pb = 30;
  const days = 30;
  const reviews = [0, 2, 7, 18];
  const x = (d: number) => pl + (d / days) * (W - pl - pr);
  const y = (r: number) => pt + (1 - r) * (H - pt - pb);
  let withReview = '';
  let without = '';
  for (let d = 0; d <= days; d += 0.25) {
    without += `${d ? 'L' : 'M'}${f1(x(d))},${f1(y(Math.exp(-d / 3.2)))}`;
    const last = [...reviews].reverse().find((r) => r <= d) ?? 0;
    const k = reviews.indexOf(last);
    const stability = 3.2 * Math.pow(2.6, k);
    withReview += `${d ? 'L' : 'M'}${f1(x(d))},${f1(y(Math.exp(-(d - last) / stability)))}`;
  }
  const grid = [0, 0.5, 1]
    .map((r) => `<line class="grid" x1="${pl}" x2="${W - pr}" y1="${f1(y(r))}" y2="${f1(y(r))}"/><text x="0" y="${f1(y(r) + 4)}">${r * 100}%</text>`)
    .join('');
  const dots = reviews
    .slice(1)
    .map((r, i) => `<circle class="dot" cx="${f1(x(r))}" cy="${f1(y(1))}" r="4"/><text x="${f1(x(r))}" y="${f1(y(1) - 10)}" text-anchor="middle">Review ${i + 1}</text>`)
    .join('');
  const ticks = [0, 7, 14, 21, 28].map((d) => `<text x="${f1(x(d))}" y="${H - 8}" text-anchor="middle">day ${d}</text>`).join('');
  return `<svg class="curve" viewBox="0 0 ${W} ${H}" role="img" aria-label="Memory falls quickly without review and more slowly after each review" data-reveal>
${grid}<path class="without" d="${without}"/><path class="with" d="${withReview}"/>${dots}
<text x="${f1(x(5.5))}" y="${f1(y(0.08))}">without review</text>${ticks}
</svg>`;
}
