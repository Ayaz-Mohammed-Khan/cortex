/**
 * Render the HTML schematics (./figures/) to PNG, with the same check, repair,
 * and review loop as the matplotlib figures (../figure_qa.py).
 *
 *   node ASSETS/schematics/render.mjs                 every schematic
 *   node ASSETS/schematics/render.mjs join_types ...  just these
 *   SCHEMATICS_OUT=dir node ...                       write to dir instead
 *
 * Needs playwright-core and an installed Chrome; nothing is added to the
 * site's dependencies. Either `npm i --no-save playwright-core` once, or point
 * PLAYWRIGHT_CORE at an existing playwright-core folder.
 *
 * Each figure is laid out at its width, its arrows are drawn from the laid-out
 * boxes (./wires.js), and then it is checked in the page, measuring what the
 * browser actually drew:
 *   overflow   a text run reaches outside the box (bordered or filled element)
 *              it sits in, or outside the figure
 *   overlap    two text runs cover each other
 *   contrast   a text run fails WCAG AA (4.5:1, or 3:1 for large text) on the
 *              background behind it
 *   arrows     an arrow runs through text, crosses a box it does not connect,
 *              crosses another arrow, is shorter than 26px (squashed), or
 *              names a box that does not exist; a CSS arrow (.arr) whose shaft
 *              is under 18px (left, right) or 14px (up, down) is squashed too
 *   size       text renders below 9 px once scaled to the 720 px lesson column
 *              (a warning)
 * Repairs: an overflowing run shrinks in 0.5 px steps (to 80% at most); a
 * failing colour moves to ink or white, whichever passes; arrows are redrawn
 * after every repair. Arrow problems are never "repaired": the layout is
 * wrong and the figure's markup must change. Passing figures are written at
 * 2x into their lesson's ASSETS folder; failing ones go to ASSETS/_review/
 * with the problem areas outlined, and the published image is left alone.
 * Results join ASSETS/_review/report.json, which the contact sheet reads.
 *
 * ./manifest.json lists every name drawn here; generate_diagrams.py skips
 * those names, so the two tools can never both write one file.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FIGURES } from './figures/index.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..');
const CONTENT = process.env.CONTENT_ROOT ? path.resolve(process.env.CONTENT_ROOT) : path.join(REPO, 'content');
const REVIEW = path.join(REPO, 'ASSETS', '_review');
const REPORT = path.join(REVIEW, 'report.json');
const COLUMN_PX = 720;
const WIRES = fs.readFileSync(path.join(HERE, 'wires.js'), 'utf8');

async function chromium() {
  const tries = [];
  if (process.env.PLAYWRIGHT_CORE) {
    const p = process.env.PLAYWRIGHT_CORE;
    tries.push(pathToFileURL(fs.statSync(p).isDirectory() ? path.join(p, 'index.js') : p).href);
  }
  tries.push('playwright-core', 'playwright');
  for (const t of tries) {
    try {
      const m = await import(t);
      return (m.default ?? m).chromium;
    } catch {
      /* try the next */
    }
  }
  throw new Error('playwright-core not found. Run `npm i --no-save playwright-core`, or set PLAYWRIGHT_CORE.');
}

/** The ASSETS folder of the content track whose display name is `track`. */
function folderFor(track) {
  const want = track.trim().toLowerCase();
  for (const d of fs.readdirSync(CONTENT, { withFileTypes: true })) {
    if (d.isDirectory() && d.name.replace(/^\s*\d+\s*[-_.]\s*/, '').trim().toLowerCase() === want) {
      return path.join(CONTENT, d.name, 'ASSETS');
    }
  }
  throw new Error(`no content folder for track "${track}"`);
}

