/** Schematics for the Linear Algebra track. */

const TRACK = 'Linear Algebra';

const sq = (n, c) => Array.from({ length: n }, () => `<span class="cell ${c} sq"></span>`).join('');

export const tensor_dimensions = {
  track: TRACK,
  width: 900,
  css: `
    .td { display: grid; grid-template-columns: 0.7fr 1fr 1fr 1.2fr; }
    .td section { display: grid; justify-items: center; align-content: start; gap: 6px; padding: 0 10px; }
    .td section + section { border-left: 1px solid var(--rule); }
    #fig .td h2 { margin: 0; }
    .td .meta { margin: 0 0 12px; font: 500 13px 'JetBrains Mono', monospace; color: var(--ink-3); }
    .td .stage { display: grid; place-items: center; height: 170px; }
    .td .sq { min-width: 0; width: 40px; height: 40px; }
    .td .row4 { display: flex; gap: 5px; }
    .td .g3 { display: grid; grid-template-columns: repeat(3, 40px); gap: 5px; }
    .td .cube { position: relative; width: 170px; height: 160px; }
    .td .layer { position: absolute; display: grid; grid-template-columns: repeat(3, 40px); gap: 5px; }
    .td .l0 { left: 40px; top: 0; }
    .td .l1 { left: 20px; top: 20px; }
    .td .l2 { left: 0; top: 40px; }
    .td .l0 .sq { background: color-mix(in srgb, var(--purple) 4%, white); border-color: color-mix(in srgb, var(--purple) 28%, white); }
    .td .l1 .sq { background: color-mix(in srgb, var(--purple) 8%, white); border-color: color-mix(in srgb, var(--purple) 42%, white); }
    .td .l2 .sq { background: color-mix(in srgb, var(--purple) 14%, white); }
    .foot { margin-top: 10px; text-align: center; }`,
  html: `
    <h1>Tensors: each dimension stacks copies of the one before</h1>
    <div class="td">
      <section><h2>0D: a scalar</h2><p class="meta">shape ()</p><div class="stage">${sq(1, 'blue')}</div></section>
      <section><h2>1D: a vector</h2><p class="meta">shape (4,)</p><div class="stage"><div class="row4">${sq(4, 'orange')}</div></div></section>
      <section><h2>2D: a matrix</h2><p class="meta">shape (3, 3)</p><div class="stage"><div class="g3">${sq(9, 'green')}</div></div></section>
      <section><h2>3D: a tensor</h2><p class="meta">shape (3, 3, 3)</p><div class="stage"><div class="cube">${[0, 1, 2].map((k) => `<div class="layer l${k}">${sq(9, 'purple')}</div>`).join('')}</div></div></section>
    </div>
    <p class="note foot">A vector is a row of scalars, a matrix is a stack of vectors, and a 3D tensor is a stack of matrices.</p>`,
};
