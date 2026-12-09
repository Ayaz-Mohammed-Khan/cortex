/** Schematics for the Python Foundations track. */
import { arrow, cells, diamond, esc } from './shared.mjs';

const TRACK = 'Python Foundations';

/* ------------------------------------------------------------ compiler vs interpreter */
const line = (code, c) => `<div class="box ${c} ln"><code>${esc(code)}</code></div>`;

export const compiler_vs_interpreter = {
  track: TRACK,
  width: 1000,
  css: `
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 0; }
    .two > section { padding: 0 26px; }
    .two > section + section { border-left: 1px solid var(--rule); }
    .ln { padding: 7px 12px; text-align: center; }
    .ln code { font-size: 14px; color: var(--ink); }
    .ln.quiet code { color: var(--ink-3); }
    .prog { display: grid; gap: 7px; padding: 12px; border: 1.5px dashed var(--line); border-radius: 12px; }
    .cmp { display: grid; grid-template-columns: 1fr 46px 1fr; align-items: center; }
    .out { display: grid; }
    .res { display: grid; place-items: center; min-height: 52px; text-align: center; font-weight: 550; }
    .runs { display: grid; grid-template-columns: 1fr 46px 1fr; row-gap: 10px; align-items: center; }
    .runs .res { min-height: 0; padding: 7px 12px; }
    .runs .never { text-align: center; }
    .moral { margin: 20px 0 0; padding-top: 14px; border-top: 1px solid var(--rule); font-size: 14px; color: var(--ink-2); }
    .moral b { color: var(--red-t); font-weight: 650; }
    .cap { margin: 8px 0 0; text-align: center; }`,
  html: `
    <div class="two">
      <section>
        <h2>Compiled: translate everything first</h2>
        <div class="cmp">
          <div>
            <div class="prog">${line("print('a')", 'blue')}${line("print('b')", 'blue')}${line('print(oops)', 'red')}${line("print('d')", 'blue')}</div>
            <p class="note cap">the whole program is checked as one unit</p>
          </div>
          ${arrow('right')}
          <div class="out">
            <div class="box red res">Translation fails</div>
            ${arrow('down', 'red')}
            <div class="box grey res">Nothing runs, no output</div>
          </div>
        </div>
        <p class="moral"><b>The error shows up before anything runs</b>, so nothing half-happens.</p>
      </section>
      <section>
        <h2>Interpreted: translate and run one line at a time</h2>
        <div class="runs">
          ${line("print('a')", 'blue')}${arrow('right')}<div class="box green res"><span>prints <code>a</code></span></div>
          ${line("print('b')", 'blue')}${arrow('right')}<div class="box green res"><span>prints <code>b</code></span></div>
          ${line('print(oops)', 'red')}${arrow('right', 'red')}<div class="box red res"><span>Error: stops here</span></div>
          <div class="box quiet ln"><code>print('d')</code></div><span></span><p class="note never">never reached</p>
        </div>
        <p class="moral"><b>Lines 1 and 2 already printed</b> before the error, so the run is left half-done.</p>
      </section>
    </div>`,
};

/* ------------------------------------------------------------ break vs continue */
const traceRows = (mode) =>
  [1, 2, 3, 4, 5, 6]
    .map((v) => {
      if (v === 4) {
        const what = mode === 'break' ? '<code>break</code>: leave the loop' : '<code>continue</code>: skip to <code>i = 5</code>';
        return `<div class="box red ln"><code>i = 4</code></div>${arrow('right', 'red')}<span class="out red t">${what}</span>`;
      }
      if (mode === 'break' && v > 4) return `<div class="box quiet ln"><code>i = ${v}</code></div><span></span><span class="out off">not reached</span>`;
      return `<div class="box green ln"><code>i = ${v}</code></div>${arrow('right', 'green')}<span class="out green t">prints ${v}</span>`;
    })
    .join('');
const loopCode = (word) => `<pre class="code"><span class="k">for</span> i <span class="k">in</span> range(1, 7):
    <span class="k">if</span> i == 4:
        <span class="hl">${word}</span>
    print(i)</pre>`;
export const break_vs_continue = {
  track: TRACK,
  width: 900,
  css: `
    .bk { display: grid; grid-template-columns: 1fr 1fr; }
    .bk section { display: grid; justify-items: center; align-content: start; gap: 14px; padding: 0 22px; }
    .bk section + section { border-left: 1px solid var(--rule); }
    #fig .bk h2 { margin: 0; }
    .bk .tr { display: grid; grid-template-columns: 92px 44px 210px; row-gap: 8px; align-items: center; }
    .bk .ln { padding: 6px 10px; text-align: center; }
    .bk .ln code { font-size: 13.5px; color: var(--ink); }
    .bk .quiet code { color: var(--ink-3); }
    .bk .out { padding-left: 8px; font-size: 14px; font-weight: 550; }
    .bk .out.off { color: var(--ink-3); font-weight: 400; }
    .bk .res { margin: 2px 0 0; font-size: 14px; color: var(--ink-2); }
    .bk .res code { font-size: 13.5px; color: var(--ink); }`,
  html: `
    <h1><code>break</code> stops the loop; <code>continue</code> skips only the current pass</h1>
    <div class="bk">
      <section><h2>break when <code>i == 4</code></h2>${loopCode('break')}<div class="tr">${traceRows('break')}</div>
        <p class="res">Output: <code>1 2 3</code></p></section>
      <section><h2>continue when <code>i == 4</code></h2>${loopCode('continue')}<div class="tr">${traceRows('continue')}</div>
        <p class="res">Output: <code>1 2 3 5 6</code></p></section>
    </div>`,
};

