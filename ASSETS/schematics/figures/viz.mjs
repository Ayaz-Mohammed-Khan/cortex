/** Schematics for the EDA & Visualization track. */
import { arrow, esc } from './shared.mjs';

const TRACK = 'EDA & Visualization';

/* ------------------------------------------------------------ which chart */
const CHOICES = [
  ['How does a value change over time?', 'Line plot', 'blue', 'an ordered x axis, one line per series'],
  ['How do categories compare?', 'Bar chart', 'orange', 'start the value axis at zero'],
  ['How is one number spread out?', 'Histogram', 'green', 'pick the bin count on purpose'],
  ['Do two numbers move together?', 'Scatter plot', 'purple', 'size or colour can add a third variable'],
  ['What share does each part take?', 'Pie chart', 'red', 'only a few slices, each labelled'],
];
export const chart_choice_guide = {
  track: TRACK,
  width: 860,
  css: `
    .cc { display: grid; grid-template-columns: 290px 56px 140px 260px; row-gap: 12px; align-items: center; justify-content: center; }
    .cc .q { padding: 11px 14px; font-size: 14.5px; }
    .cc .ch { padding: 11px 10px; text-align: center; font-size: 15px; font-weight: 650; }
    .cc .hint { padding-left: 16px; font-size: 13.5px; color: var(--ink-2); }`,
  html: `
    <h1>Start from the question, then pick the chart</h1>
    <div class="cc">${CHOICES.map(([q, ch, c, hint]) => `<div class="box grey q">${q}</div>${arrow('right')}<div class="box ${c} ch">${ch}</div><span class="hint">${hint}</span>`).join('')}</div>`,
};

/* ------------------------------------------------------------ Dash callback */
export const dash_callback_flow = {
  track: TRACK,
  width: 900,
  css: `
    .dc { display: grid; grid-template-columns: 200px 90px 270px 90px 200px; grid-template-rows: auto auto auto; column-gap: 0; row-gap: 14px; align-items: center; justify-content: center; }
    .dc .h { margin: 0; text-align: center; font-size: 14.5px; font-weight: 650; }
    .dc .comp { padding: 10px 12px; text-align: center; line-height: 1.5; }
    .dc .comp b { display: block; font: 650 14.5px 'JetBrains Mono', monospace; color: var(--ink); }
    .dc .comp code { display: block; font-size: 13px; color: var(--ink-2); }
    .dc .cb { grid-area: 2 / 3 / 4 / 4; align-self: stretch; display: grid; align-content: center; gap: 8px; padding: 14px 16px; border-width: 2px; background: #fff; }
    .dc .cb .code { padding: 8px 12px; font-size: 13px; }
    .dc .out { grid-area: 2 / 5 / 4 / 6; }
    .foot { margin-top: 20px; text-align: center; }`,
  html: `
    <h1>A Dash callback reads Input properties and writes an Output property</h1>
    <div class="dc">
      <p class="h blue t" style="grid-area:1/1">in the browser: inputs</p>
      <p class="h orange t" style="grid-area:1/3">on the server: the callback</p>
      <p class="h green t" style="grid-area:1/5">in the browser: output</p>
      <div class="box blue comp" id="dd" style="grid-area:2/1"><b>dcc.Dropdown</b><code>id="country"</code><code>property: value</code></div>
      <div class="box blue comp" id="sl" style="grid-area:3/1"><b>dcc.Slider</b><code>id="year"</code><code>property: value</code></div>
      <div class="box orange cb" id="cb"><pre class="code">@app.callback(...)
def update(country, year):
    rows = filter the data
    fig = build a figure
    return fig</pre></div>
      <div class="box green comp out" id="gr"><b>dcc.Graph</b><code>id="chart"</code><code>property: figure</code></div>
    </div>
    <p class="note foot">Changing an input in the page runs the function again, and its return value replaces the output.</p>`,
  arrows: [
    { from: 'dd', to: 'cb', label: 'value', color: 'blue' },
    { from: 'sl', to: 'cb', label: 'value', color: 'blue' },
    { from: 'cb', to: 'gr', label: 'figure', color: 'orange' },
  ],
};

/* ------------------------------------------------------------ pyplot vs OO */
const mplPanel = (title, sub, c, lines, foot) => `
  <section><h2 class="${c} t">${title}</h2><p class="sub">${sub}</p>
    <pre class="code ${c}">${lines.map(esc).join('\n')}</pre><p class="ft ${c} t">${foot}</p></section>`;
