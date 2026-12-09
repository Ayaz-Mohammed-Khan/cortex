"""Figure QA: automated checks and small automatic repairs for every figure.

`generate_diagrams.save()` hands each finished matplotlib figure to `run()`
before anything is written. The figure is drawn once, and the checks run on
what was actually drawn (every Text and Patch that rendered, measured in
display pixels, and the rendered pixels themselves):

  overlap    two pieces of text cover each other
  crossing   a line, arrow, or shape runs through a label (found by drawing
             the figure again without its text and looking under each label)
  clipped    a label falls outside the tight crop
  overflow   a label spills out of the box it sits in
  contrast   text fails WCAG AA against the pixels behind it (4.5:1, or 3:1
             for large text): white on an orange box, grey on white, a label
             on a heatmap cell
  legend     a legend covers plotted data (line paths, markers at their
             drawn size, bars, the outlines of filled shapes such as violins
             and box bodies) or a label that is not its own, straddles the
             edge of its panel, or runs into a neighbouring panel
  arrow      an arrow (annotation leader, FancyArrowPatch, ConnectionPatch),
             judged by its drawn path: it crosses another arrow or runs along
             one, runs through a label, starts or ends inside a label (its
             head buried in the text), or is under 14 px long in the lesson
             column (squashed)
  spill      a panel's text (title, tick or axis label, annotation) reaches
             into a neighbouring panel
  size       text renders below 9 px once the figure is scaled to the 720 px
             lesson column (a warning, listed for the visual review)

Each failure with a safe repair is repaired and the figure is checked again,
up to three rounds:

  contrast   the text colour moves toward the ink colour (or to white on a
             dark fill) until it passes; a mid-tone box may shift up to 15%
             darker or lighter, and anything needing more fails instead
  overflow   the label shrinks in 0.5 pt steps, down to 75% of its size
  legend     the legend tries each inside corner and edge and keeps the one
             covering the least data, preferring any spot that is clear of
             labels, other panels, and its own panel's edge
  overlap    a figure title sitting on a panel title is lifted clear (the
             tight crop grows to fit); other overlaps need a code change
  clipped    a label the tight crop would cut (3D axis labels) is added to
             the crop (`extra_artists`, passed to savefig)

Arrow and spill failures have no automatic repair: an arrow that crosses
another or runs through a label needs its endpoints moved in the figure's
code, so the figure fails and goes to review.

Text set at an odd angle (3D axis labels, slanted ticks) is left out of the
overlap, arrow, and spill tests, because its axis-aligned box is far larger
than the text; the contact sheet is where those are judged.

A figure that still fails is not written over the published image: it goes
to ASSETS/_review/<name> with the problem areas outlined in red, and the run
prints FAIL. So an image is finalized only when it passes. The last step is
visual: `python ASSETS/figure_qa.py sheet` lays every figure on one contact
sheet (failures framed red) to look over before committing, and
`sheet --changed` shows each figure that differs from the last commit beside
its committed version. The rules these checks serve are written down in the
figure rule book (.kiro/steering/Cortex figure rule book.md).
"""

from __future__ import annotations

import json
import os
from dataclasses import dataclass, field

import numpy as np
from matplotlib.collections import PathCollection, PolyCollection
from matplotlib.colors import to_rgba
from matplotlib.lines import Line2D
from matplotlib.patches import FancyArrowPatch, Patch, Rectangle, Wedge
from matplotlib.spines import Spine
from matplotlib.text import Annotation, Text

INK = (0x1F / 255, 0x23 / 255, 0x30 / 255, 1.0)
WHITE = (1.0, 1.0, 1.0, 1.0)
COLUMN_PX = 720          # width of the lesson column a figure is shown in
MIN_PX = 9.0             # smallest comfortable text size after scaling
# Arrow rules, in lesson-column pixels (converted to the figure's own pixels
# with the same scale as MIN_PX):
MIN_ARROW_PX = 14.0      # an arrow with a head shorter than this is squashed
ARROW_END_PX = 7.0       # two arrows meeting this close to an end touch by design
ARROW_GAP_PX = 2.5       # two arrows closer than this run on top of each other
ARROW_RUN_PX = 10.0      # ...for this long
HERE = os.path.dirname(os.path.abspath(__file__))
REVIEW_DIR = os.path.join(HERE, "_review")
REPORT = os.path.join(REVIEW_DIR, "report.json")


@dataclass
class Issue:
    kind: str
    detail: str
    boxes: list = field(default_factory=list)   # display-space (x0, y0, x1, y1)
    severity: str = "fail"                      # or "warn"


# ------------------------------------------------------------------ drawing
def _drawn(fig):
    """Draw the figure, recording every Text, Patch, and arrow that actually
    rendered. FancyArrowPatch (annotation leaders, ConnectionPatch) has its
    own draw that never reaches Patch.draw, so it is recorded separately."""
    texts, patches, arrows = [], [], []
    t_draw, p_draw, a_draw = Text.draw, Patch.draw, FancyArrowPatch.draw

    def rec_text(self, renderer):
        t_draw(self, renderer)
        alpha = self.get_alpha()
        if self.get_visible() and self.get_text().strip() and (alpha is None or alpha > 0.05):
            texts.append(self)

    def rec_patch(self, renderer):
        p_draw(self, renderer)
        if self.get_visible():
            patches.append(self)

    def rec_arrow(self, renderer):
        a_draw(self, renderer)
        if self.get_visible():
            arrows.append(self)

    Text.draw, Patch.draw, FancyArrowPatch.draw = rec_text, rec_patch, rec_arrow
    try:
        fig.canvas.draw()
    finally:
        Text.draw, Patch.draw, FancyArrowPatch.draw = t_draw, p_draw, a_draw
    return texts, patches, arrows, fig.canvas.get_renderer()