/* ------------------------------------------------------------ if / elif / else */
export const control_flow_branching = {
  track: TRACK,
  width: 820,
  css: `
    .cf { display: grid; grid-template-columns: 240px 96px 250px; grid-template-rows: auto auto auto auto auto; row-gap: 46px; justify-content: center; align-items: center; justify-items: center; }
    .cf .term { padding: 9px 18px; font-weight: 550; }
    .cf .act { justify-self: stretch; padding: 12px 14px; text-align: center; }
    .cf .act code { font-size: 13.5px; color: var(--ink); }
    .cf .dia { width: 230px; height: 104px; }
    .cf .dia code { font-size: 13.5px; }
    .foot { margin-top: 22px; text-align: center; }`,
  html: `
    <h1><code>if</code> / <code>elif</code> / <code>else</code>: exactly one branch runs</h1>
    <div class="cf">
      <div class="box grey term" id="st" style="grid-area:1/1">start</div>
      <div style="grid-area:2/1">${diamond('d1', '<code>if</code> email and<br>password match?')}</div>
      <div class="box green act" id="a1" style="grid-area:2/3"><code>print('Welcome')</code></div>
      <div style="grid-area:3/1">${diamond('d2', '<code>elif</code> email<br>matches?')}</div>
      <div class="box orange act" id="a2" style="grid-area:3/3"><code>print('Wrong password,<br>try again')</code></div>
      <div class="box red act" id="a3" style="grid-area:4/1"><code>else:</code><br><code>print('Incorrect email')</code></div>
      <div class="box grey term" id="ct" style="grid-area:5/1">the program continues</div>
    </div>
    <p class="note foot">Python tests the conditions top to bottom, runs the first branch whose condition is true, and skips the rest.</p>`,
  arrows: [
    { from: 'st', to: 'd1' },
    { from: 'd1', to: 'a1', label: 'True', color: 'green' },
    { from: 'd1', to: 'd2', label: 'False', color: 'red' },
    { from: 'd2', to: 'a2', label: 'True', color: 'green' },
    { from: 'd2', to: 'a3', label: 'False', color: 'red' },
    { from: 'a3', to: 'ct' },
    { from: 'a1', to: 'ct', fromSide: 'right', toSide: 'right', toAt: 0.5, out: 30 },
    { from: 'a2', to: 'ct', fromSide: 'right', toSide: 'right', toAt: 0.5, out: 30 },
  ],
};

/* ------------------------------------------------------------ while and for */
const loopPanel = (p, title, code, test, yes, no, body) => `
  <section><h2>${title}</h2><pre class="code">${code}</pre>
    <div class="lp">
      <div class="box grey term" id="${p}x" style="grid-area:1/1">leave the loop</div>
      <div style="grid-area:1/3">${diamond(`${p}d`, test)}</div>
      <div class="box green body" id="${p}b" style="grid-area:2/3">${body}</div>
    </div></section>`;
export const loop_execution = {
  track: TRACK,
  width: 1000,
  css: `
    .le { display: grid; grid-template-columns: 1fr 1fr; }
    .le section { display: grid; justify-items: center; align-content: start; gap: 16px; padding: 0 18px 0 8px; }
    .le section + section { border-left: 1px solid var(--rule); }
    #fig .le h2 { margin: 0; }
    .le .lp { display: grid; grid-template-columns: 104px 56px 210px; row-gap: 44px; align-items: center; justify-items: center; margin-right: 88px; }
    .le .term { padding: 9px 12px; text-align: center; font-size: 14px; }
    .le .dia { width: 200px; height: 96px; }
    .le .body { justify-self: stretch; padding: 12px 14px; text-align: center; font-size: 14.5px; }
    .foot { margin-top: 20px; text-align: center; }`,
  html: `
    <h1>Both loops check first, run the body, then go back and check again</h1>
    <div class="le">
      ${loopPanel('w', 'while loop', '<span class="k">while</span> count &lt; 3:\n    count += 1', 'condition<br>true?', 'True', 'False', 'run the body<br>(and update the counter)')}
      ${loopPanel('f', 'for loop', '<span class="k">for</span> item <span class="k">in</span> items:\n    print(item)', 'items<br>left?', 'Yes', 'No', 'take the next item,<br>run the body')}
    </div>
    <p class="note foot">A <code>while</code> loop stops when its condition turns false; a <code>for</code> loop stops when it runs out of items.</p>`,
  arrows: ['w', 'f'].flatMap((p) => [
    { from: `${p}d`, to: `${p}b`, label: p === 'w' ? 'True' : 'Yes', color: 'green' },
    { from: `${p}b`, to: `${p}d`, fromSide: 'right', toSide: 'right', label: 'repeat', out: 30 },
    { from: `${p}d`, to: `${p}x`, label: p === 'w' ? 'False' : 'No', color: 'red' },
  ]),
};

