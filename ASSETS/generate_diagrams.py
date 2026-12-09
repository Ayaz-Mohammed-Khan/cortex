"""
Generates all diagrams used in the Cortex markdown notes.

Each PNG is written into the ASSETS/ folder of the roadmap track that uses it,
e.g. content/01 - Descriptive Statistics/ASSETS/, so every note's category owns
its own images. See IMAGE_FOLDERS below for the image -> track mapping.

Track folders follow Cortex's `NN - Track Name` convention under content/. The
`_track()` helper resolves a track to its existing numbered folder (matching on
the clean name after the NN prefix); if no folder exists yet it creates one with
the preferred prefix passed in, so the script works before a track is authored.

Run:  python generate_diagrams.py
"""

import os
import re
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.patches import Circle, Polygon, Rectangle
from scipy import stats

# ----------------------------------------------------------------------------- setup
# Cortex content root, resolved relative to this file (ASSETS/ -> repo root).
_REPO_ROOT = os.path.dirname(os.path.dirname(__file__))
_CONTENT = os.environ.get("CONTENT_ROOT", os.path.join(_REPO_ROOT, "content"))

_PREFIX_RE = re.compile(r"^\s*\d+\s*[-_.]\s*")


def _display_name(folder_name):
    """Strip the leading `NN -` order prefix to get a track's clean name."""
    return _PREFIX_RE.sub("", folder_name).strip()


def _track(track_name, preferred_prefix):
    """Return the ASSETS/ path for a roadmap track under content/.

    Finds the existing `NN - <track_name>` folder by matching the clean display
    name (case-insensitive), so already-authored tracks resolve to their real
    folder regardless of the number. If none exists, creates
    `<preferred_prefix> - <track_name>` so figures still have a home before the
    track's notes are written.
    """
    target = track_name.casefold()
    if os.path.isdir(_CONTENT):
        for name in os.listdir(_CONTENT):
            if os.path.isdir(os.path.join(_CONTENT, name)) and \
                    _display_name(name).casefold() == target:
                return os.path.join(_CONTENT, name, "ASSETS")
    folder = f"{preferred_prefix} - {track_name}"
    return os.path.join(_CONTENT, folder, "ASSETS")


# Roadmap track ASSETS/ folders. The clean track names match `Step.label` in
# src/data/roadmap.ts; the numbers are the fallback prefix used only if a track
# folder does not exist yet. The three statistics tracks already exist and
# resolve to their real 01/02/03 folders.
_DESCRIPTIVE = _track("Descriptive Statistics", "06")
_PROBABILITY = _track("Probability Distributions", "07")
_INFERENTIAL = _track("Inferential Statistics", "08")
_LINEAR_ALGEBRA = _track("Linear Algebra", "09")
_PYTHON = _track("Python Foundations", "01")
_OOP = _track("OOP & Advanced Python", "02")
_REGRESSION = _track("Regression", "10")
# ML-fundamentals figures now live with the Machine Learning Fundamentals note,
# which leads the Regression track, so they resolve to the same 10 folder.
_ML_FUNDAMENTALS = _track("Regression", "10")
_NUMPY = _track("NumPy & Pandas", "03")
_VIZ = _track("EDA & Visualization", "04")

# Which track ASSETS/ folder each image belongs in. The statistics images are
# split across the three Cortex statistics tracks to match where each note lives.
IMAGE_FOLDERS = {
    # Descriptive Statistics
    "mean_median_outlier.png": _DESCRIPTIVE, "boxplot_anatomy.png": _DESCRIPTIVE,
    "histogram_shapes.png": _DESCRIPTIVE, "covariance_quadrants.png": _DESCRIPTIVE,
    "correlation_scatter.png": _DESCRIPTIVE,
    # Probability Distributions
    "pmf_vs_pdf.png": _PROBABILITY, "pdf_area.png": _PROBABILITY,
    "kde_concept.png": _PROBABILITY, "pdf_cdf.png": _PROBABILITY,
    "normal_distribution.png": _PROBABILITY, "normal_parameters.png": _PROBABILITY,
    "empirical_rule.png": _PROBABILITY, "skewness.png": _PROBABILITY,
    "kurtosis.png": _PROBABILITY, "qq_plot.png": _PROBABILITY,
    "uniform_distribution.png": _PROBABILITY, "lognormal_distribution.png": _PROBABILITY,
    "pareto_distribution.png": _PROBABILITY, "transformation.png": _PROBABILITY,
    "bernoulli_pmf.png": _PROBABILITY, "binomial_shapes.png": _PROBABILITY,
    "binomial_simulation.png": _PROBABILITY,
    # Inferential Statistics
    "clt_convergence.png": _INFERENTIAL, "confidence_interval.png": _INFERENTIAL,
    "t_vs_normal.png": _INFERENTIAL, "tailed_tests.png": _INFERENTIAL,
    "type1_type2.png": _INFERENTIAL, "pvalue_area.png": _INFERENTIAL,
    "chi_square.png": _INFERENTIAL, "f_distribution.png": _INFERENTIAL,
    "anova_variance.png": _INFERENTIAL,
    # Linear Algebra (tensors, vectors, matrices)
    "vector_components.png": _LINEAR_ALGEBRA,
    "dot_product_geometry.png": _LINEAR_ALGEBRA, "hyperplane.png": _LINEAR_ALGEBRA,
    "linear_transformation.png": _LINEAR_ALGEBRA, "matrix_composition.png": _LINEAR_ALGEBRA,
    "determinant_area.png": _LINEAR_ALGEBRA,
    # Machine Learning Fundamentals (leads the Regression track)
    "mean_centering.png": _ML_FUNDAMENTALS,
    "ml_vs_dl_data.png": _ML_FUNDAMENTALS, "instance_vs_model.png": _ML_FUNDAMENTALS,
    "regression_vs_classification.png": _ML_FUNDAMENTALS, "clustering_example.png": _ML_FUNDAMENTALS,
    "overfitting_underfitting.png": _ML_FUNDAMENTALS,
    # Python Foundations: time complexity
    "complexity_classes.png": _PYTHON,
    # Regression
    "linear_regression_line.png": _REGRESSION,
    "residuals_vertical.png": _REGRESSION,
    "mlr_plane.png": _REGRESSION,
    "mae_vs_mse_outlier.png": _REGRESSION,
    "r2_variance_explained.png": _REGRESSION,
    "convex_vs_nonconvex.png": _REGRESSION,
    "derivative_slope.png": _REGRESSION,
    "gradient_descent_steps.png": _REGRESSION,
    "gd_parabola_descent.png": _REGRESSION,
    "learning_rate_effect.png": _REGRESSION,
    "gd_variants_paths.png": _REGRESSION,
    "regression_variance_decomposition.png": _REGRESSION,
    "f_test_rejection_region.png": _REGRESSION,
    "polynomial_underfit_vs_fit.png": _REGRESSION,
    "polynomial_degree_tradeoff.png": _REGRESSION,
    "residual_plot_linearity.png": _REGRESSION,
    "residual_normality_check.png": _REGRESSION,
    "homoscedasticity_vs_hetero.png": _REGRESSION,
    "multicollinearity_correlation_heatmap.png": _REGRESSION,
    "multicollinearity_confidence_band.png": _REGRESSION,
    # NumPy & Pandas
    "resample_up_down.png": _NUMPY,
    "rolling_window.png": _NUMPY,
    # EDA & Visualization
    "matplotlib_figure_anatomy.png": _VIZ,
}

# Fallback for any new image not yet mapped above.
_FALLBACK = os.path.join(os.path.dirname(__file__), "distributions")

for _folder in set(IMAGE_FOLDERS.values()):
    os.makedirs(_folder, exist_ok=True)

# ------------------------------------------------------------ Cortex figure style
# One design system for every figure, matching the site: the site's UI face
# (Overused Grotesk) and code face (JetBrains Mono), a palette tuned to the
# site's ink accent, warm-grey rules, and no pure black anywhere. The fonts are
# static instances of the site's own web fonts (ASSETS/fonts, OFL licensed), so
# figures look the same on any machine that runs this script. Glyphs those
# Latin subsets lack (Greek, math symbols) fall back to DejaVu Sans per glyph.
from cycler import cycler
from matplotlib import font_manager
from matplotlib.colors import to_rgba
from matplotlib.lines import Line2D
from matplotlib.text import Text

_FONT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts")
if os.path.isdir(_FONT_DIR):
    for _f in sorted(os.listdir(_FONT_DIR)):
        if _f.endswith(".ttf"):
            font_manager.fontManager.addfont(os.path.join(_FONT_DIR, _f))

# Semantic palette (names kept so every figure below reads the same):
# BLUE is the primary series, ORANGE the contrast, GREEN good or accepted,
# RED bad or rejected, PURPLE the Cortex accent, GREY context.
BLUE, ORANGE, GREEN, RED, PURPLE, GREY = (
    "#3E63DD", "#E0782F", "#2E9E6E", "#D64550", "#6E56CF", "#8B8D98",
)
INK = "#1F2330"      # text and outlines, instead of black
INK_2 = "#4A4D57"    # axis labels and tick labels
RULE = "#E4E2DA"     # grid lines
FRAME = "#BDBBB3"    # remaining spines
# Monospace as an explicit list, so glyphs the JetBrains Mono subset lacks
# (such as the open-box space marker) fall back per glyph instead of tofu.
MONO = ["JetBrains Mono", "DejaVu Sans Mono"]

plt.rcParams.update({
    "figure.dpi": 200,
    "savefig.dpi": 200,
    "font.family": ["Overused Grotesk", "DejaVu Sans"],
    "font.monospace": ["JetBrains Mono", "DejaVu Sans Mono"],
    "mathtext.fontset": "dejavusans",
    "font.size": 11,
    "text.color": INK,
    "axes.titlesize": 13,
    "axes.titleweight": "semibold",
    "axes.titlepad": 10,
    "axes.labelsize": 11,
    "axes.labelcolor": INK_2,
    "axes.edgecolor": FRAME,
    "axes.linewidth": 0.9,
    "axes.spines.top": False,
    "axes.spines.right": False,
    "axes.grid": True,
    "axes.axisbelow": True,
    "grid.color": RULE,
    "grid.alpha": 1.0,
    "grid.linewidth": 0.8,
    "xtick.color": FRAME,
    "ytick.color": FRAME,
    "xtick.labelcolor": INK_2,
    "ytick.labelcolor": INK_2,
    "xtick.labelsize": 10,
    "ytick.labelsize": 10,
    "xtick.major.size": 3,
    "ytick.major.size": 3,
    # A quiet frame, so a legend never sits on top of a line it crosses.
    "legend.frameon": True,
    "legend.framealpha": 0.94,
    "legend.facecolor": "white",
    "legend.edgecolor": RULE,
    "legend.fancybox": True,
    "legend.fontsize": 10,
    "lines.linewidth": 2.0,
    "lines.solid_capstyle": "round",
    "patch.edgecolor": INK,
    "axes.prop_cycle": cycler(color=[BLUE, ORANGE, GREEN, RED, PURPLE, GREY]),
    "figure.facecolor": "white",
    "axes.facecolor": "white",
    "savefig.pad_inches": 0.12,
})


def _is_black(c):
    r, g, b, a = to_rgba(c)
    return a > 0 and max(r, g, b) < 0.06


def _polish(fig):
    """Soften what the figures draw in pure black: outlines and text become ink,
    and heavy black outlines on filled shapes get a lighter stroke."""
    ink = to_rgba(INK)
    for obj in fig.findobj(lambda o: isinstance(o, (Text, Line2D)) or hasattr(o, "get_edgecolor")):
        if isinstance(obj, Text):
            if _is_black(obj.get_color()):
                obj.set_color(INK)
            continue
        if isinstance(obj, Line2D):
            if _is_black(obj.get_color()):
                obj.set_color(INK)
            if _is_black(obj.get_markeredgecolor()):
                obj.set_markeredgecolor(INK)
            continue
        try:
            ec = obj.get_edgecolor()
        except Exception:
            continue
        colors = ec if getattr(ec, "ndim", 1) == 2 else [ec]
        if len(colors) and all(len(c) == 4 and _is_black(c) for c in colors):
            alpha = to_rgba(colors[0])[3]
            obj.set_edgecolor((*ink[:3], alpha * 0.85))
            if hasattr(obj, "get_linewidth"):
                lw = obj.get_linewidth()
                lw = lw[0] if hasattr(lw, "__len__") and len(lw) else lw
                if isinstance(lw, (int, float)) and lw > 1.0:
                    obj.set_linewidth(max(1.0, lw * 0.8))


import sys  # noqa: E402
import figure_qa  # noqa: E402  (ASSETS/figure_qa.py: checks, repairs, review)
import json  # noqa: E402

# Names the HTML schematics own (ASSETS/schematics/manifest.json, written by
# render.mjs). save() refuses to write those, so a stale matplotlib function
# can never replace a schematic.
try:
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "schematics", "manifest.json"),
              encoding="utf-8") as _fh:
        _SCHEMATICS = frozenset(json.load(_fh))
except (OSError, ValueError):
    _SCHEMATICS = frozenset()

# Figure names and QA messages carry Greek and math symbols; a Windows console
# defaults to cp1252, so print them as UTF-8 rather than crash mid-run.
try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass


def save(fig, name):
    """The single exit for every figure: polish, then QA, then write.

    `figure_qa.run` checks what was drawn (text overlap, labels spilling out
    of their boxes, contrast, legends over data), repairs what it safely can,
    and checks again. Only a passing figure is written to its lesson folder;
    a failing one goes to ASSETS/_review/ with the problems outlined, and the
    published image is left as it was. FIGURE_QA=off writes regardless."""
    if name in _SCHEMATICS:
        # Drawn in HTML now (ASSETS/schematics); never write over it.
        print(f"skip  {name}  (an HTML schematic owns it: ASSETS/schematics)")
        plt.close(fig)
        return
    folder = IMAGE_FOLDERS.get(name, _FALLBACK)
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, name)
    _polish(fig)
    passed, fixed, issues = figure_qa.run(fig)
    figure_qa.record(name, passed, fixed, issues)
    warns = sum(1 for i in issues if i.severity == "warn")
    if passed or os.environ.get("FIGURE_QA") == "off":
        # Windows can hold a just-written image briefly (indexer, antivirus,
        # an editor preview); retry a few times rather than abort the run.
        for attempt in range(6):
            try:
                fig.savefig(path, bbox_inches="tight", facecolor="white",
                            bbox_extra_artists=figure_qa.extra_artists(fig))
                break
            except PermissionError:
                if attempt == 5:
                    raise
                import time
                time.sleep(0.5)
        note = f"  (repaired: {'; '.join(fixed)})" if fixed else ""
        print(f"{'fixed' if fixed else 'ok   '} {name}{note}{f'  [{warns} size warnings]' if warns else ''}")
    else:
        os.makedirs(figure_qa.REVIEW_DIR, exist_ok=True)
        figure_qa.outline(fig, issues)
        fig.savefig(os.path.join(figure_qa.REVIEW_DIR, name), bbox_inches="tight", facecolor="white",
                    bbox_extra_artists=figure_qa.extra_artists(fig))
        print(f"FAIL  {name}  (kept the published image; see ASSETS/_review/{name})")
        for i in issues:
            if i.severity == "fail":
                print(f"        {i.kind}: {i.detail}")
    plt.close(fig)