def _box(b):
    if b is None or not np.all(np.isfinite([b.x0, b.y0, b.x1, b.y1])) or b.width <= 0 or b.height <= 0:
        return None
    return (b.x0, b.y0, b.x1, b.y1)


def _text_box(t, r):
    # The Text extent only; an Annotation's own extent includes its arrow.
    try:
        return _box(Text.get_window_extent(t, r))
    except Exception:
        return None


def _patch_box(p, r):
    try:
        return _box(p.get_window_extent(r))
    except Exception:
        return None


def _area(b):
    return max(0.0, b[2] - b[0]) * max(0.0, b[3] - b[1])


def _inter(a, b):
    return (max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3]))


def _inside(p, b):
    return b[0] <= p[0] <= b[2] and b[1] <= p[1] <= b[3]


# ------------------------------------------------------------------ colour
def _lum(c):
    r, g, b = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in c[:3]]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def _flat(c):
    a = c[3]
    return tuple(a * v + (1 - a) for v in c[:3]) + (1.0,)


def contrast(fg, bg):
    l1, l2 = _lum(_flat(fg)), _lum(_flat(bg))
    return (max(l1, l2) + 0.05) / (min(l1, l2) + 0.05)


def _mix(c, d, t):
    return tuple((1 - t) * a + t * b for a, b in zip(c[:3], d[:3])) + (1.0,)


def _large(t):
    weight = t.get_fontweight()
    bold = weight in ("bold", "semibold", "demibold", "heavy", "black", "extra bold") or (
        isinstance(weight, (int, float)) and weight >= 600
    )
    return t.get_fontsize() >= 14 or (t.get_fontsize() >= 11 and bold)