/* ------------------------------------------------------------ map, filter, reduce */
const NUMS = [1, 2, 3, 4, 5];
const mfRow = (p, vals, cls, hidden = []) =>
  `<div class="cells">${vals.map((v, i) => `<span class="cell ${hidden.includes(i) ? 'ghost' : cls(i)}" id="${p}${i}">${hidden.includes(i) ? '' : v}</span>`).join('')}</div>`;
export const map_filter_reduce = {
  track: TRACK,
  width: 860,
  css: `
    .mf { display: grid; gap: 26px; justify-content: center; }
    .mf section { display: grid; grid-template-columns: 330px auto; column-gap: 26px; row-gap: 44px; align-items: center; }
    .mf section + section { padding-top: 24px; border-top: 1px solid var(--rule); }
    .mf .head { grid-row: 1 / span 2; margin: 0; display: grid; gap: 4px; }
    .mf .head code { font-size: 13.5px; color: var(--ink); }
    .mf .head span { font-size: 14px; color: var(--ink-2); }
    .mf .cell { min-width: 56px; }
    .mf .cell.ghost { visibility: hidden; }
    .mf .one { display: flex; justify-content: center; }
    .mf .one .cell { min-width: 230px; }`,
  html: `
    <h1><code>map</code> transforms, <code>filter</code> selects, <code>reduce</code> combines</h1>
    <div class="mf">
      <section><p class="head"><code>map(lambda x: x**2, nums)</code><span>transforms every item</span></p>
        ${mfRow('ma', NUMS, () => 'blue')}${mfRow('mb', NUMS.map((v) => v * v), () => 'green')}</section>
      <section><p class="head"><code>filter(lambda x: x &gt; 2, nums)</code><span>keeps only the items that pass the test</span></p>
        ${mfRow('fa', NUMS, (i) => (i < 2 ? 'quiet' : 'blue'))}${mfRow('fb', NUMS, () => 'green', [0, 1])}</section>
      <section><p class="head"><code>reduce(lambda x, y: x + y, nums)</code><span>combines all the items into one, two at a time, left to right: ((((1 + 2) + 3) + 4) + 5)</span></p>
        ${mfRow('ra', NUMS, () => 'blue')}<div class="one"><span class="cell green strong" id="rr">15</span></div></section>
    </div>`,
  arrows: [
    ...NUMS.map((_, i) => ({ from: `ma${i}`, to: `mb${i}`, fromSide: 'bottom', toSide: 'top' })),
    ...[2, 3, 4].map((i) => ({ from: `fa${i}`, to: `fb${i}`, fromSide: 'bottom', toSide: 'top', color: 'green' })),
    ...NUMS.map((_, i) => ({ from: `ra${i}`, to: 'rr', fromSide: 'bottom', toSide: 'top', route: 'curve' })),
  ],
};

/* ------------------------------------------------------------ print sep and end */
const KIND = { val: 'blue', sep: 'orange', end: 'purple' };
const stream = (chars) =>
  `<div class="stream">${chars.map(([t, k]) => `<div class="col"><span class="cell ${KIND[k]}">${t === ' ' ? '<span class="sp">space</span>' : esc(t)}</span><span class="kind ${KIND[k]} t">${k === 'val' ? '' : k}</span></div>`).join('')}</div>`;
export const print_sep_end = {
  track: TRACK,
  width: 820,
  css: `
    .pse { display: grid; gap: 26px; justify-content: center; }
    .pse section { display: grid; gap: 10px; }
    .pse .call { margin: 0; font-size: 14px; color: var(--ink-2); }
    .pse .call code { font-size: 14px; color: var(--ink); }
    .pse .stream { display: flex; gap: 6px; }
    .pse .col { display: grid; gap: 4px; justify-items: center; }
    .pse .cell { min-width: 50px; }
    .pse .kind { min-height: 16px; font: 600 12px 'JetBrains Mono', monospace; }
    .legend { display: flex; justify-content: center; gap: 26px; margin: 22px 0 0; font-size: 13.5px; color: var(--ink-2); }`,
  html: `
    <h1><code>print()</code> writes one stream of characters; <code>sep</code> and <code>end</code> are part of it</h1>
    <div class="pse">
      <section><p class="call"><code>print('hi', 1, 4)</code> uses the defaults <code>sep=' '</code> and <code>end='\\n'</code></p>
        ${stream([['h', 'val'], ['i', 'val'], [' ', 'sep'], ['1', 'val'], [' ', 'sep'], ['4', 'val'], ['\\n', 'end']])}</section>
      <section><p class="call"><code>print('hi', 1, 4, sep='/', end='-')</code></p>
        ${stream([['h', 'val'], ['i', 'val'], ['/', 'sep'], ['1', 'val'], ['/', 'sep'], ['4', 'val'], ['-', 'end']])}</section>
    </div>
    <p class="legend"><span><i class="swatch blue"></i>your values</span><span><i class="swatch orange"></i><code>sep</code> goes between values</span><span><i class="swatch purple"></i><code>end</code> goes after the last value</span></p>`,
};