# ============================================================ Bernoulli & Binomial
def bernoulli_pmf():
    fig, axes = plt.subplots(1, 3, figsize=(10, 3.2), sharey=True)
    for ax, p, c in zip(axes, [0.2, 0.5, 0.8], [RED, PURPLE, BLUE]):
        ax.bar([0, 1], [1 - p, p], color=c, width=0.45, edgecolor="black")
        ax.set_title(f"p = {p}")
        ax.set_xticks([0, 1])
        ax.set_xlabel("outcome")
        ax.set_ylim(0, 1)
        ax.text(0, 1 - p + 0.03, f"{1-p:.1f}", ha="center", fontsize=10)
        ax.text(1, p + 0.03, f"{p:.1f}", ha="center", fontsize=10)
    axes[0].set_ylabel("probability")
    fig.suptitle("Bernoulli PMF — always two bars (failure=0, success=1)", y=1.03)
    save(fig, "bernoulli_pmf.png")


def binomial_shapes():
    n = 10
    x = np.arange(0, n + 1)
    fig, axes = plt.subplots(1, 3, figsize=(11, 3.4), sharey=True)
    specs = [(0.15, RED, "small p → right-skewed"),
             (0.5, PURPLE, "p = 0.5 → symmetric"),
             (0.85, BLUE, "large p → left-skewed")]
    for ax, (p, c, title) in zip(axes, specs):
        ax.bar(x, stats.binom.pmf(x, n, p), color=c, edgecolor="black", width=0.8)
        ax.set_title(title)
        ax.set_xlabel("number of successes")
    axes[0].set_ylabel("probability")
    fig.suptitle("Binomial PMF (n = 10) — shape depends on p", y=1.03)
    save(fig, "binomial_shapes.png")


def binomial_simulation():
    rng = np.random.default_rng(42)
    data = rng.binomial(n=10, p=0.5, size=10000)
    fig, ax = plt.subplots(figsize=(6.5, 3.6))
    bins = np.arange(-0.5, 11.5, 1)
    ax.hist(data, bins=bins, color=BLUE, edgecolor="black", rwidth=0.9,
            density=True, label="simulated (10,000 runs)")
    x = np.arange(0, 11)
    ax.plot(x, stats.binom.pmf(x, 10, 0.5), "o-", color=RED, label="theoretical PMF")
    ax.set_title("10 coin tosses, repeated 10,000 times")
    ax.set_xlabel("number of heads")
    ax.set_ylabel("probability")
    ax.legend()
    save(fig, "binomial_simulation.png")


# ============================================================ Central Limit Theorem
def clt_convergence():
    rng = np.random.default_rng(0)
    fig, axes = plt.subplots(2, 3, figsize=(11, 6))
    pops = [
        ("Uniform population", lambda size: rng.uniform(0, 1, size)),
        ("Exponential population", lambda size: rng.exponential(1.0, size)),
        ("Binomial population", lambda size: rng.binomial(10, 0.3, size)),
    ]
    for col, (title, sampler) in enumerate(pops):
        # population
        axes[0, col].hist(sampler(10000), bins=40, color=GREY, edgecolor="none")
        axes[0, col].set_title(title)
        # sampling distribution of the mean
        means = [sampler(30).mean() for _ in range(2000)]
        axes[1, col].hist(means, bins=40, color=GREEN, edgecolor="none", density=True)
        mu, sd = np.mean(means), np.std(means)
        xs = np.linspace(min(means), max(means), 200)
        axes[1, col].plot(xs, stats.norm.pdf(xs, mu, sd), color=RED, lw=2)
        axes[1, col].set_title("Sampling dist. of mean (n=30)")
    axes[0, 0].set_ylabel("population\ncount", fontsize=10)
    axes[1, 0].set_ylabel("density of\nsample means", fontsize=10)
    fig.suptitle("Central Limit Theorem: any population → normal sampling distribution of the mean",
                 y=1.02, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "clt_convergence.png")


# ============================================================ Confidence intervals
def t_vs_normal():
    x = np.linspace(-4, 4, 400)
    fig, ax = plt.subplots(figsize=(7, 3.8))
    ax.plot(x, stats.norm.pdf(x), color=BLUE, lw=2.2, label="Normal")
    for df, c in [(1, ORANGE), (5, GREEN)]:
        ax.plot(x, stats.t.pdf(x, df), color=c, lw=2, label=f"t (df={df})")
    ax.set_title("t-distribution has fatter tails than the normal")
    ax.set_xlabel("z / t")
    ax.set_ylabel("density")
    ax.legend()
    # annotate the fat tail
    ax.annotate("fatter tails\n(more area far out)", xy=(2.6, stats.t.pdf(2.6, 1)),
                xytext=(1.6, 0.22), fontsize=9,
                arrowprops=dict(arrowstyle="->", color="black"))
    save(fig, "t_vs_normal.png")


def confidence_interval():
    x = np.linspace(-4, 4, 500)
    y = stats.norm.pdf(x)
    fig, ax = plt.subplots(figsize=(7, 3.8))
    ax.plot(x, y, color=BLUE, lw=2)
    z = 1.96
    mask = (x >= -z) & (x <= z)
    ax.fill_between(x[mask], y[mask], color=BLUE, alpha=0.25)
    for v in (-z, z):
        ax.axvline(v, color=RED, ls="--", lw=1.3)
    ax.text(0, 0.15, "95%", ha="center", fontsize=14, fontweight="bold")
    # Critical values at the top of their lines, clear of the axis ticks.
    ax.text(-z - 0.08, 0.37, "−1.96", ha="right", va="center", color=RED, fontsize=10)
    ax.text(z + 0.08, 0.37, "1.96", ha="left", va="center", color=RED, fontsize=10)
    ax.text(2.9, 0.02, "2.5%", ha="center", fontsize=9)
    ax.text(-2.9, 0.02, "2.5%", ha="center", fontsize=9)
    ax.set_title("95% confidence: middle 95% lies within ±1.96 (standard normal)")
    ax.set_xlabel("z")
    ax.set_ylabel("density")
    save(fig, "confidence_interval.png")


# ============================================================ Hypothesis testing
def tailed_tests():
    x = np.linspace(-4, 4, 500)
    y = stats.norm.pdf(x)
    fig, axes = plt.subplots(1, 2, figsize=(11, 3.6), sharey=True)

    # one-tailed
    ax = axes[0]
    ax.plot(x, y, color=BLUE, lw=2)
    zc = 1.645
    m = x >= zc
    ax.fill_between(x[m], y[m], color=RED, alpha=0.35)
    ax.axvline(zc, color=RED, ls="--")
    ax.annotate("α = 0.05", xy=(2.0, 0.02), xytext=(2.75, 0.1), color=RED, ha="center", fontsize=9,
                arrowprops=dict(arrowstyle="->", color=RED, lw=0.9))
    # The critical value at the top of its line, clear of the axis ticks.
    ax.text(zc + 0.14, 0.37, "1.645", ha="left", va="center", color=RED, fontsize=10)
    ax.set_title("One-tailed (H₁: μ > value)")
    ax.set_xlabel("z")
    ax.set_ylabel("density")

    # two-tailed
    ax = axes[1]
    ax.plot(x, y, color=BLUE, lw=2)
    zc = 1.96
    ax.fill_between(x[x >= zc], y[x >= zc], color=RED, alpha=0.35)
    ax.fill_between(x[x <= -zc], y[x <= -zc], color=RED, alpha=0.35)
    for v in (-zc, zc):
        ax.axvline(v, color=RED, ls="--")
    # Each tail's share sits above the tail with a leader, as in the left
    # panel: inside the thin shaded tail it would sit on the curve.
    for side in (-1, 1):
        ax.annotate("α/2 = 0.025", xy=(side * 2.3, 0.012), xytext=(side * 3.05, 0.1), color=RED,
                    ha="center", fontsize=9, arrowprops=dict(arrowstyle="->", color=RED, lw=0.9))
    ax.set_title("Two-tailed (H₁: μ ≠ value)")
    ax.set_xlabel("z")
    save(fig, "tailed_tests.png")


def type1_type2():
    x = np.linspace(-4, 7, 600)
    h0 = stats.norm.pdf(x, 0, 1)
    h1 = stats.norm.pdf(x, 3, 1)
    zc = 1.645
    fig, ax = plt.subplots(figsize=(8, 3.8))
    ax.plot(x, h0, color=BLUE, lw=2, label="H₀ true")
    ax.plot(x, h1, color=GREEN, lw=2, label="H₁ true")
    ax.fill_between(x[x >= zc], h0[x >= zc], color=RED, alpha=0.4)
    ax.fill_between(x[x <= zc], h1[x <= zc], color=ORANGE, alpha=0.4)
    ax.axvline(zc, color="black", ls="--", lw=1)
    # Labels in clear space, each pointing into the area it names.
    ax.annotate("Type I (α)", xy=(2.05, 0.02), xytext=(4.7, 0.2), color=RED, fontsize=9.5,
                arrowprops=dict(arrowstyle="->", color=RED, lw=1.1))
    ax.annotate("Type II (β)", xy=(1.2, 0.03), xytext=(-2.6, 0.16), color=ORANGE, fontsize=9.5,
                arrowprops=dict(arrowstyle="->", color=ORANGE, lw=1.1))
    ax.set_title("Type I vs Type II error (shifting the cutoff trades one for the other)")
    ax.set_xlabel("test statistic")
    ax.set_ylabel("density")
    ax.legend(loc="upper right")
    save(fig, "type1_type2.png")


# ============================================================ p-value
def pvalue_area():
    x = np.linspace(-4, 4, 500)
    y = stats.norm.pdf(x)
    fig, ax = plt.subplots(figsize=(7, 3.8))
    ax.plot(x, y, color=BLUE, lw=2)
    zobs = 1.3
    ax.fill_between(x[x >= zobs], y[x >= zobs], color=RED, alpha=0.4)
    ax.axvline(zobs, color=RED, ls="--")
    # Label the line inside the plot, clear of the tick labels and the curve.
    ax.text(zobs + 0.08, 0.36, "observed", ha="left", va="center", color=RED, fontsize=9.5)
    ax.annotate("p-value = area\nas/more extreme", xy=(2.1, 0.02),
                xytext=(2.2, 0.16), fontsize=9,
                arrowprops=dict(arrowstyle="->"))
    ax.set_title("The p-value is the tail area beyond the observed statistic")
    ax.set_xlabel("test statistic")
    ax.set_ylabel("density")
    save(fig, "pvalue_area.png")


# ============================================================ Chi-square
def chi_square():
    x = np.linspace(0, 20, 500)
    fig, ax = plt.subplots(figsize=(7, 3.8))
    for df, c in [(1, RED), (2, ORANGE), (3, GREEN), (5, BLUE), (10, PURPLE)]:
        ax.plot(x, stats.chi2.pdf(x, df), color=c, lw=2, label=f"df = {df}")
    ax.set_ylim(0, 0.5)
    ax.set_title("Chi-square distribution (right-skewed, mean = df)")
    ax.set_xlabel("χ²")
    ax.set_ylabel("density")
    ax.legend()
    save(fig, "chi_square.png")


# ============================================================ F-distribution & ANOVA
def f_distribution():
    x = np.linspace(0, 5, 500)
    fig, ax = plt.subplots(figsize=(7, 3.8))
    for (d1, d2), c in [((2, 6), RED), ((5, 10), ORANGE),
                        ((10, 20), GREEN), ((20, 40), BLUE)]:
        ax.plot(x, stats.f.pdf(x, d1, d2), color=c, lw=2, label=f"df = ({d1}, {d2})")
    ax.set_ylim(0, 1.0)
    ax.set_title("F-distribution (non-negative, right-skewed)")
    ax.set_xlabel("F")
    ax.set_ylabel("density")
    ax.legend()
    save(fig, "f_distribution.png")


def anova_variance():
    rng = np.random.default_rng(3)
    fig, axes = plt.subplots(1, 2, figsize=(11, 4), sharey=True)
    colors = [BLUE, ORANGE, GREEN]

    # small between-group difference (fail to reject)
    groups_close = [rng.normal(m, 1.4, 25) for m in (5.0, 5.3, 4.8)]
    # large between-group difference (reject)
    groups_far = [rng.normal(m, 1.4, 25) for m in (3.5, 6.0, 8.5)]

    for ax, groups, title in zip(
        axes, [groups_close, groups_far],
        ["Means close → small F → keep H₀", "Means far apart → large F → reject H₀"]):
        grand = np.mean(np.concatenate(groups))
        for i, (g, c) in enumerate(zip(groups, colors)):
            xj = np.full_like(g, i + 1) + rng.normal(0, 0.05, len(g))
            ax.scatter(xj, g, color=c, alpha=0.7, s=18)
            ax.hlines(g.mean(), i + 0.75, i + 1.25, color=c, lw=3)
        ax.axhline(grand, color="black", ls="--", lw=1, label="grand mean")
        ax.set_title(title, fontsize=11)
        ax.set_xticks([1, 2, 3])
        ax.set_xticklabels(["Group A", "Group B", "Group C"])
        ax.legend(loc="upper left", fontsize=8)
    axes[0].set_ylabel("value")
    fig.suptitle("ANOVA compares between-group spread vs within-group spread", y=1.02)
    fig.tight_layout()
    save(fig, "anova_variance.png")


# ============================================================ Normal distribution
def normal_distribution():
    x = np.linspace(-4, 4, 500)
    y = stats.norm.pdf(x)
    fig, ax = plt.subplots(figsize=(7.5, 3.8))
    ax.plot(x, y, color=BLUE, lw=2.3)
    ax.fill_between(x, y, color=BLUE, alpha=0.08)
    ax.axvline(0, color=RED, ls="--", lw=1.3)
    # Inside the bell beside the mean line: above the peak it ran into the
    # title, and beside the peak it sat on the curve.
    ax.text(0.12, 0.2, "mean (μ)\npeak", ha="left", va="center", color=RED, fontsize=9)
    # Outside the bell (from 1.4 the label's first word sat on the curve).
    # One label per tail, each in the clear space beside the bell (the left
    # tail had an arrow with no label, starting inside the bell).
    ax.annotate("tail (never touches axis)", xy=(3.3, 0.01), xytext=(1.95, 0.16),
                fontsize=9, arrowprops=dict(arrowstyle="->"))
    ax.annotate("tail", xy=(-3.3, 0.01), xytext=(-3.0, 0.16), ha="center",
                fontsize=9, arrowprops=dict(arrowstyle="->"))
    ax.set_title("Normal (Gaussian) distribution — the bell curve")
    ax.set_xlabel("value of the random variable")
    ax.set_ylabel("probability density")
    save(fig, "normal_distribution.png")


