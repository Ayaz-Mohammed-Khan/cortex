/** Schematics for the NumPy & Pandas track. */
import { arrow, cells, esc } from './shared.mjs';

const TRACK = 'NumPy & Pandas';

/* ------------------------------------------------------------ DataFrame */
const dfRow = (pos, idx, cafe, seats, rating, hit = false) => `
  <tr${hit ? ' class="hit"' : ''}>
    <td class="pos">${pos}</td><th class="c orange idx">${idx}</th>
    <td class="c blue">${esc(cafe)}</td><td class="c green mono">${seats}</td><td class="c purple mono">${rating}</td>
  </tr>`;

export const dataframe_anatomy = {
  track: TRACK,
  width: 900,
  css: `
    .df { display: grid; grid-template-columns: auto 1fr; gap: 40px; align-items: center; justify-content: center; }
    .df table { font-size: 15.5px; }
    .df thead .cap th { border: 0; padding: 0 14px 4px; font: 500 12px 'JetBrains Mono', monospace; letter-spacing: .04em; }
    .df td, .df th { min-width: 86px; }
    .df .pos { min-width: 0; padding-right: 10px; color: var(--ink-3); border-bottom: 0; font: 500 13px 'JetBrains Mono', monospace; }
    .df tbody tr > :nth-child(2) { border-left: 1px solid var(--rule); }
    .df tr.hit > :not(.pos) { border-top: 2px solid var(--orange); border-bottom: 2px solid var(--orange); }
    .df tr.hit > :nth-child(2) { border-left: 2px solid var(--orange); border-radius: 8px 0 0 8px; }
    .df tr.hit > :last-child { border-right: 2px solid var(--orange); border-radius: 0 8px 8px 0; }
    .calls { display: grid; gap: 12px; max-width: 300px; }
    .call { display: grid; gap: 3px; padding: 10px 14px; border-left: 3px solid var(--orange); background: color-mix(in srgb, var(--orange) 7%, white); border-radius: 0 8px 8px 0; }
    .call code { font-size: 14px; color: var(--ink); }
    .call span { font-size: 14px; color: var(--ink-2); }
    .foot { margin-top: 18px; text-align: center; }`,
  html: `
    <h1>A DataFrame: Series that share one row index</h1>
    <div class="df">
      <table class="grid">
        <thead>
          <tr class="cap"><th></th><th></th><th class="blue t">a Series</th><th class="green t">a Series</th><th class="purple t">a Series</th></tr>
          <tr><th class="pos"></th><th class="orange t">row index</th><th class="blue t">cafe</th><th class="green t">seats</th><th class="purple t">rating</th></tr>
        </thead>
        <tbody>
          ${dfRow(0, 'a', 'Brew Lab', 40, '4.6')}
          ${dfRow(1, 'b', 'Bean There', 25, '4.1', true)}
          ${dfRow(2, 'c', 'Cup & Co', 60, '4.8')}
        </tbody>
      </table>
      <div class="calls">
        <div class="call"><code>df.loc["b"]</code><span>picks row b by its <b>label</b></span></div>
        <div class="call"><code>df.iloc[1]</code><span>picks the same row by its <b>position</b></span></div>
        <p class="note">In a slice, <code>loc</code> includes the end label and <code>iloc</code> leaves the end position out.</p>
      </div>
    </div>
    <p class="note foot">Grey numbers are positions (0, 1, 2). The letters a, b, c are the index labels.</p>`,
};

/* ------------------------------------------------------------ joins */
const NAN = '<span class="nan">NaN</span>';
const mini = (rows, cols = ['key', 'left', 'right']) => `
  <table class="grid mini">
    <thead><tr>${cols.map((c) => `<th class="${c === 'left' ? 'blue t' : c === 'right' ? 'orange t' : ''}">${c}</th>`).join('')}</tr></thead>
    <tbody>${rows
      .map(
        (r) =>
          `<tr>${r
            .map((v, i) => {
              const col = cols[i];
              const cls = col === 'key' ? 'c grey mono' : v === null ? 'nanc' : col === 'left' ? 'c blue mono' : 'c orange mono';
              return `<td class="${cls}">${v === null ? NAN : v}</td>`;
            })
            .join('')}</tr>`,
      )
      .join('')}</tbody>
  </table>`;

