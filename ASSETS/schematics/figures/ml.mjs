/** Schematics for the Regression track (its machine-learning fundamentals lesson). */
import { arrow } from './shared.mjs';

const TRACK = 'Regression';

/* ------------------------------------------------------------ MLDLC */
const step = (n, label, c) =>
  `<div class="box ${c} step"><span class="tag">${String(n).padStart(2, '0')}</span>${label}</div>`;

export const mldlc_cycle = {
  track: TRACK,
  width: 900,
  css: `
    .snake { display: grid; grid-template-columns: 1fr 50px 1fr 50px 1fr; }
    .step { display: flex; flex-direction: column; justify-content: center; min-height: 76px; font-size: 15.5px; font-weight: 550; line-height: 1.3; }
    .legend { display: flex; justify-content: center; gap: 28px; margin: 22px 0 0; font-size: 13.5px; color: var(--ink-2); }`,
  html: `
    <h1>Machine learning development life cycle (MLDLC)</h1>
    <div class="snake">
      ${step(1, 'Frame the problem', 'blue')}${arrow('right')}${step(2, 'Gather data', 'blue')}${arrow('right')}${step(3, 'Data preprocessing', 'blue')}
      <span></span><span></span><span></span><span></span>${arrow('down')}
      ${step(6, 'Train, evaluate, and select a model', 'orange')}${arrow('left')}${step(5, 'Feature engineering and selection', 'orange')}${arrow('left')}${step(4, 'Exploratory data analysis', 'orange')}
      ${arrow('down')}<span></span><span></span><span></span><span></span>
      ${step(7, 'Deploy', 'green')}${arrow('right')}${step(8, 'Test (A/B)', 'green')}${arrow('right')}${step(9, 'Optimize and monitor', 'green')}
    </div>
    <p class="legend">
      <span><i class="swatch blue"></i>Define and collect</span>
      <span><i class="swatch orange"></i>Explore and model</span>
      <span><i class="swatch green"></i>Ship and improve</span>
    </p>`,
};

/* ------------------------------------------------------------ AI, ML, DL */
export const ai_ml_dl_hierarchy = {
  track: TRACK,
  width: 640,
  css: `
    .nest { display: grid; place-items: center; }
    .ring { position: relative; display: grid; justify-items: center; align-content: start; border-radius: 50%; border: 2px solid color-mix(in srgb, var(--c) 65%, white); background: color-mix(in srgb, var(--c) 9%, white); }
    .ring > b { margin-top: 30px; font-size: 16px; color: var(--t); }
    .r1 { width: 420px; height: 420px; }
    .r2 { width: 300px; height: 300px; margin-top: 18px; }
    .r2 > b { margin-top: 26px; }
    .r3 { width: 170px; height: 170px; margin-top: 18px; align-content: center; }
    .r3 > b { margin: 0; text-align: center; }
    .foot { margin-top: 18px; text-align: center; }`,
  html: `
    <h1>Nested subsets: AI contains machine learning, which contains deep learning</h1>
    <div class="nest">
      <div class="ring r1 blue"><b>Artificial intelligence</b>
        <div class="ring r2 orange"><b>Machine learning</b>
          <div class="ring r3 green"><b>Deep<br>learning</b></div></div></div>
    </div>
    <p class="note foot">Every deep-learning method is a machine-learning method, and every machine-learning method is a kind of AI; not the other way round.</p>`,
};

