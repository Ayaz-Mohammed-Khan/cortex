/** Schematics for the OOP & Advanced Python track. */
import { esc } from './shared.mjs';

const TRACK = 'OOP & Advanced Python';

/* ------------------------------------------------------------ class and objects */
const OBJS = [['p1', 'Aarav', 'India', 'blue'], ['p2', 'Steve', 'Australia', 'green'], ['p3', 'Ankita', 'Nepal', 'orange']];
export const class_blueprint_objects = {
  track: TRACK,
  width: 860,
  css: `
    .cb { display: grid; grid-template-columns: 250px 170px 270px; align-items: center; justify-content: center; }
    .cb .cls { padding: 16px 20px; text-align: center; border-width: 2px; }
    .cb .cls h2 { margin: 0; font-size: 19px; color: var(--purple-t); }
    .cb .cls .sub { margin: 2px 0 12px; font-size: 13px; color: var(--ink-3); }
    .cb .cls pre { margin: 0; text-align: left; font: 500 14px/1.6 'JetBrains Mono', monospace; color: var(--ink); }
    .cb .cls .k { color: var(--ink-3); }
    .cb .objs { grid-column: 3; display: grid; gap: 16px; }
    .cb .objs .lab { margin: 0 0 -6px; font-size: 13px; color: var(--ink-3); text-align: center; }
    .cb .obj { padding: 10px 16px; background: #fff; }
    .cb .obj b { display: block; margin-bottom: 4px; font: 650 15px 'JetBrains Mono', monospace; color: var(--t); }
    .cb .obj code { display: block; font-size: 13.5px; line-height: 1.55; color: var(--ink); }
    .cb .mid { grid-column: 2; grid-row: 1; align-self: start; margin-top: 4px; text-align: center; font-size: 13px; color: var(--ink-3); }
    .foot { margin-top: 18px; text-align: center; }`,
  html: `
    <h1>One class, many objects: the same methods, each with its own data</h1>
    <div class="cb">
      <div class="box purple cls" id="cls" style="grid-row:1/span 2"><h2>Person</h2><p class="sub">the class (a blueprint)</p>
<pre><span class="k">attributes:</span>
  name, country
<span class="k">method:</span>
  greet()</pre></div>
      <p class="mid">each call to <code>Person(...)</code><br>builds a new object</p>
      <div class="objs" style="grid-row:1/span 2"><p class="lab">objects (instances)</p>
        ${OBJS.map(([n, who, where, c]) => `<div class="box ${c} obj" id="${n}"><b>${n}</b><code>name = '${who}'</code><code>country = '${where}'</code></div>`).join('')}
      </div>
    </div>
    <p class="note foot"><code>p1 = Person('Aarav', 'India')</code> and the others: every object can call <code>greet()</code>, and each keeps its own name and country.</p>`,
  arrows: OBJS.map(([n, , , c]) => ({ from: 'cls', to: n, fan: true, route: 'curve', color: c })),
};