export const join_types = {
  track: TRACK,
  width: 980,
  css: `
    .ins { display: flex; justify-content: center; gap: 48px; margin-bottom: 26px; }
    .ins > div, .jt { display: grid; justify-items: center; align-content: start; gap: 8px; }
    .jts { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; padding-top: 22px; border-top: 1px solid var(--rule); }
    .mini { font-size: 15px; }
    .mini th, .mini td { min-width: 58px; padding: 7px 10px; }
    .mini thead th { font-size: 13.5px; font-weight: 600; }
    .mini td.nanc { background: #fff; }
    #fig .jt h2, #fig .ins h2 { margin: 0; font-size: 14.5px; }
    .jt .note { text-align: center; }`,
  html: `
    <h1>Four ways to merge two tables on a key</h1>
    <div class="ins">
      <div><h2>left table</h2>${mini([[1, 'a'], [2, 'b'], [3, 'c']], ['key', 'left'])}</div>
      <div><h2>right table</h2>${mini([[2, 'x'], [3, 'y'], [4, 'z']], ['key', 'right'])}</div>
    </div>
    <div class="jts">
      <div class="jt"><h2><code>how="inner"</code></h2>${mini([[2, 'b', 'x'], [3, 'c', 'y']])}<p class="note">keys in both tables</p></div>
      <div class="jt"><h2><code>how="left"</code></h2>${mini([[1, 'a', null], [2, 'b', 'x'], [3, 'c', 'y']])}<p class="note">every key from the left</p></div>
      <div class="jt"><h2><code>how="right"</code></h2>${mini([[2, 'b', 'x'], [3, 'c', 'y'], [4, null, 'z']])}<p class="note">every key from the right</p></div>
      <div class="jt"><h2><code>how="outer"</code></h2>${mini([[1, 'a', null], [2, 'b', 'x'], [3, 'c', 'y'], [4, null, 'z']])}<p class="note">every key from either</p></div>
    </div>`,
};

/* ------------------------------------------------------------ split-apply-combine */
const KEY = { U: 'blue', A: 'orange', R: 'green' };
const SAC_ROWS = [['U', 6], ['A', 7], ['U', 8], ['R', 5], ['A', 9], ['R', 7]];
const kvRows = (rows, rowId) =>
  rows
    .map(([k, v]) => `<tr${rowId ? ` id="${rowId(k)}"` : ''}><td class="c ${KEY[k]} mono">${k}</td><td class="c ${KEY[k]} mono">${v}</td></tr>`)
    .join('');
const kvHead = (a, b) => `<thead><tr><th>${a}</th><th>${b}</th></tr></thead>`;
const groupOf = (k) => SAC_ROWS.filter(([key]) => key === k);
const meanOf = (k) => (groupOf(k).reduce((s, [, v]) => s + v, 0) / groupOf(k).length).toFixed(1);

