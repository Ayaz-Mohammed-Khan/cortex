/**
 * Helpers shared by the schematic figure modules.
 *
 * Two kinds of arrow exist:
 *   - `arrow(dir)`: a CSS arrow that fills a grid cell between two boxes in
 *     the same row or column. Use it for straight, regular flows; it is
 *     aligned by the grid itself.
 *   - a figure's `arrows: [...]` list: connectors drawn by ../wires.js from
 *     the laid-out boxes (fan-out, elbows, labels, arrows between boxes that
 *     are not grid neighbours).
 */
export const HEAD = {
  right: '<svg viewBox="0 0 9 12" aria-hidden="true"><path d="M0 0 9 6 0 12z"/></svg>',
  left: '<svg viewBox="0 0 9 12" aria-hidden="true"><path d="M9 0 0 6 9 12z"/></svg>',
  down: '<svg viewBox="0 0 12 9" aria-hidden="true"><path d="M0 0h12L6 9z"/></svg>',
  up: '<svg viewBox="0 0 12 9" aria-hidden="true"><path d="M0 9h12L6 0z"/></svg>',
};

/** A connector that stretches to fill its grid cell: right, left, down, or up. */
export const arrow = (dir, cls = '') => `<div class="arr ${dir} ${cls}"><i></i>${HEAD[dir]}</div>`;

/** HTML-escape a value for text content and attributes. */
export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A decision diamond (flowcharts). Arrows attach at its four points. */
export const diamond = (id, text, cls = 'blue') =>
  `<div class="shape dia ${cls}" id="${id}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="50,1 99,50 50,99 1,50"/></svg><span>${text}</span></div>`;

/** A row of equal cells (arrays, strings, masks). `cls(v, i)` picks a colour class per cell. */
export const cells = (values, cls = () => 'blue', extra = '') =>
  `<div class="cells ${extra}">${values.map((v, i) => `<span class="cell ${cls(v, i)}">${esc(v)}</span>`).join('')}</div>`;