/* ------------------------------------------------------------ string indexing */
const WORD = 'hello world';
export const string_indexing = {
  track: TRACK,
  width: 860,
  css: `
    .si { display: grid; justify-items: center; gap: 8px; }
    .si .cap { margin: 0; font-size: 14px; font-weight: 650; }
    .si .row { display: flex; gap: 6px; }
    .si .col { display: grid; gap: 6px; justify-items: center; }
    .si .cell { min-width: 54px; height: 50px; font-size: 17px; }
    .si .pos { font: 600 13px 'JetBrains Mono', monospace; color: var(--blue-t); }
    .si .neg { font: 600 13px 'JetBrains Mono', monospace; color: var(--red-t); }
    .foot { margin-top: 16px; text-align: center; }`,
  html: `
    <h1>Every character has a positive and a negative index</h1>
    <div class="si">
      <p class="cap blue t">positive index: left to right, from 0</p>
      <div class="row">${[...WORD].map((ch, i) => `<div class="col"><span class="pos">${i}</span><span class="cell ${i === 4 ? 'purple strong' : 'grey'}">${ch === ' ' ? '<span class="sp">space</span>' : ch}</span><span class="neg">${i - WORD.length}</span></div>`).join('')}</div>
      <p class="cap red t">negative index: right to left, from −1</p>
    </div>
    <p class="note foot"><code>s = 'hello world'</code>: <code>s[4]</code> and <code>s[-7]</code> are the same character, <code>'o'</code>. The space has an index too.</p>`,
};
/* ------------------------------------------------------------ string slicing */
// Two panels on one 11-column grid (one column per character, a 12th for the
// result): s[0:5] with its start and stop marks under the cells, then s[::-1]
// as the original row, a right-to-left arrow, and the reversed row.
const chr = (ch) => (ch === ' ' ? '<span class="sp">space</span>' : esc(ch));
const REV = [...WORD].reverse();
export const string_slicing = {
  track: TRACK,
  width: 860,
  css: `
    .ss { display: grid; justify-content: center; gap: 30px; }
    .ss .cap { margin: 0 0 10px; font-size: 14.5px; font-weight: 600; color: var(--ink-2); }
    .ss .cap code { color: var(--ink); font-weight: 650; }
    .ss .g { display: grid; grid-template-columns: repeat(11, 50px) auto; column-gap: 6px; row-gap: 5px; align-items: center; }
    .ss .cell { min-width: 0; height: 48px; padding: 0; font-size: 17px; }
    .ss .res { padding-left: 16px; font: 650 16px 'JetBrains Mono', monospace; white-space: nowrap; }
    .ss .mk { grid-row: 3; display: grid; justify-items: center; justify-self: center; font-size: 13.5px; font-weight: 600; line-height: 1.3; text-align: center; white-space: nowrap; }
    .ss .walk { grid-column: 1 / 12; }
    .ss .walk .arr { color: var(--purple); }
    .foot { margin-top: 20px; text-align: center; }`,
  html: `
    <h1>A slice includes its start and stops just before its stop</h1>
    <div class="ss">
      <section>
        <p class="cap"><code>s[0:5]</code> takes indices 0 to 4</p>
        <div class="g">
          ${[...WORD].map((_, i) => `<span class="idx" style="grid-row: 1">${i}</span>`).join('')}
          ${[...WORD].map((ch, i) => `<span class="cell ${i < 5 ? 'green strong' : 'quiet'}" style="grid-row: 2">${chr(ch)}</span>`).join('')}
          <code class="res green t" style="grid-row: 2">= 'hello'</code>
          <div class="mk green t" style="grid-column: 1">${arrow('up', 'green')}<span>start 0<br>included</span></div>
          <div class="mk red t" style="grid-column: 6">${arrow('up', 'red')}<span>stop 5<br>excluded</span></div>
        </div>
      </section>
      <section>
        <p class="cap"><code>s[::-1]</code>: a step of &minus;1 walks the whole string backward</p>
        <div class="g">
          ${[...WORD].map((ch) => `<span class="cell purple">${chr(ch)}</span>`).join('')}
          <span></span>
          <div class="walk">${arrow('left')}</div>
          <span></span>
          ${REV.map((ch) => `<span class="cell purple strong">${chr(ch)}</span>`).join('')}
          <code class="res purple t">= 'dlrow olleh'</code>
        </div>
      </section>
    </div>
    <p class="note foot">Leave a number out and Python fills it in: <code>s[:5]</code> starts at 0, <code>s[6:]</code> runs to the end.</p>`,
};
/* ------------------------------------------------------------ function anatomy */
export const function_anatomy = {
  track: TRACK,
  width: 860,
  css: `
    .fa { display: grid; grid-template-columns: auto auto; gap: 40px; align-items: center; justify-content: center; }
    .fa .code { padding: 16px 20px; font-size: 15px; line-height: 1.75; }
    .fa .p { padding: 1px 3px; border-radius: 4px; background: color-mix(in srgb, var(--c) 18%, white); }
    .fa .body { display: block; margin-left: -10px; padding-left: 7px; border-left: 3px solid var(--grey); }
    .fa .key { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
    .fa .key li { display: flex; align-items: center; gap: 10px; font-size: 14.5px; font-weight: 600; }
    .fa .key .sw { width: 22px; height: 16px; border-radius: 4px; background: color-mix(in srgb, var(--c) 18%, white); }
    .fa .key .bar { width: 22px; height: 18px; border-left: 3px solid var(--grey); }
    .flow { display: grid; grid-template-columns: 170px 70px 190px 70px 170px; align-items: center; justify-content: center; margin-top: 30px; }
    .flow .box { padding: 11px 12px; text-align: center; font-size: 14.5px; }
    .flow .box code { font-size: 14px; color: var(--ink); }
    .foot { margin-top: 14px; text-align: center; }`,
  html: `
    <h1>Anatomy of a function</h1>
    <div class="fa">
      <pre class="code"><span class="p blue">def</span> <span class="p orange">is_even</span>(<span class="p green">num</span>):
<span class="body">    <span class="p purple">"""returns odd or even"""</span>
    <span class="k">if</span> num % 2 == 0:
        <span class="p red">return</span> 'even'
    <span class="k">else</span>:
        <span class="p red">return</span> 'odd'</span></pre>
      <ul class="key">
        <li class="blue t"><i class="sw"></i>def keyword</li>
        <li class="orange t"><i class="sw"></i>function name</li>
        <li class="green t"><i class="sw"></i>parameter (the input)</li>
        <li class="purple t"><i class="sw"></i>docstring (its manual)</li>
        <li class="grey t"><i class="bar"></i>body (the logic)</li>
        <li class="red t"><i class="sw"></i>return (the output)</li>
      </ul>
    </div>
    <div class="flow">
      <div class="box green"><code>is_even(7)</code></div>${arrow('right')}
      <div class="box orange">the body runs<br>with <code>num = 7</code></div>${arrow('right')}
      <div class="box blue">returns <code>'odd'</code></div>
    </div>
    <p class="note foot">Defining a function does not run it; calling it with an argument runs the body.</p>`,
};

