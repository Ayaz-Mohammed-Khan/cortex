/**
 * Every HTML schematic, keyed by the file name it writes (without `.png`).
 *
 * Each figure is `{ track, width, css, html, arrows? }`: the content track
 * whose ASSETS folder it belongs to (matched by the folder's display name),
 * the render width in CSS pixels (output is 2x), its markup and figure-only
 * CSS, and any computed connectors (see ../wires.js). The names match the
 * matplotlib figures they replaced, so lessons keep their Markdown unchanged.
 */
import * as linalg from './linalg.mjs';
import * as ml from './ml.mjs';
import * as numpy from './numpy.mjs';
import * as oop from './oop.mjs';
import * as python from './python.mjs';
import * as viz from './viz.mjs';

export const FIGURES = { ...python, ...oop, ...numpy, ...viz, ...linalg, ...ml };
