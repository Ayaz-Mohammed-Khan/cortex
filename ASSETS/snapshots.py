"""Seaborn snapshots: re-draw a lesson's static cell images and check them.

A seaborn lesson shows the output of each `# cortex:norun` cell as a static
image: `![...](./ASSETS/sb_name.png)` right below the cell, then the caption
"*Static snapshot of the cell above, drawn locally with seaborn X.*". These
images are the library's own output in its default look, so, unlike the
Cortex-styled figures from generate_diagrams.py, they are never restyled or
auto-repaired: a snapshot must be exactly what the reader's copy of the cell
draws. When one fails, the fix goes into the lesson's code (so the reader's
code improves as well), and then the snapshot is drawn again.

Each lesson's Python cells run in order in one namespace, as a reader would
run them; `cortex_data()` reads the bundled datasets from public/datasets.
Every figure a snapshot cell leaves open is checked with figure_qa.check for
layout problems (overlap, crossing, overflow, clipped, legend, arrow, spill);
no repairs are applied. Contrast is left out: seaborn picks its own colours
(a heatmap's annotation colour, a palette), and those are part of what the
snapshot shows the reader.

  python ASSETS/snapshots.py                 check every snapshot, write none
  python ASSETS/snapshots.py --write NAME..  re-draw the named snapshots

A snapshot is written only when it passes; a failing one goes to
ASSETS/_review/<name>.png with the problems outlined.
"""

from __future__ import annotations

import contextlib
import io
import json
import os
import re
import sys

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import pandas as pd  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CONTENT = os.path.join(ROOT, "content")
DATASETS = os.path.join(ROOT, "public", "datasets")
sys.path.insert(0, HERE)
import figure_qa  # noqa: E402

CAPTION = re.compile(r"^\*Static snapshot of the cell above, drawn locally with seaborn")
IMAGE = re.compile(r"^!\[[^\]]*\]\(\./ASSETS/([\w-]+)\.png\)\s*$")
DPI = 100  # the snapshots' resolution (they show the library's defaults)

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass


def _datasets():
    with open(os.path.join(DATASETS, "manifest.json"), encoding="utf-8") as f:
        return {d["name"]: d["file"] for d in json.load(f)["datasets"]}


def lesson_cells(md_path):
    """Every Python cell of a lesson in order, as (code, snapshot name or None)."""
    lines = open(md_path, encoding="utf-8").read().split("\n")
    out, i = [], 0
    while i < len(lines):
        if not lines[i].startswith("```python"):
            i += 1
            continue
        j = i + 1
        while j < len(lines) and lines[j].strip() != "```":
            j += 1
        code = "\n".join(lines[i + 1:j])
        k = j + 1
        while k < len(lines) and not lines[k].strip():
            k += 1
        name = None
        m = IMAGE.match(lines[k]) if k < len(lines) else None
        c = k + 1
        while c < len(lines) and not lines[c].strip():
            c += 1
        if m and c < len(lines) and CAPTION.match(lines[c]):
            name = m.group(1)
        out.append((code, name))
        i = j + 1
    return out


def _run(code, ns):
    show = plt.show
    plt.show = lambda *a, **k: None  # the snapshot is taken from the open figure
    try:
        with contextlib.redirect_stdout(io.StringIO()):  # the cells' own prints
            exec(compile(code, "<cell>", "exec"), ns)
        return None
    except Exception as e:  # a cell that teaches an error, or a broken one
        return f"{type(e).__name__}: {e}"
    finally:
        plt.show = show


def main(argv):
    write = "--write" in argv
    names = {a for a in argv if not a.startswith("--")}
    if write and not names:
        sys.exit("--write needs the snapshot names to re-draw")
    files = _datasets()

    def cortex_data(name, **kw):
        return pd.read_csv(os.path.join(DATASETS, files[name]), **kw)

    failed = 0
    for track in sorted(os.listdir(CONTENT)):
        folder = os.path.join(CONTENT, track)
        if not os.path.isdir(folder):
            continue
        for fn in sorted(os.listdir(folder)):
            if not fn.endswith(".md"):
                continue
            cells = lesson_cells(os.path.join(folder, fn))
            if not any(n for _, n in cells):
                continue
            ns = {"__name__": "__main__", "cortex_data": cortex_data}
            for code, name in cells:
                plt.close("all")
                matplotlib.rcdefaults()  # a theme set by one cell must not leak into the next
                matplotlib.use("Agg")
                err = _run(code, ns)
                if name is None or (names and name not in names):
                    continue
                nums = plt.get_fignums()
                if err or not nums:
                    failed += 1
                    print(f"FAIL  {name}.png  ({err or 'the cell drew no figure'})")
                    continue
                fig = plt.figure(nums[-1])
                issues, _ = figure_qa.check(fig)
                issues = [i for i in issues if i.kind != "contrast"]
                bad = [i for i in issues if i.severity == "fail"]
                figure_qa.record(f"{name}.png", not bad, [], issues)
                if bad:
                    failed += 1
                    os.makedirs(figure_qa.REVIEW_DIR, exist_ok=True)
                    figure_qa.outline(fig, bad)
                    fig.savefig(os.path.join(figure_qa.REVIEW_DIR, f"{name}.png"), dpi=DPI, bbox_inches="tight")
                    print(f"FAIL  {name}.png  (see ASSETS/_review/{name}.png)")
                    for i in bad:
                        print(f"        {i.kind}: {i.detail}")
                    continue
                if write:
                    fig.savefig(os.path.join(folder, "ASSETS", f"{name}.png"), dpi=DPI, bbox_inches="tight")
                    print(f"wrote {name}.png")
                else:
                    print(f"ok    {name}.png")
    plt.close("all")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