export const matplotlib_two_interfaces = {
  track: TRACK,
  width: 820,
  css: `
    .mi { display: grid; grid-template-columns: 1fr 1fr; gap: 26px; }
    .mi section { display: grid; justify-items: center; gap: 8px; }
    #fig .mi h2 { margin: 0; }
    .mi .sub { margin: 0 0 6px; font-size: 13.5px; color: var(--ink-2); }
    .mi .code { justify-self: stretch; padding: 14px 18px; font-size: 14px; line-height: 1.85; border: 2px solid color-mix(in srgb, var(--c) 60%, white); background: #fff; }
    .mi .ft { margin: 6px 0 0; font-size: 14.5px; font-weight: 650; }`,
  html: `
    <h1>Matplotlib's two interfaces draw the same chart</h1>
    <div class="mi">
      ${mplPanel('pyplot interface', 'pyplot keeps track of the current Axes for you', 'blue', ['plt.figure()', 'plt.plot(x, y)', 'plt.title("Sales")', 'plt.xlabel("Month")', 'plt.show()'], 'Short, good for one chart')}
      ${mplPanel('Object-oriented interface', 'you hold the Figure and Axes objects yourself', 'green', ['fig, ax = plt.subplots()', 'ax.plot(x, y)', 'ax.set_title("Sales")', 'ax.set_xlabel("Month")', 'plt.show()'], 'Explicit, scales to many Axes')}
    </div>`,
};