def normal_parameters():
    x = np.linspace(-8, 10, 600)
    fig, axes = plt.subplots(1, 2, figsize=(11, 3.6))
    # effect of mu
    for mu, c in [(-2, RED), (0, BLUE), (3, GREEN)]:
        axes[0].plot(x, stats.norm.pdf(x, mu, 1), color=c, lw=2, label=f"μ = {mu}")
    axes[0].set_title("Changing μ shifts the curve")
    axes[0].legend()
    axes[0].set_xlabel("value"); axes[0].set_ylabel("density")
    # effect of sigma
    for sd, c in [(1, BLUE), (2, ORANGE), (3, GREEN)]:
        axes[1].plot(x, stats.norm.pdf(x, 0, sd), color=c, lw=2, label=f"σ = {sd}")
    axes[1].set_title("Changing σ changes the spread")
    axes[1].legend()
    axes[1].set_xlabel("value")
    fig.tight_layout()
    save(fig, "normal_parameters.png")


def empirical_rule():
    x = np.linspace(-4, 4, 600)
    y = stats.norm.pdf(x)
    fig, ax = plt.subplots(figsize=(8, 3.9))
    ax.plot(x, y, color="black", lw=1.5)
    bands = [(-1, 1, BLUE, "68%"), (-2, -1, ORANGE, "13.5%"), (1, 2, ORANGE, "13.5%"),
             (-3, -2, GREEN, "2.35%"), (2, 3, GREEN, "2.35%")]
    for lo, hi, c, label in bands:
        m = (x >= lo) & (x <= hi)
        ax.fill_between(x[m], y[m], color=c, alpha=0.45)
    for v in range(-3, 4):
        ax.axvline(v, color=GREY, lw=0.6, ls=":")
    ax.text(0, 0.16, "68%", ha="center", fontweight="bold")
    ax.text(1.5, 0.05, "13.5%", ha="center", fontsize=8)
    ax.text(-1.5, 0.05, "13.5%", ha="center", fontsize=8)
    # The 2-3 sigma slivers are too thin to hold a label: point into them.
    for s in (1, -1):
        ax.annotate("2.35%", xy=(2.4 * s, 0.008), xytext=(3.25 * s, 0.07), ha="center", fontsize=8,
                    arrowprops=dict(arrowstyle="->", color=INK_2, lw=0.9))
    ax.set_xticks(range(-3, 4))
    ax.set_xticklabels(["μ-3σ", "μ-2σ", "μ-σ", "μ", "μ+σ", "μ+2σ", "μ+3σ"], fontsize=9)
    ax.set_title("Empirical rule: 68–95–99.7")
    ax.set_ylabel("density")
    save(fig, "empirical_rule.png")


# ============================================================ PMF vs PDF, area, CDF
def pmf_vs_pdf():
    fig, axes = plt.subplots(1, 2, figsize=(11, 3.6))
    x = np.arange(1, 7)
    axes[0].bar(x, np.full(6, 1 / 6), color=BLUE, edgecolor="black", width=0.6)
    axes[0].set_title("Discrete → PMF (bars with gaps)")
    axes[0].set_xlabel("die outcome"); axes[0].set_ylabel("probability")
    axes[0].set_ylim(0, 0.3)

    xs = np.linspace(-4, 4, 400)
    axes[1].plot(xs, stats.norm.pdf(xs), color=GREEN, lw=2.3)
    axes[1].fill_between(xs, stats.norm.pdf(xs), color=GREEN, alpha=0.12)
    axes[1].set_title("Continuous → PDF (smooth curve)")
    axes[1].set_xlabel("value"); axes[1].set_ylabel("density")
    fig.tight_layout()
    save(fig, "pmf_vs_pdf.png")


def pdf_area():
    x = np.linspace(-4, 4, 500)
    y = stats.norm.pdf(x)
    fig, ax = plt.subplots(figsize=(7, 3.8))
    ax.plot(x, y, color=BLUE, lw=2)
    m = (x >= 0.6) & (x <= 1.6)
    ax.fill_between(x[m], y[m], color=ORANGE, alpha=0.55)
    ax.set_title("Probability = area under the PDF between two points")
    ax.annotate(r"$P(a \leq X \leq b)=\int_a^b f(x)\,dx$", xy=(1.0, 0.12),
                xytext=(1.8, 0.28), fontsize=11,
                arrowprops=dict(arrowstyle="->"))
    # a and b just above the curve at each edge of the shaded area (below
    # the axis they sat on the axis line among the tick labels).
    for v, name in ((0.6, "a"), (1.6, "b")):
        ax.text(v, stats.norm.pdf(v) + 0.018, name, ha="center", fontsize=11, fontweight="semibold")
    ax.set_xlabel("value"); ax.set_ylabel("density")
    save(fig, "pdf_area.png")


def pdf_cdf():
    x = np.linspace(-4, 4, 500)
    fig, axes = plt.subplots(1, 2, figsize=(11, 3.6))
    axes[0].plot(x, stats.norm.pdf(x), color=BLUE, lw=2.2)
    axes[0].fill_between(x, stats.norm.pdf(x), color=BLUE, alpha=0.1)
    axes[0].set_title("PDF")
    axes[0].set_xlabel("value"); axes[0].set_ylabel("density")
    axes[1].plot(x, stats.norm.cdf(x), color=PURPLE, lw=2.2)
    axes[1].axhline(0.5, color=GREY, ls=":")
    axes[1].axvline(0, color=GREY, ls=":")
    axes[1].set_title("CDF  (integrate PDF ⟶ ;  differentiate CDF ⟵)")
    axes[1].set_xlabel("value"); axes[1].set_ylabel("cumulative probability")
    fig.tight_layout()
    save(fig, "pdf_cdf.png")


# ============================================================ Skewness & kurtosis
def skewness():
    fig, axes = plt.subplots(1, 3, figsize=(11, 3.4), sharey=True)
    x = np.linspace(0, 20, 500)
    # right skew
    axes[0].plot(x, stats.lognorm.pdf(x, 0.6, scale=3), color=RED, lw=2)
    axes[0].set_title("Positive (right) skew\nmode < median < mean")
    # symmetric
    xs = np.linspace(-5, 5, 400)
    axes[1].plot(xs, stats.norm.pdf(xs), color=PURPLE, lw=2)
    axes[1].set_title("Symmetric\nmean = median = mode")
    # left skew
    axes[2].plot(x, stats.lognorm.pdf(20 - x, 0.6, scale=3), color=GREEN, lw=2)
    axes[2].set_title("Negative (left) skew\nmean < median < mode")
    for ax in axes:
        ax.set_xlabel("value")
    axes[0].set_ylabel("density")
    fig.tight_layout()
    save(fig, "skewness.png")


def kurtosis():
    x = np.linspace(-5, 5, 500)
    fig, ax = plt.subplots(figsize=(7, 3.8))
    ax.plot(x, stats.t.pdf(x, 3), color=RED, lw=2, label="Leptokurtic (fat tails, excess > 0)")
    ax.plot(x, stats.norm.pdf(x), color=PURPLE, lw=2, label="Mesokurtic (normal, excess ≈ 0)")
    ax.plot(x, stats.uniform.pdf(x, -2.5, 5), color=GREEN, lw=2, label="Platykurtic (thin tails, excess < 0)")
    ax.set_title("Kurtosis measures tail heaviness (not peakedness)")
    ax.set_xlabel("value"); ax.set_ylabel("density")
    ax.legend(fontsize=8)
    save(fig, "kurtosis.png")


def qq_plot():
    rng = np.random.default_rng(1)
    fig, axes = plt.subplots(1, 2, figsize=(10, 4))
    stats.probplot(rng.normal(0, 1, 300), dist="norm", plot=axes[0])
    axes[0].set_title("Normal data → points on the line")
    stats.probplot(rng.exponential(1, 300), dist="norm", plot=axes[1])
    axes[1].set_title("Skewed data → deviates at the tails")
    for ax in axes:
        ax.get_lines()[0].set_color(BLUE)
        ax.get_lines()[0].set_markersize(3)
        ax.get_lines()[1].set_color(RED)
    fig.tight_layout()
    save(fig, "qq_plot.png")


# ============================================================ Non-Gaussian
def uniform_distribution():
    fig, axes = plt.subplots(1, 2, figsize=(11, 3.4))
    x = np.linspace(-1, 6, 500)
    a, b = 1, 5
    pdf = np.where((x >= a) & (x <= b), 1 / (b - a), 0)
    axes[0].plot(x, pdf, color=BLUE, lw=2)
    axes[0].fill_between(x, pdf, color=BLUE, alpha=0.15)
    axes[0].set_title("Uniform PDF (flat between a and b)")
    axes[0].text(3, 1 / (b - a) + 0.01, "1/(b−a)", ha="center", fontsize=9)
    axes[0].set_xlabel("value"); axes[0].set_ylabel("density")
    axes[1].plot(x, stats.uniform.cdf(x, a, b - a), color=PURPLE, lw=2)
    axes[1].set_title("Uniform CDF (straight ramp)")
    axes[1].set_xlabel("value"); axes[1].set_ylabel("cumulative prob.")
    fig.tight_layout()
    save(fig, "uniform_distribution.png")


def lognormal_distribution():
    x = np.linspace(0, 6, 500)
    fig, ax = plt.subplots(figsize=(7, 3.8))
    for s, c in [(0.35, BLUE), (0.6, ORANGE), (1.0, GREEN)]:
        ax.plot(x, stats.lognorm.pdf(x, s), color=c, lw=2, label=f"σ = {s}")
    ax.set_title("Log-normal: right-skewed; log of the data is normal")
    ax.set_xlabel("value"); ax.set_ylabel("density")
    ax.legend()
    save(fig, "lognormal_distribution.png")


def pareto_distribution():
    x = np.linspace(1, 6, 500)
    fig, ax = plt.subplots(figsize=(7, 3.8))
    for a, c in [(1, GREEN), (2, BLUE), (3, RED)]:
        ax.plot(x, stats.pareto.pdf(x, a), color=c, lw=2, label=f"α = {a}")
    ax.set_title("Pareto distribution (power law, the 80–20 rule)")
    ax.set_xlabel("value"); ax.set_ylabel("density")
    ax.legend()
    save(fig, "pareto_distribution.png")


def kde_concept():
    pts = np.array([1.0, 1.6, 2.1, 4.0, 4.4, 6.0])
    x = np.linspace(-1, 8, 500)
    bw = 0.6
    fig, ax = plt.subplots(figsize=(7.5, 3.8))
    total = np.zeros_like(x)
    for p in pts:
        k = stats.norm.pdf(x, p, bw)
        total += k
        ax.plot(x, k, color=GREY, lw=1, alpha=0.8)
    ax.plot(x, total, color=RED, lw=2.4, label="sum = KDE estimate")
    ax.scatter(pts, np.zeros_like(pts), color=BLUE, zorder=5, label="data points")
    ax.set_title("KDE: place a kernel on each point, then sum them")
    ax.set_xlabel("value"); ax.set_ylabel("density")
    ax.legend(fontsize=8)
    save(fig, "kde_concept.png")


def transformation():
    rng = np.random.default_rng(7)
    data = rng.lognormal(0, 0.7, 3000)
    fig, axes = plt.subplots(1, 2, figsize=(11, 3.6))
    axes[0].hist(data, bins=50, color=RED, alpha=0.7, edgecolor="none")
    axes[0].set_title("Before: right-skewed (log-normal)")
    axes[0].set_xlabel("x"); axes[0].set_ylabel("count")
    axes[1].hist(np.log1p(data), bins=50, color=GREEN, alpha=0.7, edgecolor="none")
    axes[1].set_title("After log transform: ≈ normal")
    axes[1].set_xlabel("log(1 + x)")
    fig.tight_layout()
    save(fig, "transformation.png")


# ============================================================ Descriptive statistics
def mean_median_outlier():
    data = np.array([28, 30, 31, 29, 32, 30, 200])
    fig, ax = plt.subplots(figsize=(8, 2.8))
    ax.scatter(data, np.zeros_like(data), color=BLUE, s=70, zorder=3, label="salaries")
    mean, median = data.mean(), np.median(data)
    ax.axvline(mean, color=RED, lw=2, label=f"mean = {mean:.0f}")
    ax.axvline(median, color=GREEN, lw=2, label=f"median = {median:.0f}")
    ax.annotate("outlier", xy=(200, 0), xytext=(150, 0.5), fontsize=9,
                arrowprops=dict(arrowstyle="->"))
    ax.set_yticks([])
    ax.set_ylim(-0.6, 0.9)
    ax.set_title("One outlier drags the mean, but not the median")
    ax.set_xlabel("salary (in thousands)")
    ax.legend(loc="upper center", ncol=3, fontsize=9)
    save(fig, "mean_median_outlier.png")


def boxplot_anatomy():
    """The lesson's worked example (6, 213, ..., 350, 1500) as a labelled box
    plot. The value axis is broken: on one axis from 0 to 1500 the box is a
    sliver with every label crowded onto it, so the left panel shows 0 to 425
    (the low outlier, the whiskers, the box) and a narrow right panel shows
    the 1500 outlier; slashes on the axis mark the gap."""
    core = [213, 241, 260, 281, 290, 314, 321, 350]
    full = core + [6, 1500]
    fig, (ax, ax2) = plt.subplots(1, 2, figsize=(9.5, 4.3), sharey=True,
                                  gridspec_kw=dict(width_ratios=[5, 1], wspace=0.05))
    for a in (ax, ax2):
        bp = a.boxplot([full], orientation="horizontal", widths=0.45, patch_artist=True,
                       flierprops=dict(marker="o", markerfacecolor=RED,
                                       markeredgecolor=RED, markersize=8))
        bp["boxes"][0].set(facecolor=BLUE, alpha=0.35, edgecolor=BLUE)
        bp["medians"][0].set(color=RED, lw=2)
    verts = bp["boxes"][0].get_path().vertices[:, 0]
    q1, q3 = float(verts.min()), float(verts.max())
    med = float(bp["medians"][0].get_xdata()[0])
    wlo = min(float(w.get_xdata().min()) for w in bp["whiskers"])
    whi = max(float(w.get_xdata().max()) for w in bp["whiskers"])
    ax.set_xlim(-25, 425)
    ax2.set_xlim(1450, 1550)
    ax2.set_xticks([1500])
    ax.set_ylim(-0.75, 2.6)
    ax.set_yticks([])
    # The break: no facing spines, and a pair of slashes on the value axis.
    ax.spines["right"].set_visible(False)
    ax2.spines["left"].set_visible(False)
    ax2.tick_params(left=False)
    cut = dict(marker=[(-1, -2.2), (1, 2.2)], markersize=9, linestyle="none",
               color=FRAME, mec=FRAME, mew=1.1, clip_on=False)
    ax.plot([1], [0], transform=ax.transAxes, **cut)
    ax2.plot([0], [0], transform=ax2.transAxes, **cut)

    # Quartiles above the box, fanned out so the three labels have room.
    def above(x, text, tx, color):
        ax.annotate(text, xy=(x, 1.28), xytext=(tx, 2.15), ha="center",
                    fontsize=9.5, color=color, fontweight="bold",
                    arrowprops=dict(arrowstyle="->", color=color, lw=1.2))
    above(q1, "Q1", q1 - 55, BLUE)
    above(med, "median", med, RED)
    above(q3, "Q3", q3 + 55, BLUE)

    # The IQR as a bracket under the box; whisker ends and outliers labelled
    # straight below their marks, so no leader crosses another label.
    ax.annotate("", xy=(q1, 0.64), xytext=(q3, 0.64),
                arrowprops=dict(arrowstyle="|-|,widthA=0.3,widthB=0.3", color=BLUE, lw=1.2,
                                shrinkA=0, shrinkB=0))
    ax.text((q1 + q3) / 2, 0.45, "IQR (middle 50%)", ha="center", va="center",
            fontsize=9, color=BLUE, fontweight="bold")

    def below(a, x, text, color):
        a.annotate(text, xy=(x, 0.8), xytext=(x, 0.02), ha="center", va="top",
                   fontsize=8.5, color=color,
                   arrowprops=dict(arrowstyle="->", color=color, lw=1))
    below(ax, wlo, "whisker\n(min within fence)", GREY)
    below(ax, whi, "whisker\n(max within fence)", GREY)
    below(ax, 6, "outlier", RED)
    below(ax2, 1500, "outlier", RED)
    ax.set_xlabel("value")
    fig.suptitle("Box plot = five-number summary + outliers (1.5×IQR rule)",
                 fontsize=13, fontweight="semibold")
    save(fig, "boxplot_anatomy.png")