/* ------------------------------------------------------------ encapsulation */
// One grid holds everything, so the outside labels share a row with what
// they point at and every arrow is straight: the capsule is a background
// element spanning both rows of the middle column.
export const encapsulation_capsule = {
  track: TRACK,
  width: 900,
  css: `
    .en { display: grid; grid-template-columns: 170px 70px 330px 70px 200px; grid-template-rows: auto auto; row-gap: 46px; align-items: center; justify-content: center; }
    .en .capbg { grid-area: 1 / 2 / 3 / 5; align-self: stretch; margin: -54px 0 -24px; border: 2px solid color-mix(in srgb, var(--purple) 70%, white); border-radius: 26px; background: color-mix(in srgb, var(--purple) 5%, white); }
    .en .top { grid-area: 1 / 3; display: grid; justify-items: center; gap: 12px; position: relative; }
    .en .top h2 { margin: 0; font-size: 16px; color: var(--purple-t); }
    .en .priv { padding: 12px 26px; text-align: center; }
    .en .priv b { display: block; margin-bottom: 4px; font-size: 14px; color: var(--red-t); }
    .en .priv code { display: block; font-size: 14.5px; color: var(--ink); }
    .en .gate { grid-area: 2 / 3; padding: 10px 16px; text-align: center; position: relative; }
    .en .gate code { font-size: 13.5px; color: var(--ink); }
    .en .side { display: grid; gap: 4px; font-size: 13.5px; }
    .en .ok { grid-area: 2 / 1; }
    .en .bad { grid-area: 1 / 5; margin-top: 34px; text-align: right; }
    .en .bad code { font-size: 13.5px; }
    .en .stop { grid-area: 1 / 4; justify-self: start; margin: 34px 0 0 -15px; width: 28px; height: 28px; position: relative; }
    .en .stop circle, .en .stop line { fill: #fff; stroke: var(--red); stroke-width: 3; }
    .foot { margin-top: 44px; text-align: center; }`,
  html: `
    <h1>Encapsulation: private data guarded by a getter and a setter</h1>
    <div class="en" style="margin-top:62px">
      <div class="capbg backdrop"></div>
      <div class="top"><h2>the <code>Atm</code> class</h2><div class="box red priv" id="priv"><b>private data</b><code>__pin</code><code>__balance</code></div></div>
      <div class="box green gate" id="gate"><code>get_balance()</code> / <code>set_balance()</code></div>
      <svg class="stop" id="stop" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="11.5"/><line x1="6" y1="22" x2="22" y2="6"/></svg>
      <div class="side ok green t" id="ok"><b>allowed</b><span>through the getter<br>and the setter</span></div>
      <div class="side bad red t" id="bad"><b>blocked</b><code>obj.__balance = 'x'</code></div>
    </div>
    <p class="note foot">Outside code reaches the private data only through the methods; the setter can check a value before letting it in.</p>`,
  arrows: [
    { from: 'ok', to: 'gate', color: 'green' },
    { from: 'gate', to: 'priv', color: 'green' },
    { from: 'bad', to: 'stop', color: 'red' },
  ],
};
/* ------------------------------------------------------------ inheritance shapes */
const node = (id, label, c) => `<div class="box ${c} nd" id="${id}">${label}</div>`;
const tree = (title, rows, arrows) => ({ title, rows, arrows });
const TREES = [
  tree('Single', [[['s-a', 'A', 'purple']], [['s-b', 'B', 'blue']]], [['s-b', 's-a']]),
  tree('Multilevel', [[['m-a', 'A', 'purple']], [['m-b', 'B', 'green']], [['m-c', 'C', 'blue']]], [['m-b', 'm-a'], ['m-c', 'm-b']]),
  tree('Hierarchical', [[['h-a', 'A', 'purple']], [['h-b', 'B', 'blue'], ['h-c', 'C', 'blue']]], [['h-b', 'h-a'], ['h-c', 'h-a']]),
  tree('Multiple', [[['u-a', 'A', 'purple'], ['u-b', 'B', 'purple']], [['u-c', 'C', 'blue']]], [['u-c', 'u-a'], ['u-c', 'u-b']]),
  tree('Hybrid', [[['y-a', 'A', 'purple']], [['y-b', 'B', 'green'], ['y-c', 'C', 'green']], [['y-d', 'D', 'blue']]], [['y-b', 'y-a'], ['y-c', 'y-a'], ['y-d', 'y-b'], ['y-d', 'y-c']]),
];
export const inheritance_types = {
  track: TRACK,
  width: 980,
  css: `
    .it { display: grid; grid-template-columns: repeat(5, 1fr); }
    .it section { display: grid; justify-items: center; align-content: start; gap: 46px; padding: 0 8px; }
    .it section + section { border-left: 1px solid var(--rule); }
    #fig .it h2 { margin: 0 0 -24px; font-size: 15px; }
    .it .lvl { display: flex; gap: 34px; }
    .it .nd { min-width: 56px; padding: 9px 0; text-align: center; font-weight: 650; }
    .legend { display: flex; justify-content: center; gap: 26px; margin: 26px 0 0; font-size: 13.5px; color: var(--ink-2); }`,
  html: `
    <h1>The five forms of inheritance</h1>
    <div class="it">
      ${TREES.map((t) => `<section><h2>${t.title}</h2>${t.rows.map((r) => `<div class="lvl">${r.map(([id, l, c]) => node(id, l, c)).join('')}</div>`).join('')}</section>`).join('')}
    </div>
    <p class="legend"><span>Each arrow points from a child class up to its parent.</span><span><i class="swatch purple"></i>base class</span><span><i class="swatch green"></i>in between</span><span><i class="swatch blue"></i>child class</span></p>`,
  arrows: TREES.flatMap((t) => t.arrows.map(([from, to]) => ({ from, to, fromSide: 'top', toSide: 'bottom' }))),
};