/* ------------------------------------------------------------ a Plotly figure */
export const plotly_figure_structure = {
  track: TRACK,
  width: 900,
  css: `
    .pf { display: grid; grid-template-columns: 470px 110px 230px; align-items: center; justify-content: center; }
    .pf .fig { display: grid; gap: 12px; padding: 14px 16px 16px; border: 2px solid var(--line); border-radius: 14px; background: #f7f7f4; }
    .pf .fig > h2 { margin: 0; text-align: center; font: 650 16px 'JetBrains Mono', monospace; }
    .pf .part { display: grid; gap: 8px; padding: 12px 14px; border: 2px solid color-mix(in srgb, var(--c) 60%, white); border-radius: 10px; background: #fff; }
    .pf .part h3 { margin: 0; font-size: 14.5px; color: var(--t); }
    .pf .traces { display: flex; gap: 10px; justify-content: center; }
    .pf .traces .box { padding: 8px 12px; font: 600 13.5px 'JetBrains Mono', monospace; }
    .pf .part p { margin: 0; text-align: center; font-size: 13.5px; color: var(--ink-2); }
    .pf .chart { display: grid; gap: 8px; justify-items: center; padding: 14px; border: 2px solid color-mix(in srgb, var(--green) 60%, white); border-radius: 14px; background: #fff; }
    .pf .chart h3 { margin: 0; font-size: 14.5px; color: var(--green-t); }
    .pf .chart svg { width: 190px; height: 120px; }
    .pf .chart p { margin: 0; font-size: 13px; color: var(--ink-2); }`,
  html: `
    <h1>A Plotly figure is a list of traces plus one layout</h1>
    <div class="pf">
      <div class="fig" id="gof"><h2>go.Figure</h2>
        <div class="part blue"><h3>data: a list of traces</h3>
          <div class="traces"><span class="box blue">go.Scatter</span><span class="box orange">go.Bar</span><span class="box green">go.Box</span></div>
          <p>each trace holds its own x, y, name, and marker</p></div>
        <div class="part red"><h3>layout: everything that is not data</h3>
          <p>title, axis titles and ranges, legend, barmode, template, size</p></div>
      </div>
      <span></span>
      <div class="chart" id="ch"><h3>one interactive chart</h3>
        <svg viewBox="0 0 190 120" aria-hidden="true">
          <line x1="12" y1="108" x2="182" y2="108" stroke="#bdbbb3" stroke-width="1.5"/>
          ${[[24, 44], [66, 70], [108, 56], [150, 86]].map(([x, h]) => `<rect x="${x}" y="${108 - h}" width="26" height="${h}" rx="3" style="fill:color-mix(in srgb, var(--orange) 30%, white);stroke:var(--orange)" stroke-width="1.5"/>`).join('')}
          <polyline points="37,52 79,24 121,36 163,12" fill="none" style="stroke:var(--blue)" stroke-width="2.5" stroke-linejoin="round"/>
          ${[[37, 52], [79, 24], [121, 36], [163, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" style="fill:var(--blue)"/>`).join('')}
        </svg>
        <p>hover, zoom, pan, save</p></div>
    </div>`,
  arrows: [{ from: 'gof', to: 'ch', label: 'renders' }],
};

/* ------------------------------------------------------------ axes-level vs figure-level */
export const seaborn_figure_vs_axes_level = {
  track: TRACK,
  width: 900,
  css: `
    .sl { display: grid; grid-template-columns: 1fr 1fr; }
    .sl section { display: grid; justify-items: center; align-content: start; gap: 8px; padding: 0 20px; }
    .sl section + section { border-left: 1px solid var(--rule); }
    #fig .sl h2 { margin: 0; }
    .sl .fns { margin: 0 0 6px; font: 500 13px 'JetBrains Mono', monospace; color: var(--ink-2); }
    .sl .call { padding: 8px 14px; font: 600 13.5px 'JetBrains Mono', monospace; color: var(--ink); }
    .sl .figx { display: grid; justify-items: center; gap: 8px; margin-top: 44px; padding: 10px 16px 16px; border: 2px solid var(--line); border-radius: 12px; background: #f7f7f4; }
    .sl .figx.green { border-color: color-mix(in srgb, var(--green) 60%, white); }
    .sl .figx > span { font-size: 13px; color: var(--ink-3); }
    .sl .figx.green > span { color: var(--green-t); }
    .sl .axs { display: flex; gap: 10px; }
    .sl .ax { display: grid; place-items: center; width: 112px; height: 72px; border: 2px solid color-mix(in srgb, var(--c) 60%, white); border-radius: 6px; background: #fff; font-size: 13.5px; text-align: center; }
    .sl .ft { margin: 10px 0 0; text-align: center; font-size: 14px; font-weight: 600; color: var(--t); }`,
  html: `
    <h1>Seaborn: axes-level functions draw into one Axes, figure-level ones build a grid</h1>
    <div class="sl">
      <section class="blue"><h2 class="blue t">Axes-level</h2><p class="fns">scatterplot, lineplot, histplot, boxplot</p>
        <div class="box blue call" id="c1">sns.scatterplot(data=df, x=..., ax=ax)</div>
        <div class="figx" id="f1"><span>your Figure</span><div class="axs"><div class="ax blue">one Axes<br>(you made it)</div></div></div>
        <p class="ft">Returns an Axes: mix it freely with other Matplotlib calls.</p></section>
      <section class="green"><h2 class="green t">Figure-level</h2><p class="fns">relplot, displot, catplot, lmplot</p>
        <div class="box green call" id="c2">sns.relplot(data=df, x=..., col=...)</div>
        <div class="figx green" id="f2"><span>a FacetGrid (it owns the Figure)</span><div class="axs">${[1, 2, 3].map((k) => `<div class="ax green">Axes ${k}</div>`).join('')}</div></div>
        <p class="ft">Returns a FacetGrid: size it with col, row, and height.</p></section>
    </div>`,
  arrows: [
    { from: 'c1', to: 'f1', fromSide: 'bottom', toSide: 'top', color: 'blue' },
    { from: 'c2', to: 'f2', fromSide: 'bottom', toSide: 'top', color: 'green' },
  ],
};

/* ------------------------------------------------------------ plot families */
const FAMILIES = [
  ['Relational', 'blue', 'How do two numbers relate?', 'scatterplot, lineplot, relplot'],
  ['Distribution', 'orange', 'How are the values spread?', 'histplot, kdeplot, rugplot, displot'],
  ['Categorical', 'green', 'How do groups compare?', 'stripplot, swarmplot, boxplot, violinplot, barplot, catplot'],
  ['Regression', 'red', 'What line fits the points?', 'regplot, lmplot, residplot'],
  ['Matrix', 'purple', 'Where are the big cells?', 'heatmap, clustermap'],
  ['Multi-plot grids', 'grey', 'Many panels from one call?', 'FacetGrid, pairplot, PairGrid, jointplot, JointGrid'],
];
export const seaborn_plot_families = {
  track: TRACK,
  width: 900,
  css: `
    .sf6 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
    .sf6 .card { display: grid; grid-template-rows: auto auto 1fr; overflow: hidden; border: 2px solid color-mix(in srgb, var(--c) 60%, white); border-radius: 12px; background: #fff; }
    .sf6 .card h2 { margin: 0; padding: 9px 14px; background: color-mix(in srgb, var(--c) 13%, white); font-size: 15.5px; color: var(--t); }
    .sf6 .card .q { margin: 0; padding: 10px 14px 4px; font-size: 14px; font-style: italic; color: var(--ink); }
    .sf6 .card .fn { margin: 0; padding: 4px 14px 12px; font: 500 13px/1.6 'JetBrains Mono', monospace; color: var(--ink-2); }`,
  html: `
    <h1>The Seaborn plot families and the question each one answers</h1>
    <div class="sf6">${FAMILIES.map(([n, c, q, fn]) => `<div class="card ${c}"><h2>${n}</h2><p class="q">${q}</p><p class="fn">${fn}</p></div>`).join('')}</div>`,
};