def histogram_shapes():
    rng = np.random.default_rng(5)
    fig, axes = plt.subplots(1, 5, figsize=(14, 2.9))
    axes[0].hist(rng.normal(0, 1, 3000), bins=30, color=BLUE)
    axes[0].set_title("Symmetric")
    bim = np.concatenate([rng.normal(-2, 0.6, 1500), rng.normal(2, 0.6, 1500)])
    axes[1].hist(bim, bins=30, color=PURPLE)
    axes[1].set_title("Bimodal")
    axes[2].hist(-rng.exponential(1, 3000), bins=30, color=GREEN)
    axes[2].set_title("Left-skewed")
    axes[3].hist(rng.exponential(1, 3000), bins=30, color=ORANGE)
    axes[3].set_title("Right-skewed")
    axes[4].hist(rng.uniform(0, 1, 3000), bins=15, color=RED)
    axes[4].set_title("Uniform")
    for ax in axes:
        ax.set_yticks([])
        ax.set_xticks([])
    save(fig, "histogram_shapes.png")


def covariance_quadrants():
    rng = np.random.default_rng(2)
    x = rng.normal(50, 10, 90)
    y = 0.8 * x + rng.normal(0, 8, 90) + 5
    fig, ax = plt.subplots(figsize=(5.6, 4.8))
    mx, my = x.mean(), y.mean()
    ax.scatter(x, y, color=BLUE, alpha=0.7)
    ax.axvline(mx, color=GREY, ls="--")
    ax.axhline(my, color=GREY, ls="--")
    # The quadrant signs sit in empty bands above and below the cloud,
    # centred in their quadrant, so none lands on a point.
    span_x, span_y = x.max() - x.min(), y.max() - y.min()
    ax.set_xlim(x.min() - 0.05 * span_x, x.max() + 0.05 * span_x)
    ax.set_ylim(y.min() - 0.17 * span_y, y.max() + 0.17 * span_y)
    x0, x1 = ax.get_xlim()
    left, right = (x0 + mx) / 2, (mx + x1) / 2
    top, bottom = y.max() + 0.095 * span_y, y.min() - 0.095 * span_y
    for tx, ty, s, c in ((right, top, "(+)(+) = +", GREEN), (left, bottom, "(−)(−) = +", GREEN),
                         (left, top, "(−)(+) = −", RED), (right, bottom, "(+)(−) = −", RED)):
        ax.text(tx, ty, s, color=c, fontsize=9.5, ha="center", va="center")
    ax.set_title("Covariance: sign of (x−x̄)(y−ȳ) per quadrant")
    ax.set_xlabel("x  (deviation from x̄)")
    ax.set_ylabel("y  (deviation from ȳ)")
    save(fig, "covariance_quadrants.png")


def correlation_scatter():
    rng = np.random.default_rng(9)
    corrs = [1.0, 0.7, 0.0, -0.7, -1.0]
    fig, axes = plt.subplots(1, 5, figsize=(14, 3))
    for ax, r in zip(axes, corrs):
        x = rng.normal(0, 1, 250)
        y = r * x if abs(r) == 1 else r * x + np.sqrt(1 - r**2) * rng.normal(0, 1, 250)
        ax.scatter(x, y, color=BLUE, s=8, alpha=0.55)
        ax.set_title(f"r = {r}")
        ax.set_xticks([]); ax.set_yticks([])
    fig.suptitle("Correlation strength and direction (−1 to +1)", y=1.02)
    save(fig, "correlation_scatter.png")


# ============================================================ Tensors


# ============================================================ Vectors
def vector_components():
    fig, ax = plt.subplots(figsize=(5, 5))
    ax.quiver(0, 0, 3, 4, angles="xy", scale_units="xy", scale=1, color=BLUE, width=0.013)
    ax.plot([3, 3], [0, 4], ls="--", color=GREY)
    ax.plot([0, 3], [0, 0], ls="--", color=GREY)
    ax.text(1.4, -0.5, "x-component = 3", ha="center", fontsize=9)
    ax.text(3.15, 2, "y-component = 4", fontsize=9)
    # The coordinates sit at the tip they name, off the arrow's shaft.
    ax.text(3.2, 4.25, "(3, 4)", color=BLUE, fontsize=12, fontweight="bold", ha="left", va="bottom")
    ax.set_xlim(-1, 6); ax.set_ylim(-1, 6); ax.set_aspect("equal")
    ax.axhline(0, color="black", lw=0.8); ax.axvline(0, color="black", lw=0.8)
    ax.set_title("A vector is a point with components")
    save(fig, "vector_components.png")


def dot_product_geometry():
    fig, axes = plt.subplots(1, 3, figsize=(12, 4))
    pairs = [((3, 1), (1, 3), "acute angle\ncos θ > 0 → similar"),
             ((3, 0), (0, 3), "90°\ncos θ = 0 → orthogonal"),
             ((3, 1), (-2, -1), "obtuse angle\ncos θ < 0 → dissimilar")]
    for ax, (a, b, t) in zip(axes, pairs):
        ax.quiver(0, 0, *a, angles="xy", scale_units="xy", scale=1, color=BLUE, width=0.02)
        ax.quiver(0, 0, *b, angles="xy", scale_units="xy", scale=1, color=ORANGE, width=0.02)
        ax.set_xlim(-3, 4); ax.set_ylim(-3, 4); ax.set_aspect("equal")
        ax.axhline(0, color="black", lw=0.6); ax.axvline(0, color="black", lw=0.6)
        ax.set_title(t, fontsize=10)
    fig.suptitle("Dot product & cosine similarity capture the angle between vectors", y=1.02)
    save(fig, "dot_product_geometry.png")


def mean_centering():
    rng = np.random.default_rng(4)
    pts = rng.normal([6, 5], [1, 1.3], (140, 2))
    fig, axes = plt.subplots(1, 2, figsize=(10, 4), sharex=True, sharey=True)
    axes[0].scatter(pts[:, 0], pts[:, 1], color=BLUE, alpha=0.6)
    axes[0].scatter(*pts.mean(0), color=RED, s=90, marker="X", zorder=5)
    axes[0].set_title("Before: cloud sits away from origin")
    c = pts - pts.mean(0)
    axes[1].scatter(c[:, 0], c[:, 1], color=GREEN, alpha=0.6)
    axes[1].scatter(0, 0, color=RED, s=90, marker="X", zorder=5)
    axes[1].set_title("After mean centering: centered at origin")
    for ax in axes:
        ax.axhline(0, color="black", lw=0.7); ax.axvline(0, color="black", lw=0.7)
    fig.suptitle("Mean centering shifts data to the origin (shape unchanged)", y=1.02)
    save(fig, "mean_centering.png")


def hyperplane():
    rng = np.random.default_rng(1)
    fig, ax = plt.subplots(figsize=(6, 5.2))
    xs = np.linspace(-3, 3, 10)
    ax.plot(xs, -xs, color="black", lw=2, label="hyperplane  wᵀx = 0")
    ax.quiver(0, 0, 1, 1, angles="xy", scale_units="xy", scale=1, color=RED,
              width=0.02, label="w (normal / perpendicular)")
    up = rng.uniform([-2.5, 0.5], [0.5, 3], (15, 2))
    dn = rng.uniform([-0.5, -3], [2.5, -0.5], (15, 2))
    ax.scatter(up[:, 0], up[:, 1], color=BLUE, alpha=0.7, label="one side")
    ax.scatter(dn[:, 0], dn[:, 1], color=ORANGE, alpha=0.7, label="other side")
    ax.set_xlim(-3, 3); ax.set_ylim(-3, 3); ax.set_aspect("equal")
    ax.axhline(0, color=GREY, lw=0.6); ax.axvline(0, color=GREY, lw=0.6)
    ax.set_title("A hyperplane splits space; w is perpendicular to it")
    ax.legend(loc="upper right", fontsize=8)
    save(fig, "hyperplane.png")


# ============================================================ Matrices
def _draw_grid(ax, M, title, vec_colors=(BLUE, RED)):
    rng_lines = np.arange(-4, 5)
    for i in rng_lines:
        v = M @ np.array([[i, i], [-4, 4]])
        ax.plot(v[0], v[1], color=GREY, lw=0.7, alpha=0.7)
        h = M @ np.array([[-4, 4], [i, i]])
        ax.plot(h[0], h[1], color=GREY, lw=0.7, alpha=0.7)
    ih = M @ np.array([1, 0])
    jh = M @ np.array([0, 1])
    ax.quiver(0, 0, ih[0], ih[1], angles="xy", scale_units="xy", scale=1,
              color=vec_colors[0], width=0.016, zorder=5)
    ax.quiver(0, 0, jh[0], jh[1], angles="xy", scale_units="xy", scale=1,
              color=vec_colors[1], width=0.016, zorder=5)
    ax.set_xlim(-5, 5); ax.set_ylim(-5, 5); ax.set_aspect("equal")
    ax.set_title(title, fontsize=11)


def linear_transformation():
    fig, axes = plt.subplots(1, 2, figsize=(10, 5))
    _draw_grid(axes[0], np.eye(2), "Original space (î blue, ĵ red)")
    _draw_grid(axes[1], np.array([[2, 1], [-1, 1]]), "After matrix transformation")
    fig.suptitle("A matrix transforms the whole grid; its columns show where î, ĵ land", y=1.0)
    save(fig, "linear_transformation.png")


def matrix_composition():
    B = np.array([[1, -1], [1, 1]])          # rotate + scale
    A = np.array([[2, 0], [0, 0.5]])          # stretch x, squish y
    fig, axes = plt.subplots(1, 3, figsize=(13, 4.4))
    _draw_grid(axes[0], np.eye(2), "1. Original")
    _draw_grid(axes[1], B, "2. After B")
    _draw_grid(axes[2], A @ B, "3. After A·B  (apply B, then A)")
    fig.suptitle("Matrix multiplication = applying transformations in sequence", y=1.0)
    save(fig, "matrix_composition.png")


def determinant_area():
    from matplotlib.patches import Polygon
    sq = np.array([[0, 0], [1, 0], [1, 1], [0, 1]])
    M = np.array([[2, 1], [0, 2]])
    fig, axes = plt.subplots(1, 2, figsize=(10, 5))
    axes[0].add_patch(Polygon(sq, closed=True, facecolor=BLUE, alpha=0.4, edgecolor=BLUE))
    axes[0].set_title("Unit square — area = 1")
    tsq = (M @ sq.T).T
    axes[1].add_patch(Polygon(tsq, closed=True, facecolor=ORANGE, alpha=0.4, edgecolor=ORANGE))
    axes[1].set_title(f"After matrix — area = det = {int(round(np.linalg.det(M)))}")
    for ax in axes:
        ax.set_xlim(-1, 4); ax.set_ylim(-1, 4); ax.set_aspect("equal")
        ax.axhline(0, color="black", lw=0.6); ax.axvline(0, color="black", lw=0.6)
    fig.suptitle("The determinant is the area (volume) scaling factor", y=1.0)
    save(fig, "determinant_area.png")


# ============================================================ Machine learning fundamentals


def ml_vs_dl_data():
    x = np.linspace(0, 10, 200)
    ml = 6 * (1 - np.exp(-0.9 * x)) + 0.03 * x
    dl = 1.5 * np.log1p(x) + 0.35 * x
    fig, ax = plt.subplots(figsize=(7, 4))
    ax.plot(x, ml, color=BLUE, lw=2.4, label="Machine learning (plateaus)")
    ax.plot(x, dl, color=RED, lw=2.4, label="Deep learning (keeps rising)")
    ax.set_title("Deep learning keeps improving as data grows")
    ax.set_xlabel("amount of data")
    ax.set_ylabel("performance")
    ax.set_xticks([])
    ax.set_yticks([])
    ax.legend(loc="upper left", fontsize=9)
    save(fig, "ml_vs_dl_data.png")


def regression_vs_classification():
    rng = np.random.default_rng(11)
    fig, axes = plt.subplots(1, 2, figsize=(11, 4))
    x = np.linspace(1, 10, 40)
    y = 2.5 * x + 5 + rng.normal(0, 4, 40)
    axes[0].scatter(x, y, color=BLUE, alpha=0.7)
    m, b = np.polyfit(x, y, 1)
    axes[0].plot(x, m * x + b, color=RED, lw=2.2, label="best-fit line")
    axes[0].set_title("Regression: predict a number")
    axes[0].set_xlabel("input (e.g., IQ)")
    axes[0].set_ylabel("output (e.g., package)")
    axes[0].legend(fontsize=8)

    a = rng.normal([3, 7], 1.0, (30, 2))
    b2 = rng.normal([7, 3], 1.0, (30, 2))
    axes[1].scatter(a[:, 0], a[:, 1], color=GREEN, alpha=0.75, label="placed")
    axes[1].scatter(b2[:, 0], b2[:, 1], color=RED, alpha=0.75, label="not placed")
    xs = np.linspace(0, 10, 10)
    axes[1].plot(xs, xs, color="black", ls="--", lw=1.6, label="decision boundary")
    axes[1].set_title("Classification: predict a category")
    axes[1].set_xlabel("input (e.g., IQ)")
    axes[1].set_ylabel("input (e.g., CGPA)")
    axes[1].legend(fontsize=8)
    fig.tight_layout()
    save(fig, "regression_vs_classification.png")