def _background(buf, b, fg):
    """The colour behind a text: the most common rendered colour in its box
    that is not the text's own colour (glyph pixels are the minority)."""
    h, w = buf.shape[:2]
    c0, c1 = max(0, int(b[0])), min(w, int(np.ceil(b[2])))
    r0, r1 = max(0, h - int(np.ceil(b[3]))), min(h, h - int(b[1]))
    if c1 - c0 < 2 or r1 - r0 < 2:
        return WHITE
    region = buf[r0:r1, c0:c1, :3].reshape(-1, 3).astype(int)
    q = region // 6
    vals, counts = np.unique(q, axis=0, return_counts=True)
    fg8 = np.array([int(v * 255) // 6 for v in _flat(fg)[:3]])
    order = np.argsort(-counts)
    for k in order:
        if np.abs(vals[k] - fg8).max() > 3:
            v = vals[k] * 6 + 3
            return (v[0] / 255, v[1] / 255, v[2] / 255, 1.0)
    return WHITE


# ------------------------------------------------------------------ context
def _container(tb, patches, r, ignore):
    """The smallest drawn, visible box whose area holds the text's centre.
    Axis spines, arrows, and wedges are lines or slices, never containers;
    neither is a band much thinner than the text in either direction."""
    cx, cy = (tb[0] + tb[2]) / 2, (tb[1] + tb[3]) / 2
    tw, th = tb[2] - tb[0], tb[3] - tb[1]
    best, best_area = None, None
    for p in patches:
        if id(p) in ignore or isinstance(p, (Wedge, Spine, FancyArrowPatch)):
            continue
        if getattr(getattr(p, "axes", None), "name", "") == "3d":
            continue  # 3D panes are slanted planes, not boxes around labels
        if getattr(p, "qa_highlight", False):
            continue  # a tint behind part of a text (set by the figure), not its box
        pb = _patch_box(p, r)
        if pb is None or not _inside((cx, cy), pb):
            continue
        if (pb[2] - pb[0]) < 0.6 * tw or (pb[3] - pb[1]) < 0.6 * th:
            continue
        if to_rgba(p.get_facecolor())[3] < 0.05 and to_rgba(p.get_edgecolor())[3] < 0.05:
            continue
        a = _area(pb)
        if best is None or a < best_area:
            best, best_area = (p, pb), a
    return best


def _densify(xy, n=24):
    """Extra points along each straight segment, so a crossing counts."""
    if 1 < len(xy) < 200:
        return np.vstack([np.linspace(a, b, n, endpoint=False) for a, b in zip(xy[:-1], xy[1:])] + [xy[-1:]])
    return xy


def _data_points(ax, exclude, r):
    """Display-space points along everything plotted in an axes, each with
    the radius it is drawn at (a marker's half size, a line's half width), so
    a legend that clips the edge of a marker counts as covering it. Shapes
    drawn as filled outlines (violins, box bodies, filled areas, bands) give
    points along their outline; one spanning most of the axes both ways is a
    background, not data, and is skipped."""
    k = ax.figure.dpi / 72
    axb = _box(ax.get_window_extent(r))
    pts, rad = [], []

    def add(d, radius):
        d = d[np.all(np.isfinite(d), axis=1)]
        if len(d):
            pts.append(d)
            rad.append(np.resize(np.asarray(radius, dtype=float), len(d)))

    def background(d):
        if axb is None or len(d) == 0:
            return False
        w, h = d[:, 0].max() - d[:, 0].min(), d[:, 1].max() - d[:, 1].min()
        return w >= 0.9 * (axb[2] - axb[0]) and h >= 0.9 * (axb[3] - axb[1])

    for ln in ax.get_lines():
        if id(ln) in exclude or not ln.get_visible() or ln.get_alpha() == 0:
            continue
        xy = ln.get_xydata()
        if xy is None or len(xy) == 0:
            continue
        try:
            d = ln.get_transform().transform(_densify(np.asarray(xy, dtype=float)))
        except Exception:
            continue
        marker = ln.get_marker()
        size = ln.get_markersize() / 2 if marker not in (None, "", " ", "None", "none") else 0
        add(d, max(size, ln.get_linewidth() / 2) * k)
    for coll in ax.collections:
        if not coll.get_visible():
            continue
        if isinstance(coll, PathCollection):
            off = coll.get_offsets()
            if off is None or len(off) == 0:
                continue
            try:
                d = coll.get_offset_transform().transform(np.asarray(off, dtype=float))
            except Exception:
                continue
            sizes = coll.get_sizes()
            add(d, np.sqrt(sizes) / 2 * k if len(sizes) else 0)
        elif isinstance(coll, PolyCollection):
            try:
                tr = coll.get_transform()
                for path in coll.get_paths():
                    d = tr.transform(_densify(np.asarray(path.vertices, dtype=float), 8))
                    if not background(d):
                        add(d, 0)
            except Exception:
                continue
    for p in ax.patches:
        # Box bodies, polygons, circles: their outlines. Bars (Rectangles)
        # are judged by area in _legend_cover instead.
        if isinstance(p, Rectangle) or not p.get_visible():
            continue
        try:
            d = p.get_transform().transform(_densify(np.asarray(p.get_path().vertices, dtype=float), 8))
        except Exception:
            continue
        if not background(d):
            add(d, 0)
    if not pts:
        return np.zeros((0, 2)), np.zeros(0)
    return np.vstack(pts), np.concatenate(rad)


def _legend_cover(ax, lg, r):
    lb = _patch_box(lg.get_frame(), r)
    if lb is None:
        return 0, None
    handles = {id(h) for h in getattr(lg, "legend_handles", [])}
    pts, rad = _data_points(ax, handles, r)
    n = 0
    if len(pts):
        n = int(np.sum((pts[:, 0] >= lb[0] - rad) & (pts[:, 0] <= lb[2] + rad)
                       & (pts[:, 1] >= lb[1] - rad) & (pts[:, 1] <= lb[3] + rad)))
    bar = 0.0
    axb = _box(ax.get_window_extent(r))
    for p in ax.patches:
        if not (isinstance(p, Rectangle) and p.get_visible()):
            continue
        fc = to_rgba(p.get_facecolor())
        alpha = fc[3] * (p.get_alpha() if p.get_alpha() is not None else 1.0)
        if alpha <= 0.35:
            continue  # a background tint (axvspan, shaded band), not data
        pb = _patch_box(p, r)
        if not pb:
            continue
        if axb and ((pb[3] - pb[1]) >= 0.9 * (axb[3] - axb[1]) or (pb[2] - pb[0]) >= 0.9 * (axb[2] - axb[0])):
            continue  # spans the whole axes: a region marker
        bar += _area(_inter(lb, pb)) if _area(_inter(lb, pb)) > 0 else 0
    if bar > 0.04 * _area(lb):
        n += int(bar // 50) + 1
    return n, lb


# ------------------------------------------------------------------ panels
def _panels(fig, r):
    """Every visible 2D axes with its box. 3D axes are left out as targets:
    their box is mostly empty margin around the slanted cube."""
    out = []
    for ax in fig.axes:
        if not ax.get_visible() or getattr(ax, "name", "") == "3d":
            continue
        b = _box(ax.get_window_extent(r))
        if b is not None:
            out.append((ax, b))
    return out


def _reaches(a, b, px=2.0):
    """Whether box `a` reaches into box `b` by more than `px` both ways (a
    shared edge or a sub-pixel brush is not an incursion)."""
    o = _inter(a, b)
    return min(o[2] - o[0], o[3] - o[1]) > px


def _neighbours(ax, own_box, panels):
    """The panels beside `ax`: not itself, and not a twin, inset, or overlay
    of it (any panel whose box overlaps its own)."""
    for other, ob in panels:
        if other is ax or (own_box is not None and _area(_inter(ob, own_box)) > 0):
            continue
        yield other, ob


def _legend_place(fig, ax, lg, r, boxes):
    """Where a legend sits, as a list of problems: straddling the edge of its
    panel, running into a neighbouring panel, or covering a label that is
    not its own. `ax` is None for a figure legend."""
    lb = _patch_box(lg.get_frame(), r)
    if not lg.get_frame_on():
        # No visible frame (seaborn's figure legends): the frame's padding is
        # empty space, so judge the entries themselves.
        try:
            lb = _box(lg._legend_box.get_window_extent(r)) or lb
        except Exception:
            pass
    if lb is None:
        return [], None
    out = []
    axb = _box(ax.get_window_extent(r)) if ax is not None else None
    if axb is not None:
        inside = lb[0] >= axb[0] - 1 and lb[1] >= axb[1] - 1 and lb[2] <= axb[2] + 1 and lb[3] <= axb[3] + 1
        if not inside and _area(_inter(lb, axb)) > 0:
            out.append("legend straddles the edge of its panel")
    for _other, ob in _neighbours(ax, axb, _panels(fig, r)):
        if _reaches(lb, ob):
            out.append("legend runs into a neighbouring panel")
            break
    own = {id(t) for t in lg.get_texts()} | {id(lg.get_title())}
    for t, b in boxes:
        if id(t) in own:
            continue
        a = _area(_inter(lb, b))
        if a > 6 and a > 0.08 * _area(b):
            out.append(f"legend covers {t.get_text()[:30]!r}")
    return out, lb


def _owners(fig):
    """Each text that belongs to one panel, mapped to that panel: its titles,
    axis labels, offset text, tick labels, and its own texts."""
    own = {}
    for ax in fig.axes:
        ts = [ax.title, getattr(ax, "_left_title", None), getattr(ax, "_right_title", None), *ax.texts]
        for axis in [ax.xaxis, ax.yaxis] + ([ax.zaxis] if hasattr(ax, "zaxis") else []):
            ts += [axis.label, axis.get_offset_text()]
            for tick in axis.majorTicks + axis.minorTicks:
                ts += [tick.label1, tick.label2]
        for t in ts:
            if t is not None:
                own[id(t)] = ax
    return own


def _spills(fig, r, boxes, upright, skip):
    """A panel's text that reaches into a neighbouring panel."""
    owner = _owners(fig)
    panels = _panels(fig, r)
    out = []
    for t, b in boxes:
        ax = owner.get(id(t))
        if ax is None or id(t) in skip or not upright(t):
            continue
        own = _box(ax.get_window_extent(r))
        for _other, ob in _neighbours(ax, own, panels):
            if _reaches(b, ob):
                out.append(Issue("spill", f"{t.get_text()[:30]!r} reaches into a neighbouring panel", [b, ob]))
                break
    return out


# ------------------------------------------------------------------ arrows
def _arrow_lines(p):
    """An arrow's drawn path in display pixels, as polylines: the shaft
    first, then any head strokes. Curved paths come back flattened."""
    try:
        paths, _ = p._get_path_in_displaycoord()  # exactly what draw() used
    except Exception:
        try:
            paths = p.get_transform().transform_path(p.get_path())
        except Exception:
            return []
    if not isinstance(paths, (list, tuple)):
        paths = [paths]
    out = []
    for path in paths:
        for poly in path.to_polygons(closed_only=False):
            poly = np.asarray(poly, dtype=float)
            poly = poly[np.all(np.isfinite(poly), axis=1)]
            if len(poly) >= 2:
                out.append(poly)
    return out


def _has_head(p):
    """Whether an arrow draws a head at either end ("-" and brackets do not)."""
    try:
        name = type(p.get_arrowstyle()).__name__
    except Exception:
        return True
    if name in ("Simple", "Fancy", "Wedge"):
        return True
    if not name.startswith("Curve") or "Bracket" in name:
        return False
    return name.removeprefix("CurveFilled").removeprefix("Curve") != ""


def _samples(poly, step):
    """Points every `step` pixels along a polyline (both ends included)."""
    seg = np.diff(poly, axis=0)
    keep = np.hypot(seg[:, 0], seg[:, 1]) > 1e-9
    pts = np.vstack([poly[:1], poly[1:][keep]])
    if len(pts) < 2:
        return pts
    d = np.concatenate([[0.0], np.cumsum(np.hypot(*np.diff(pts, axis=0).T))])
    s = np.append(np.arange(0.0, d[-1], step), d[-1])
    return np.column_stack([np.interp(s, d, pts[:, 0]), np.interp(s, d, pts[:, 1])])


def _cross_points(a, b):
    """Every point where polyline `a` crosses polyline `b` (all segment pairs)."""
    p, dp = a[:-1, None, :], np.diff(a, axis=0)[:, None, :]
    q, dq = b[None, :-1, :], np.diff(b, axis=0)[None, :, :]
    den = dp[..., 0] * dq[..., 1] - dp[..., 1] * dq[..., 0]
    w = q - p
    with np.errstate(divide="ignore", invalid="ignore"):
        t = (w[..., 0] * dq[..., 1] - w[..., 1] * dq[..., 0]) / den
        u = (w[..., 0] * dp[..., 1] - w[..., 1] * dp[..., 0]) / den
    hit = (np.abs(den) > 1e-9) & (t >= 0) & (t <= 1) & (u >= 0) & (u <= 1)
    i, j = np.nonzero(hit)
    return p[i, 0] + t[i, j][:, None] * dp[i, 0]


def _seg_dist(pts, poly):
    """Distance from each point to the nearest segment of a polyline."""
    a, d = poly[:-1], np.diff(poly, axis=0)
    dd = np.maximum((d ** 2).sum(axis=1), 1e-12)
    rel = pts[:, None, :] - a[None, :, :]
    t = np.clip((rel * d[None]).sum(axis=2) / dd[None], 0, 1)
    near = a[None] + t[..., None] * d[None]
    return np.sqrt(((pts[:, None, :] - near) ** 2).sum(axis=2)).min(axis=1)


def _arrow_issues(fig, arrows, boxes, upright, scale):
    """Arrows judged by their drawn path. Returns (issues, ids of the labels
    an arrow was found running through, so the pixel crossing test does not
    report them a second time)."""
    px = 1.0 / scale  # one lesson-column pixel, in figure pixels
    owner = {id(a.arrow_patch): a for a in fig.findobj(Annotation) if getattr(a, "arrow_patch", None) is not None}
    info = []
    for p in arrows:
        lines = _arrow_lines(p)
        if not lines:
            continue
        pts = np.vstack(lines)
        tail0 = lines[0][0]
        tip = pts[np.argmax(np.hypot(*(pts - tail0).T))]      # the far end (a head's apex)
        tail = pts[np.argmax(np.hypot(*(pts - tip).T))]       # and back again
        own = owner.get(id(p))
        label = f"from {own.get_text()[:24]!r}" if own is not None and own.get_text().strip() else ""
        shaft = max(lines, key=lambda l: np.hypot(*np.diff(l, axis=0).T).sum())
        info.append(dict(p=p, lines=lines, shaft=shaft, tip=tip, tail=tail, own=own,
                         name=f"arrow {label}".strip(),
                         bbox=(pts[:, 0].min(), pts[:, 1].min(), pts[:, 0].max(), pts[:, 1].max())))
    out, hit = [], set()
    end_r, gap, run = ARROW_END_PX * px, ARROW_GAP_PX * px, ARROW_RUN_PX * px
    for a in info:
        length = float(np.hypot(*(a["tip"] - a["tail"])))
        if _has_head(a["p"]) and length < MIN_ARROW_PX * px:
            out.append(Issue("arrow", f"{a['name']} is {length * scale:.0f}px long in the lesson column: squashed "
                             f"(needs {MIN_ARROW_PX:.0f}px)", [a["bbox"]]))
        along = _samples(a["shaft"], max(1.0, 0.5 * px))
        for t, b in boxes:
            if a["own"] is t or not upright(t):
                continue
            bp = t.get_bbox_patch()
            if bp is not None and to_rgba(bp.get_facecolor())[3] >= 0.8:
                continue  # an opaque label box hides whatever runs under it
            w, h = b[2] - b[0], b[3] - b[1]
            core = (b[0] + 0.03 * w, b[1] + 0.12 * h, b[2] - 0.03 * w, b[3] - 0.12 * h)
            inside = (along[:, 0] >= core[0]) & (along[:, 0] <= core[2]) & (along[:, 1] >= core[1]) & (along[:, 1] <= core[3])
            if not inside.any():
                continue
            where = ("ends inside" if _inside(a["tip"], core) else
                     "starts inside" if _inside(a["tail"], core) else "runs through")
            out.append(Issue("arrow", f"{a['name']} {where} {t.get_text()[:30]!r}", [b, a["bbox"]]))
            hit.add(id(t))
    for i in range(len(info)):
        for j in range(i + 1, len(info)):
            a, b = info[i], info[j]
            A, B = a["bbox"], b["bbox"]
            if A[0] > B[2] + gap or B[0] > A[2] + gap or A[1] > B[3] + gap or B[1] > A[3] + gap:
                continue
            ends = np.array([a["tip"], a["tail"], b["tip"], b["tail"]])
            crossed = None
            for la in a["lines"]:
                for lb in b["lines"]:
                    for c in _cross_points(la, lb):
                        if np.hypot(*(ends - c).T).min() > end_r:
                            crossed = c
                            break
                    if crossed is not None:
                        break
                if crossed is not None:
                    break
            if crossed is not None:
                x, y = crossed
                out.append(Issue("arrow", f"{a['name']} crosses {b['name']}", [(x - 6, y - 6, x + 6, y + 6)]))
                continue
            # Running together: a stretch of one shaft lying on the other.
            s = _samples(a["shaft"], max(1.0, 0.5 * px))
            far = np.hypot(*(s[:, None, :] - ends[None, :2, :]).transpose(2, 0, 1)).min(axis=1) > end_r
            close = (_seg_dist(s, b["shaft"]) < gap) & far
            if close.any():
                best = cur = 0
                for c in close:
                    cur = cur + 1 if c else 0
                    best = max(best, cur)
                if best * max(1.0, 0.5 * px) > run:
                    out.append(Issue("arrow", f"{a['name']} runs on top of {b['name']}", [a["bbox"], b["bbox"]]))
    return out, hit


# ------------------------------------------------------------------ checks
def extra_artists(fig):
    """Labels the tight crop must also keep (set by the "clipped" repair);
    pass to savefig as `bbox_extra_artists`."""
    return getattr(fig, "_cortex_extra", None)


def check(fig):
    texts, patches, arrows, r = _drawn(fig)
    buf = np.asarray(fig.canvas.buffer_rgba())
    issues, fixes = [], []
    ignore = {id(fig.patch), *(id(ax.patch) for ax in fig.axes)}
    legends = [(ax, ax.get_legend()) for ax in fig.axes if ax.get_legend() is not None]
    fig_legends = list(getattr(fig, "legends", []))
    frames = {id(lg.get_frame()) for _, lg in legends} | {id(lg.get_frame()) for lg in fig_legends}
    scale = min(1.0, COLUMN_PX / max(1.0, fig.get_size_inches()[0] * fig.dpi))
    boxes = [(t, b) for t in texts for b in [_text_box(t, r)] if b is not None]
    legend_texts = {id(t) for lg in [lg for _, lg in legends] + fig_legends for t in [*lg.get_texts(), lg.get_title()]}
    # The axis-aligned box of text set at an odd angle (3D axis labels, slanted
    # ticks) is far larger than the text, so it is left out of overlap tests.
    upright = lambda t: abs(((t.get_rotation() + 45) % 90) - 45) < 1  # noqa: E731

    # clipped: text the tight crop would cut (3D axis labels are missed by it)
    try:
        tb = fig.get_tightbbox(r, bbox_extra_artists=extra_artists(fig))
        crop = (tb.x0 * fig.dpi, tb.y0 * fig.dpi, tb.x1 * fig.dpi, tb.y1 * fig.dpi)
    except Exception:
        crop = None
    clipped = []
    if crop:
        for t, b in boxes:
            cut = max(crop[0] - b[0], b[2] - crop[2], crop[1] - b[1], b[3] - crop[3])
            if cut > 1:
                clipped.append(t)
                issues.append(Issue("clipped", f"{t.get_text()[:30]!r} would be cut by {cut:.0f}px at the edge", [b]))
    if clipped:
        fixes.append(("clipped", clipped))

    sup = getattr(fig, "_suptitle", None)
    for i in range(len(boxes)):
        ti, bi = boxes[i]
        if not upright(ti):
            continue
        for j in range(i + 1, len(boxes)):
            tj, bj = boxes[j]
            if not upright(tj):
                continue
            ov = _inter(bi, bj)
            a = _area(ov)
            if a > 6 and a > 0.08 * min(_area(bi), _area(bj)):
                issues.append(Issue("overlap", f"{ti.get_text()[:30]!r} overlaps {tj.get_text()[:30]!r}", [bi, bj]))
                if sup is not None and sup in (ti, tj):
                    # The figure title sits on a panel title: lift it clear.
                    other = bj if ti is sup else bi
                    fixes.append(("suptitle", sup, other[3] - (bi if ti is sup else bj)[1] + 6))

    for t, b in boxes:
        cont = _container(b, patches, r, ignore)
        # Legend entries live in the legend's own frame; any other patch
        # under them (a shaded band) is not their box.
        if cont is not None and id(cont[0]) not in frames and id(t) not in legend_texts and t.get_rotation() % 180 == 0:
            pb = cont[1]
            spill = max(pb[0] - b[0], b[2] - pb[2], pb[1] - b[1], b[3] - pb[3])
            if spill > 1.5:
                issues.append(Issue("overflow", f"{t.get_text()[:30]!r} spills {spill:.0f}px out of its box", [b, pb]))
                fixes.append(("overflow", t, pb))
        fg = to_rgba(t.get_color())
        bg = _background(buf, b, fg)
        need = 3.0 if _large(t) else 4.5
        cr = contrast(fg, bg)
        if cr < need:
            issues.append(Issue("contrast", f"{t.get_text()[:30]!r} is {cr:.1f}:1 on its background (needs {need}:1)", [b]))
            fill = cont[0] if cont is not None and id(cont[0]) not in frames and to_rgba(cont[0].get_facecolor())[3] >= 0.5 else None
            fixes.append(("contrast", t, bg, need, fill))
        size_px = t.get_fontsize() * fig.dpi / 72 * scale
        if size_px < MIN_PX:
            issues.append(Issue("size", f"{t.get_text()[:30]!r} renders at {size_px:.1f}px in the lesson column", [b], "warn"))

    for ax, lg in legends:
        n, lb = _legend_cover(ax, lg, r)
        if n > 0:
            issues.append(Issue("legend", f"legend covers {n} plotted points", [lb]))
        place, pb = _legend_place(fig, ax, lg, r, boxes)
        issues.extend(Issue("legend", msg, [pb]) for msg in place)
        if n > 0 or place:
            fixes.append(("legend", ax, lg, boxes))
    for lg in fig_legends:
        # A figure legend has no panel to move within: reported, not moved.
        place, pb = _legend_place(fig, None, lg, r, boxes)
        issues.extend(Issue("legend", msg, [pb]) for msg in place)

    arrow_issues, through = _arrow_issues(fig, arrows, boxes, upright, scale)
    issues.extend(arrow_issues)
    issues.extend(_spills(fig, r, boxes, upright, legend_texts))
    issues.extend(_crossings(fig, boxes, upright, through))
    return issues, fixes


def _crossings(fig, boxes, upright, skip=frozenset()):
    """Lines, arrows, and shapes that run through a label.

    The figure is drawn once more with every label's glyphs transparent;
    inside each line of each label (2% in from the sides, 14% from the top and
    bottom) the most common colour is its background, and pixels that differ
    from it strongly are something else drawn there: an arrow through a word,
    a line under it. Faint marks (grid lines, light tints) are ignored."""
    # Make the glyphs transparent rather than hiding the artists: a hidden
    # Annotation would take its arrow with it, and arrows are exactly what
    # this check must see (a label's own background box stays, too).
    saved = [(t, t.get_color()) for t, _ in boxes]
    for t, _ in saved:
        t.set_color((0, 0, 0, 0))
    try:
        fig.canvas.draw()
        bare = np.asarray(fig.canvas.buffer_rgba())[:, :, :3].astype(int).copy()
    finally:
        for t, c in saved:
            t.set_color(c)
        fig.canvas.draw()
    h = bare.shape[0]
    out = []
    for t, b in boxes:
        if not upright(t) or id(t) in skip:
            continue  # (skip: an arrow already reported running through it)
        # Each line of a multi-line label is its own band, so one stroke
        # through a big block of text still stands out against its band.
        n_lines = max(1, t.get_text().count("\n") + 1)
        w, band = b[2] - b[0], (b[3] - b[1]) / n_lines
        # Almost the full width (lines often clip a label's first or last
        # word); a small vertical inset keeps the next line's ascenders out.
        x0, x1 = int(b[0] + 0.02 * w), int(b[2] - 0.02 * w)
        if x1 - x0 < 4:
            continue
        hit = False
        for k in range(n_lines):
            top = b[3] - k * band
            y0, y1 = int(h - (top - 0.14 * band)), int(h - (top - band + 0.14 * band))
            if y1 - y0 < 3:
                continue
            region = bare[max(0, y0):max(0, y1), max(0, x0):max(0, x1)].reshape(-1, 3)
            if len(region) == 0:
                continue
            vals, counts = np.unique(region // 8, axis=0, return_counts=True)
            bg = vals[np.argmax(counts)] * 8 + 4
            foreign = int(np.sum(np.abs(region - bg).max(axis=1) > 70))
            if foreign > max(25, 0.006 * len(region)):
                hit = True
                break
        if hit:
            out.append(Issue("crossing", f"a line or shape runs through {t.get_text()[:30]!r}", [b]))
    return out


# ------------------------------------------------------------------ repairs
def _fix_contrast(t, bg, need, fill=None):
    """Move the text colour toward ink (or white on a dark fill) until it
    passes. A mid-tone box (say white on a mid blue) can fail both ways; then
    the box itself is deepened behind light text, or lightened behind dark
    text, in small steps, keeping its hue."""
    fg = to_rgba(t.get_color())
    target = WHITE if contrast(WHITE, bg) > contrast(INK, bg) else INK
    for k in range(1, 11):
        c = _mix(fg, target, k / 10)
        if contrast(c, bg) >= need:
            t.set_color(c)
            return True
    t.set_color(target)
    if fill is None:
        return contrast(target, bg) >= need
    fc = to_rgba(fill.get_facecolor())
    alpha = fill.get_alpha()  # an artist alpha overrides the colour's own
    if alpha is not None and alpha < 1:
        # A see-through fill washes the palette colour out toward white; the
        # colour itself at full strength often passes, so try that first.
        solid = (*fc[:3], 1.0)
        for c in (WHITE, INK):
            if contrast(c, solid) >= need:
                fill.set_alpha(None)
                fill.set_facecolor(solid)
                t.set_color(c)
                return True
    toward = INK if target == WHITE else WHITE
    # At most a 15% shift: past that the palette turns muddy, and the figure
    # needs a redesign (lighter fills with ink text), not a silent repair.
    for k in range(1, 4):
        c = _mix(_flat(fc), toward, k * 0.05)
        seen = _flat((*c[:3], alpha)) if alpha is not None else c
        if contrast(target, seen) >= need:
            fill.set_facecolor((*c[:3], 1.0))
            return True
    return False


def _fix_overflow(fig, t, pb):
    size0 = getattr(t, "_cortex_size0", t.get_fontsize())
    t._cortex_size0 = size0
    r = fig.canvas.get_renderer()
    size = t.get_fontsize()
    while size - 0.5 >= 0.75 * size0:
        size -= 0.5
        t.set_fontsize(size)
        b = _text_box(t, r)
        if b and max(pb[0] - b[0], b[2] - pb[2], pb[1] - b[1], b[3] - pb[3]) <= 1.5:
            return True
    return False


_LOCS = ["upper right", "upper left", "lower left", "lower right", "center right", "center left", "upper center", "lower center"]


def _fix_legend(fig, ax, lg, boxes):
    """Try each inside spot and keep the best: a placement problem (over a
    label, over another panel, across the panel's edge) outweighs any
    amount of covered data. `boxes` are the figure's text boxes; only the
    legend's own entries move, and those are left out of the test."""
    best, best_n = None, None
    for loc in _LOCS:
        lg.set_loc(loc)
        fig.canvas.draw()
        r = fig.canvas.get_renderer()
        n, _ = _legend_cover(ax, lg, r)
        n += 1000 * len(_legend_place(fig, ax, lg, r, boxes)[0])
        if best_n is None or n < best_n:
            best, best_n = loc, n
        if n == 0:
            break
    lg.set_loc(best)
    return best_n == 0


def run(fig):
    """Check, repair, and re-check a figure. Returns (passed, fixed, issues)."""
    fixed = set()
    issues, fixes = check(fig)
    for _round in range(3):
        if not fixes:
            break
        changed = False
        for f in fixes:
            if f[0] == "contrast":
                changed |= _fix_contrast(f[1], f[2], f[3], f[4])
                fixed.add(f"contrast {f[1].get_text()[:30]!r}")
            elif f[0] == "overflow":
                changed |= _fix_overflow(fig, f[1], f[2])
                fixed.add(f"shrunk {f[1].get_text()[:30]!r}")
            elif f[0] == "legend":
                changed |= _fix_legend(fig, f[1], f[2], f[3])
                fixed.add("legend moved")
            elif f[0] == "clipped":
                keep = extra_artists(fig) or []
                fig._cortex_extra = keep + [t for t in f[1] if t not in keep]
                changed = True
                fixed.add("crop widened to keep every label")
            elif f[0] == "suptitle":
                x, y = f[1].get_position()
                f[1].set_y(y + f[2] / (fig.get_size_inches()[1] * fig.dpi))
                changed = True
                fixed.add("figure title lifted")
        issues, fixes = check(fig)
        if not changed:
            break
    return not any(i.severity == "fail" for i in issues), sorted(fixed), issues


def outline(fig, issues):
    """Draw red frames around the failing areas (for the review copy). Boxes
    are converted to figure fractions so the tight-bbox crop moves them too."""
    inv = fig.transFigure.inverted()
    for i in issues:
        if i.severity != "fail":
            continue
        for b in i.boxes:
            if b:
                (x0, y0), (x1, y1) = inv.transform([(b[0] - 3, b[1] - 3), (b[2] + 3, b[3] + 3)])
                fig.add_artist(Rectangle((x0, y0), x1 - x0, y1 - y0, transform=fig.transFigure,
                                         fill=False, ec="#D64550", lw=1.6, zorder=1000))


def record(name, passed, fixed, issues):
    os.makedirs(REVIEW_DIR, exist_ok=True)
    data = {}
    if os.path.exists(REPORT):
        try:
            with open(REPORT, encoding="utf-8") as f:
                data = json.load(f)
        except Exception:
            data = {}
    data[name] = {
        "passed": passed,
        "fixed": fixed,
        "issues": [{"kind": i.kind, "detail": i.detail, "severity": i.severity} for i in issues],
    }
    with open(REPORT, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=1, sort_keys=True)


# ------------------------------------------------------------------ contact sheet
def sheet(files, out_prefix, cols=4, rows=4, cell=(480, 330)):
    """Figures on numbered pages (contact-sheet-1.png, ...), for the visual
    check: failures framed red, repaired figures labelled in amber."""
    from PIL import Image, ImageDraw, ImageFont
    report = {}
    if os.path.exists(REPORT):
        with open(REPORT, encoding="utf-8") as f:
            report = json.load(f)
    try:
        font = ImageFont.truetype(os.path.join(HERE, "fonts", "OverusedGrotesk-Medium.ttf"), 15)
    except Exception:
        font = ImageFont.load_default()
    W, H = cell
    per = cols * rows
    pages = []
    for p0 in range(0, len(files), per):
        chunk = files[p0:p0 + per]
        n_rows = (len(chunk) + cols - 1) // cols
        page = Image.new("RGB", (cols * W, n_rows * (H + 26)), "white")
        d = ImageDraw.Draw(page)
        for k, path in enumerate(chunk):
            im = Image.open(path).convert("RGB")
            im.thumbnail((W - 14, H - 14))
            x, y = (k % cols) * W, (k // cols) * (H + 26)
            page.paste(im, (x + (W - im.width) // 2, y + 7))
            name = os.path.basename(path)
            rep = report.get(name)
            bad = rep is not None and not rep["passed"]
            mended = rep is not None and rep["passed"] and rep["fixed"]
            colour = (214, 69, 80) if bad else (169, 106, 18) if mended else (31, 35, 48)
            d.text((x + 8, y + H + 3), name[:48], fill=colour, font=font)
            if bad:
                d.rectangle([x + 2, y + 2, x + W - 3, y + H + 22], outline=(214, 69, 80), width=3)
        out = f"{out_prefix}-{len(pages) + 1}.png"
        page.save(out)
        pages.append(out)
    return pages


def changed_figures(root=None):
    """Lesson figures (content/*/ASSETS/*.png) that differ from the last
    commit or are new, each with its committed bytes (None when new), via git.
    Deleted figures are left out: there is nothing to look at."""
    import subprocess
    root = root or os.path.dirname(HERE)

    def git(*args):
        return subprocess.run(["git", *args], cwd=root, capture_output=True)

    listed = git("diff", "--name-only", "-z", "HEAD", "--", "content").stdout.split(b"\0")
    listed += git("ls-files", "--others", "--exclude-standard", "-z", "--", "content").stdout.split(b"\0")
    out = []
    for raw in listed:
        rel = raw.decode("utf-8")
        path = os.path.join(root, rel)
        if not rel.lower().endswith(".png") or "/ASSETS/" not in rel or not os.path.exists(path):
            continue
        before = git("show", f"HEAD:{rel}")
        out.append((path, before.stdout if before.returncode == 0 else None))
    return out


def side_by_side(pairs, folder):
    """One image per changed figure: its committed version beside the new one
    (a new figure stands alone), saved under the figure's own name so the
    contact sheet still finds its QA record. Open these for full size."""
    from io import BytesIO
    from PIL import Image, ImageDraw, ImageFont
    os.makedirs(folder, exist_ok=True)
    files = []
    for path, before in pairs:
        panes = [("after" if before else "new", Image.open(path).convert("RGB"))]
        if before:
            panes.insert(0, ("before", Image.open(BytesIO(before)).convert("RGB")))
        gap = 48
        width = sum(im.width for _, im in panes) + gap * (len(panes) - 1)
        # Labels sized to the image, so they stay legible on the sheet.
        size = max(28, round(width / 55))
        try:
            font = ImageFont.truetype(os.path.join(HERE, "fonts", "OverusedGrotesk-Medium.ttf"), size)
        except Exception:
            font = ImageFont.load_default()
        top = size + 20
        page = Image.new("RGB", (width, top + max(im.height for _, im in panes)), "white")
        d = ImageDraw.Draw(page)
        x = 0
        for label, im in panes:
            d.text((x + 4, 6), label, fill=(98, 101, 111), font=font)
            page.paste(im, (x, top))
            x += im.width + gap
        out = os.path.join(folder, os.path.basename(path))
        page.save(out)
        files.append(out)
    return files


if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1 and sys.argv[1] == "sheet":
        # python ASSETS/figure_qa.py sheet [--repaired | --changed] [folder ...]
        #   --repaired   only figures the last run repaired or failed
        #   --changed    only figures that differ from the last commit (git),
        #                each beside its committed version (compare-sheet-N.png)
        args = sys.argv[2:]
        repaired_only = "--repaired" in args
        if "--changed" in args:
            pairs = changed_figures()
            if not pairs:
                print("no lesson figure differs from the last commit")
                sys.exit(0)
            os.makedirs(REVIEW_DIR, exist_ok=True)
            files = side_by_side(pairs, os.path.join(REVIEW_DIR, "compare"))
            for p in sheet(files, os.path.join(REVIEW_DIR, "compare-sheet"), cols=2, rows=4, cell=(960, 360)):
                print(p)
            sys.exit(0)
        args = [a for a in args if a != "--repaired"]
        content = os.environ.get("CONTENT_ROOT", os.path.join(os.path.dirname(HERE), "content"))
        folders = args or sorted(
            os.path.join(content, d, "ASSETS") for d in os.listdir(content) if os.path.isdir(os.path.join(content, d, "ASSETS"))
        )
        files = [os.path.join(fo, fn) for fo in folders for fn in sorted(os.listdir(fo)) if fn.lower().endswith(".png")]
        if repaired_only:
            with open(REPORT, encoding="utf-8") as f:
                report = json.load(f)
            keep = {n for n, r in report.items() if r["fixed"] or not r["passed"]}
            files = [f for f in files if os.path.basename(f) in keep]
        os.makedirs(REVIEW_DIR, exist_ok=True)
        for p in sheet(files, os.path.join(REVIEW_DIR, "contact-sheet")):
            print(p)