/* ------------------------------------------------------------ scope */
export const function_scope = {
  track: TRACK,
  width: 820,
  css: `
    .gs { position: relative; padding: 16px 22px 22px; border: 1.5px solid color-mix(in srgb, var(--blue) 60%, white); border-radius: 14px; background: color-mix(in srgb, var(--blue) 6%, white); }
    .ls { margin-top: 64px; padding: 14px 20px 20px; border: 1.5px solid color-mix(in srgb, var(--green) 60%, white); border-radius: 12px; background: color-mix(in srgb, var(--green) 7%, white); }
    .sc-h { display: flex; justify-content: space-between; align-items: baseline; margin: 0 0 12px; }
    .sc-h b { font-size: 15px; }
    .row { display: flex; align-items: center; gap: 14px; }
    .row .box { min-width: 150px; padding: 10px 14px; text-align: center; }
    .row .box code { font-size: 15px; color: var(--ink); }
    .row .lab { font-size: 13.5px; color: var(--ink-2); }
    .ls .why { margin: 0 0 0 auto; max-width: 280px; font-size: 13.5px; color: var(--red-t); }
    .foot { margin-top: 14px; text-align: center; }`,
  html: `
    <h1>Local scope sits inside global scope</h1>
    <div class="gs">
      <p class="sc-h"><b class="blue t">global scope (the main program)</b></p>
      <div class="row"><div class="box blue" id="xv"><code>x = 5</code></div><span class="lab">a global variable</span></div>
      <div class="ls">
        <p class="sc-h"><span></span><b class="green t">local scope (inside <code>f</code>)</b></p>
        <div class="row"><div class="box green" id="yv"><code>y = 10</code></div><span class="lab">a local variable</span>
          <p class="why"><code>y</code> disappears when <code>f</code> finishes; the main program cannot see it.</p></div>
      </div>
    </div>
    <p class="note foot">A function can read a global variable, but assigning to it inside the function makes a new local one.</p>`,
  arrows: [{ from: 'yv', to: 'xv', label: 'reads the global', color: 'green', labelAt: 0.74 }],
};