def clustering_example():
    rng = np.random.default_rng(6)
    c1 = rng.normal([3, 7], 0.7, (30, 2))
    c2 = rng.normal([7, 7], 0.7, (30, 2))
    c3 = rng.normal([5, 3], 0.7, (30, 2))
    fig, axes = plt.subplots(1, 2, figsize=(11, 4.2), sharex=True, sharey=True)
    allpts = np.vstack([c1, c2, c3])
    axes[0].scatter(allpts[:, 0], allpts[:, 1], color=GREY, alpha=0.7)
    axes[0].set_title("Before: unlabeled data (input only)")
    axes[1].scatter(c1[:, 0], c1[:, 1], color=BLUE, alpha=0.8, label="cluster 1")
    axes[1].scatter(c2[:, 0], c2[:, 1], color=ORANGE, alpha=0.8, label="cluster 2")
    axes[1].scatter(c3[:, 0], c3[:, 1], color=GREEN, alpha=0.8, label="cluster 3")
    axes[1].set_title("After clustering: natural groups found")
    axes[1].legend(fontsize=8)
    for ax in axes:
        ax.set_xlabel("IQ")
        ax.set_ylabel("CGPA")
    fig.tight_layout()
    save(fig, "clustering_example.png")


def instance_vs_model():
    rng = np.random.default_rng(8)
    red = rng.normal([7, 7], 1.0, (25, 2))
    blue = rng.normal([4, 4], 1.0, (25, 2))
    q = np.array([5.6, 5.6])
    fig, axes = plt.subplots(1, 2, figsize=(11, 4.6), sharex=True, sharey=True)

    ax = axes[0]
    ax.scatter(red[:, 0], red[:, 1], color=RED, alpha=0.7, label="placed")
    ax.scatter(blue[:, 0], blue[:, 1], color=BLUE, alpha=0.7, label="not placed")
    ax.scatter(*q, color=GREEN, s=160, marker="*", zorder=5, label="query")
    ax.add_patch(Circle(q, 1.6, fill=False, ls="--", color=GREEN, lw=1.6))
    ax.set_title("Instance-based (KNN): check nearest neighbors")
    ax.legend(fontsize=8)

    ax = axes[1]
    ax.scatter(red[:, 0], red[:, 1], color=RED, alpha=0.7)
    ax.scatter(blue[:, 0], blue[:, 1], color=BLUE, alpha=0.7)
    xs = np.linspace(1.5, 9.5, 10)
    ax.plot(xs, 11 - xs, color="black", lw=2, label="decision boundary")
    ax.set_title("Model-based: learn one boundary function")
    ax.legend(fontsize=8)
    for ax in axes:
        ax.set_xlabel("IQ")
        ax.set_ylabel("CGPA")
    fig.tight_layout()
    save(fig, "instance_vs_model.png")


def overfitting_underfitting():
    rng = np.random.default_rng(0)
    x = np.linspace(0, 1, 20)
    y = np.sin(2 * np.pi * x) + rng.normal(0, 0.25, len(x))
    xs = np.linspace(0, 1, 200)
    fig, axes = plt.subplots(1, 3, figsize=(13, 3.8), sharey=True)
    axes[0].plot(xs, np.polyval(np.polyfit(x, y, 1), xs), color=RED, lw=2)
    axes[0].set_title("Underfitting (too simple)")
    axes[1].plot(xs, np.polyval(np.polyfit(x, y, 3), xs), color=GREEN, lw=2)
    axes[1].set_title("Good fit")
    axes[2].plot(xs, np.polyval(np.polyfit(x, y, 15), xs), color=PURPLE, lw=2)
    axes[2].set_title("Overfitting (too wiggly)")
    for ax in axes:
        ax.scatter(x, y, color=BLUE, alpha=0.7, s=25)
        ax.set_xlabel("input")
        ax.set_ylim(-2, 2)
        ax.set_xticks([])
        ax.set_yticks([])
    fig.suptitle("Underfitting vs good fit vs overfitting", y=1.03)
    fig.tight_layout()
    save(fig, "overfitting_underfitting.png")


# ============================================================ Python time complexity
def complexity_classes():
    """The common Big O growth curves on one axis, so their very different
    scaling is visible at a glance."""
    n = np.linspace(1, 20, 200)
    fig, ax = plt.subplots(figsize=(8, 5.6))
    ax.plot(n, np.ones_like(n), color=GREY, lw=2.2, label=r"$O(1)$ constant")
    ax.plot(n, np.log2(n), color=BLUE, lw=2.2, label=r"$O(\log n)$ logarithmic")
    ax.plot(n, n, color=GREEN, lw=2.2, label=r"$O(n)$ linear")
    ax.plot(n, n * np.log2(n), color=ORANGE, lw=2.2, label=r"$O(n \log n)$ linearithmic")
    ax.plot(n, n ** 2, color=RED, lw=2.2, label=r"$O(n^2)$ quadratic")
    ax.plot(n, 2 ** n, color=PURPLE, lw=2.2, label=r"$O(2^n)$ exponential")
    ax.set_ylim(0, 120)
    ax.set_xlim(1, 20)
    ax.set_xlabel("input size (n)")
    ax.set_ylabel("operations / time")
    ax.set_title("How the common complexity classes grow")
    ax.legend(loc="upper left", fontsize=9, framealpha=0.9)
    # Each label sits in the gap between two curves, clear of both.
    ax.annotate("explodes fast", xy=(6.5, 90.5), xytext=(7.3, 113),
                fontsize=8.5, color=PURPLE,
                arrowprops=dict(arrowstyle="->", color=PURPLE))
    ax.annotate("barely grows", xy=(18, np.log2(18)), xytext=(14.5, 7.5),
                fontsize=8.5, color=BLUE,
                arrowprops=dict(arrowstyle="->", color=BLUE))
    save(fig, "complexity_classes.png")


# ============================================================ Regression & Regularization
def _step_path(ax, xs, ys, color, lw=1.8, alpha0=0.35, min_px=16, zorder=3):
    """Gradient-descent steps drawn point to point. A step long enough to
    carry a head (at least `min_px` once drawn, in the 720 px lesson column)
    is an arrow; a shorter one is a plain segment, so the crowded steps near
    a minimum read as a path instead of a pile of squashed arrowheads (the
    figure QA fails any arrow under 14 px). Call it once the layout is final
    (after tight_layout), because the decision uses the drawn length."""
    fig = ax.figure
    scale = min(1.0, 720 / (fig.get_size_inches()[0] * fig.dpi))
    shrink = 4.0  # points at each end, so a head stops at the dot's edge
    pts = ax.transData.transform(np.column_stack([xs, ys]))
    n = len(xs)
    for i in range(n - 1):
        drawn = np.hypot(*(pts[i + 1] - pts[i])) - 2 * shrink * fig.dpi / 72
        head = drawn * scale >= min_px
        ax.annotate("", xy=(xs[i + 1], ys[i + 1]), xytext=(xs[i], ys[i]),
                    arrowprops=dict(arrowstyle="->" if head else "-", color=color,
                                    alpha=alpha0 + (1 - alpha0) * i / max(1, n - 2), lw=lw,
                                    shrinkA=shrink, shrinkB=shrink),
                    zorder=zorder)


def linear_regression_line():
    # CGPA (input) vs salary package in LPA (output): roughly linear scatter
    # with a best-fit line drawn through it, mirroring the running example.
    cgpa = np.array([5.1, 5.6, 6.0, 6.3, 6.66, 6.9, 7.1, 7.4, 7.8,
                     8.1, 8.4, 8.6, 8.9, 9.1, 9.4])
    package = np.array([2.1, 2.5, 2.9, 2.8, 3.01, 3.4, 3.6, 4.1, 4.3,
                        4.9, 5.0, 5.6, 6.0, 5.9, 6.7])
    m, b = np.polyfit(cgpa, package, 1)
    xs = np.linspace(cgpa.min() - 0.2, cgpa.max() + 0.2, 100)

    fig, ax = plt.subplots(figsize=(7, 4.2))
    ax.scatter(cgpa, package, color=BLUE, s=45, zorder=3, label="students")
    ax.plot(xs, m * xs + b, color=RED, lw=2.2, label="best-fit line")
    ax.set_title("Linear regression fits a best-fit line to the CGPA vs package data")
    ax.set_xlabel("CGPA (input)")
    ax.set_ylabel("package in LPA (output)")
    ax.legend(loc="upper left")
    save(fig, "linear_regression_line.png")


def residuals_vertical():
    # A residual is the vertical gap between a data point and the best-fit line.
    # Scatter the CGPA vs package points, draw the best-fit line, and drop a
    # labelled vertical segment from each point to the line so the quantity the
    # error function sums is visible.
    cgpa = np.array([5.1, 5.6, 6.0, 6.66, 7.1, 7.8, 8.4, 8.9, 9.4])
    package = np.array([2.1, 2.9, 2.6, 3.01, 3.9, 4.3, 5.4, 6.0, 6.3])
    m, b = np.polyfit(cgpa, package, 1)
    fitted = m * cgpa + b
    xs = np.linspace(cgpa.min() - 0.2, cgpa.max() + 0.2, 100)

    fig, ax = plt.subplots(figsize=(7, 4.4))
    ax.plot(xs, m * xs + b, color=RED, lw=2.2, zorder=2, label="best-fit line")
    # residual segments: grey where the point sits above the line, same colour
    # below, each annotated once to avoid legend clutter.
    for i, (x, y, yhat) in enumerate(zip(cgpa, package, fitted)):
        ax.plot([x, x], [y, yhat], color=GREY, lw=1.6, ls="--", zorder=1,
                label="residual" if i == 0 else None)
    ax.scatter(cgpa, package, color=BLUE, s=48, zorder=3, label="actual package")
    # label one residual with a clearly visible gap so the meaning is obvious
    j = 3
    ax.annotate("residual\n(actual minus predicted)",
                xy=(cgpa[j], (package[j] + fitted[j]) / 2),
                xytext=(cgpa[j] - 1.6, package[j] + 1.1), fontsize=9,
                arrowprops=dict(arrowstyle="->", color="black"))
    ax.set_title("A residual is the vertical gap from a point to the best-fit line")
    ax.set_xlabel("CGPA (input)")
    ax.set_ylabel("package in LPA (output)")
    ax.legend(loc="upper left")
    save(fig, "residuals_vertical.png")


def mlr_plane():
    # Multiple linear regression with two inputs fits a flat plane through a 3D
    # scatter, the direct extension of the simple-regression line. Two inputs
    # (CGPA and an aptitude score) predict the package; the fitted plane is the
    # surface y = b0 + b1*x1 + b2*x2.
    rng = np.random.default_rng(7)
    n = 40
    cgpa = rng.uniform(5.0, 9.5, n)
    aptitude = rng.uniform(40, 95, n)
    # true linear relationship plus a little noise so the points straddle the plane
    package = 0.55 * cgpa + 0.04 * aptitude - 1.2 + rng.normal(0, 0.35, n)

    # fit the plane by least squares on a design matrix with a column of ones
    X = np.column_stack([np.ones(n), cgpa, aptitude])
    beta, *_ = np.linalg.lstsq(X, package, rcond=None)

    gx = np.linspace(cgpa.min(), cgpa.max(), 12)
    gy = np.linspace(aptitude.min(), aptitude.max(), 12)
    gx, gy = np.meshgrid(gx, gy)
    gz = beta[0] + beta[1] * gx + beta[2] * gy

    fig = plt.figure(figsize=(7.5, 5.6))
    ax = fig.add_subplot(111, projection="3d")
    ax.plot_surface(gx, gy, gz, color=ORANGE, alpha=0.4, linewidth=0,
                    antialiased=True)
    above = package >= (beta[0] + beta[1] * cgpa + beta[2] * aptitude)
    ax.scatter(cgpa[above], aptitude[above], package[above], color=BLUE, s=28,
               depthshade=True, label="points above the plane")
    ax.scatter(cgpa[~above], aptitude[~above], package[~above], color=GREEN, s=28,
               depthshade=True, label="points below the plane")
    ax.set_xlabel("CGPA (input 1)", labelpad=10)
    # Wider pad: the aptitude tick labels (60, 70, 80) sat on this label.
    ax.set_ylabel("aptitude score (input 2)", labelpad=16)
    ax.set_zlabel("package in LPA (output)", labelpad=8)
    ax.set_title("Two inputs: the best fit is a plane, not a line")
    ax.view_init(elev=18, azim=-60)
    ax.legend(loc="upper left", fontsize=8)
    fig.tight_layout()
    save(fig, "mlr_plane.png")


def mae_vs_mse_outlier():
    # One outlier moves the mean squared error far more than the mean absolute
    # error. Two panels share the same points and best-fit line; the left panel
    # annotates the residual as itself (what MAE sums), the right annotates it
    # squared (what MSE sums), so the far larger squared term is visible.
    cgpa = np.array([5.2, 5.9, 6.4, 6.9, 7.3, 7.8, 8.2, 8.7, 9.2])
    package = np.array([2.2, 2.7, 3.1, 3.5, 3.9, 4.4, 4.8, 5.3, 5.9])
    # make the last point an outlier high above the trend
    package_out = package.copy()
    package_out[-1] = 9.1
    m, b = np.polyfit(cgpa[:-1], package_out[:-1], 1)
    fitted = m * cgpa + b
    resid = package_out - fitted
    xs = np.linspace(cgpa.min() - 0.2, cgpa.max() + 0.2, 100)
    out = len(cgpa) - 1

    fig, axes = plt.subplots(1, 2, figsize=(11, 4.4), sharex=True, sharey=True)
    for ax in axes:
        ax.plot(xs, m * xs + b, color=RED, lw=2.0, zorder=2, label="best-fit line")
        ax.scatter(cgpa[:-1], package_out[:-1], color=BLUE, s=40, zorder=3,
                   label="typical points")
        ax.scatter([cgpa[out]], [package_out[out]], color=PURPLE, s=90, zorder=4,
                   marker="D", label="outlier")
        ax.set_xlabel("CGPA (input)")

    # left: MAE sums the plain residual (its length)
    axes[0].plot([cgpa[out], cgpa[out]], [fitted[out], package_out[out]],
                 color=GREY, lw=2.0, ls="--", zorder=1)
    axes[0].annotate(f"residual = {resid[out]:.1f}\nMAE counts this length",
                     xy=(cgpa[out], (fitted[out] + package_out[out]) / 2),
                     xytext=(cgpa[out] - 3.0, package_out[out] - 0.4), fontsize=9,
                     arrowprops=dict(arrowstyle="->", color="black"))
    axes[0].set_title("MAE: the outlier adds its plain gap")
    axes[0].set_ylabel("package in LPA (output)")

    # right: MSE squares the residual, drawn as a square on the gap
    side = resid[out]
    square = plt.Rectangle((cgpa[out], fitted[out]), width=side * 0.45,
                           height=side, color=PURPLE, alpha=0.25, zorder=1)
    axes[1].add_patch(square)
    axes[1].annotate(f"squared = {side**2:.0f}\nMSE counts this area",
                     xy=(cgpa[out] + side * 0.22, fitted[out] + side / 2),
                     xytext=(cgpa[out] - 3.4, fitted[out] - 0.3), fontsize=9,
                     arrowprops=dict(arrowstyle="->", color="black"))
    axes[1].set_title("MSE: the same outlier adds its gap squared")

    axes[0].legend(loc="upper left", fontsize=8)
    fig.suptitle("One outlier barely shifts MAE but blows up MSE", y=1.02,
                 fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "mae_vs_mse_outlier.png")