function pageHtml(fig) {
  const css = pathToFileURL(path.join(HERE, 'style.css')).href;
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${css}"><style>${fig.css ?? ''}</style></head>
<body><div id="fig" style="width:${fig.width ?? 900}px">${fig.html}</div>
<script>${WIRES}
window.__arrows = ${JSON.stringify(fig.arrows ?? [])};</script></body></html>`;
}

/* Runs in the page: measure, repair, and report. */
function qaInPage({ column, repair }) {
  const root = document.getElementById('fig');
  const R = root.getBoundingClientRect();
  const scale = Math.min(1, column / R.width);
  const lum = (rgb) => {
    const [r, g, b] = rgb.map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return [255, 255, 255, 1];
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return [p[0], p[1], p[2], p[3] ?? 1];
  };
  const flat = ([r, g, b, a], [R2, G2, B2]) => [r * a + R2 * (1 - a), g * a + G2 * (1 - a), b * a + B2 * (1 - a)];
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)];
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  const bgOf = (el) => {
    const stack = [];
    for (let e = el; e; e = e.parentElement) {
      const c = parse(getComputedStyle(e).backgroundColor);
      if (c[3] > 0) stack.push(c);
      if (c[3] >= 1) break;
    }
    let base = [255, 255, 255];
    for (const c of stack.reverse()) base = flat(c, base);
    return base;
  };
  // Decoration, never a box an arrow can wrongly cross: connector parts, labels,
  // SVG internals, and .backdrop regions (a panel drawn behind grid items).
  const decor = (el) => !!el.closest('svg.wires, .arr, .wl, .backdrop') || el.closest('svg') !== null;
  const isBox = (el) => {
    if (el === root || decor(el)) return false;
    if (el.classList.contains('shape')) return true; // drawn by an inner SVG (diamonds)
    const cs = getComputedStyle(el);
    return parse(cs.backgroundColor)[3] > 0 || parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0;
  };
  const text = (s) => s.trim().replace(/\s+/g, ' ').slice(0, 30);
  const rel = (r) => [r.left - R.left, r.top - R.top, r.right - R.left, r.bottom - R.top];
  const runs = [];
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode;
    if (!n.textContent.trim() || n.parentElement.closest('svg')) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
    if (rects.length) runs.push({ node: n, el: n.parentElement, rects });
  }
  const issues = [];
  const shrink = new Set();
  const recolor = new Set();
  for (const run of runs) {
    let box = null;
    for (let e = run.el; e && e !== root; e = e.parentElement) if (isBox(e) || e.classList.contains('wl')) { box = e; break; }
    const B = (box ?? root).getBoundingClientRect();
    for (const r of run.rects) {
      const spill = Math.max(B.left - r.left, r.right - B.right, B.top - r.top, r.bottom - B.bottom);
      if (spill > 1) {
        issues.push({ kind: 'overflow', detail: `"${text(run.node.textContent)}" spills ${spill.toFixed(0)}px`, box: rel(r) });
        shrink.add(run.el);
      }
      // Whatever its box, text past the figure's edge is cut off in the PNG.
      const out = Math.max(R.left - r.left, r.right - R.right, R.top - r.top, r.bottom - R.bottom);
      if (out > 0.5) issues.push({ kind: 'overflow', detail: `"${text(run.node.textContent)}" is ${out.toFixed(0)}px outside the figure`, box: rel(r) });
    }
    const cs = getComputedStyle(run.el);
    const fg = parse(cs.color);
    const bg = bgOf(run.el);
    const size = parseFloat(cs.fontSize);
    const bold = parseInt(cs.fontWeight, 10) >= 600;
    const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
    const cr = ratio(flat(fg, bg), bg);
    if (cr < need) {
      issues.push({ kind: 'contrast', detail: `"${text(run.node.textContent)}" is ${cr.toFixed(1)}:1 (needs ${need}:1)`, box: rel(run.rects[0]) });
      recolor.add(run.el);
    }
    if (size * scale < 9) issues.push({ kind: 'size', severity: 'warn', detail: `"${text(run.node.textContent)}" renders at ${(size * scale).toFixed(1)}px` });
  }
  const pad = (r) => ({ l: r.left, r: r.right, t: r.top + r.height * 0.12, b: r.bottom - r.height * 0.12 });
  for (let i = 0; i < runs.length; i++) {
    for (let j = i + 1; j < runs.length; j++) {
      for (const a of runs[i].rects) {
        for (const b of runs[j].rects) {
          const A = pad(a), Bq = pad(b);
          const w = Math.min(A.r, Bq.r) - Math.max(A.l, Bq.l);
          const h = Math.min(A.b, Bq.b) - Math.max(A.t, Bq.t);
          if (w > 1 && h > 1 && w * h > 0.1 * Math.min(a.width * a.height, b.width * b.height)) {
            issues.push({ kind: 'overlap', detail: `"${text(runs[i].node.textContent)}" overlaps "${text(runs[j].node.textContent)}"`, box: rel(a) });
          }
        }
      }
    }
  }

  // ---- arrows ----
  const wires = window.__wires || [];
  for (const w of wires) if (w.missing) issues.push({ kind: 'arrow', detail: `arrow names "${w.missing}", which is not in the figure` });
  const drawn = wires.filter((w) => w.pts);
  const sample = (a, b, step = 2) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(L / step));
    const out = [];
    for (let i = 0; i <= n; i++) out.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
    return out;
  };
  const inside = (p, r, m = 0) => p[0] > r[0] + m && p[0] < r[2] - m && p[1] > r[1] + m && p[1] < r[3] - m;
  const textRects = runs.flatMap((run) => run.rects.map((r) => ({ run, r: rel(r) })));
  const boxes = [...root.querySelectorAll('*')].filter(isBox).map((el) => ({ el, r: rel(el.getBoundingClientRect()) }));
  for (const w of drawn) {
    let length = 0;
    const hitText = new Set();
    const hitBox = new Set();
    for (let i = 1; i < w.pts.length; i++) {
      const a = w.pts[i - 1];
      const b = w.pts[i];
      length += Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (const p of sample(a, b)) {
        for (const t of textRects) {
          if (hitText.has(t.run) || (w.label && w.label.contains(t.run.el))) continue;
          if (inside(p, [t.r[0] - 1.5, t.r[1] - 1.5, t.r[2] + 1.5, t.r[3] + 1.5])) hitText.add(t.run);
        }
        for (const bx of boxes) {
          if (hitBox.has(bx.el)) continue;
          if (bx.el.contains(w.from) || bx.el.contains(w.to) || w.from.contains(bx.el) || w.to.contains(bx.el)) continue;
          if (w.label && (w.label === bx.el || w.label.contains(bx.el))) continue;
          if (inside(p, bx.r, 3)) hitBox.add(bx.el);
        }
      }
    }
    for (const run of hitText) issues.push({ kind: 'arrow', detail: `arrow ${w.name} runs through "${text(run.node.textContent)}"`, box: rel(run.rects[0]) });
    for (const el of hitBox) issues.push({ kind: 'arrow', detail: `arrow ${w.name} crosses a box it does not connect ("${text(el.textContent)}")`, box: rel(el.getBoundingClientRect()) });
    if (length < 26) {
      const [x, y] = w.pts[0];
      issues.push({ kind: 'arrow', detail: `arrow ${w.name} is ${length.toFixed(0)}px long: squashed (needs 26px)`, box: [x - 6, y - 6, x + 6, y + 6] });
    }
    if (w.pts.some(([x, y]) => x < 2 || y < 2 || x > R.width - 2 || y > R.height - 2)) {
      issues.push({ kind: 'arrow', detail: `arrow ${w.name} runs outside the figure` });
    }
  }
  const cross = (p1, p2, p3, p4) => {
    const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
      const t = d1 / (d1 - d2);
      return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
    }
    return null;
  };
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 4;
  for (let i = 0; i < drawn.length; i++) {
    for (let j = i + 1; j < drawn.length; j++) {
      const A = drawn[i];
      const B = drawn[j];
      let hit = null;
      for (let a = 1; a < A.pts.length && !hit; a++) {
        for (let b = 1; b < B.pts.length && !hit; b++) {
          const x = cross(A.pts[a - 1], A.pts[a], B.pts[b - 1], B.pts[b]);
          const ends = [A.pts[0], A.pts[A.pts.length - 1], B.pts[0], B.pts[B.pts.length - 1]];
          if (x && !ends.some((e) => near(e, x))) hit = x;
        }
      }
      if (hit) issues.push({ kind: 'arrow', detail: `arrows ${A.name} and ${B.name} cross`, box: [hit[0] - 6, hit[1] - 6, hit[0] + 6, hit[1] + 6] });
    }
  }
  // A box that pokes past the figure's edge is cut off in the PNG (a grid
  // column too narrow for its content overflows sideways, silently).
  for (const bx of boxes) {
    const out = Math.max(-bx.r[0], -bx.r[1], bx.r[2] - R.width, bx.r[3] - R.height);
    if (out > 0.5) issues.push({ kind: 'overflow', detail: `a box ("${text(bx.el.textContent)}") is ${out.toFixed(0)}px outside the figure`, box: bx.r });
  }
  for (const shaft of root.querySelectorAll('.arr > i')) {
    const r = shaft.getBoundingClientRect();
    const cl = shaft.parentElement.classList;
    const dir = ['down', 'up', 'left', 'right'].find((d) => cl.contains(d)) ?? 'right';
    const vertical = dir === 'down' || dir === 'up';
    const len = vertical ? r.height : r.width;
    if (len < (vertical ? 14 : 18)) issues.push({ kind: 'arrow', detail: `a ${dir} arrow's shaft is ${len.toFixed(0)}px: squashed`, box: rel(shaft.parentElement.getBoundingClientRect()) });
  }

  const fixed = [];
  if (repair) {
    for (const el of shrink) {
      const base = parseFloat(el.dataset.qaSize ?? getComputedStyle(el).fontSize);
      el.dataset.qaSize = String(base);
      const now = parseFloat(getComputedStyle(el).fontSize);
      if (now - 0.5 >= base * 0.8) {
        el.style.fontSize = `${now - 0.5}px`;
        fixed.push(`shrunk "${text(el.textContent)}"`);
      }
    }
    for (const el of recolor) {
      const bg = bgOf(el);
      el.style.color = ratio([255, 255, 255], bg) > ratio([31, 35, 48], bg) ? '#fff' : '#1f2330';
      fixed.push(`recoloured "${text(el.textContent)}"`);
    }
  }
  return { issues, fixed };
}