export const split_apply_combine = {
  track: TRACK,
  width: 880,
  css: `
    .sac { display: grid; grid-template-columns: auto 84px auto 108px auto 84px auto; row-gap: 18px; align-items: center; justify-content: center; }
    .sac .h { grid-row: 1; margin: 0; text-align: center; font-size: 14px; font-weight: 650; color: var(--ink-2); }
    .sac .h code { font-size: 13px; }
    .sac table td { min-width: 52px; padding: 7px 12px; }
    .sac table th { padding: 4px 12px 6px; font-size: 13px; font-weight: 600; color: var(--ink-3); }
    #tbl { grid-column: 1; grid-row: 2 / span 3; }
    .sac .g { grid-column: 3; }
    .sac .m { grid-column: 5; justify-self: center; min-width: 70px; }
    #res { grid-column: 7; grid-row: 2 / span 3; margin-top: -30px; } /* -header height: centres the A row on the A mean */
    .foot { margin-top: 20px; text-align: center; }`,
  html: `
    <h1>GroupBy: split, apply, combine</h1>
    <div class="sac">
      <p class="h" style="grid-column:1">the table</p>
      <p class="h" style="grid-column:3">1 · split by key</p>
      <p class="h" style="grid-column:5">2 · apply <code>mean()</code></p>
      <p class="h" style="grid-column:7">3 · combine</p>
      <table class="grid" id="tbl">${kvHead('key', 'value')}<tbody>${kvRows(SAC_ROWS)}</tbody></table>
      ${['U', 'A', 'R']
        .map(
          (k, i) => `
      <table class="grid g" id="g${k}" style="grid-row:${i + 2}"><tbody>${kvRows(groupOf(k))}</tbody></table>
      <span class="cell m ${KEY[k]}" id="m${k}" style="grid-row:${i + 2}">${meanOf(k)}</span>`,
        )
        .join('')}
      <table class="grid" id="res">${kvHead('key', 'mean')}<tbody>${kvRows(
        ['U', 'A', 'R'].map((k) => [k, meanOf(k)]),
        (k) => `r${k}`,
      )}</tbody></table>
    </div>
    <p class="note foot"><code>df.groupby("key")["value"].mean()</code> does all three steps in one line.</p>`,
  arrows: [
    ...['U', 'A', 'R'].map((k) => ({ from: 'tbl', to: `g${k}`, fan: true, route: 'curve', color: KEY[k] })),
    ...['U', 'A', 'R'].map((k) => ({ from: `g${k}`, to: `m${k}` })),
    ...['U', 'A', 'R'].map((k) => ({ from: `m${k}`, to: `r${k}`, route: 'curve', color: KEY[k] })),
  ],
};

/* ------------------------------------------------------------ axes of a 2D array */
export const array_axes = {
  track: TRACK,
  width: 640,
  css: `
    .aa { display: grid; grid-template-columns: auto auto; gap: 10px 14px; justify-content: center; align-items: stretch; }
    .ax1 { display: grid; gap: 2px; justify-items: stretch; }
    .ax1 .axl { text-align: center; }
    .ax0 { display: flex; gap: 10px; align-items: stretch; }
    .ax0 .axl { align-self: center; text-align: right; line-height: 1.35; }
    .ax0 .arr { height: auto; }
    .axl { font-size: 14px; font-weight: 650; }
    .m34 { display: grid; grid-template-columns: repeat(4, 64px); gap: 8px; }
    .m34 .cell { height: 54px; font-size: 16px; }
    .foot { margin-top: 16px; text-align: center; }`,
  html: `
    <h1>A 2D array: axis 0 runs down the rows, axis 1 across the columns</h1>
    <div class="aa">
      <span></span>
      <div class="ax1"><span class="axl green t">axis 1 · across the columns</span>${arrow('right', 'green')}</div>
      <div class="ax0"><span class="axl red t">axis 0<br>down the rows</span>${arrow('down', 'red')}</div>
      <div class="m34">${Array.from({ length: 12 }, (_, i) => `<span class="cell blue">${i + 1}</span>`).join('')}</div>
    </div>
    <p class="note foot"><code>shape = (3, 4)</code>: 3 rows along axis 0, 4 columns along axis 1</p>`,
};

/* ------------------------------------------------------------ boolean mask */
const BM = [12, 7, 25, 3, 40, 18];
export const boolean_mask = {
  track: TRACK,
  width: 720,
  css: `
    .bm { display: grid; grid-template-columns: auto auto; column-gap: 18px; row-gap: 16px; align-items: center; justify-content: center; }
    .bm .lbl { justify-self: end; font-size: 14.5px; color: var(--ink-2); }
    .bm .cell { min-width: 70px; }
    .foot { margin-top: 18px; text-align: center; }`,
  html: `
    <h1>Boolean indexing: a True/False mask keeps the matching elements</h1>
    <div class="bm">
      <code class="lbl">a</code>${cells(BM, () => 'blue')}
      <code class="lbl">a &gt; 10</code>${cells(BM.map((v) => (v > 10 ? 'True' : 'False')), (v) => (v === 'True' ? 'green' : 'red'))}
      <code class="lbl green t">a[a &gt; 10]</code>${cells(BM.filter((v) => v > 10), () => 'green')}
    </div>
    <p class="note foot">Each True keeps the value above it, in order; each False drops it.</p>`,
};