def r2_variance_explained():
    # R2 is the variance the fitted line explains relative to a mean baseline.
    # Left panel: the mean line (the best you can do with no input), with every
    # point's gap to the mean. Right panel: the fitted line, with the smaller
    # remaining gaps. The shrinkage from left to right is what R2 measures.
    rng = np.random.default_rng(3)
    cgpa = np.linspace(5.2, 9.3, 14)
    package = 0.9 * cgpa - 2.0 + rng.normal(0, 0.45, cgpa.size)
    mean_y = package.mean()
    m, b = np.polyfit(cgpa, package, 1)
    fitted = m * cgpa + b
    xs = np.linspace(cgpa.min() - 0.2, cgpa.max() + 0.2, 100)

    fig, axes = plt.subplots(1, 2, figsize=(11, 4.4), sharex=True, sharey=True)

    # left: mean baseline and the variance it leaves (SST)
    axes[0].axhline(mean_y, color=GREY, lw=2.0, zorder=2, label="mean baseline")
    for i, (x, y) in enumerate(zip(cgpa, package)):
        axes[0].plot([x, x], [y, mean_y], color=ORANGE, lw=1.4, ls="--", zorder=1,
                     label="gap to the mean" if i == 0 else None)
    axes[0].scatter(cgpa, package, color=BLUE, s=42, zorder=3, label="actual package")
    axes[0].set_title("Mean baseline: total variance to explain")
    axes[0].set_xlabel("CGPA (input)")
    axes[0].set_ylabel("package in LPA (output)")
    axes[0].legend(loc="upper left", fontsize=8)

    # right: fitted line and the variance it leaves (SSR), much smaller
    axes[1].plot(xs, m * xs + b, color=RED, lw=2.0, zorder=2, label="fitted line")
    for i, (x, y, yhat) in enumerate(zip(cgpa, package, fitted)):
        axes[1].plot([x, x], [y, yhat], color=GREEN, lw=1.4, ls="--", zorder=1,
                     label="gap to the fit" if i == 0 else None)
    axes[1].scatter(cgpa, package, color=BLUE, s=42, zorder=3, label="actual package")
    axes[1].set_title("Fitted line: the variance it leaves is smaller")
    axes[1].set_xlabel("CGPA (input)")
    axes[1].legend(loc="upper left", fontsize=8)

    fig.suptitle("R2 is how much of the mean-baseline variance the fit removes",
                 y=1.02, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "r2_variance_explained.png")


def convex_vs_nonconvex():
    # A convex loss has a single global minimum, so setting the slope to zero
    # lands on the optimum. A non-convex loss has several local minima and
    # maxima, so a zero-slope point can be the wrong one. Each panel draws the
    # chord test: a line segment between two points stays above a convex curve
    # but dips below a non-convex one.
    fig, axes = plt.subplots(1, 2, figsize=(11, 4.4))

    # left: convex bowl
    x = np.linspace(-3.0, 3.0, 400)
    yc = 0.45 * x**2 + 0.5
    axes[0].plot(x, yc, color=BLUE, lw=2.4, zorder=3, label="convex loss")
    # chord between two points lies above the curve everywhere
    xa, xb = -2.4, 2.1
    ya, yb = 0.45 * xa**2 + 0.5, 0.45 * xb**2 + 0.5
    axes[0].plot([xa, xb], [ya, yb], color=ORANGE, lw=1.8, ls="--", zorder=2,
                 label="chord stays above")
    axes[0].scatter([xa, xb], [ya, yb], color=ORANGE, s=40, zorder=4)
    # single global minimum
    axes[0].scatter([0], [0.5], color=GREEN, s=90, zorder=5, marker="o",
                    label="one global minimum")
    axes[0].set_title("Convex loss: one minimum")
    axes[0].set_xlabel("parameter")
    axes[0].set_ylabel("loss")
    axes[0].legend(loc="upper center", fontsize=8)

    # right: non-convex wavy curve
    xn = np.linspace(-3.4, 3.4, 500)
    yn = 0.25 * xn**2 + 1.6 * np.sin(1.9 * xn) + 2.6
    axes[1].plot(xn, yn, color=BLUE, lw=2.4, zorder=3, label="non-convex loss")
    # chord that dips below the curve between its endpoints
    xa2, xb2 = -2.7, 1.1
    ya2 = 0.25 * xa2**2 + 1.6 * np.sin(1.9 * xa2) + 2.6
    yb2 = 0.25 * xb2**2 + 1.6 * np.sin(1.9 * xb2) + 2.6
    axes[1].plot([xa2, xb2], [ya2, yb2], color=ORANGE, lw=1.8, ls="--", zorder=2,
                 label="chord dips below")
    axes[1].scatter([xa2, xb2], [ya2, yb2], color=ORANGE, s=40, zorder=4)
    # mark a local minimum (a trap) and the global minimum
    grid = np.linspace(-3.4, 3.4, 4000)
    gy = 0.25 * grid**2 + 1.6 * np.sin(1.9 * grid) + 2.6
    gi = int(np.argmin(gy))
    axes[1].scatter([grid[gi]], [gy[gi]], color=GREEN, s=90, zorder=5,
                    label="global minimum")
    # a local minimum to the right of centre
    right = grid > 1.0
    li = int(np.argmin(np.where(right, gy, np.inf)))
    axes[1].scatter([grid[li]], [gy[li]], color=RED, s=90, zorder=5, marker="X",
                    label="local minimum (a trap)")
    axes[1].set_title("Non-convex loss: many minima and maxima")
    axes[1].set_xlabel("parameter")
    axes[1].legend(loc="upper center", fontsize=8)

    fig.suptitle("Convex loss has one minimum; non-convex loss has many",
                 y=1.02, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "convex_vs_nonconvex.png")


def derivative_slope():
    # The geometric reason differentiation reads as a slope: a secant through
    # two points on a curve turns into the tangent at a single point as the
    # gap dx shrinks to zero. Left panel: a wide secant over an interval.
    # Right panel: the tangent at the same point, the instantaneous slope.
    f = lambda x: 0.35 * x**2 + 0.4
    df = lambda x: 0.7 * x
    xs = np.linspace(0.2, 4.6, 400)
    x0 = 2.3

    fig, axes = plt.subplots(1, 2, figsize=(11, 4.4), sharex=True, sharey=True)

    # left: secant over a wide interval delta x
    dx = 1.7
    x1 = x0 + dx
    for ax in axes:
        ax.plot(xs, f(xs), color=BLUE, lw=2.4, zorder=3, label="y = f(x)")
        ax.set_xlabel("x")
    axes[0].plot([x0, x1], [f(x0), f(x1)], color=ORANGE, lw=2.0, zorder=2,
                 label="secant over an interval")
    axes[0].scatter([x0, x1], [f(x0), f(x1)], color=ORANGE, s=45, zorder=4)
    # right-angle guides showing the rise over the run
    axes[0].plot([x0, x1], [f(x0), f(x0)], color=GREY, lw=1.2, ls=":", zorder=1)
    axes[0].plot([x1, x1], [f(x0), f(x1)], color=GREY, lw=1.2, ls=":", zorder=1)
    axes[0].annotate("run = delta x", xy=((x0 + x1) / 2, f(x0)),
                     xytext=((x0 + x1) / 2 - 0.3, f(x0) - 1.2), fontsize=9)
    axes[0].annotate("rise = f(x+delta x) - f(x)", xy=(x1, (f(x0) + f(x1)) / 2),
                     xytext=(x1 - 1.9, (f(x0) + f(x1)) / 2 + 0.6), fontsize=9)
    axes[0].set_title("Average rate of change over an interval")
    axes[0].set_ylabel("y")
    axes[0].legend(loc="upper left", fontsize=8)

    # right: tangent line at x0 (the limit as dx -> 0)
    slope = df(x0)
    tx = np.linspace(x0 - 1.6, x0 + 1.6, 50)
    ty = f(x0) + slope * (tx - x0)
    axes[1].plot(tx, ty, color=RED, lw=2.0, zorder=2, label="tangent at one point")
    axes[1].scatter([x0], [f(x0)], color=RED, s=70, zorder=4)
    axes[1].set_title("Instantaneous rate of change: the slope at a point")
    axes[1].legend(loc="upper left", fontsize=8)

    fig.suptitle("Shrinking the interval turns the secant into the tangent",
                 y=1.02, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "derivative_slope.png")


def gradient_descent_steps():
    # Gradient descent walks downhill on the loss curve. From a random start it
    # repeatedly moves against the slope by a small learning-rate step, so it
    # converges on the minimum without ever solving for the slope being zero.
    f = lambda b: 0.5 * (b - 4.0)**2 + 1.0
    df = lambda b: (b - 4.0)
    bs = np.linspace(-0.5, 8.5, 400)

    lr = 0.35
    b = 0.3
    pts = [b]
    for _ in range(7):
        b = b - lr * df(b)
        pts.append(b)
    pts = np.array(pts)

    fig, ax = plt.subplots(figsize=(7.2, 4.6))
    ax.plot(bs, f(bs), color=BLUE, lw=2.4, zorder=2, label="loss curve")
    # steps: fade the early ones so the active path reads left to right
    ax.scatter(pts, f(pts), color=ORANGE, s=35, zorder=4)
    ax.scatter([pts[0]], [f(pts[0])], color=GREY, s=90, zorder=5,
               label="random start")
    ax.scatter([4.0], [1.0], color=GREEN, s=110, zorder=6, marker="o",
               label="minimum")
    ax.annotate("each step moves\nagainst the slope", xy=(pts[1], f(pts[1])),
                xytext=(pts[1] + 0.4, f(pts[1]) + 2.2), fontsize=9,
                arrowprops=dict(arrowstyle="->", color="black"))
    ax.set_title("Gradient descent steps downhill to the minimum")
    ax.set_xlabel("parameter")
    ax.set_ylabel("loss")
    ax.legend(loc="upper right", fontsize=8)
    fig.tight_layout()
    _step_path(ax, pts, f(pts), ORANGE, lw=2.0, alpha0=0.7)
    save(fig, "gradient_descent_steps.png")


def gd_parabola_descent():
    # Gradient descent applied to the linear-regression loss with the slope
    # held fixed, so the loss is a parabola in the single parameter b. Left
    # panel: cost versus b, with the big early steps shrinking as the slope
    # flattens near the minimum. Right panel: the matching lines in data space
    # walking from a wrong intercept up to the best-fit line.
    fig, axes = plt.subplots(1, 2, figsize=(11, 4.4))

    # a fixed slope and the true best-fit intercept for a small example
    m = 2.4
    b_star = 4.0
    rng = np.random.default_rng(3)
    x_data = np.linspace(1.0, 9.0, 12)
    y_data = m * x_data + b_star + rng.normal(0, 1.2, x_data.size)

    # loss as a function of b alone (slope fixed): a clean parabola
    def loss(b):
        return np.mean((y_data - (m * x_data + b)) ** 2)

    def dloss(b):
        return -2.0 * np.mean(y_data - (m * x_data + b))

    bs = np.linspace(-6.0, 14.0, 400)
    ls = np.array([loss(b) for b in bs])

    # left: descent on the parabola, starting far below the optimum. The step
    # size is proportional to the slope, so it shrinks as b nears the minimum.
    axes[0].plot(bs, ls, color=BLUE, lw=2.4, zorder=2, label="loss curve L(b)")
    lr = 0.045
    b = -5.0
    path = [b]
    for _ in range(14):
        b = b - lr * dloss(b)
        path.append(b)
    path = np.array(path)
    axes[0].scatter(path, [loss(b) for b in path], color=ORANGE, s=32, zorder=4)
    axes[0].scatter([path[0]], [loss(path[0])], color=GREY, s=90, zorder=5,
                    label="random start")
    axes[0].scatter([b_star], [loss(b_star)], color=GREEN, s=110, zorder=6,
                    marker="o", label="minimum")
    axes[0].annotate("big steps far out,\ntiny steps near the bottom",
                     xy=(path[2], loss(path[2])),
                     xytext=(2.0, loss(path[0]) * 0.72), fontsize=9,
                     arrowprops=dict(arrowstyle="->", color="black"))
    axes[0].set_title("Parabolic loss in the intercept b")
    axes[0].set_xlabel("intercept b")
    axes[0].set_ylabel("loss (MSE)")
    axes[0].legend(loc="upper center", fontsize=8)

    # right: the corresponding candidate lines in data space
    axes[1].scatter(x_data, y_data, color=GREY, s=36, zorder=3, label="data")
    xs_line = np.linspace(0.5, 9.5, 50)
    show = [0, 2, 5, len(path) - 1]
    for rank, idx in enumerate(show):
        b_i = path[idx]
        is_last = idx == len(path) - 1
        axes[1].plot(xs_line, m * xs_line + b_i,
                     color=GREEN if is_last else ORANGE,
                     lw=2.4 if is_last else 1.6,
                     alpha=1.0 if is_last else 0.3 + 0.2 * rank,
                     zorder=4 if is_last else 2,
                     label="best-fit line" if is_last else
                     ("starting line" if rank == 0 else None))
    axes[1].set_title("The same steps as improving fit lines")
    axes[1].set_xlabel("input x")
    axes[1].set_ylabel("output y")
    axes[1].legend(loc="upper left", fontsize=8)

    fig.suptitle("Gradient descent on the linear-regression loss",
                 y=1.02, fontsize=13, fontweight="bold")
    fig.tight_layout()
    _step_path(axes[0], path, [loss(b) for b in path], ORANGE, lw=2.0, alpha0=0.7)
    save(fig, "gd_parabola_descent.png")


def learning_rate_effect():
    f = lambda b: 0.5 * (b - 4.0) ** 2 + 1.0
    df = lambda b: (b - 4.0)
    bs = np.linspace(-1.0, 9.0, 400)
    start = 0.2

    def run(lr, steps):
        b = start
        pts = [b]
        for _ in range(steps):
            b = b - lr * df(b)
            pts.append(b)
        return np.array(pts)
    # On this loss a step multiplies the distance to the minimum by (1 - lr):
    # 0.06 crawls, 0.55 lands in a few steps, and 2.1 (a factor of -1.1)
    # overshoots further on every bounce, so the loss climbs: it diverges.
    specs = [
        (0.06, 14, "Too small: slow, may stop short", BLUE),
        (0.55, 8, "Well chosen: quick, clean descent", GREEN),
        (2.1, 3, "Too large: overshoots and diverges", RED),
    ]
    fig, axes = plt.subplots(1, 3, figsize=(12, 3.8), sharey=True)
    paths = []
    for ax, (lr, steps, title, col) in zip(axes, specs):
        ax.plot(bs, f(bs), color=GREY, lw=2.0, zorder=2)
        pts = run(lr, steps)
        paths.append((ax, pts, col))
        ax.scatter(pts, f(pts), color=col, s=26, zorder=4)
        ax.scatter([start], [f(start)], color=INK, s=55, zorder=5, marker="s")
        ax.scatter([4.0], [1.0], color=GREEN, s=80, zorder=6, marker="o")
        ax.set_title(title, fontsize=10)
        ax.set_xlabel("parameter")
        ax.set_ylim(0, 14)
    axes[0].set_ylabel("loss")
    fig.suptitle("The learning rate sets the step size", y=1.04,
                 fontsize=13, fontweight="bold")
    fig.tight_layout()
    for ax, pts, col in paths:
        _step_path(ax, pts, f(pts), col, lw=1.8, alpha0=0.55)
    save(fig, "learning_rate_effect.png")