/* ------------------------------------------------------------ batch vs online */
export const batch_vs_online = {
  track: TRACK,
  width: 900,
  css: `
    .bo { display: grid; grid-template-columns: 1fr 1fr; }
    .bo section { display: grid; justify-items: center; align-content: start; gap: 10px; padding: 0 20px; }
    .bo section + section { border-left: 1px solid var(--rule); }
    #fig .bo h2 { margin: 0 0 6px; }
    .bo .chain { display: grid; gap: 40px; justify-items: stretch; width: 250px; margin-right: 70px; }
    .bo .chain .box, .bo .mb { padding: 10px 12px; text-align: center; font-size: 14.5px; }
    .bo .chain small { display: block; font-size: 13px; color: var(--ink-2); }
    .bo .on { display: grid; grid-template-columns: 150px 90px 170px; align-items: center; margin-top: 10px; }
    .bo .mbs { display: grid; gap: 22px; }
    .bo .model { grid-column: 3; align-self: stretch; display: grid; place-items: center; padding: 12px; text-align: center; font-size: 15px; font-weight: 600; }
    .bo .model small { display: block; font-size: 13px; font-weight: 400; color: var(--ink-2); }
    .bo .cap { margin: 8px 0 0; font-size: 13.5px; color: var(--ink-3); }`,
  html: `
    <h1>Batch learning retrains offline; online learning keeps learning on the server</h1>
    <div class="bo">
      <section><h2>Batch (offline) learning</h2>
        <div class="chain">
          <div class="box blue" id="b1">the entire dataset</div>
          <div class="box orange" id="b2">train the model offline</div>
          <div class="box green" id="b3">deploy it to a server</div>
          <div class="box grey" id="b4">serve predictions<small>the model does not change between retrains</small></div>
        </div></section>
      <section><h2>Online learning</h2>
        <div class="on">
          <div class="mbs">${[1, 2, 3].map((k) => `<div class="box blue mb" id="m${k}">mini-batch ${k}</div>`).join('')}</div>
          <span></span>
          <div class="box green model" id="mod"><span>the model on the server<small>keeps learning from each batch</small></span></div>
        </div>
        <p class="cap">streaming data arrives in small batches</p></section>
    </div>`,
  arrows: [
    { from: 'b1', to: 'b2' },
    { from: 'b2', to: 'b3' },
    { from: 'b3', to: 'b4' },
    { from: 'b4', to: 'b2', fromSide: 'right', toSide: 'right', label: 'retrain', color: 'red', out: 30, labelSide: 'right' },
    ...[1, 2, 3].map((k) => ({ from: `m${k}`, to: 'mod', color: 'blue' })),
  ],
};

/* ------------------------------------------------------------ four kinds of supervision */
const KINDS = [
  ['k1', 'Supervised', 'blue', 'inputs with their outputs', 'regression, classification'],
  ['k2', 'Unsupervised', 'orange', 'inputs only', 'clustering, dimensionality reduction, anomaly detection, association'],
  ['k3', 'Semi-supervised', 'green', 'a few labels and many unlabelled points', 'labelling a large photo library'],
  ['k4', 'Reinforcement', 'purple', 'an agent acting and getting rewards or penalties', 'game playing, robot control'],
];
export const ml_types_supervision = {
  track: TRACK,
  width: 940,
  css: `
    .ms { display: grid; justify-items: center; }
    .ms .root { padding: 10px 24px; font-size: 15.5px; font-weight: 650; }
    .ms .kinds { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-top: 52px; }
    .ms .k { display: grid; align-content: start; gap: 6px; padding: 12px 14px; }
    .ms .k b { font-size: 15.5px; color: var(--t); }
    .ms .k span { font-size: 14px; color: var(--ink); }
    .ms .k small { font-size: 13px; color: var(--ink-2); }`,
  html: `
    <h1>Four types of machine learning, by how much supervision the data carries</h1>
    <div class="ms">
      <div class="box grey root" id="root">machine learning</div>
      <div class="kinds">${KINDS.map(([id, n, c, what, eg]) => `<div class="box ${c} k" id="${id}"><b>${n}</b><span>learns from ${what}</span><small>${eg}</small></div>`).join('')}</div>
    </div>`,
  arrows: KINDS.map(([id]) => ({ from: 'root', to: id, fromSide: 'bottom', toSide: 'top' })),
};

/* ------------------------------------------------------------ traditional vs ML */
const tvmRow = (title, a, b, out) => `
  <section><h2>${title}</h2>
    <div class="tv">${a}<span class="plus">+</span>${b}${arrow('right')}${out}</div></section>`;
const tb = (label, c, sub = '') => `<div class="box ${c}">${label}${sub ? `<small>${sub}</small>` : ''}</div>`;
export const traditional_vs_ml = {
  track: TRACK,
  width: 820,
  css: `
    .tvm { display: grid; gap: 24px; justify-content: center; }
    .tvm section { display: grid; gap: 12px; }
    .tvm section + section { padding-top: 22px; border-top: 1px solid var(--rule); }
    #fig .tvm h2 { margin: 0; }
    .tv { display: grid; grid-template-columns: 150px 40px 150px 80px 170px; align-items: center; }
    .tv .box { padding: 12px 10px; text-align: center; font-size: 15px; font-weight: 600; }
    .tv .box small { display: block; font-size: 13px; font-weight: 400; color: var(--ink-2); }
    .tv .plus { text-align: center; font-size: 24px; color: var(--ink-3); }`,
  html: `
    <h1>Traditional programming versus machine learning</h1>
    <div class="tvm">
      ${tvmRow('Traditional programming: you write the rules', tb('input', 'blue'), tb('rules', 'orange', 'written by you'), tb('output', 'green'))}
      ${tvmRow('Machine learning: the algorithm learns the rules from data', tb('input', 'blue'), tb('output', 'green', 'known answers'), tb('rules', 'orange', 'learned from the examples'))}
    </div>`,
};