/* ------------------------------------------------------------ fancy indexing */
const FI = [10, 20, 30, 40, 50, 60];
const PICK = [0, 2, 4];
export const fancy_indexing = {
  track: TRACK,
  width: 720,
  css: `
    .fi { display: grid; grid-template-columns: auto auto; column-gap: 18px; align-items: end; justify-content: center; }
    .fi .lbl { justify-self: end; font-size: 14.5px; color: var(--ink-2); padding-bottom: 12px; }
    .fi .src { display: flex; gap: 8px; }
    .fi .col { display: grid; gap: 4px; justify-items: center; }
    .fi .cell { min-width: 62px; }
    .fi .gapv { grid-column: 2; height: 78px; }
    .fi .dst { display: flex; gap: 8px; justify-self: center; }
    .foot { margin-top: 16px; text-align: center; }`,
  html: `
    <h1>Fancy indexing: an array of positions pulls those elements out</h1>
    <div class="fi">
      <code class="lbl">a</code>
      <div class="src">${FI.map((v, i) => `<div class="col"><span class="idx">${i}</span><span class="cell ${PICK.includes(i) ? 'green strong' : 'quiet'}" id="f${i}">${v}</span></div>`).join('')}</div>
      <span class="gapv"></span>
      <code class="lbl green t">a[[0, 2, 4]]</code>
      <div class="dst">${PICK.map((p, j) => `<span class="cell green" id="r${j}">${FI[p]}</span>`).join('')}</div>
    </div>
    <p class="note foot">The grey numbers are positions. The index array <code>[0, 2, 4]</code> lists the positions to take, in the order to take them.</p>`,
  arrows: PICK.map((p, j) => ({ from: `f${p}`, to: `r${j}`, fromSide: 'bottom', toSide: 'top', route: 'curve', color: 'green' })),
};

/* ------------------------------------------------------------ reshape */
const ROWC = ['blue', 'orange', 'green'];
export const reshape_1d_to_2d = {
  track: TRACK,
  width: 860,
  css: `
    .rs { display: grid; justify-items: center; gap: 10px; }
    .rs .cap { margin: 0; font-size: 14.5px; color: var(--ink-2); }
    .rs .flat .cell { min-width: 52px; }
    .rs .mid { display: flex; align-items: stretch; gap: 10px; height: 52px; }
    .rs .mid code { align-self: center; font-size: 14.5px; color: var(--ink); }
    .rs .g34 { display: grid; grid-template-columns: auto repeat(4, 58px); gap: 8px; align-items: center; }
    .rs .g34 .rl { padding-right: 6px; font: 500 12.5px 'JetBrains Mono', monospace; color: var(--ink-3); }
    .foot { margin-top: 16px; text-align: center; }`,
  html: `
    <h1><code>reshape(3, 4)</code> fills the grid one row at a time</h1>
    <div class="rs">
      <p class="cap"><code>np.arange(12)</code>: one flat row of 12 elements</p>
      ${cells(Array.from({ length: 12 }, (_, i) => i), (_, i) => ROWC[Math.floor(i / 4)], 'flat')}
      <div class="mid">${arrow('down')}<code>.reshape(3, 4)</code></div>
      <div class="g34">${[0, 1, 2]
        .map((r) => `<span class="rl">row ${r}</span>${[0, 1, 2, 3].map((c) => `<span class="cell ${ROWC[r]}">${r * 4 + c}</span>`).join('')}`)
        .join('')}</div>
    </div>
    <p class="note foot">Elements 0 to 3 fill row 0, 4 to 7 fill row 1, and 8 to 11 fill row 2 (row-major order).</p>`,
};