/* ------------------------------------------------------------ list vs array */
const LST = [['500', '1', 'blue'], ['820', "'hi'", 'orange'], ['610', '3.5', 'green'], ['930', '[..]', 'purple']];
export const list_vs_array_memory = {
  track: TRACK,
  width: 940,
  css: `
    .lv { display: grid; grid-template-columns: 1fr 1.25fr; }
    .lv section { display: grid; justify-items: center; align-content: start; gap: 10px; padding: 0 22px; }
    .lv section + section { border-left: 1px solid var(--rule); }
    #fig .lv h2 { margin: 0 0 6px; }
    .lv .block { display: flex; gap: 0; }
    .lv .block .col { display: grid; gap: 6px; justify-items: center; }
    .lv .block .cell { min-width: 64px; height: 56px; border-radius: 0; margin-left: -1.5px; }
    .lv .block .col:first-child .cell { border-radius: 7px 0 0 7px; margin-left: 0; }
    .lv .block .col:last-child .cell { border-radius: 0 7px 7px 0; }
    .lv .addr { font: 500 12px 'JetBrains Mono', monospace; color: var(--ink-3); }
    .lv .cap { margin: 0; font-size: 13.5px; color: var(--ink-3); }
    .lv .good { margin-top: 14px; font-size: 14px; color: var(--green-t); text-align: center; }
    .lv .bad { margin-top: 10px; font-size: 14px; color: var(--red-t); text-align: center; }
    .lv .slots { display: flex; gap: 8px; }
    .lv .slots .cell { min-width: 70px; }
    .lv .mem { position: relative; width: 440px; height: 190px; margin-top: 44px; border: 1.5px dashed var(--line); border-radius: 12px; }
    .lv .mem .lab { position: absolute; bottom: -10px; right: 14px; padding: 0 6px; background: #fff; font-size: 12.5px; color: var(--ink-3); }
    .lv .obj { position: absolute; display: grid; gap: 4px; justify-items: center; }
    .lv .obj .cell { min-width: 74px; }`,
  html: `
    <h1>How an array and a Python list store their items</h1>
    <div class="lv">
      <section><h2>Array: the values packed in one block</h2>
        <p class="cap">one continuous block of memory</p>
        <div class="block">${['1', '2', '3', '4'].map((v, i) => `<div class="col"><span class="cell green">${v}</span><span class="addr">${100 + i}</span></div>`).join('')}</div>
        <p class="good">One type only, and no addresses to follow, so it is compact and fast.</p></section>
      <section><h2>List: slots hold the addresses of values stored elsewhere</h2>
        <p class="cap">the list itself stores addresses</p>
        <div class="slots">${LST.map(([a], i) => `<span class="cell grey" id="ls${i}">${a}</span>`).join('')}</div>
        <div class="mem"><span class="lab">memory</span>
          ${LST.map(([a, v, c], i) => `<div class="obj" style="left:${[14, 126, 236, 344][i]}px;top:${[28, 104, 40, 112][i]}px"><span class="cell ${c}" id="lo${i}">${v}</span><span class="addr">at ${a}</span></div>`).join('')}
        </div>
        <p class="bad">Any type is allowed and values can live anywhere, so it is flexible but slower and heavier.</p></section>
    </div>`,
  arrows: LST.map((_, i) => ({ from: `ls${i}`, to: `lo${i}`, fromSide: 'bottom', toSide: 'top', route: 'curve' })),
};

/* ------------------------------------------------------------ the type map */
const typeCell = (name, ex, c) => `<div class="box ${c} ty"><code class="n">${name}</code><code class="e">${esc(ex)}</code></div>`;
export const python_type_map = {
  track: TRACK,
  width: 900,
  css: `
    .tm { display: grid; justify-items: center; }
    .tm .root { padding: 10px 26px; font-size: 15.5px; font-weight: 650; }
    .tm .groups { display: grid; grid-template-columns: 1.25fr 1fr; gap: 40px; margin-top: 48px; }
    .tm .grp { display: grid; justify-items: center; align-content: start; gap: 12px; }
    .tm .head { padding: 10px 18px; text-align: center; font-size: 14.5px; font-weight: 600; }
    .tm .head span { display: block; font-size: 13px; font-weight: 400; color: var(--ink-2); }
    .tm .items { display: grid; grid-template-columns: repeat(2, 150px); gap: 10px; }
    .tm .ty { display: grid; gap: 2px; padding: 8px 10px; text-align: center; }
    .tm .ty .n { font-size: 14.5px; font-weight: 600; color: var(--ink); }
    .tm .ty .e { font-size: 13px; color: var(--ink-2); }
    .tm .note { text-align: center; max-width: 320px; }
    .tm .none { margin-top: 26px; display: grid; justify-items: center; gap: 6px; }`,
  html: `
    <h1>The type system grouped by what you can do to a value</h1>
    <div class="tm">
      <div class="box grey root" id="root">Python data types</div>
      <div class="groups">
        <div class="grp"><div class="box orange head" id="imm">Immutable<span>cannot be changed after it is created</span></div>
          <div class="items">${typeCell('int', '8, -50', 'orange')}${typeCell('float', '8.55', 'orange')}${typeCell('bool', 'True', 'orange')}${typeCell('str', "'hi'", 'orange')}${typeCell('complex', '5+6j', 'orange')}${typeCell('tuple', '(1, 2)', 'orange')}</div>
          <p class="note">str and tuple are ordered sequences.</p></div>
        <div class="grp"><div class="box green head" id="mut">Mutable<span>can be changed in place</span></div>
          <div class="items">${typeCell('list', '[1, 2]', 'green')}${typeCell('set', '{1, 2}', 'green')}${typeCell('dict', "{'a': 1}", 'green')}</div>
          <p class="note">A list is ordered; a set and a dict are looked up, not indexed by position.</p></div>
      </div>
      <div class="none"><div class="box purple ty"><code class="n">NoneType</code><code class="e">None</code></div><p class="note">a value meaning "nothing yet"</p></div>
    </div>`,
  arrows: [
    { from: 'root', to: 'imm', fromSide: 'bottom', toSide: 'top' },
    { from: 'root', to: 'mut', fromSide: 'bottom', toSide: 'top' },
  ],
};