def gd_variants_paths():
    # Batch, stochastic, and mini-batch gradient descent reaching the same
    # minimum on a loss surface drawn as contours. Batch takes a smooth direct
    # path (one update per epoch over all rows); stochastic is noisy (one update
    # per row); mini-batch sits between the two (one update per batch).
    mb, bb = 4.0, 3.0  # true centre of the bowl
    gm, gb = np.meshgrid(np.linspace(-1, 9, 240), np.linspace(-2, 8, 240))
    # a mildly elongated bowl so the descent direction is visible
    Z = 0.6 * (gm - mb) ** 2 + 1.0 * (gb - bb) ** 2

    fig, axes = plt.subplots(1, 3, figsize=(12, 4.2), sharex=True, sharey=True)
    levels = np.linspace(1, 60, 12)
    start = np.array([0.4, 7.2])
    rng = np.random.default_rng(7)

    def smooth_path(jitter, steps, lr):
        p = start.copy()
        pts = [p.copy()]
        for _ in range(steps):
            grad = np.array([1.2 * (p[0] - mb), 2.0 * (p[1] - bb)])
            noise = rng.normal(0, jitter, 2)
            p = p - lr * (grad + noise)
            pts.append(p.copy())
        return np.array(pts)

    specs = [
        ("Batch GD: one update per epoch", 0.0, 22, 0.16, BLUE),
        ("Stochastic GD: one update per row", 3.4, 60, 0.07, ORANGE),
        ("Mini-batch GD: one update per batch", 1.3, 34, 0.11, GREEN),
    ]
    for ax, (title, jitter, steps, lr, col) in zip(axes, specs):
        ax.contour(gm, gb, Z, levels=levels, colors=GREY, alpha=0.45,
                   linewidths=0.8)
        pts = smooth_path(jitter, steps, lr)
        ax.plot(pts[:, 0], pts[:, 1], color=col, lw=1.7, zorder=3)
        ax.scatter(pts[:, 0], pts[:, 1], color=col, s=14, zorder=4)
        ax.scatter([start[0]], [start[1]], color="black", s=60, marker="s",
                   zorder=5, label="start")
        ax.scatter([mb], [bb], color=RED, s=90, marker="o", zorder=6,
                   label="minimum")
        ax.set_title(title, fontsize=10)
        ax.set_xlabel("slope m")
        ax.legend(loc="upper right", fontsize=8)
    axes[0].set_ylabel("intercept b")
    fig.suptitle("Batch is direct, stochastic is noisy, mini-batch sits between",
                 y=1.03, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "gd_variants_paths.png")


def regression_variance_decomposition():
    # The total deviation of one point from the mean splits exactly into the
    # part the regression line explains and the part it leaves as a residual:
    # (y - mean) = (y_hat - mean) + (y - y_hat), i.e. TSS = ESS + RSS summed and
    # squared. Draw the mean line and the fitted line together, then on one
    # chosen point show all three segments stacked side by side so the split is
    # visible rather than stated.
    rng = np.random.default_rng(5)
    exp = np.linspace(1.0, 9.0, 12)
    salary = 0.8 * exp + 2.0 + rng.normal(0, 0.6, exp.size)
    mean_y = salary.mean()
    m, b = np.polyfit(exp, salary, 1)
    fitted = m * exp + b
    xs = np.linspace(exp.min() - 0.3, exp.max() + 0.3, 100)

    fig, ax = plt.subplots(figsize=(8.4, 5.4))
    ax.axhline(mean_y, color=GREY, lw=2.0, zorder=2, label="mean line (no input)")
    ax.plot(xs, m * xs + b, color=RED, lw=2.2, zorder=2, label="regression line")
    ax.scatter(exp, salary, color=BLUE, s=42, zorder=4, label="actual salary")

    # a hand-placed point whose fitted value sits well below both its actual
    # value and the mean, so all three parts are clearly sized: the total split
    # is (actual - mean) = (fit - mean) + (actual - fit).
    px = 8.2
    pyhat = m * px + b
    py = pyhat + 1.6  # actual sits clearly above the fit at this x
    ax.scatter([px], [py], color=BLUE, s=90, zorder=5, edgecolor="black")

    # reference column on the left shows the single total deviation; the column
    # on the right shows the same total stacked as explained (bottom) + residual
    # (top), so the eye reads TSS = ESS + RSS.
    x_total = px + 0.9
    x_split = px + 1.7

    ax.plot([x_total, x_total], [mean_y, py], color=PURPLE, lw=5.0, zorder=3,
            solid_capstyle="butt")
    ax.plot([x_split, x_split], [mean_y, pyhat], color=GREEN, lw=5.0, zorder=3,
            solid_capstyle="butt")
    ax.plot([x_split, x_split], [pyhat, py], color=ORANGE, lw=5.0, zorder=3,
            solid_capstyle="butt")

    # dotted guides tying the point and its fitted value across to the columns
    ax.plot([px, x_split], [py, py], color=GREY, lw=0.8, ls=":", zorder=1)
    ax.plot([px, x_split], [pyhat, pyhat], color=GREY, lw=0.8, ls=":", zorder=1)

    # In the empty space above the line on the left (below the mean line the
    # label sat on the regression line and the points).
    # Above the regression line, left of the highlighted point: a short leader
    # to the top of the bar that crosses neither the line nor a point.
    ax.annotate("total (TSS term):\nactual minus mean",
                xy=(x_total - 0.06, py - 0.5), xytext=(4.6, py - 0.15), va="center",
                color=PURPLE, fontsize=9,
                arrowprops=dict(arrowstyle="->", color=PURPLE))
    ax.annotate("explained\n(ESS term):\nfit minus mean",
                xy=(x_split, (mean_y + pyhat) / 2), xytext=(x_split + 0.4, mean_y - 1.6),
                color=GREEN, fontsize=9,
                arrowprops=dict(arrowstyle="->", color=GREEN))
    ax.annotate("residual\n(RSS term):\nactual minus fit",
                xy=(x_split, (pyhat + py) / 2), xytext=(x_split + 0.4, py - 0.2),
                color=ORANGE, fontsize=9,
                arrowprops=dict(arrowstyle="->", color=ORANGE))

    ax.set_xlim(exp.min() - 0.6, exp.max() + 3.4)
    ax.set_ylim(salary.min() - 0.6, salary.max() + 2.2)
    ax.set_title("Total deviation splits into explained plus residual")
    ax.set_xlabel("experience in years (input)")
    ax.set_ylabel("salary (output)")
    ax.legend(loc="upper left", fontsize=9)
    fig.tight_layout()
    save(fig, "regression_variance_decomposition.png")


def f_test_rejection_region():
    # The F-test for overall significance places the F-statistic on an
    # F-distribution and shades the right tail beyond the critical value as the
    # rejection region. A large F lands in that tail, so its p-value (the tail
    # area) falls below the significance level and the null is rejected.
    df1, df2 = 3, 60
    x = np.linspace(0.001, 6, 500)
    y = stats.f.pdf(x, df1, df2)
    f_crit = stats.f.ppf(0.95, df1, df2)
    f_stat = 4.3  # an observed statistic well inside the rejection region

    fig, ax = plt.subplots(figsize=(8, 4.4))
    ax.plot(x, y, color=BLUE, lw=2.2, zorder=3,
            label=f"F-distribution (df1={df1}, df2={df2})")
    mask = x >= f_crit
    ax.fill_between(x[mask], y[mask], color=RED, alpha=0.35, zorder=2,
                    label="rejection region (α = 0.05)")
    ax.axvline(f_crit, color=RED, ls="--", lw=1.4, zorder=3)
    ax.plot([f_stat, f_stat], [0, 0.52], color=GREEN, lw=2.2, zorder=4)

    ax.annotate(f"critical value\n{f_crit:.2f}", xy=(f_crit, stats.f.pdf(f_crit, df1, df2)),
                xytext=(f_crit + 0.5, 0.45), color=RED, fontsize=9,
                arrowprops=dict(arrowstyle="->", color=RED))
    # Right of the observed line, where nothing else is drawn (to its left the
    # label sat across the critical-value line).
    ax.annotate("observed F-statistic\n(large: little variance\nleft unexplained)",
                xy=(f_stat, 0.02), xytext=(f_stat + 0.18, 0.33), color=GREEN,
                fontsize=9, ha="left",
                arrowprops=dict(arrowstyle="->", color=GREEN))

    ax.set_ylim(0, 0.75)
    ax.set_title("A large F falls in the right tail, so the p-value is small")
    ax.set_xlabel("F value")
    ax.set_ylabel("density")
    ax.legend(loc="upper right", fontsize=9)
    fig.tight_layout()
    save(fig, "f_test_rejection_region.png")


def polynomial_underfit_vs_fit():
    # Why polynomial regression exists: a straight line cannot follow curved
    # data, so it underfits. Adding polynomial features lets the same linear
    # machinery bend to the shape. Left panel: the best straight line on a
    # parabolic cloud, missing the curve. Right panel: a degree-2 polynomial
    # fit tracking the same points closely.
    rng = np.random.default_rng(4)
    x = np.linspace(-3.0, 3.0, 40)
    y = 0.8 * x**2 + 0.9 * x + 2.0 + rng.normal(0, 1.1, x.size)
    xs = np.linspace(x.min() - 0.2, x.max() + 0.2, 200)

    # straight line fit (underfit)
    m, b = np.polyfit(x, y, 1)
    # degree-2 polynomial fit
    c2 = np.polyfit(x, y, 2)

    fig, axes = plt.subplots(1, 2, figsize=(11, 4.4), sharey=True)
    axes[0].scatter(x, y, color=BLUE, s=38, zorder=3, label="non-linear data")
    axes[0].plot(xs, m * xs + b, color=RED, lw=2.2, zorder=2,
                 label="straight line (underfits)")
    axes[0].set_title("A straight line cannot follow a curve")
    axes[0].set_xlabel("input x")
    axes[0].set_ylabel("output y")
    axes[0].legend(loc="upper center", fontsize=8)

    axes[1].scatter(x, y, color=BLUE, s=38, zorder=3, label="non-linear data")
    axes[1].plot(xs, np.polyval(c2, xs), color=GREEN, lw=2.4, zorder=2,
                 label="degree-2 polynomial fit")
    axes[1].set_title("Polynomial features let the fit bend to the data")
    axes[1].set_xlabel("input x")
    axes[1].legend(loc="upper center", fontsize=8)

    fig.suptitle("Polynomial regression: linear machinery on added x squared terms",
                 y=1.02, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "polynomial_underfit_vs_fit.png")


def polynomial_degree_tradeoff():
    # The degree is a hyperparameter: too low underfits, a middling value
    # captures the true shape, and too high overfits by chasing noise. Three
    # panels share the same points and the true curve, varying only the degree.
    rng = np.random.default_rng(11)
    x = np.linspace(-3.0, 3.0, 22)
    true = 0.8 * x**2 + 0.9 * x + 2.0
    y = true + rng.normal(0, 1.4, x.size)
    xs = np.linspace(x.min(), x.max(), 300)
    true_xs = 0.8 * xs**2 + 0.9 * xs + 2.0

    specs = [
        (1, "Degree 1: underfits", RED),
        (2, "Degree 2: fits the shape", GREEN),
        (15, "Degree 15: overfits the noise", PURPLE),
    ]
    fig, axes = plt.subplots(1, 3, figsize=(12, 3.8), sharey=True)
    for ax, (deg, title, col) in zip(axes, specs):
        coeffs = np.polyfit(x, y, deg)
        ax.plot(xs, true_xs, color=GREY, lw=1.6, ls="--", zorder=2,
                label="true relationship")
        ax.scatter(x, y, color=BLUE, s=28, zorder=3, label="data")
        ax.plot(xs, np.polyval(coeffs, xs), color=col, lw=2.2, zorder=4,
                label=f"degree {deg} fit")
        ax.set_title(title, fontsize=10)
        ax.set_xlabel("input x")
        ax.set_ylim(true.min() - 5, true.max() + 5)
        ax.legend(loc="upper center", fontsize=7)
    axes[0].set_ylabel("output y")
    fig.suptitle("The degree sets the trade-off between underfitting and overfitting",
                 y=1.03, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "polynomial_degree_tradeoff.png")


def residual_plot_linearity():
    # The residual plot is the sharpest check for linearity. When the
    # relationship is linear, residuals scatter randomly around zero; when it is
    # non-linear, they trace a systematic pattern. Left panel: linear data,
    # random band. Right panel: curved data forced through a line, a parabola in
    # the residuals.
    rng = np.random.default_rng(8)
    n = 80

    # linear data: residuals land randomly around zero
    x1 = np.linspace(0, 10, n)
    y1 = 1.4 * x1 + 3.0 + rng.normal(0, 1.2, n)
    m1, b1 = np.polyfit(x1, y1, 1)
    r1 = y1 - (m1 * x1 + b1)

    # non-linear data fit with a straight line: residuals curve
    x2 = np.linspace(-3, 3, n)
    y2 = 1.2 * x2**2 + rng.normal(0, 0.8, n)
    m2, b2 = np.polyfit(x2, y2, 1)
    fit2 = m2 * x2 + b2
    r2 = y2 - fit2

    fig, axes = plt.subplots(1, 2, figsize=(11, 4.2), sharey=False)
    axes[0].scatter(m1 * x1 + b1, r1, color=GREEN, s=26, zorder=3)
    axes[0].axhline(0, color=RED, lw=1.6, ls="--", zorder=2)
    axes[0].set_title("Linear data: residuals scatter around zero")
    axes[0].set_xlabel("predicted value")
    axes[0].set_ylabel("residual (actual minus predicted)")

    axes[1].scatter(fit2, r2, color=ORANGE, s=26, zorder=3)
    axes[1].axhline(0, color=RED, lw=1.6, ls="--", zorder=2)
    axes[1].set_title("Non-linear data: residuals trace a pattern")
    axes[1].set_xlabel("predicted value")
    axes[1].set_ylabel("residual (actual minus predicted)")

    fig.suptitle("A residual plot reveals non-linearity as a pattern",
                 y=1.02, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "residual_plot_linearity.png")