/* ------------------------------------------------------------ ndim */
// Numbered squares (from `start`); a back layer of a 3D stack stays blank, since
// the front layer covers most of it.
const sq = (n, c, start = null) => Array.from({ length: n }, (_, i) => `<span class="cell ${c} sq">${start === null ? '' : start + i}</span>`).join('');
export const ndarray_dimensions = {
  track: TRACK,
  width: 860,
  css: `
    .nd { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0; }
    .nd section { display: grid; justify-items: center; align-content: start; gap: 6px; padding: 0 12px; }
    .nd section + section { border-left: 1px solid var(--rule); }
    #fig .nd h2 { margin: 0; }
    .nd .meta { margin: 0 0 14px; font-size: 13.5px; line-height: 1.55; color: var(--ink-3); text-align: center; }
    .nd .stage { display: grid; place-items: center; height: 190px; }
    .nd .cells .cell { min-width: 48px; height: 48px; }
    .nd .g33 { display: grid; grid-template-columns: repeat(3, 48px); gap: 6px; }
    .nd .sq { min-width: 0; width: 48px; height: 48px; }
    .nd .cube { position: relative; width: 140px; height: 140px; }
    .nd .layer { position: absolute; display: grid; grid-template-columns: repeat(2, 52px); gap: 6px; }
    .nd .layer .sq { width: 52px; height: 52px; }
    .nd .back { left: 30px; top: 0; }
    .nd .back .sq { background: color-mix(in srgb, var(--purple) 5%, white); border-color: color-mix(in srgb, var(--purple) 32%, white); }
    .nd .front { left: 0; top: 30px; background: #fff; }
    .nd .front .sq { background: color-mix(in srgb, var(--purple) 14%, white); }
    .foot { margin-top: 10px; text-align: center; }`,
  html: `
    <h1><code>ndim</code> counts the axes; <code>shape</code> gives the length along each</h1>
    <div class="nd">
      <section><h2>1D array</h2><p class="meta"><code>ndim = 1</code><br><code>shape = (4,)</code></p>
        <div class="stage">${cells([0, 1, 2, 3], () => 'blue')}</div></section>
      <section><h2>2D array</h2><p class="meta"><code>ndim = 2</code><br><code>shape = (3, 3)</code></p>
        <div class="stage"><div class="g33">${sq(9, 'green', 0)}</div></div></section>
      <section><h2>3D array</h2><p class="meta"><code>ndim = 3</code><br><code>shape = (2, 2, 2)</code></p>
        <div class="stage"><div class="cube"><div class="layer back">${sq(4, 'purple')}</div><div class="layer front">${sq(4, 'purple', 0)}</div></div></div></section>
    </div>
    <p class="note foot">Each new axis adds one number to the shape: a row of values, then rows of rows, then layers of grids.</p>`,
};

/* ------------------------------------------------------------ broadcasting */
const COLV = [0, 10, 20];
const ROWV = [0, 1, 2];
const bgrid = (val, real, c) =>
  [0, 1, 2]
    .map((r) => [0, 1, 2].map((k) => `<span class="cell ${c}${real(r, k) ? '' : ' copy'}">${val(r, k)}</span>`).join(''))
    .join('');
export const broadcasting_stretch = {
  track: TRACK,
  width: 900,
  css: `
    .bc { display: grid; grid-template-columns: auto 40px auto 40px auto; align-items: start; justify-content: center; }
    .bc section { display: grid; justify-items: center; gap: 6px; }
    #fig .bc h2 { margin: 0; font-size: 15px; }
    .bc .meta { margin: 0 0 8px; font-size: 13px; color: var(--ink-3); }
    .bc .g3 { display: grid; grid-template-columns: repeat(3, 52px); gap: 6px; }
    .bc .cell { min-width: 0; width: 52px; height: 48px; }
    .bc .cell.copy { border-style: dashed; background: color-mix(in srgb, var(--c) 4%, white); color: var(--t); }
    .bc .op { align-self: center; margin-top: 52px; text-align: center; font: 500 26px 'Overused Grotesk', sans-serif; color: var(--ink-3); }
    .foot { margin-top: 18px; text-align: center; }`,
  html: `
    <h1>Broadcasting: a size-1 axis is stretched to match the other array</h1>
    <div class="bc">
      <section><h2>column, shape (3, 1)</h2><p class="meta">copied across</p>
        <div class="g3">${bgrid((r) => COLV[r], (r, k) => k === 0, 'blue')}</div></section>
      <span class="op">+</span>
      <section><h2>row, shape (1, 3)</h2><p class="meta">copied down</p>
        <div class="g3">${bgrid((r, k) => ROWV[k], (r) => r === 0, 'orange')}</div></section>
      <span class="op">=</span>
      <section><h2>result, shape (3, 3)</h2><p class="meta">added element by element</p>
        <div class="g3">${bgrid((r, k) => COLV[r] + ROWV[k], () => true, 'green')}</div></section>
    </div>
    <p class="note foot">Solid cells hold the real values; dashed cells are the stretched copies. NumPy never builds them in memory.</p>`,
};