/* ------------------------------------------------------------ set operations */
const C1 = 'M38 70a52 52 0 1 0 104 0a52 52 0 1 0-104 0Z';
const C2 = 'M88 70a52 52 0 1 0 104 0a52 52 0 1 0-104 0Z';
const venn = (k, mode) => {
  const fill = 'color-mix(in srgb, var(--purple) 22%, white)';
  const shade = {
    union: `<path d="${C1} ${C2}" style="fill:${fill}"/>`,
    inter: `<clipPath id="c${k}"><path d="${C1}"/></clipPath><path d="${C2}" clip-path="url(#c${k})" style="fill:${fill}"/>`,
    diff: `<clipPath id="c${k}"><path d="${C1}"/></clipPath><path d="${C1} ${C2}" fill-rule="evenodd" clip-path="url(#c${k})" style="fill:${fill}"/>`,
    sym: `<path d="${C1} ${C2}" fill-rule="evenodd" style="fill:${fill}"/>`,
  }[mode];
  return `<svg class="venn" viewBox="0 0 230 140" aria-hidden="true">${shade}
    <path d="${C1}" fill="none" style="stroke:var(--blue)" stroke-width="2"/><path d="${C2}" fill="none" style="stroke:var(--orange)" stroke-width="2"/>
    <text x="64" y="76">1 2</text><text x="115" y="76">3 4</text><text x="166" y="76">5 6</text></svg>`;
};
const setPanel = (k, title, code, result, mode) => `
  <section><h2>${title}</h2><p class="meta"><code>${code}</code></p>
    <div class="vlab"><b class="blue t">s1</b><b class="orange t">s2</b></div>${venn(k, mode)}
    <p class="res"><code>${result}</code></p></section>`;
export const set_operations = {
  track: TRACK,
  width: 940,
  css: `
    .so { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
    .so section { display: grid; justify-items: center; gap: 4px; padding: 12px 6px; border: 1px solid var(--rule); border-radius: 12px; }
    #fig .so h2 { margin: 0; }
    .so .meta { margin: 0; font-size: 13.5px; color: var(--ink-2); }
    .so .vlab { display: flex; justify-content: space-between; width: 184px; padding: 0 26px; font-size: 14px; }
    .so .venn { width: 184px; height: 112px; }
    .so .venn text { font: 600 16px 'JetBrains Mono', monospace; fill: var(--ink); text-anchor: middle; }
    .so .res { margin: 0; font-size: 14px; }
    .so .res code { color: var(--purple-t); font-weight: 600; }
    .foot { margin-top: 16px; text-align: center; }`,
  html: `
    <h1>Set operations: the shaded region is the result</h1>
    <div class="so">
      ${setPanel(1, 'Union', 's1 | s2', '{1, 2, 3, 4, 5, 6}', 'union')}
      ${setPanel(2, 'Intersection', 's1 &amp; s2', '{3, 4}', 'inter')}
      ${setPanel(3, 'Difference', 's1 - s2', '{1, 2}', 'diff')}
      ${setPanel(4, 'Symmetric difference', 's1 ^ s2', '{1, 2, 5, 6}', 'sym')}
    </div>
    <p class="note foot">With <code>s1 = {1, 2, 3, 4}</code> and <code>s2 = {3, 4, 5, 6}</code>.</p>`,
};