def residual_normality_check():
    # The normality-of-residuals assumption is checked with a histogram and a
    # Q-Q plot. Normal residuals give a bell-shaped histogram and points hugging
    # the diagonal; non-normal residuals skew the histogram and bend the Q-Q
    # points away from the line. Two columns contrast a normal and a skewed set.
    rng = np.random.default_rng(14)
    normal_res = rng.normal(0, 1, 400)
    skewed_res = rng.exponential(1.0, 400)
    skewed_res = skewed_res - skewed_res.mean()

    fig, axes = plt.subplots(2, 2, figsize=(10, 7))

    axes[0, 0].hist(normal_res, bins=30, color=GREEN, alpha=0.75, edgecolor="none")
    axes[0, 0].set_title("Normal residuals: bell-shaped histogram")
    axes[0, 0].set_xlabel("residual")
    axes[0, 0].set_ylabel("count")

    stats.probplot(normal_res, dist="norm", plot=axes[0, 1])
    axes[0, 1].set_title("Normal residuals: points on the line")
    axes[0, 1].get_lines()[0].set_color(BLUE)
    axes[0, 1].get_lines()[0].set_markersize(3)
    axes[0, 1].get_lines()[1].set_color(RED)

    axes[1, 0].hist(skewed_res, bins=30, color=ORANGE, alpha=0.75, edgecolor="none")
    axes[1, 0].set_title("Skewed residuals: lopsided histogram")
    axes[1, 0].set_xlabel("residual")
    axes[1, 0].set_ylabel("count")

    stats.probplot(skewed_res, dist="norm", plot=axes[1, 1])
    axes[1, 1].set_title("Skewed residuals: points bend off the line")
    axes[1, 1].get_lines()[0].set_color(BLUE)
    axes[1, 1].get_lines()[0].set_markersize(3)
    axes[1, 1].get_lines()[1].set_color(RED)

    fig.suptitle("Checking residual normality with a histogram and a Q-Q plot",
                 y=1.01, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "residual_normality_check.png")


def homoscedasticity_vs_hetero():
    # Homoscedasticity means the residual spread stays constant across the
    # inputs; heteroscedasticity means it changes, often a funnel that widens.
    # Left panel: a constant band around the line. Right panel: a fanning spread
    # that violates the assumption and breaks the standard-error formula.
    rng = np.random.default_rng(21)
    n = 120
    x = np.linspace(1, 10, n)

    # homoscedastic: noise amplitude is constant
    y_homo = 1.3 * x + 2.0 + rng.normal(0, 1.0, n)
    mh, bh = np.polyfit(x, y_homo, 1)

    # heteroscedastic: noise amplitude grows with x (funnel)
    y_het = 1.3 * x + 2.0 + rng.normal(0, 1.0, n) * (0.25 * x)
    mt, bt = np.polyfit(x, y_het, 1)
    xs = np.linspace(x.min(), x.max(), 100)

    fig, axes = plt.subplots(1, 2, figsize=(11, 4.2), sharey=True)
    axes[0].scatter(x, y_homo, color=GREEN, s=24, zorder=3, label="data")
    axes[0].plot(xs, mh * xs + bh, color=RED, lw=2.0, zorder=2,
                 label="regression line")
    axes[0].set_title("Homoscedastic: constant spread")
    axes[0].set_xlabel("input x")
    axes[0].set_ylabel("output y")
    axes[0].legend(loc="upper left", fontsize=8)

    axes[1].scatter(x, y_het, color=ORANGE, s=24, zorder=3, label="data")
    axes[1].plot(xs, mt * xs + bt, color=RED, lw=2.0, zorder=2,
                 label="regression line")
    axes[1].set_title("Heteroscedastic: spread fans out with x")
    axes[1].set_xlabel("input x")
    axes[1].legend(loc="upper left", fontsize=8)

    fig.suptitle("Constant residual spread holds; a changing spread violates it",
                 y=1.02, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "homoscedasticity_vs_hetero.png")


def multicollinearity_correlation_heatmap():
    # Detecting multicollinearity with a correlation matrix. Two panels share
    # the same three input columns; the left panel is a dataset where two inputs
    # are strongly correlated (a red off-diagonal cell), the right panel is a
    # clean dataset where the off-diagonal correlations are near zero. The eye
    # goes straight to the hot off-diagonal cell that flags the problem.
    labels = ["TV", "radio", "newspaper"]

    # left: strong linear dependence between TV and radio
    corr_bad = np.array([
        [1.00, 0.88, 0.07],
        [0.88, 1.00, 0.05],
        [0.07, 0.05, 1.00],
    ])
    # right: no meaningful dependence between any pair of inputs
    corr_ok = np.array([
        [1.00, 0.06, 0.04],
        [0.06, 1.00, 0.09],
        [0.04, 0.09, 1.00],
    ])

    fig, axes = plt.subplots(1, 2, figsize=(11, 4.6))
    for ax, corr, title in zip(
        axes, [corr_bad, corr_ok],
        ["Strong correlation: multicollinearity",
         "Near-zero correlation: no multicollinearity"],
    ):
        im = ax.imshow(corr, cmap="coolwarm", vmin=-1, vmax=1)
        ax.set_xticks(range(len(labels)))
        ax.set_yticks(range(len(labels)))
        ax.set_xticklabels(labels)
        ax.set_yticklabels(labels)
        ax.grid(False)
        # annotate every cell with its correlation value
        for i in range(len(labels)):
            for j in range(len(labels)):
                val = corr[i, j]
                shade = "white" if abs(val) > 0.6 else "black"
                ax.text(j, i, f"{val:.2f}", ha="center", va="center",
                        color=shade, fontsize=10)
        ax.set_title(title, fontsize=11)
    fig.colorbar(im, ax=axes, fraction=0.025, pad=0.04,
                 label="Pearson correlation")
    fig.suptitle("Scan the off-diagonal cells for a value near 1 or -1",
                 y=1.02, fontsize=13, fontweight="bold")
    save(fig, "multicollinearity_correlation_heatmap.png")


def multicollinearity_confidence_band():
    # The geometric meaning of an inflated standard error. Two panels fit the
    # same line to the same points, but the left draws a wide confidence band
    # (large standard error, high uncertainty about where the true line sits)
    # and the right a narrow band (small standard error). A wide band is the
    # visible symptom of multicollinearity inflating coefficient variance.
    rng = np.random.default_rng(11)
    n = 40
    x = np.linspace(1, 10, n)
    y = 1.1 * x + 2.0 + rng.normal(0, 1.2, n)
    m, b = np.polyfit(x, y, 1)
    xs = np.linspace(x.min(), x.max(), 100)
    line = m * xs + b
    centre = xs.mean()

    fig, axes = plt.subplots(1, 2, figsize=(11, 4.4), sharey=True)
    # a band that widens away from the centre, mimicking a confidence interval
    shape = 1.0 + ((xs - centre) / (xs.max() - centre)) ** 2
    for ax, width, title, colour in zip(
        axes, [2.6, 0.7],
        ["High standard error: wide, uncertain band",
         "Low standard error: narrow, confident band"],
        [RED, BLUE],
    ):
        band = width * shape
        ax.fill_between(xs, line - band, line + band, color=colour, alpha=0.2,
                        zorder=1, label="95% confidence band")
        ax.plot(xs, line, color=colour, lw=2.2, zorder=3, label="fitted line")
        ax.scatter(x, y, color=GREY, s=22, zorder=2, label="data")
        ax.set_title(title, fontsize=11)
        ax.set_xlabel("input x")
        ax.legend(loc="upper left", fontsize=8)
    axes[0].set_ylabel("output y")
    fig.suptitle(
        "Multicollinearity inflates the standard error, widening the band",
        y=1.02, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "multicollinearity_confidence_band.png")


# ============================================================ NumPy & Pandas


def resample_up_down():
    """Downsampling: many daily values aggregate to one monthly value.
    Upsampling: few values spread over finer slots that need filling."""
    rng = np.random.default_rng(3)
    fig, axes = plt.subplots(1, 2, figsize=(11.5, 3.9))
    ax = axes[0]
    days = np.arange(30)
    vals = 50 + np.cumsum(rng.normal(0, 2, 30))
    ax.plot(days, vals, "o", color=GREY, markersize=3.5, label="daily values")
    for lo, hi, c in ((0, 10, BLUE), (10, 20, ORANGE), (20, 30, GREEN)):
        ax.axvspan(lo - 0.5, hi - 0.5, color=c, alpha=0.12)
        ax.hlines(vals[lo:hi].mean(), lo - 0.5, hi - 0.5, color=c, lw=3)
    ax.set_title('Downsampling: resample("10D").mean()')
    ax.set_xlabel("day")
    ax.legend(loc="upper left", frameon=False)
    ax = axes[1]
    x = np.array([0, 1, 2, 3])
    y = np.array([60, 66, 63, 70])
    xf = np.arange(0, 3.01, 0.5)
    ax.plot(xf, np.interp(xf, x, y), "-", color=ORANGE, lw=1.5, label="interpolated")
    ax.plot(xf, np.where(np.isin(xf, x), np.interp(xf, x, y), np.nan), "o",
            color=BLUE, markersize=8, label="original")
    ax.plot(xf[~np.isin(xf, x)], np.interp(xf, x, y)[~np.isin(xf, x)], "o",
            color="white", markeredgecolor=ORANGE, markersize=8, label="new empty slot, filled")
    ax.set_title('Upsampling: resample("12h").interpolate()')
    ax.set_xlabel("day")
    ax.legend(loc="lower right", frameon=False)
    save(fig, "resample_up_down.png")


def rolling_window():
    """A noisy line, a window of five points, and the smoother moving average."""
    rng = np.random.default_rng(8)
    x = np.arange(30)
    y = 10 + 0.15 * x + rng.normal(0, 1.2, 30)
    avg = np.convolve(y, np.ones(5) / 5, mode="valid")
    fig, ax = plt.subplots(figsize=(9, 3.9))
    ax.plot(x, y, "-o", color=GREY, markersize=3.5, lw=1, label="values")
    ax.plot(x[4:], avg, "-", color=ORANGE, lw=2.5, label="rolling(5).mean()")
    ax.axvspan(14.5, 19.5, color=BLUE, alpha=0.15)
    ax.annotate("window of 5\nslides right", xy=(17, y[15:20].max() + 0.2),
                xytext=(17, y.max() + 1.0), ha="center", color=BLUE, fontsize=9,
                arrowprops=dict(arrowstyle="-|>", color=BLUE, lw=1.2))
    ax.annotate("first 4 results are NaN", xy=(2, y[2]), xytext=(2.5, y.min() - 1.4),
                color=GREY, fontsize=9)
    ax.set_ylim(y.min() - 2, y.max() + 2.5)
    ax.set_title("Rolling window: each point averages the last five values")
    ax.legend(loc="upper left", frameon=False)
    save(fig, "rolling_window.png")


# ============================================================ EDA & visualization


def matplotlib_figure_anatomy():
    """A small line chart with every named part pointed out."""
    from matplotlib.patches import ConnectionPatch
    fig = plt.figure(figsize=(10, 6))
    ax = fig.add_axes([0.27, 0.2, 0.46, 0.58])
    x = np.arange(1, 8)
    ax.plot(x, [3, 4, 4.5, 6, 5.5, 7, 8], "-o", color=BLUE, lw=2, label="Series A")
    ax.plot(x, [2.6, 3, 3.6, 3.4, 4.5, 5, 5.5], "-s", color=ORANGE, lw=2, label="Series B")
    ax.set_xlabel("x label")
    ax.set_ylabel("y label")
    ax.set_title("Title")
    ax.set_ylim(1.5, 8.5)
    ax.legend(loc="lower right", frameon=True)
    ax.grid(True, alpha=0.25)
    fig.patches.append(plt.Rectangle((0.01, 0.02), 0.97, 0.96, transform=fig.transFigure,
                                     fill=False, ec=GREY, lw=2, ls="--"))
    fig.text(0.03, 0.94, "Figure (the whole canvas)", color=GREY, fontsize=11,
             fontweight="bold", va="top")
    # (label, label position in figure fraction, target, target coordinate system, color)
    notes = [
        ("Title", (0.80, 0.86), (0.62, 1.03), "axes fraction", RED),
        ("Axes", (0.80, 0.72), (1.0, 0.85), "axes fraction", PURPLE),
        ("Line and markers", (0.80, 0.58), (7, 5.5), "data", GREEN),
        ("Legend", (0.80, 0.40), (0.96, 0.08), "axes fraction", ORANGE),
        ("Tick labels", (0.80, 0.27), (0.88, -0.04), "axes fraction", GREY),
        ("x axis label", (0.80, 0.13), (0.55, -0.14), "axes fraction", BLUE),
        ("y axis label", (0.03, 0.50), (-0.13, 0.5), "axes fraction", BLUE),
    ]
    for text, pos, target, system, color in notes:
        fig.text(pos[0], pos[1], text, color=color, fontweight="bold", fontsize=10.5,
                 va="center", ha="left")
        start = (pos[0] - 0.005, pos[1]) if pos[0] > 0.5 else (pos[0] + 0.115, pos[1])
        fig.add_artist(ConnectionPatch(
            start, target, "figure fraction", system, axesB=ax,
            arrowstyle="-|>", color=color, lw=1.4, shrinkA=2, shrinkB=2))
    save(fig, "matplotlib_figure_anatomy.png")


if __name__ == "__main__":
    # `python generate_diagrams.py gradient_descent_steps array_axes` redraws
    # only the named figures (handy when tuning one); no arguments draws all.
    import sys
    if len(sys.argv) > 1:
        for _name in sys.argv[1:]:
            globals()[_name]()
        sys.exit(0)
    bernoulli_pmf()
    binomial_shapes()
    binomial_simulation()
    clt_convergence()
    t_vs_normal()
    confidence_interval()
    tailed_tests()
    type1_type2()
    pvalue_area()
    chi_square()
    f_distribution()
    anova_variance()
    normal_distribution()
    normal_parameters()
    empirical_rule()
    pmf_vs_pdf()
    pdf_area()
    pdf_cdf()
    skewness()
    kurtosis()
    qq_plot()
    uniform_distribution()
    lognormal_distribution()
    pareto_distribution()
    kde_concept()
    transformation()
    # descriptive statistics
    mean_median_outlier()
    boxplot_anatomy()
    histogram_shapes()
    covariance_quadrants()
    correlation_scatter()
    # tensors & linear algebra
    vector_components()
    dot_product_geometry()
    mean_centering()
    hyperplane()
    linear_transformation()
    matrix_composition()
    determinant_area()
    # machine learning fundamentals
    ml_vs_dl_data()
    regression_vs_classification()
    clustering_example()
    instance_vs_model()
    overfitting_underfitting()
    # python time complexity
    complexity_classes()
    # regression & regularization
    linear_regression_line()
    residuals_vertical()
    mlr_plane()
    mae_vs_mse_outlier()
    r2_variance_explained()
    convex_vs_nonconvex()
    derivative_slope()
    gradient_descent_steps()
    gd_parabola_descent()
    learning_rate_effect()
    gd_variants_paths()
    regression_variance_decomposition()
    f_test_rejection_region()
    polynomial_underfit_vs_fit()
    polynomial_degree_tradeoff()
    residual_plot_linearity()
    residual_normality_check()
    homoscedasticity_vs_hetero()
    multicollinearity_correlation_heatmap()
    multicollinearity_confidence_band()
    # numpy & pandas
    resample_up_down()
    rolling_window()
    # eda & visualization
    matplotlib_figure_anatomy()
    print("\nAll diagrams generated.")