/* ------------------------------------------------------------ Series */
const SER = [['mon', 42], ['tue', 0], ['wed', 65], ['thu', 30], ['fri', 88]];
export const series_anatomy = {
  track: TRACK,
  width: 820,
  css: `
    .se { display: grid; grid-template-columns: auto 1fr; gap: 44px; align-items: center; justify-content: center; }
    .se table td, .se table th { min-width: 96px; font-size: 15.5px; }
    .se thead th { font-size: 14px; }
    .se tr.hit > * { border-top: 2px solid var(--purple); border-bottom: 2px solid var(--purple); }
    .se tr.hit > :first-child { border-left: 2px solid var(--purple); }
    .se tr.hit > :last-child { border-right: 2px solid var(--purple); }
    .se .meta { margin: 10px 0 0; font: 500 13px 'JetBrains Mono', monospace; color: var(--ink-2); text-align: left; }
    .se .calls { display: grid; gap: 10px; max-width: 330px; }
    .se .call { display: grid; gap: 3px; padding: 9px 14px; border-left: 3px solid var(--c); background: color-mix(in srgb, var(--c) 7%, white); border-radius: 0 8px 8px 0; }
    .se .call b { font-size: 14px; color: var(--t); }
    .se .call span, .se .call code { font-size: 14px; color: var(--ink-2); }`,
  html: `
    <h1>A Series: labelled values with a name and a dtype</h1>
    <div class="se">
      <div>
        <table class="grid">
          <thead><tr><th class="orange t">index</th><th class="blue t">values</th></tr></thead>
          <tbody>${SER.map(([k, v]) => `<tr${k === 'wed' ? ' class="hit"' : ''}><td class="c orange mono">${k}</td><td class="c blue mono">${v}</td></tr>`).join('')}</tbody>
        </table>
        <p class="meta">Name: cycling distance (km), dtype: int64</p>
      </div>
      <div class="calls">
        <div class="call orange"><b>index</b><span>a label for every value: the part NumPy arrays do not have</span></div>
        <div class="call blue"><b>values</b><span>a NumPy array underneath, all of one dtype (here <code>int64</code>)</span></div>
        <div class="call green"><b>name</b><span>a title for the whole column, used as the column name in a DataFrame</span></div>
        <div class="call purple"><b>lookup</b><span><code>s["wed"]</code> by label and <code>s.iloc[2]</code> by position both give 65</span></div>
      </div>
    </div>`,
};