/* ------------------------------------------------------------ conversion makes a new object */
export const type_conversion_new_object = {
  track: TRACK,
  width: 900,
  css: `
    .tc .expr { margin: 0 0 22px; text-align: center; font: 600 18px 'JetBrains Mono', monospace; }
    .tc .g { display: grid; grid-template-columns: 150px 120px 150px 100px 110px; grid-template-rows: auto 50px auto auto; justify-content: center; justify-items: center; align-items: center; }
    .tc .box { justify-self: stretch; padding: 11px 10px; text-align: center; }
    .tc .box code { font-size: 15px; color: var(--ink); }
    .tc .op { display: grid; gap: 4px; justify-self: stretch; text-align: center; }
    .tc .op code { font-size: 14px; }
    .tc .op .arr { height: 14px; }
    .tc .cap { margin: 8px 0 0; text-align: center; font-size: 13px; line-height: 1.35; }
    .tc .vert { height: 100%; }
    .foot { margin-top: 18px; text-align: center; }`,
  html: `
    <h1>Type conversion builds a new value; it never edits the original</h1>
    <div class="tc">
      <p class="expr">result = int(fnum) + 10</p>
      <div class="g">
        <div class="box purple" style="grid-area:1/1"><code>fnum</code></div>
        <div class="vert" style="grid-area:2/1">${arrow('down', 'purple')}</div>
        <div class="box orange" style="grid-area:3/1"><code>str '56'</code></div>
        <div class="op" style="grid-area:3/2"><code class="blue t">int( )</code>${arrow('right', 'blue')}</div>
        <div class="box blue" style="grid-area:3/3"><code>int 56</code></div>
        <div class="op" style="grid-area:3/4"><code class="green t">+ 10</code>${arrow('right', 'green')}</div>
        <div class="box green" style="grid-area:3/5"><code>66</code></div>
        <p class="cap red t" style="grid-area:4/1"><b>unchanged:</b><br>still a string</p>
        <p class="cap note" style="grid-area:4/2">reads the value,<br>builds a new one</p>
        <p class="cap blue t" style="grid-area:4/3"><b>a new object</b><br>with no name of its own</p>
      </div>
    </div>
    <p class="note foot">The arithmetic happens on the new object. <code>fnum</code> was never touched, so <code>type(fnum)</code> is still <code>str</code> after this line.</p>`,
};

/* ------------------------------------------------------------ names point at objects */
const VR = [
  ['a = 5', [['int 5', 'blue']], 0, 'the name <code>a</code> points at an int object'],
  ['a = \'Aarav\'', [['int 5', 'blue'], ["str 'Aarav'", 'orange']], 1, 'the name moves; the int is left with no name'],
  ['a = [1, 2]', [['int 5', 'blue'], ["str 'Aarav'", 'orange'], ['list [1, 2]', 'green']], 2, 'any type is allowed, in the same program'],
];
export const variable_reference_model = {
  track: TRACK,
  width: 980,
  css: `
    .vr { display: grid; grid-template-columns: repeat(3, 1fr); }
    .vr section { display: grid; justify-items: center; align-content: start; gap: 12px; padding: 0 14px; }
    .vr section + section { border-left: 1px solid var(--rule); }
    .vr .code { padding: 6px 14px; font-size: 14.5px; }
    .vr .stage { display: grid; grid-template-columns: 64px 70px 150px; align-items: center; }
    .vr .nm { padding: 9px 0; text-align: center; font: 600 17px 'JetBrains Mono', monospace; }
    .vr .mem { display: grid; gap: 10px; padding: 22px 12px 12px; border: 1.5px dashed var(--line); border-radius: 12px; position: relative; min-height: 200px; align-content: center; }
    .vr .mem .lab { position: absolute; top: -10px; left: 12px; padding: 0 6px; background: #fff; font-size: 12.5px; color: var(--ink-3); }
    .vr .obj { padding: 8px 6px; text-align: center; }
    .vr .obj code { font-size: 13.5px; color: var(--ink); }
    .vr .obj.off { border-style: dashed; background: #fff; }
    .vr .obj.off code { color: var(--ink-3); }
    .vr .obj small { display: block; margin-top: 2px; font-size: 12.5px; color: var(--ink-3); }
    .vr .cap { margin: 0; text-align: center; font-size: 13.5px; color: var(--ink-2); }`,
  html: `
    <h1>A variable is a label, not a box: the type lives with the object</h1>
    <div class="vr">
      ${VR.map(([code, objs, live, cap], p) => `
      <section><pre class="code">${esc(code)}</pre>
        <div class="stage">
          <div class="box purple nm" id="n${p}">a</div><span></span>
          <div class="mem"><span class="lab">memory</span>
            ${objs.map(([t, c], j) => `<div class="box ${c} obj${j === live ? '' : ' off'}" id="o${p}${j}"><code>${esc(t)}</code>${j === live ? '' : '<small>no name points here</small>'}</div>`).join('')}
          </div>
        </div>
        <p class="cap">${cap}</p></section>`).join('')}
    </div>`,
  arrows: VR.map(([, , live], p) => ({ from: `n${p}`, to: `o${p}${live}`, fromSide: 'right', toSide: 'left', route: 'curve', color: 'purple' })),
};