function record(name, passed, fixed, issues) {
  fs.mkdirSync(REVIEW, { recursive: true });
  let data = {};
  try {
    data = JSON.parse(fs.readFileSync(REPORT, 'utf8'));
  } catch {
    data = {};
  }
  data[name] = { passed, fixed, tool: 'html', issues: issues.map(({ kind, detail, severity }) => ({ kind, detail, severity: severity ?? 'fail' })) };
  fs.writeFileSync(REPORT, JSON.stringify(data, null, 1));
}

// The names this tool owns, for generate_diagrams.py to skip.
fs.writeFileSync(path.join(HERE, 'manifest.json'), `${JSON.stringify(Object.keys(FIGURES).sort().map((n) => `${n}.png`), null, 1)}\n`);

const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(FIGURES);
const browser = await (await chromium()).launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log(`PAGEERROR ${e.message}`));
fs.mkdirSync(path.join(REVIEW, 'html'), { recursive: true });
let failures = 0;
const wire = () => page.evaluate(() => window.__wire(window.__arrows));
for (const name of names) {
  const fig = FIGURES[name];
  if (!fig) {
    console.log(`?     ${name}: no such schematic`);
    failures++;
    continue;
  }
  const file = path.join(REVIEW, 'html', `${name}.html`);
  fs.writeFileSync(file, pageHtml(fig));
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => document.fonts.ready);
  await wire();
  let result = await page.evaluate(qaInPage, { column: COLUMN_PX, repair: false });
  const fixed = [];
  for (let round = 0; round < 3 && result.issues.some((i) => !i.severity && i.kind !== 'arrow'); round++) {
    const r = await page.evaluate(qaInPage, { column: COLUMN_PX, repair: true });
    fixed.push(...r.fixed);
    await wire();
    result = await page.evaluate(qaInPage, { column: COLUMN_PX, repair: false });
    if (!r.fixed.length) break;
  }
  const failing = result.issues.filter((i) => !i.severity);
  const out = `${name}.png`;
  // Previews (SCHEMATICS_OUT) do not replace the published figure's record.
  if (!process.env.SCHEMATICS_OUT) record(out, failing.length === 0, [...new Set(fixed)], result.issues);
  if (failing.length === 0) {
    const dir = process.env.SCHEMATICS_OUT ? path.resolve(process.env.SCHEMATICS_OUT) : folderFor(fig.track);
    fs.mkdirSync(dir, { recursive: true });
    await page.locator('#fig').screenshot({ path: path.join(dir, out) });
    const warns = result.issues.length;
    console.log(`${fixed.length ? 'fixed' : 'ok   '} ${out}${fixed.length ? `  (repaired: ${[...new Set(fixed)].join('; ')})` : ''}${warns ? `  [${warns} size warnings]` : ''}`);
  } else {
    failures++;
    await page.evaluate((boxes) => {
      const root = document.getElementById('fig');
      for (const b of boxes) {
        const d = document.createElement('div');
        d.style.cssText = `position:absolute;left:${b[0] - 3}px;top:${b[1] - 3}px;width:${b[2] - b[0] + 6}px;height:${b[3] - b[1] + 6}px;border:2px solid #d64550;pointer-events:none`;
        root.append(d);
      }
    }, failing.filter((i) => i.box).map((i) => i.box));
    await page.locator('#fig').screenshot({ path: path.join(REVIEW, out) });
    console.log(`FAIL  ${out}  (kept the published image; see ASSETS/_review/${out})`);
    for (const i of failing) console.log(`        ${i.kind}: ${i.detail}`);
  }
}
await browser.close();
process.exitCode = failures ? 1 : 0;