/* ------------------------------------------------------------ concat and merge */
const trow = (cellsList) => `<tr>${cellsList.map(([v, c]) => `<td class="c ${c} mono">${v}</td>`).join('')}</tr>`;
const thead = (names) => `<thead><tr>${names.map(([n, c]) => `<th class="${c ? `${c} t` : ''}">${n}</th>`).join('')}</tr></thead>`;
export const concat_axes = {
  track: TRACK,
  width: 980,
  css: `
    .ca { display: grid; grid-template-columns: 1fr 1fr 1.25fr; gap: 0; }
    .ca section { display: grid; justify-items: center; align-content: start; gap: 8px; padding: 0 16px; }
    .ca section + section { border-left: 1px solid var(--rule); }
    #fig .ca h2 { margin: 0; font-size: 15px; }
    .ca .meta { margin: 0 0 6px; font-size: 13px; color: var(--ink-3); }
    .ca table td, .ca table th { min-width: 46px; padding: 6px 10px; font-size: 14px; }
    .ca table th { font-size: 13px; font-weight: 600; }
    .ca .seam td { border-top: 2px solid var(--ink-3); }
    .ca .pair { display: flex; gap: 14px; }
    .ca .lab { margin: 0; font-size: 12.5px; color: var(--ink-3); text-align: center; }
    .ca .note { text-align: center; margin-top: 4px; }`,
  html: `
    <h1>Three ways to combine tables</h1>
    <div class="ca">
      <section><h2><code>concat(axis=0)</code></h2><p class="meta">stack the rows</p>
        <table class="grid">${thead([['x'], ['y']])}<tbody>
          ${trow([['a1', 'blue'], ['a2', 'blue']])}${trow([['a3', 'blue'], ['a4', 'blue']])}
        </tbody><tbody class="seam">${trow([['b1', 'orange'], ['b2', 'orange']])}${trow([['b3', 'orange'], ['b4', 'orange']])}</tbody></table>
        <p class="note">same columns; B's rows go under A's</p></section>
      <section><h2><code>concat(axis=1)</code></h2><p class="meta">place side by side</p>
        <table class="grid">${thead([['x', 'blue'], ['y', 'blue'], ['z', 'orange'], ['w', 'orange']])}<tbody>
          ${trow([['a1', 'blue'], ['a2', 'blue'], ['b1', 'orange'], ['b2', 'orange']])}${trow([['a3', 'blue'], ['a4', 'blue'], ['b3', 'orange'], ['b4', 'orange']])}
        </tbody></table>
        <p class="note">rows lined up by index; B's columns go beside A's</p></section>
      <section><h2><code>merge(on="key")</code></h2><p class="meta">match rows by key</p>
        <div class="pair">
          <div><p class="lab">A</p><table class="grid" id="mA">${thead([['key'], ['a', 'blue']])}<tbody>${trow([['1', 'grey'], ['a1', 'blue']])}${trow([['2', 'grey'], ['a2', 'blue']])}</tbody></table></div>
          <div><p class="lab">B, in another order</p><table class="grid" id="mB">${thead([['key'], ['b', 'orange']])}<tbody>${trow([['2', 'grey'], ['b2', 'orange']])}${trow([['1', 'grey'], ['b1', 'orange']])}</tbody></table></div>
        </div>
        <table class="grid" id="mR" style="margin-top:54px">${thead([['key'], ['a', 'blue'], ['b', 'orange']])}<tbody>${trow([['1', 'grey'], ['a1', 'blue'], ['b1', 'orange']])}${trow([['2', 'grey'], ['a2', 'blue'], ['b2', 'orange']])}</tbody></table>
        <p class="note">rows with equal keys are paired, whatever their order</p></section>
    </div>`,
  arrows: [
    { from: 'mA', to: 'mR', fromSide: 'bottom', toSide: 'top', route: 'curve', color: 'blue' },
    { from: 'mB', to: 'mR', fromSide: 'bottom', toSide: 'top', route: 'curve', color: 'orange' },
  ],
};

/* ------------------------------------------------------------ melt and pivot */
const QV = { Leeds: [310, 280, 295], Porto: [520, 540, 505] };
const swap = (topLabel, top, bottomLabel, bottom) => `
  <div class="sw">
    <code class="green t">${topLabel}</code>${top}
    ${bottom}<code class="red t">${bottomLabel}</code>
  </div>`;
const SWAP_CSS = `
    .mv { display: grid; grid-template-columns: auto 150px auto; gap: 26px; align-items: center; justify-content: center; }
    .mv section { display: grid; justify-items: center; gap: 8px; }
    #fig .mv h2 { margin: 0; font-size: 15px; }
    .mv table td, .mv table th { min-width: 56px; padding: 6px 10px; font-size: 14px; }
    .mv table th { font-size: 13px; font-weight: 600; }
    .sw { display: grid; gap: 6px; text-align: center; }
    .sw code { font-size: 13.5px; }
    .sw .arr { height: 14px; }
    .sw .arr + .arr { margin-top: 18px; }
    .foot { margin-top: 18px; text-align: center; }`;