/* ------------------------------------------------------------ two names, one object */
const refPanel = (k, code, value, changed) => `
  <section><pre class="code">${esc(code)}</pre>
    <div class="rv">
      <div class="names"><div class="box purple nm" id="p${k}">p</div><div class="box orange nm" id="q${k}">q</div></div>
      <span></span>
      <div class="box blue ob" id="o${k}"><b>a Person object</b><code${changed ? ' class="hl"' : ''}>name = '${value}'</code><small>id 0x91b2…</small></div>
    </div>
    <p class="cap">${changed ? 'changed through <code>q</code>, and <code>p</code> sees the same object' : 'two names, one object: <code>q = p</code> copies the address'}</p></section>`;
export const reference_variables = {
  track: TRACK,
  width: 900,
  css: `
    .rf { display: grid; grid-template-columns: 1fr 1fr; }
    .rf section { display: grid; justify-items: center; gap: 14px; padding: 0 18px; }
    .rf section + section { border-left: 1px solid var(--rule); }
    .rf .code { padding: 6px 14px; font-size: 14.5px; }
    .rf .rv { display: grid; grid-template-columns: 64px 90px 200px; align-items: center; }
    .rf .names { display: grid; gap: 54px; }
    .rf .nm { padding: 9px 0; text-align: center; font: 650 17px 'JetBrains Mono', monospace; }
    .rf .ob { display: grid; gap: 4px; padding: 14px 16px; text-align: center; background: #fff; border-width: 2px; }
    .rf .ob b { font-size: 14.5px; color: var(--blue-t); }
    .rf .ob code { font-size: 14px; color: var(--ink); }
    .rf .ob code.hl { padding: 1px 4px; border-radius: 4px; background: color-mix(in srgb, var(--red) 14%, white); color: var(--red-t); }
    .rf .ob small { font: 500 12.5px 'JetBrains Mono', monospace; color: var(--ink-3); }
    .rf .cap { margin: 0; text-align: center; font-size: 13.5px; color: var(--ink-2); }`,
  html: `
    <h1>A reference variable holds the object's address, not a copy</h1>
    <div class="rf">${refPanel(1, 'q = p', 'Aarav', false)}${refPanel(2, "q.name = 'Ankit'", 'Ankit', true)}</div>`,
  arrows: [1, 2].flatMap((k) => [
    { from: `p${k}`, to: `o${k}`, route: 'curve', color: 'purple' },
    { from: `q${k}`, to: `o${k}`, route: 'curve', color: 'orange' },
  ]),
};

/* ------------------------------------------------------------ self */
export const self_current_object = {
  track: TRACK,
  width: 820,
  css: `
    .sf { display: grid; grid-template-columns: 170px 90px 220px 90px 170px; grid-template-rows: auto auto; row-gap: 22px; align-items: center; justify-content: center; justify-items: center; }
    .sf .badge { grid-column: 3; padding: 7px 14px; border: 1px solid var(--line); border-radius: 8px; background: #f7f7f4; font: 600 15px 'JetBrains Mono', monospace; }
    .sf .nm { display: grid; gap: 6px; justify-items: center; text-align: center; }
    .sf .nm .box { min-width: 100px; padding: 9px 0; font: 650 17px 'JetBrains Mono', monospace; }
    .sf .nm span { font-size: 13px; color: var(--ink-3); }
    .sf .ob { justify-self: stretch; display: grid; gap: 4px; padding: 14px 16px; text-align: center; background: #fff; border-width: 2px; }
    .sf .ob b { font-size: 15px; color: var(--blue-t); }
    .sf .ob code { font-size: 14px; color: var(--ink); }
    .sf .ob small { font: 500 12.5px 'JetBrains Mono', monospace; color: var(--ink-3); }
    .foot { margin-top: 16px; text-align: center; }`,
  html: `
    <h1><code>self</code> is the current object: two names for one thing in memory</h1>
    <div class="sf">
      <p class="badge" style="grid-row:1">id(obj) == id(self)</p>
      <div class="nm" style="grid-area:2/1"><div class="box purple" id="nobj">obj</div><span>the name outside the class</span></div>
      <div class="box blue ob" id="atm" style="grid-area:2/3"><b>an Atm object</b><code>pin</code><code>balance</code><small>id 0x7f3a…</small></div>
      <div class="nm" style="grid-area:2/5"><div class="box green" id="nself">self</div><span>the name inside a method</span></div>
    </div>
    <p class="note foot">Calling <code>obj.menu()</code> runs <code>menu(self)</code> with <code>self</code> bound to the same object as <code>obj</code>.</p>`,
  arrows: [
    { from: 'nobj', to: 'atm', color: 'purple' },
    { from: 'nself', to: 'atm', color: 'green' },
  ],
};

