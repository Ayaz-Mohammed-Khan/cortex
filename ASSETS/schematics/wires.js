/*
 * Connectors for the HTML schematics: every arrow is computed from the boxes
 * as the browser laid them out, so it is aligned by construction.
 *
 * A figure lists its arrows as data, e.g.
 *   { from: 'src', to: 'dst', label: 'True', color: 'green' }
 * (`from`/`to` are element ids or CSS selectors). `window.__wire(arrows)` draws
 * them into one SVG overlay on #fig and records their geometry in
 * `window.__wires` for the checks in render.mjs. It is idempotent: calling it
 * again (after a repair changed the layout) redraws from scratch.
 *
 * How an arrow is placed:
 *   - sides: the pair of facing sides with the larger gap between the boxes
 *     (right to left, or bottom to top, ...), unless `fromSide`/`toSide` say;
 *   - straight when it can be straight without looking off: centres within
 *     20% of each other, or the line runs through the centre of the smaller
 *     box and lands inside the larger one (see `straightAt`);
 *   - otherwise both ends attach at their box centres and the route bends:
 *     an orthogonal elbow with rounded corners, or `route: 'curve'` for a
 *     smooth S-curve; the same side at both ends (`fromSide === toSide`)
 *     loops out `out` px (default 24) past both boxes, for loop-backs and
 *     merge rails;
 *   - several arrows on one side keep their straight lines when those stay
 *     14px apart, else they are spread evenly along it, ordered by where
 *     their other end is, so shafts never sit on top of each other;
 *     `fan: true` makes them leave from one point, and `fromAt`/`toAt` pin a
 *     fraction along the side when a figure needs it;
 *   - a fixed gap (`gap`, default 6px) at both ends, and the shaft stops at
 *     the base of the head, so no line pokes through an arrowhead;
 *   - an optional label sits beside the longest straight run, on a white
 *     chip, as real text (so the text checks see it).
 */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const HEAD_L = 9;
  const HEAD_W = 7.5;
  const NORMAL = { right: [1, 0], left: [-1, 0], top: [0, -1], bottom: [0, 1] };
  const COLOR = {
    grey: 'var(--line)', ink: 'var(--ink-2)', blue: 'var(--blue)', orange: 'var(--orange)',
    green: 'var(--green)', red: 'var(--red)', purple: 'var(--purple)',
  };
  const TEXT = {
    grey: 'var(--ink-3)', ink: 'var(--ink-2)', blue: 'var(--blue-t)', orange: 'var(--orange-t)',
    green: 'var(--green-t)', red: 'var(--red-t)', purple: 'var(--purple-t)',
  };

  const find = (sel) =>
    document.getElementById(sel) || document.querySelector(sel);

  function box(el, F) {
    const r = el.getBoundingClientRect();
    return { l: r.left - F.left, t: r.top - F.top, r: r.right - F.left, b: r.bottom - F.top, el };
  }

  function autoSides(A, B) {
    const gx = Math.max(B.l - A.r, A.l - B.r);
    const gy = Math.max(B.t - A.b, A.t - B.b);
    if (gx >= gy) return B.l + B.r >= A.l + A.r ? ['right', 'left'] : ['left', 'right'];
    return B.t + B.b >= A.t + A.b ? ['bottom', 'top'] : ['top', 'bottom'];
  }

  const horiz = (s) => s === 'left' || s === 'right';

  /** Point on a side at fraction f (0..1 along it), pushed out by `gap`. */
  function onSide(R, side, f, gap) {
    const [nx, ny] = NORMAL[side];
    const x = horiz(side) ? (side === 'right' ? R.r : R.l) : R.l + f * (R.r - R.l);
    const y = horiz(side) ? R.t + f * (R.b - R.t) : side === 'bottom' ? R.b : R.t;
    return [x + nx * gap, y + ny * gap];
  }

  /** The extent of a box along a side's axis: [start, end]. */
  const span = (R, side) => (horiz(side) ? [R.t, R.b] : [R.l, R.r]);

  /**
   * Where a straight connector between boxes A and B runs (a coordinate along
   * the side's axis), or null. Symmetric, so both ends agree:
   *   - centres within 20% of the smaller box: midway between the centres;
   *   - otherwise through the centre of the SMALLER box, when the larger box
   *     is wide enough to take it (10px clear of its corners).
   * Anything else would attach at a box's edge, which reads as misaligned,
   * so the ends attach at the centres and the route bends instead.
   */
  function straightAt(A, side, B) {
    const [a0, a1] = span(A, side);
    const [b0, b1] = span(B, side);
    const ca = (a0 + a1) / 2;
    const cb = (b0 + b1) / 2;
    const la = a1 - a0;
    const lb = b1 - b0;
    if (Math.abs(ca - cb) <= 0.2 * Math.min(la, lb)) return (ca + cb) / 2;
    if (la <= lb) return ca > b0 + 10 && ca < b1 - 10 ? ca : null;
    return cb > a0 + 10 && cb < a1 - 10 ? cb : null;
  }

  function roundedPath(pts, radius) {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [px, py] = pts[i - 1];
      const [cx, cy] = pts[i];
      const [nx, ny] = pts[i + 1];
      const l1 = Math.hypot(cx - px, cy - py);
      const l2 = Math.hypot(nx - cx, ny - cy);
      const r = Math.min(radius, l1 / 2, l2 / 2);
      const ax = cx - ((cx - px) / l1) * r;
      const ay = cy - ((cy - py) / l1) * r;
      const bx = cx + ((nx - cx) / l2) * r;
      const by = cy + ((ny - cy) / l2) * r;
      d += ` L${ax} ${ay} Q${cx} ${cy} ${bx} ${by}`;
    }
    const last = pts[pts.length - 1];
    return `${d} L${last[0]} ${last[1]}`;
  }

  function bezier(p0, c1, c2, p3, n) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      out.push([
        u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0],
        u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1],
      ]);
    }
    return out;
  }

  window.__wire = function wire(arrows) {
    const fig = document.getElementById('fig');
    fig.style.position = 'relative';
    fig.querySelectorAll('.wires, .wl').forEach((n) => n.remove());
    const F = fig.getBoundingClientRect();
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'wires');
    svg.setAttribute('width', String(F.width));
    svg.setAttribute('height', String(F.height));
    svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible;pointer-events:none';
    fig.append(svg);
    const wires = [];
    const plan = [];

    for (const [k, a] of (arrows || []).entries()) {
      const fromEl = find(a.from);
      const toEl = find(a.to);
      if (!fromEl || !toEl) {
        wires.push({ k, missing: !fromEl ? a.from : a.to });
        continue;
      }
      const A = box(fromEl, F);
      const B = box(toEl, F);
      const [sa, sb] = a.fromSide && a.toSide ? [a.fromSide, a.toSide] : autoSides(A, B);
      plan.push({ k, a, A, B, sa: a.fromSide || sa, sb: a.toSide || sb, fromEl, toEl });
    }

    // Spread arrows that share a side, ordered by where their other end is.
    const groups = new Map(); // element -> side -> [{ p, end, side, other }]
    const add = (el, side, item) => {
      if (!groups.has(el)) groups.set(el, new Map());
      const bySide = groups.get(el);
      if (!bySide.has(side)) bySide.set(side, []);
      bySide.get(side).push(item);
    };
    for (const p of plan) {
      add(p.fromEl, p.sa, { p, end: 's', side: p.sa, other: p.B });
      add(p.toEl, p.sb, { p, end: 'e', side: p.sb, other: p.A });
    }
    // Anchor fractions per element side. Explicit `fromAt`/`toAt` win; a fan
    // leaves from the middle; otherwise every arrow on the side keeps its
    // straight line when those lines stay 14px apart, and if they would not,
    // the arrows are spread evenly, ordered by where their other end is.
    for (const bySide of groups.values()) {
      for (const list of bySide.values()) {
        const fanned = list.some((x) => x.end === 's' && x.p.a.fan);
        const own = (x) => (x.end === 's' ? x.p.A : x.p.B);
        const set = (x, f) => {
          x.p[x.end === 's' ? 'fa' : 'fb'] = f;
        };
        const fixed = (x) => (x.end === 's' ? x.p.a.fromAt : x.p.a.toAt);
        const free = list.filter((x) => fixed(x) === undefined);
        for (const x of list) if (fixed(x) !== undefined) set(x, fixed(x));
        if (fanned) {
          for (const x of free) set(x, 0.5);
          continue;
        }
        const at = free.map((x) => straightAt(own(x), x.side, x.other));
        const sorted = at.filter((v) => v !== null).sort((u, v) => u - v);
        const apart = sorted.every((v, i) => i === 0 || v - sorted[i - 1] >= 14);
        if (free.length === 1 || (at.every((v) => v !== null) && apart)) {
          free.forEach((x, i) => {
            const [lo, hi] = span(own(x), x.side);
            set(x, at[i] === null ? 0.5 : (at[i] - lo) / (hi - lo));
          });
          continue;
        }
        free.sort((x, y) => {
          const [x0, x1] = span(x.other, x.side);
          const [y0, y1] = span(y.other, y.side);
          return x0 + x1 - (y0 + y1);
        });
        free.forEach((x, i) => set(x, (i + 1) / (free.length + 1)));
      }
    }

    for (const p of plan) {
      const { a, A, B, sa, sb } = p;
      const gap = a.gap ?? 6;
      const s = onSide(A, sa, p.fa ?? 0.5, gap);
      const e = onSide(B, sb, p.fb ?? 0.5, gap);
      const [nbx, nby] = NORMAL[sb];
      // Head styles: 'arrow' (filled, the default), 'hollow' (UML inheritance
      // triangle), 'diamond' (UML aggregation diamond, on the owner).
      const headKind = a.head === false ? 'none' : a.headStyle || 'arrow';
      const headLen = { none: 0, arrow: HEAD_L, hollow: 13, diamond: 18 }[headKind];
      const shaftEnd = [e[0] + nbx * headLen, e[1] + nby * headLen];
      let pts;
      let d;
      const straight = sa !== sb && horiz(sa) === horiz(sb) && Math.abs(horiz(sa) ? s[1] - e[1] : s[0] - e[0]) < 0.6;
      if (straight) {
        pts = [s, e];
        d = `M${s[0]} ${s[1]} L${shaftEnd[0]} ${shaftEnd[1]}`;
      } else if (a.route === 'curve') {
        const [nax, nay] = NORMAL[sa];
        // Control points reach 45% of the way along the main axis; a fixed
        // minimum would overshoot on short hops and draw a squiggle.
        const reach = Math.max(6, 0.45 * (horiz(sa) ? Math.abs(e[0] - s[0]) : Math.abs(e[1] - s[1])));
        const c1 = [s[0] + nax * reach, s[1] + nay * reach];
        const c2 = [shaftEnd[0] + nbx * reach, shaftEnd[1] + nby * reach];
        pts = bezier(s, c1, c2, shaftEnd, 32).concat([e]);
        d = `M${s[0]} ${s[1]} C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${shaftEnd[0]} ${shaftEnd[1]}`;
      } else {
        const bend = a.bend ?? 0.5;
        const out = a.out ?? 24;
        if (sa === sb) {
          // Same side (a loop back, or a rail): go `out` px past both ends.
          if (horiz(sa)) {
            const xm = sa === 'right' ? Math.max(s[0], e[0]) + out : Math.min(s[0], e[0]) - out;
            pts = [s, [xm, s[1]], [xm, e[1]], e];
          } else {
            const ym = sa === 'bottom' ? Math.max(s[1], e[1]) + out : Math.min(s[1], e[1]) - out;
            pts = [s, [s[0], ym], [e[0], ym], e];
          }
        } else if (horiz(sa) && horiz(sb)) {
          const xm = s[0] + (e[0] - s[0]) * bend;
          pts = [s, [xm, s[1]], [xm, e[1]], e];
        } else if (!horiz(sa) && !horiz(sb)) {
          const ym = s[1] + (e[1] - s[1]) * bend;
          pts = [s, [s[0], ym], [e[0], ym], e];
        } else if (horiz(sa)) {
          pts = [s, [e[0], s[1]], e];
        } else {
          pts = [s, [s[0], e[1]], e];
        }
        const drawn = pts.slice(0, -1).concat([shaftEnd]);
        d = roundedPath(drawn, 9);
      }
      const color = COLOR[a.color || 'grey'] || a.color;
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke-width', String(a.width ?? 1.8));
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
      path.style.stroke = color;
      if (a.dashed) path.setAttribute('stroke-dasharray', '5 4');
      svg.append(path);
      if (headKind !== 'none') {
        const dx = -nbx; // direction of travel into the target
        const dy = -nby;
        const at = (back, side) => [e[0] - dx * back - dy * side, e[1] - dy * back + dx * side];
        const pts2 =
          headKind === 'diamond'
            ? [at(0, 0), at(headLen / 2, 6), at(headLen, 0), at(headLen / 2, -6)]
            : [at(0, 0), at(headLen, (headKind === 'hollow' ? 12 : HEAD_W) / 2), at(headLen, -(headKind === 'hollow' ? 12 : HEAD_W) / 2)];
        const head = document.createElementNS(NS, 'path');
        head.setAttribute('d', `M${pts2.map((q) => `${q[0]} ${q[1]}`).join(' L')} Z`);
        if (headKind === 'arrow') head.style.fill = color;
        else {
          head.style.fill = '#fff';
          head.style.stroke = color;
          head.setAttribute('stroke-width', String(a.width ?? 1.8));
          head.setAttribute('stroke-linejoin', 'round');
        }
        svg.append(head);
      }
      let labelEl = null;
      if (a.label) {
        // Beside the longest straight run of the path.
        let best = [pts[0], pts[1]];
        for (let i = 1; i < pts.length; i++) {
          const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
          if (L > Math.hypot(best[1][0] - best[0][0], best[1][1] - best[0][1])) best = [pts[i - 1], pts[i]];
        }
        const at = a.labelAt ?? 0.5; // fraction along that run, from its start
        const mx = best[0][0] + (best[1][0] - best[0][0]) * at;
        const my = best[0][1] + (best[1][1] - best[0][1]) * at;
        labelEl = document.createElement('span');
        labelEl.className = 'wl';
        labelEl.textContent = a.label;
        labelEl.style.color = TEXT[a.color || 'grey'] || 'var(--ink-3)';
        fig.append(labelEl);
        const w = labelEl.offsetWidth;
        const h = labelEl.offsetHeight;
        const flat = Math.abs(best[0][1] - best[1][1]) < 0.6;
        const side = a.labelSide || (flat ? 'above' : 'right');
        const off = 5;
        const pos = {
          above: [mx - w / 2, my - h - off], below: [mx - w / 2, my + off],
          right: [mx + off + 2, my - h / 2], left: [mx - w - off - 2, my - h / 2],
        }[side];
        labelEl.style.left = `${pos[0]}px`;
        labelEl.style.top = `${pos[1]}px`;
      }
      wires.push({ k: p.k, from: p.fromEl, to: p.toEl, pts, label: labelEl, name: `${a.from} → ${a.to}` });
    }
    window.__wires = wires;
    return wires.filter((w) => w.missing).map((w) => w.missing);
  };
})();