export const long_vs_wide_melt = {
  track: TRACK,
  width: 880,
  css: SWAP_CSS,
  html: `
    <h1>Wide data has a column per quarter; long data has a row per measurement</h1>
    <div class="mv">
      <section><h2>wide</h2><table class="grid">${thead([['site', 'orange'], ['Q1', 'purple'], ['Q2', 'purple'], ['Q3', 'purple']])}<tbody>
        ${Object.entries(QV).map(([s, v]) => trow([[s, 'orange'], ...v.map((x) => [x, 'blue'])])).join('')}</tbody></table></section>
      ${swap('melt()', arrow('right', 'green'), 'pivot()', arrow('left', 'red'))}
      <section><h2>long</h2><table class="grid">${thead([['site', 'orange'], ['quarter', 'purple'], ['units', 'blue']])}<tbody>
        ${Object.entries(QV).flatMap(([s, v]) => v.map((x, i) => trow([[s, 'orange'], [`Q${i + 1}`, 'purple'], [x, 'blue']]))).join('')}</tbody></table></section>
    </div>
    <p class="note foot"><code>melt</code> turns the quarter columns into a quarter column; <code>pivot</code> spreads them back out.</p>`,
};

export const multiindex_stack_unstack = {
  track: TRACK,
  width: 880,
  css: SWAP_CSS,
  html: `
    <h1>The inner index level moves to the columns and back</h1>
    <div class="mv">
      <section><h2>Series with a MultiIndex</h2><table class="grid">${thead([['site', 'orange'], ['quarter', 'purple'], ['units', 'blue']])}<tbody>
        ${Object.entries(QV).flatMap(([s, v]) => v.map((x, i) => trow([[s, 'orange'], [`Q${i + 1}`, 'purple'], [x, 'blue']]))).join('')}</tbody></table></section>
      ${swap('unstack()', arrow('right', 'green'), 'stack()', arrow('left', 'red'))}
      <section><h2>DataFrame</h2><table class="grid">${thead([['site', 'orange'], ['Q1', 'purple'], ['Q2', 'purple'], ['Q3', 'purple']])}<tbody>
        ${Object.entries(QV).map(([s, v]) => trow([[s, 'orange'], ...v.map((x) => [x, 'blue'])])).join('')}</tbody></table></section>
    </div>
    <p class="note foot">Two index levels (site, quarter) on the left; <code>unstack</code> makes the inner level, quarter, into columns.</p>`,
};

/* ------------------------------------------------------------ pivot_table */
const SEXC = { F: 'orange', M: 'blue' };
const PT = [['1', 'F', 150], ['1', 'M', 130], ['1', 'F', 170], ['2', 'M', 40], ['2', 'F', 44], ['2', 'M', 48]];
export const pivot_table_fold = {
  track: TRACK,
  width: 900,
  css: `
    .pt { display: grid; grid-template-columns: auto 250px auto; gap: 22px; align-items: center; justify-content: center; }
    .pt section { display: grid; justify-items: center; gap: 8px; }
    #fig .pt h2 { margin: 0; font-size: 15px; }
    .pt table td, .pt table th { min-width: 56px; padding: 6px 10px; font-size: 14px; }
    .pt table th { font-size: 13px; font-weight: 600; }
    .pt .call { display: grid; gap: 8px; text-align: center; }
    .pt .call code { font-size: 12.5px; line-height: 1.5; color: var(--green-t); }
    .pt .call .arr { height: 14px; }
    .pt .note { text-align: center; max-width: 230px; }`,
  html: `
    <h1><code>pivot_table</code> folds a long table into a grid of aggregates</h1>
    <div class="pt">
      <section><h2>long table</h2><table class="grid">${thead([['class', 'purple'], ['sex'], ['fare', 'green']])}<tbody>
        ${PT.map(([c, s, f]) => trow([[c, 'purple'], [s, SEXC[s]], [f, 'green']])).join('')}</tbody></table></section>
      <div class="call"><code>pivot_table(index="class",<br>columns="sex", values="fare")</code>${arrow('right', 'green')}</div>
      <section><h2>pivot table (mean fare)</h2><table class="grid">${thead([['class', 'purple'], ['F', 'orange'], ['M', 'blue']])}<tbody>
        ${trow([['1', 'purple'], ['160', 'green'], ['130', 'green']])}${trow([['2', 'purple'], ['44', 'green'], ['44', 'green']])}</tbody></table>
        <p class="note">Each cell is the mean fare of the rows with that class and sex: class 1, F is (150 + 170) / 2.</p></section>
    </div>`,
};