/* ------------------------------------------------------------ class diagram */
export const class_diagram = {
  track: TRACK,
  width: 940,
  css: `
    .cd { display: grid; grid-template-columns: 1fr 1.1fr; }
    .cd section { display: grid; justify-items: center; align-content: start; gap: 14px; padding: 0 22px; }
    .cd section + section { border-left: 1px solid var(--rule); }
    #fig .cd h2 { margin: 0 0 4px; }
    .cd .anat { display: grid; grid-template-columns: 210px auto; align-items: stretch; }
    .cd .anat .c { padding: 9px 14px; border: 2px solid color-mix(in srgb, var(--blue) 70%, white); border-top-width: 0; background: #fff; }
    .cd .anat .nmx { border-top-width: 2px; border-radius: 8px 8px 0 0; background: color-mix(in srgb, var(--blue) 14%, white); text-align: center; font-weight: 700; font-size: 15.5px; }
    .cd .anat .at, .cd .anat .me { font: 500 14px/1.7 'JetBrains Mono', monospace; white-space: pre; color: var(--ink); }
    .cd .anat .at { border-bottom-width: 1.5px; }
    .cd .anat .me { border-radius: 0 0 8px 8px; }
    .cd .anat .lab { display: flex; align-items: center; gap: 8px; padding-left: 10px; font-size: 13.5px; color: var(--ink-2); }
    .cd .anat .lab::before { content: ''; width: 16px; height: 1.5px; background: var(--line); }
    .cd .key { margin: 6px 0 0; padding: 8px 12px; border: 1px solid var(--rule); border-radius: 8px; font: 500 13px/1.6 'JetBrains Mono', monospace; white-space: pre; color: var(--ink-2); }
    .cd .rel { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; }
    .cd .pair { display: grid; justify-items: center; gap: 70px; }
    .cd .pair h3 { margin: 0 0 -54px; font-size: 14.5px; font-weight: 650; }
    .cd .pair .box { min-width: 120px; padding: 9px 12px; text-align: center; font-weight: 650; }
    .cd .pair p { margin: -50px 0 0; text-align: center; font-size: 13px; color: var(--ink-2); max-width: 160px; }`,
  html: `
    <h1>Class diagram: the box notation and its relationship markers</h1>
    <div class="cd">
      <section><h2>Anatomy of a class box</h2>
        <div class="anat">
          <div class="c nmx">Atm</div><span class="lab">class name</span>
          <div class="c at">- pin
- balance</div><span class="lab">attributes (the data)</span>
          <div class="c me">+ menu()
+ withdraw()</div><span class="lab">methods (the behavior)</span>
        </div>
        <p class="key">-  private (hidden outside)
+  public (usable outside)</p></section>
      <section><h2>Relationships between classes</h2>
        <div class="rel">
          <div class="pair"><h3>Aggregation</h3><div class="box purple" id="cust">Customer</div><div class="box blue" id="addr">Address</div><p><b>has-a</b>: the diamond sits on the owner</p></div>
          <div class="pair"><h3>Inheritance</h3><div class="box green" id="phone">Phone</div><div class="box orange" id="smart">SmartPhone</div><p><b>is-a</b>: the arrowhead points to the parent</p></div>
        </div></section>
    </div>`,
  arrows: [
    { from: 'addr', to: 'cust', headStyle: 'diamond', color: 'ink' },
    { from: 'smart', to: 'phone', headStyle: 'hollow', color: 'ink' },
  ],
};
