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
from matplotlib.patches import Patch, FancyBboxPatch, Circle, Ellipse, Polygon, Rectangle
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
    "determinant_area.png": _LINEAR_ALGEBRA, "tensor_dimensions.png": _LINEAR_ALGEBRA,
    # Machine Learning Fundamentals (leads the Regression track)
    "mean_centering.png": _ML_FUNDAMENTALS,
    "traditional_vs_ml.png": _ML_FUNDAMENTALS, "ai_ml_dl_hierarchy.png": _ML_FUNDAMENTALS,
    "ml_vs_dl_data.png": _ML_FUNDAMENTALS, "ml_types_supervision.png": _ML_FUNDAMENTALS,
    "regression_vs_classification.png": _ML_FUNDAMENTALS, "clustering_example.png": _ML_FUNDAMENTALS,
    "batch_vs_online.png": _ML_FUNDAMENTALS, "instance_vs_model.png": _ML_FUNDAMENTALS,
    "overfitting_underfitting.png": _ML_FUNDAMENTALS, "mldlc_cycle.png": _ML_FUNDAMENTALS,
    # Python Foundations: basics
    "compiler_vs_interpreter.png": _PYTHON,
    "variable_reference_model.png": _PYTHON,
    "type_conversion_new_object.png": _PYTHON,
    "print_sep_end.png": _PYTHON,
    "python_type_map.png": _PYTHON,
    # Python Foundations: operators & control flow
    "control_flow_branching.png": _PYTHON,
    "loop_execution.png": _PYTHON,
    "break_vs_continue.png": _PYTHON,
    # Python Foundations: strings
    "string_indexing.png": _PYTHON,
    "string_slicing.png": _PYTHON,
    # Python Foundations: time complexity
    "complexity_classes.png": _PYTHON,
    # Python Foundations: lists
    "list_vs_array_memory.png": _PYTHON,
    # Python Foundations: tuples, sets & dicts
    "set_operations.png": _PYTHON,
    # Python Foundations: functions
    "function_anatomy.png": _PYTHON,
    "function_scope.png": _PYTHON,
    "map_filter_reduce.png": _PYTHON,
    # OOP & Advanced Python
    "class_diagram.png": _OOP,
    "class_blueprint_objects.png": _OOP,
    "self_current_object.png": _OOP,
    "reference_variables.png": _OOP,
    "encapsulation_capsule.png": _OOP,
    "inheritance_types.png": _OOP,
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
    "array_axes.png": _NUMPY,
    "ndarray_dimensions.png": _NUMPY,
    "reshape_1d_to_2d.png": _NUMPY,
    "fancy_indexing.png": _NUMPY,
    "boolean_mask.png": _NUMPY,
    "broadcasting_stretch.png": _NUMPY,
    "pivot_table_fold.png": _NUMPY,
    "multiindex_stack_unstack.png": _NUMPY,
    "join_types.png": _NUMPY,
    "split_apply_combine.png": _NUMPY,
    "dataframe_anatomy.png": _NUMPY,
    "series_anatomy.png": _NUMPY,
    "concat_axes.png": _NUMPY,
    "long_vs_wide_melt.png": _NUMPY,
    "resample_up_down.png": _NUMPY,
    "rolling_window.png": _NUMPY,
    # EDA & Visualization
    "chart_choice_guide.png": _VIZ,
    "matplotlib_figure_anatomy.png": _VIZ,
    "matplotlib_two_interfaces.png": _VIZ,
    "seaborn_figure_vs_axes_level.png": _VIZ,
    "seaborn_plot_families.png": _VIZ,
    "plotly_figure_structure.png": _VIZ,
    "dash_callback_flow.png": _VIZ,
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


def save(fig, name):
    folder = IMAGE_FOLDERS.get(name, _FALLBACK)
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, name)
    _polish(fig)
    fig.savefig(path, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print("saved", path)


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
    ax.text(-z, -0.03, "-1.96", ha="center", color=RED)
    ax.text(z, -0.03, "1.96", ha="center", color=RED)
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
    ax.text(2.5, 0.03, "α = 0.05", color=RED, ha="center", fontsize=9)
    ax.text(zc, -0.03, "1.645", ha="center", color=RED)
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
    ax.text(2.7, 0.02, "0.025", color=RED, ha="center", fontsize=9)
    ax.text(-2.7, 0.02, "0.025", color=RED, ha="center", fontsize=9)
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
    ax.text(2.4, 0.05, "Type I (α)", color=RED, fontsize=9)
    ax.text(0.3, 0.05, "Type II (β)", color=ORANGE, fontsize=9)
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
    ax.text(zobs, -0.03, "observed", ha="center", color=RED)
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
    ax.text(0, 0.42, "mean (μ)\npeak", ha="center", color=RED, fontsize=9)
    ax.annotate("tail (never touches axis)", xy=(3.3, 0.01), xytext=(1.4, 0.12),
                fontsize=9, arrowprops=dict(arrowstyle="->"))
    ax.annotate("", xy=(-3.3, 0.01), xytext=(-1.6, 0.06),
                arrowprops=dict(arrowstyle="->"))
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
    ax.text(2.5, 0.015, "2.35%", ha="center", fontsize=8)
    ax.text(-2.5, 0.015, "2.35%", ha="center", fontsize=8)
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
    ax.text(0.6, -0.03, "a", ha="center"); ax.text(1.6, -0.03, "b", ha="center")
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
    core = [213, 241, 260, 281, 290, 314, 321, 350]
    full = core + [6, 1500]
    fig, ax = plt.subplots(figsize=(9.5, 4.0))
    bp = ax.boxplot([full], orientation="horizontal", widths=0.45, patch_artist=True,
                    flierprops=dict(marker="o", markerfacecolor=RED,
                                    markeredgecolor=RED, markersize=8))
    bp["boxes"][0].set(facecolor=BLUE, alpha=0.35, edgecolor=BLUE)
    bp["medians"][0].set(color=RED, lw=2)

    # read the ACTUAL drawn positions so labels line up exactly
    verts = bp["boxes"][0].get_path().vertices[:, 0]
    q1, q3 = float(verts.min()), float(verts.max())
    med = float(bp["medians"][0].get_xdata()[0])
    wlo = min(float(w.get_xdata().min()) for w in bp["whiskers"])
    whi = max(float(w.get_xdata().max()) for w in bp["whiskers"])

    # Q1 / median / Q3 labels fanned out ABOVE the box (spread x so no overlap)
    def above(x, text, tx, color):
        ax.annotate(text, xy=(x, 1.23), xytext=(tx, 2.15), ha="center",
                    fontsize=9.5, color=color, fontweight="bold",
                    arrowprops=dict(arrowstyle="->", color=color, lw=1.2))
    above(q1, "Q1", 60, BLUE)
    above(med, "median", 285, RED)
    above(q3, "Q3", 520, BLUE)

    # whiskers + outliers labelled BELOW
    def below(x, text, tx, ty, color):
        ax.annotate(text, xy=(x, 0.77), xytext=(tx, ty), ha="center",
                    fontsize=8.5, color=color,
                    arrowprops=dict(arrowstyle="->", color=color, lw=1))
    below(wlo, "whisker\n(min within fence)", wlo, -0.35, GREY)
    below(whi, "whisker\n(max within fence)", whi, -0.35, GREY)
    below(6, "outlier", 6, -0.05, RED)
    below(1500, "outlier", 1500, -0.05, RED)

    ax.text(med, 0.5, "IQR (middle 50%)", ha="center", fontsize=9,
            color=BLUE, fontweight="bold")
    ax.set_ylim(-0.7, 2.6)
    ax.set_yticks([])
    ax.set_xlabel("value")
    ax.set_title("Box plot = five-number summary + outliers (1.5×IQR rule)")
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
    ax.text(mx + 12, my + 22, "(+)(+) = +", color=GREEN, fontsize=9)
    ax.text(mx - 22, my - 24, "(−)(−) = +", color=GREEN, fontsize=9)
    ax.text(mx - 22, my + 22, "(−)(+) = −", color=RED, fontsize=9)
    ax.text(mx + 12, my - 24, "(+)(−) = −", color=RED, fontsize=9)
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
def tensor_dimensions():
    from matplotlib.patches import Rectangle
    fig, axes = plt.subplots(1, 4, figsize=(13, 3.4))

    def cell(ax, x, y, c=BLUE):
        ax.add_patch(Rectangle((x, y), 1, 1, facecolor=c, alpha=0.5, edgecolor="black"))

    # 0D scalar
    cell(axes[0], 0, 0)
    axes[0].set_title("0D — scalar")
    axes[0].set_xlim(-1, 2); axes[0].set_ylim(-1, 2)
    # 1D vector
    for i in range(4):
        cell(axes[1], i, 0, ORANGE)
    axes[1].set_title("1D — vector")
    axes[1].set_xlim(-0.5, 4.5); axes[1].set_ylim(-2, 3)
    # 2D matrix
    for i in range(3):
        for j in range(3):
            cell(axes[2], i, j, GREEN)
    axes[2].set_title("2D — matrix")
    axes[2].set_xlim(-0.5, 3.5); axes[2].set_ylim(-0.5, 3.5)
    # 3D tensor (offset grids)
    for d, off in enumerate([0, 0.4, 0.8]):
        for i in range(3):
            for j in range(3):
                axes[3].add_patch(Rectangle((i + off, j + off), 1, 1,
                                            facecolor=PURPLE, alpha=0.30,
                                            edgecolor="black"))
    axes[3].set_title("3D — tensor")
    axes[3].set_xlim(-0.5, 4.5); axes[3].set_ylim(-0.5, 4.5)
    for ax in axes:
        ax.set_aspect("equal"); ax.axis("off")
    fig.suptitle("Tensors: stacking each dimension into the next", y=1.02)
    save(fig, "tensor_dimensions.png")


# ============================================================ Vectors
def vector_components():
    fig, ax = plt.subplots(figsize=(5, 5))
    ax.quiver(0, 0, 3, 4, angles="xy", scale_units="xy", scale=1, color=BLUE, width=0.013)
    ax.plot([3, 3], [0, 4], ls="--", color=GREY)
    ax.plot([0, 3], [0, 0], ls="--", color=GREY)
    ax.text(1.4, -0.5, "x-component = 3", ha="center", fontsize=9)
    ax.text(3.15, 2, "y-component = 4", fontsize=9)
    ax.text(1.2, 2.3, "(3, 4)", color=BLUE, fontsize=12, fontweight="bold")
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
def _mlbox(ax, x, y, w, h, text, fc, tc="white", fs=10):
    ax.add_patch(FancyBboxPatch(
        (x - w / 2, y - h / 2), w, h,
        boxstyle="round,pad=0.02,rounding_size=0.12",
        facecolor=fc, edgecolor="black", alpha=0.9, lw=1.2))
    ax.text(x, y, text, ha="center", va="center", fontsize=fs, color=tc)


def _mlarrow(ax, x1, y1, x2, y2, color="black"):
    ax.annotate("", xy=(x2, y2), xytext=(x1, y1),
                arrowprops=dict(arrowstyle="-|>", color=color, lw=1.8))


def traditional_vs_ml():
    fig, axes = plt.subplots(2, 1, figsize=(9, 5))
    for ax in axes:
        ax.set_xlim(0, 7.5)
        ax.set_ylim(0, 2)
        ax.axis("off")

    ax = axes[0]
    _mlbox(ax, 1, 1, 1.6, 0.85, "Input", BLUE)
    _mlbox(ax, 3.2, 1, 1.6, 0.85, "Rules\n(you write)", ORANGE)
    _mlbox(ax, 6, 1, 1.6, 0.85, "Output", GREEN)
    ax.text(2.1, 1, "+", ha="center", va="center", fontsize=18, fontweight="bold")
    _mlarrow(ax, 4.05, 1, 5.15, 1)
    ax.set_title("Traditional programming: you write the rules")

    ax = axes[1]
    _mlbox(ax, 1, 1, 1.6, 0.85, "Input", BLUE)
    _mlbox(ax, 3.2, 1, 1.6, 0.85, "Output", GREEN)
    _mlbox(ax, 6, 1, 1.7, 0.85, "Rules\n(learned)", ORANGE)
    ax.text(2.1, 1, "+", ha="center", va="center", fontsize=18, fontweight="bold")
    _mlarrow(ax, 4.05, 1, 5.1, 1)
    ax.set_title("Machine learning: the algorithm learns the rules from data")
    fig.tight_layout()
    save(fig, "traditional_vs_ml.png")


def ai_ml_dl_hierarchy():
    fig, ax = plt.subplots(figsize=(6.2, 6))
    ax.add_patch(Ellipse((0, 0), 10, 10, facecolor=BLUE, alpha=0.22, edgecolor=BLUE, lw=2))
    ax.add_patch(Ellipse((0, -0.8), 7.2, 7.2, facecolor=ORANGE, alpha=0.3, edgecolor=ORANGE, lw=2))
    ax.add_patch(Ellipse((0, -1.6), 4.0, 4.0, facecolor=GREEN, alpha=0.45, edgecolor=GREEN, lw=2))
    ax.text(0, 4.2, "Artificial Intelligence", ha="center", fontsize=12, fontweight="bold", color=BLUE)
    ax.text(0, 1.8, "Machine Learning", ha="center", fontsize=11, fontweight="bold", color=ORANGE)
    ax.text(0, -1.6, "Deep\nLearning", ha="center", va="center", fontsize=10, fontweight="bold", color="white")
    ax.set_xlim(-6, 6)
    ax.set_ylim(-6, 6)
    ax.set_aspect("equal")
    ax.axis("off")
    ax.set_title("Nested subsets: AI contains ML contains DL")
    save(fig, "ai_ml_dl_hierarchy.png")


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


def ml_types_supervision():
    fig, ax = plt.subplots(figsize=(9.5, 5.4))
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 8)
    ax.axis("off")
    _mlbox(ax, 5, 7.2, 3.6, 0.9, "Machine learning\n(by supervision)", GREY, fs=11)
    specs = [
        (2.5, 4.7, BLUE, "Supervised\n\ninput + output\n(regression, classification)"),
        (7.5, 4.7, ORANGE, "Unsupervised\n\ninput only\n(clustering, dim. reduction,\nanomaly, association)"),
        (2.5, 1.6, GREEN, "Semi-supervised\n\nfew labels +\nmany unlabeled points"),
        (7.5, 1.6, PURPLE, "Reinforcement\n\nagent learns by\nreward and punishment"),
    ]
    for x, y, c, text in specs:
        _mlbox(ax, x, y, 3.8, 1.7, text, c, fs=9)
        _mlarrow(ax, 5, 6.75, x, y + 0.9)
    ax.set_title("Four types of machine learning by amount of supervision")
    save(fig, "ml_types_supervision.png")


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


def batch_vs_online():
    fig, axes = plt.subplots(1, 2, figsize=(12, 4.8))
    for ax in axes:
        ax.set_xlim(0, 10)
        ax.set_ylim(0, 10)
        ax.axis("off")

    ax = axes[0]
    _mlbox(ax, 4.5, 9, 4, 1, "Entire dataset", BLUE)
    _mlbox(ax, 4.5, 6.5, 4, 1, "Train model (offline)", ORANGE)
    _mlbox(ax, 4.5, 4, 4, 1, "Deploy to server", GREEN)
    _mlbox(ax, 4.5, 1.5, 4, 1, "Serve predictions\n(static model)", GREY, fs=9)
    _mlarrow(ax, 4.5, 8.5, 4.5, 7)
    _mlarrow(ax, 4.5, 6, 4.5, 4.5)
    _mlarrow(ax, 4.5, 3.5, 4.5, 2)
    ax.annotate("", xy=(7.2, 6.5), xytext=(7.2, 1.5),
                arrowprops=dict(arrowstyle="-|>", color=RED, lw=1.6,
                                connectionstyle="arc3,rad=-0.55"))
    ax.text(9.0, 4, "periodic\nretrain", color=RED, fontsize=8, rotation=90, va="center", ha="center")
    ax.set_title("Batch (offline) learning")

    ax = axes[1]
    _mlbox(ax, 2, 8, 3, 0.9, "mini-batch 1", BLUE, fs=9)
    _mlbox(ax, 2, 6, 3, 0.9, "mini-batch 2", BLUE, fs=9)
    _mlbox(ax, 2, 4, 3, 0.9, "mini-batch 3", BLUE, fs=9)
    _mlbox(ax, 7.2, 6, 3.2, 1.5, "Model on server\n(keeps learning)", GREEN, fs=9)
    _mlarrow(ax, 3.5, 8, 5.6, 6.6)
    _mlarrow(ax, 3.5, 6, 5.6, 6)
    _mlarrow(ax, 3.5, 4, 5.6, 5.4)
    ax.text(2, 2.6, "streaming data", ha="center", color=GREY, fontsize=9)
    ax.set_title("Online learning")
    fig.tight_layout()
    save(fig, "batch_vs_online.png")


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


def mldlc_cycle():
    fig, ax = plt.subplots(figsize=(11, 6.5))
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis("off")
    steps = {
        1: (2, 8.3, "1. Frame\nthe problem"),
        2: (5, 8.3, "2. Gather\ndata"),
        3: (8, 8.3, "3. Data\npreprocessing"),
        4: (8, 5.3, "4. Exploratory\ndata analysis"),
        5: (5, 5.3, "5. Feature eng.\n& selection"),
        6: (2, 5.3, "6. Train, evaluate\n& select model"),
        7: (2, 2.3, "7. Deploy"),
        8: (5, 2.3, "8. Testing\n(A/B)"),
        9: (8, 2.3, "9. Optimize\n& monitor"),
    }
    colors = [BLUE, BLUE, BLUE, ORANGE, ORANGE, ORANGE, GREEN, GREEN, GREEN]
    for (n, (x, y, t)), c in zip(steps.items(), colors):
        _mlbox(ax, x, y, 2.5, 1.2, t, c, fs=9)
    order = [1, 2, 3, 4, 5, 6, 7, 8, 9]
    for a, b in zip(order, order[1:]):
        x1, y1, _ = steps[a]
        x2, y2, _ = steps[b]
        if y1 == y2 and x2 > x1:
            _mlarrow(ax, x1 + 1.3, y1, x2 - 1.3, y2)
        elif y1 == y2 and x2 < x1:
            _mlarrow(ax, x1 - 1.3, y1, x2 + 1.3, y2)
        else:
            _mlarrow(ax, x1, y1 - 0.65, x2, y2 + 0.65)
    ax.set_title("Machine learning development life cycle (MLDLC)")
    save(fig, "mldlc_cycle.png")


# ============================================================ Python basics
def _pybox(ax, x, y, w, h, text, fc, tc="white", fs=10, alpha=0.92, mono=False):
    ax.add_patch(FancyBboxPatch(
        (x - w / 2, y - h / 2), w, h,
        boxstyle="round,pad=0.02,rounding_size=0.10",
        facecolor=fc, edgecolor="black", alpha=alpha, lw=1.2))
    ax.text(x, y, text, ha="center", va="center", fontsize=fs, color=tc,
            family=MONO if mono else None)


def _pyarrow(ax, x1, y1, x2, y2, color="black", style="-|>", lw=1.8, rad=None):
    kw = dict(arrowstyle=style, color=color, lw=lw)
    if rad is not None:
        kw["connectionstyle"] = f"arc3,rad={rad}"
    ax.annotate("", xy=(x2, y2), xytext=(x1, y1), arrowprops=kw)


def compiler_vs_interpreter():
    """Shows the real consequence of line-by-line translation: an interpreted
    program produces output for the good lines before it hits the bad one."""
    code = ["print('a')", "print('b')", "print(oops)", "print('d')"]
    fig, axes = plt.subplots(1, 2, figsize=(12, 5))
    for ax in axes:
        ax.set_xlim(0, 10)
        ax.set_ylim(0, 10)
        ax.axis("off")

    # ---------------- compiler
    ax = axes[0]
    ax.set_title("Compiled: translate everything first", fontsize=11.5)
    for i, line in enumerate(code):
        y = 8.8 - i * 0.85
        bad = i == 2
        _pybox(ax, 2.5, y, 3.6, 0.7, line, RED if bad else BLUE, fs=9, mono=True)
    ax.add_patch(FancyBboxPatch((0.4, 5.8), 4.2, 3.45,
                                boxstyle="round,pad=0.1", fill=False,
                                edgecolor=GREY, ls="--", lw=1.4))
    ax.text(2.5, 5.25, "whole program scanned as one unit", ha="center",
            fontsize=8.5, color=GREY)
    _pyarrow(ax, 5.0, 7.5, 7.0, 7.5)
    _pybox(ax, 8.3, 7.5, 3.0, 1.3, "translation\nFAILS", RED, fs=10)
    _pybox(ax, 8.3, 4.3, 3.0, 1.3, "nothing runs\nno output", GREY, fs=10)
    _pyarrow(ax, 8.3, 6.8, 8.3, 5.0, color=RED)
    ax.text(5.0, 1.2, "You find the error before the program\never runs, so nothing half-happens.",
            ha="center", fontsize=9, color=RED, style="italic")

    # ---------------- interpreter
    ax = axes[1]
    ax.set_title("Interpreted: translate and run one line at a time", fontsize=11.5)
    outputs = ["a", "b", None, None]
    for i, line in enumerate(code):
        y = 8.8 - i * 2.1
        bad = i == 2
        dead = i == 3
        fc = RED if bad else (GREY if dead else BLUE)
        _pybox(ax, 2.2, y, 3.4, 0.8, line, fc, fs=9, mono=True,
               alpha=0.35 if dead else 0.92)
        if dead:
            ax.text(2.2, y - 0.75, "never reached", ha="center", fontsize=8, color=GREY)
            continue
        _pyarrow(ax, 4.0, y, 5.5, y, color=RED if bad else "black")
        if bad:
            _pybox(ax, 7.4, y, 3.6, 0.9, "ERROR, stop here", RED, fs=9)
        else:
            _pybox(ax, 7.4, y, 3.6, 0.9, f"prints  {outputs[i]}", GREEN, fs=9)
    ax.text(5.0, 0.25, "Lines 1 and 2 already printed before the\nerror appeared, so the run is half-done.",
            ha="center", fontsize=9, color=RED, style="italic")
    fig.tight_layout()
    save(fig, "compiler_vs_interpreter.png")


def variable_reference_model():
    """The mental model behind dynamic typing and dynamic binding: the name is a
    label, the type belongs to the object, and re-assigning just moves the label."""
    fig, axes = plt.subplots(1, 3, figsize=(13, 4.4))
    panels = [
        ("a = 5", [("int  5", BLUE, 6.3)], None,
         "the label 'a' points at an int object"),
        ("a = 'Aarav'", [("int  5", GREY, 6.3), ("str  'Aarav'", ORANGE, 3.4)], 1,
         "the label moves; the int is abandoned"),
        ("a = [1, 2]", [("int  5", GREY, 7.2), ("str  'Aarav'", GREY, 5.0),
                        ("list  [1, 2]", GREEN, 2.8)], 2,
         "any type is allowed, in the same program"),
    ]
    for ax, (code, objs, live, caption) in zip(axes, panels):
        ax.set_xlim(0, 10)
        ax.set_ylim(0, 9)
        ax.axis("off")
        ax.set_title(code, fontsize=12, family=MONO)

        # the name label
        _pybox(ax, 1.8, 4.8, 2.2, 0.9, "a", PURPLE, fs=13)
        ax.text(1.8, 3.9, "name", ha="center", fontsize=8, color=GREY)

        # objects in memory
        ax.add_patch(FancyBboxPatch((4.6, 1.4), 5.0, 7.0,
                                    boxstyle="round,pad=0.1", fill=False,
                                    edgecolor=GREY, ls="--", lw=1.3))
        ax.text(7.1, 8.7, "memory", ha="center", fontsize=8.5, color=GREY)

        target_y = None
        for j, (label, color, y) in enumerate(objs):
            faded = (live is not None and j != live) or (live is None and j != 0)
            _pybox(ax, 7.1, y, 3.8, 1.0, label, color, fs=10, mono=True,
                   alpha=0.30 if faded else 0.92,
                   tc="white" if not faded else "black")
            if not faded:
                target_y = y
            else:
                ax.text(7.1, y - 0.72, "orphaned", fontsize=7.5, color=GREY,
                        va="center", ha="center", style="italic")
        _pyarrow(ax, 3.0, 4.8, 5.1, target_y, color=PURPLE, lw=2.2)
        ax.text(5.0, 0.6, caption, ha="center", fontsize=8.5, color=GREY,
                style="italic", wrap=True)
    fig.suptitle("A variable is a label, not a box: the data type lives with the object",
                 y=1.02, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "variable_reference_model.png")


def type_conversion_new_object():
    """The commonly-missed rule: int(fnum) does not change fnum. It builds a new
    object, and only the new object has the new type."""
    fig, ax = plt.subplots(figsize=(10.5, 5.2))
    ax.set_xlim(0, 12)
    ax.set_ylim(0.3, 7.0)
    ax.axis("off")

    ax.text(6, 6.5, "result = int(fnum) + 10", ha="center", fontsize=14,
            family=MONO, fontweight="bold")

    # original object, untouched
    _pybox(ax, 2.0, 5.3, 2.0, 0.9, "fnum", PURPLE, fs=12)
    _pybox(ax, 2.0, 3.3, 2.6, 1.0, "str  '56'", ORANGE, fs=11, mono=True)
    _pyarrow(ax, 2.0, 4.8, 2.0, 3.9, color=PURPLE, lw=2.2)
    ax.text(2.0, 2.05, "UNCHANGED\nstill a string", ha="center", fontsize=9,
            color=RED, fontweight="bold")

    # conversion creates a new object
    _pyarrow(ax, 3.5, 3.3, 5.5, 3.3, color=BLUE, lw=2.2)
    ax.text(4.5, 3.8, "int( )", ha="center", fontsize=11, color=BLUE,
            family=MONO)
    ax.text(4.5, 2.7, "reads the value,\nbuilds something new", ha="center",
            fontsize=8, color=GREY)

    _pybox(ax, 7.2, 3.3, 2.6, 1.0, "int  56", BLUE, fs=11, mono=True)
    ax.text(7.2, 2.05, "NEW object\n(no name of its own)", ha="center", fontsize=9,
            color=BLUE, fontweight="bold")

    # it is the new object that gets used
    _pyarrow(ax, 8.6, 3.3, 10.2, 3.3, color=GREEN, lw=2.2)
    ax.text(9.4, 3.8, "+ 10", ha="center", fontsize=11, color=GREEN,
            family=MONO)
    _pybox(ax, 11.0, 3.3, 1.8, 1.0, "66", GREEN, fs=12, mono=True)

    ax.text(6, 0.85, "The arithmetic happens on the new object. "
                     "Because fnum was never touched,\n"
                     "type(fnum) still reports str after this line runs.",
            ha="center", fontsize=9.5, color=RED, style="italic")
    ax.set_title("Type conversion builds a new value; it never edits the original",
                 fontsize=12.5)
    save(fig, "type_conversion_new_object.png")


def print_sep_end():
    """Makes the invisible characters visible: sep sits between values, end sits
    after the line, and both are real characters in the output stream."""
    fig, axes = plt.subplots(2, 1, figsize=(11, 5.4))

    def draw_stream(ax, cells, title):
        ax.set_xlim(-0.4, 13)
        ax.set_ylim(-1.5, 1.9)
        ax.axis("off")
        ax.set_title(title, fontsize=11, loc="left", family=MONO)
        x = 0
        for text, kind in cells:
            w = 0.95
            color = {"val": BLUE, "sep": ORANGE, "end": PURPLE}[kind]
            ax.add_patch(FancyBboxPatch((x, -0.4), w, 0.9,
                                        boxstyle="square,pad=0.0",
                                        facecolor=color, edgecolor="black",
                                        alpha=0.85, lw=1.1))
            ax.text(x + w / 2, 0.05, text, ha="center", va="center",
                    fontsize=11, color="white", family=MONO,
                    fontweight="bold")
            if kind != "val":
                ax.text(x + w / 2, -0.95, kind, ha="center", fontsize=8,
                        color=color, fontweight="bold")
            x += w + 0.12

    draw_stream(axes[0],
                [("h", "val"), ("i", "val"), ("␣", "sep"), ("1", "val"),
                 ("␣", "sep"), ("4", "val"), ("\\n", "end")],
                "print('hi', 1, 4)          defaults:  sep=' '   end='\\n'")

    draw_stream(axes[1],
                [("h", "val"), ("i", "val"), ("/", "sep"), ("1", "val"),
                 ("/", "sep"), ("4", "val"), ("-", "end")],
                "print('hi', 1, 4, sep='/', end='-')")

    handles = [Patch(facecolor=BLUE, label="your values"),
               Patch(facecolor=ORANGE, label="sep: goes BETWEEN values"),
               Patch(facecolor=PURPLE, label="end: goes AFTER the last value")]
    axes[1].legend(handles=handles, loc="lower left", fontsize=9,
                   bbox_to_anchor=(0, -1.15), frameon=False)
    fig.suptitle("print() writes one stream of characters; sep and end are part of it",
                 y=0.99, fontsize=12.5, fontweight="bold")
    fig.tight_layout()
    save(fig, "print_sep_end.png")


def python_type_map():
    """One-picture summary of the type system, grouped by behaviour rather than
    listed flat, so the mutable/immutable and ordered/unordered splits show up."""
    fig, ax = plt.subplots(figsize=(12, 6.4))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 9)
    ax.axis("off")

    _pybox(ax, 6, 8.2, 3.4, 0.8, "Python data types", "black", fs=12)

    groups = [
        (2.0, GREY, "Immutable\n(cannot be changed\nafter creation)",
         [("int", "8, -50"), ("float", "8.55"), ("bool", "True"),
          ("str", "'hi'"), ("complex", "5+6j"), ("tuple", "(1, 2)")]),
        (9.0, GREEN, "Mutable\n(can be changed\nin place)",
         [("list", "[1, 2]"), ("set", "{1, 2}"), ("dict", "{'a': 1}")]),
    ]
    for cx, color, header, items in groups:
        _pybox(ax, cx, 6.6, 4.4, 1.1, header, color, fs=9.5)
        _pyarrow(ax, 6, 7.8, cx, 7.2)
        for i, (name, example) in enumerate(items):
            row, col = divmod(i, 2)
            x = cx - 1.1 + col * 2.2
            y = 5.2 - row * 1.25
            _pybox(ax, x, y, 2.0, 0.95, f"{name}\n{example}", color,
                   fs=9, mono=True, alpha=0.55, tc="black")

    # the odd one out
    _pybox(ax, 6, 1.25, 3.0, 0.9, "NoneType\nNone", PURPLE, fs=9.5, mono=True)
    ax.text(6, 0.35, "a value meaning 'nothing yet'", ha="center",
            fontsize=8.5, color=GREY, style="italic")

    ax.text(2.0, 1.7, "ordered: str, tuple\nunordered: the rest",
            ha="center", fontsize=8.5, color=GREY, style="italic")
    ax.text(9.0, 1.7, "ordered: list\nunordered: set, dict",
            ha="center", fontsize=8.5, color=GREY, style="italic")

    ax.set_title("The type system grouped by what you can do to a value",
                 fontsize=12.5)
    save(fig, "python_type_map.png")


# ============================================================ Python control flow
def control_flow_branching():
    """if / elif / else as a flowchart: each condition is a decision diamond,
    and exactly one branch runs."""
    fig, ax = plt.subplots(figsize=(9.5, 6.2))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 11)
    ax.axis("off")

    def diamond(x, y, text):
        ax.add_patch(plt.Polygon([(x, y + 0.75), (x + 2.1, y), (x, y - 0.75),
                                   (x - 2.1, y)], facecolor=BLUE, alpha=0.85,
                                  edgecolor="black", lw=1.2))
        ax.text(x, y, text, ha="center", va="center", fontsize=9, color="white")

    def action(x, y, text, c):
        _pybox(ax, x, y, 3.0, 0.95, text, c, fs=9)

    # start
    _pybox(ax, 3, 10.2, 2.4, 0.8, "start", GREY, fs=10)
    _pyarrow(ax, 3, 9.8, 3, 9.35)

    diamond(3, 8.5, "if\ncorrect?")
    diamond(3, 5.7, "elif\nemail ok?")

    _pyarrow(ax, 3, 7.75, 3, 6.45)
    _pyarrow(ax, 3, 4.95, 3, 4.1)

    # true branches to the right
    _pyarrow(ax, 5.1, 8.5, 7.2, 8.5, color=GREEN)
    ax.text(6.0, 8.75, "True", color=GREEN, fontsize=8.5, ha="center")
    action(8.8, 8.5, "print\n'Welcome'", GREEN)

    _pyarrow(ax, 5.1, 5.7, 7.2, 5.7, color=GREEN)
    ax.text(6.0, 5.95, "True", color=GREEN, fontsize=8.5, ha="center")
    action(8.8, 5.7, "print\n'Wrong password'", ORANGE)

    ax.text(3.25, 7.1, "False", color=RED, fontsize=8.5)
    ax.text(3.25, 4.4, "False", color=RED, fontsize=8.5)

    # else
    action(3, 3.3, "else:\nprint 'Incorrect email'", RED)

    # merge every outcome into one line, then continue.
    # route the true-branch outcomes out to a right rail so no line
    # passes through another box.
    merge_y = 2.0
    rail_x = 11.2
    for by in (8.5, 5.7):                 # welcome, wrong-password box centers
        ax.plot([10.3, rail_x], [by, by], color="black", lw=1.4)
        ax.plot([rail_x, rail_x], [by, merge_y], color="black", lw=1.4)
    ax.plot([3, 3], [2.82, merge_y], color="black", lw=1.4)   # else down
    ax.plot([3, rail_x], [merge_y, merge_y], color="black", lw=1.4)  # merge line
    _pyarrow(ax, 6.0, merge_y, 6.0, 1.55)
    _pybox(ax, 6.0, 1.15, 2.8, 0.8, "continue program", GREY, fs=10)
    ax.text(6, 0.4, "Python checks top to bottom and runs the FIRST true branch, then skips the rest.",
            ha="center", fontsize=9, color=GREY, style="italic")
    ax.set_title("if / elif / else: exactly one branch runs")
    save(fig, "control_flow_branching.png")


def loop_execution():
    """The cycle shared by while and for: check, run body, repeat, then exit."""
    fig, axes = plt.subplots(1, 2, figsize=(12, 4.8))
    for ax in axes:
        ax.set_xlim(0, 10)
        ax.set_ylim(0, 10)
        ax.axis("off")

    # while loop
    ax = axes[0]
    ax.set_title("while loop", fontsize=12)
    def dia(ax, x, y, text):
        ax.add_patch(plt.Polygon([(x, y + 1.0), (x + 2.6, y), (x, y - 1.0),
                                   (x - 2.6, y)], facecolor=BLUE, alpha=0.85,
                                  edgecolor="black", lw=1.2))
        ax.text(x, y, text, ha="center", va="center", fontsize=8.5, color="white")
    dia(ax, 5, 8, "condition\ntrue?")
    _pybox(ax, 5, 4.6, 4.2, 1.1, "run the body\n(and update the counter)", GREEN, fs=9)
    _pyarrow(ax, 5, 6.95, 5, 5.2)
    ax.text(5.3, 6.1, "True", color=GREEN, fontsize=8.5)
    # loop back
    ax.annotate("", xy=(7.6, 8), xytext=(7.1, 4.6),
                arrowprops=dict(arrowstyle="-|>", color="black", lw=1.6,
                                connectionstyle="arc3,rad=-0.5"))
    ax.text(9.0, 6.3, "repeat", color="black", fontsize=8.5, rotation=90, va="center")
    _pyarrow(ax, 2.4, 8, 0.8, 8, color=RED)
    ax.text(1.5, 8.5, "False", color=RED, fontsize=8.5, ha="center")
    _pybox(ax, 1.0, 6.4, 2.0, 0.8, "exit", GREY, fs=9)

    # for loop
    ax = axes[1]
    ax.set_title("for loop", fontsize=12)
    dia(ax, 5, 8, "more items\nleft?")
    _pybox(ax, 5, 4.6, 4.4, 1.1, "take next item,\nrun the body", GREEN, fs=9)
    _pyarrow(ax, 5, 6.95, 5, 5.2)
    ax.text(5.3, 6.1, "Yes", color=GREEN, fontsize=8.5)
    ax.annotate("", xy=(7.6, 8), xytext=(7.2, 4.6),
                arrowprops=dict(arrowstyle="-|>", color="black", lw=1.6,
                                connectionstyle="arc3,rad=-0.5"))
    ax.text(9.0, 6.3, "repeat", color="black", fontsize=8.5, rotation=90, va="center")
    _pyarrow(ax, 2.4, 8, 0.8, 8, color=RED)
    ax.text(1.5, 8.5, "No", color=RED, fontsize=8.5, ha="center")
    _pybox(ax, 1.0, 6.4, 2.0, 0.8, "exit", GREY, fs=9)
    fig.suptitle("Both loops check first, run the body, then repeat until they should stop",
                 y=1.0, fontsize=12.5, fontweight="bold")
    fig.tight_layout()
    save(fig, "loop_execution.png")


def break_vs_continue():
    """Two traces of for i in range(1, 7): break exits the whole loop at i==4,
    continue only skips the body for i==4."""
    fig, axes = plt.subplots(1, 2, figsize=(11.5, 4.6))
    vals = list(range(1, 7))
    for ax in axes:
        ax.set_xlim(0, 10)
        ax.set_ylim(0, 8)
        ax.axis("off")

    def trace(ax, mode):
        ax.set_title(f"{mode} when i == 4", fontsize=12)
        y = 7.0
        for v in vals:
            stop = (mode == "break" and v >= 4)
            skipped = (mode == "continue" and v == 4)
            if mode == "break" and v > 4:
                continue
            fc = RED if (v == 4) else (GREEN if not stop else GREEN)
            label = f"i = {v}"
            if v == 4 and mode == "break":
                _pybox(ax, 2.4, y, 2.2, 0.7, label, RED, fs=9)
                ax.text(5.6, y, "break: leave the loop", color=RED, fontsize=9, va="center")
                _pyarrow(ax, 3.6, y, 4.5, y, color=RED)
                break
            if v == 4 and mode == "continue":
                _pybox(ax, 2.4, y, 2.2, 0.7, label, RED, fs=9)
                ax.text(5.6, y, "continue: skip the body", color=RED, fontsize=9, va="center")
                _pyarrow(ax, 3.6, y, 4.5, y, color=RED)
                y -= 1.15
                continue
            _pybox(ax, 2.4, y, 2.2, 0.7, label, GREEN, fs=9)
            ax.text(5.6, y, f"print {v}", color=GREEN, fontsize=9, va="center")
            _pyarrow(ax, 3.6, y, 4.5, y, color=GREEN)
            y -= 1.15

    trace(axes[0], "break")
    trace(axes[1], "continue")
    axes[0].text(5, 0.3, "prints 1, 2, 3", ha="center", fontsize=9,
                 color=GREY, style="italic")
    axes[1].text(5, 0.3, "prints 1, 2, 3, 5, 6", ha="center", fontsize=9,
                 color=GREY, style="italic")
    fig.suptitle("break stops the loop; continue skips only the current pass",
                 y=1.0, fontsize=12.5, fontweight="bold")
    fig.tight_layout()
    save(fig, "break_vs_continue.png")


# ============================================================ Python strings
def _char_cells(ax, s, y, cell_w=1.0, fc=BLUE, x0=0.5):
    """Draw each character of s as a box in a row; return x centers."""
    centers = []
    for k, ch in enumerate(s):
        x = x0 + k * cell_w
        disp = "space" if ch == " " else ch
        ax.add_patch(FancyBboxPatch((x - cell_w / 2 + 0.04, y - 0.4), cell_w - 0.08, 0.8,
                                    boxstyle="square,pad=0", facecolor=fc,
                                    edgecolor="black", alpha=0.85, lw=1.1))
        ax.text(x, y, disp, ha="center", va="center", fontsize=10 if ch != " " else 7,
                color="white", family=MONO)
        centers.append(x)
    return centers


def string_indexing():
    s = "hello world"
    fig, ax = plt.subplots(figsize=(12, 3.6))
    n = len(s)
    ax.set_xlim(0, n + 1)
    ax.set_ylim(0, 3.4)
    ax.axis("off")
    centers = _char_cells(ax, s, 1.9)
    for k, x in enumerate(centers):
        ax.text(x, 2.85, str(k), ha="center", va="center", fontsize=9.5, color=BLUE)
        ax.text(x, 0.95, str(k - n), ha="center", va="center", fontsize=9.5, color=RED)
    ax.text((n + 1) / 2, 3.25, "positive index (left to right, from 0)",
            ha="center", fontsize=10, color=BLUE, fontweight="bold")
    ax.text((n + 1) / 2, 0.35, "negative index (right to left, from -1)",
            ha="center", fontsize=10, color=RED, fontweight="bold")
    ax.set_title("Every character has a positive and a negative index")
    save(fig, "string_indexing.png")


def string_slicing():
    s = "hello world"
    fig, axes = plt.subplots(2, 1, figsize=(12, 5.0))
    n = len(s)
    for ax in axes:
        ax.set_xlim(0, n + 1)
        ax.set_ylim(0, 3.2)
        ax.axis("off")

    # top: s[0:5] selects hello, index 5 excluded
    ax = axes[0]
    ax.set_title("s[0:5]  takes indices 0 to 4  (stop index 5 is excluded)", fontsize=11)
    colors = [GREEN if k < 5 else GREY for k in range(n)]
    centers = []
    for k, ch in enumerate(s):
        x = 0.5 + k
        fc = colors[k]
        disp = "space" if ch == " " else ch
        ax.add_patch(FancyBboxPatch((x - 0.46, 1.5), 0.92, 0.8, boxstyle="square,pad=0",
                                    facecolor=fc, edgecolor="black",
                                    alpha=0.9 if colors[k] == GREEN else 0.4, lw=1.1))
        ax.text(x, 1.9, disp, ha="center", va="center",
                fontsize=10 if ch != " " else 7, color="white", family=MONO)
        ax.text(x, 2.6, str(k), ha="center", fontsize=9, color=BLUE)
        centers.append(x)
    ax.annotate("start\n(included)", xy=(centers[0], 1.45), xytext=(centers[0], 0.4),
                ha="center", fontsize=8.5, color=GREEN,
                arrowprops=dict(arrowstyle="->", color=GREEN))
    ax.annotate("stop = 5\n(excluded)", xy=(centers[5], 1.45), xytext=(centers[5] + 0.3, 0.4),
                ha="center", fontsize=8.5, color=RED,
                arrowprops=dict(arrowstyle="->", color=RED))
    ax.text(n + 0.7, 1.9, "= 'hello'", fontsize=11, color=GREEN, va="center",
            fontweight="bold")

    # bottom: reverse
    ax = axes[1]
    ax.set_title("s[::-1]  walks the whole string backward", fontsize=11)
    rev = s[::-1]
    for k, ch in enumerate(rev):
        x = 0.5 + k
        disp = "space" if ch == " " else ch
        ax.add_patch(FancyBboxPatch((x - 0.46, 1.5), 0.92, 0.8, boxstyle="square,pad=0",
                                    facecolor=PURPLE, edgecolor="black", alpha=0.9, lw=1.1))
        ax.text(x, 1.9, disp, ha="center", va="center",
                fontsize=10 if ch != " " else 7, color="white", family=MONO)
    ax.text(n + 0.7, 1.9, "= 'dlrow olleh'", fontsize=11, color=PURPLE, va="center",
            fontweight="bold")
    fig.tight_layout()
    save(fig, "string_slicing.png")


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
    ax.annotate("explodes fast", xy=(7, 110), xytext=(9, 95),
                fontsize=8.5, color=PURPLE,
                arrowprops=dict(arrowstyle="->", color=PURPLE))
    ax.annotate("barely grows", xy=(18, np.log2(18)), xytext=(13, 14),
                fontsize=8.5, color=BLUE,
                arrowprops=dict(arrowstyle="->", color=BLUE))
    save(fig, "complexity_classes.png")


# ============================================================ Python lists
def list_vs_array_memory():
    """Why a list can hold mixed types and costs more memory: an array packs
    values in one block, a list stores addresses that point elsewhere."""
    fig, axes = plt.subplots(1, 2, figsize=(12.5, 5.2))
    for ax in axes:
        ax.set_xlim(0, 10)
        ax.set_ylim(0, 10)
        ax.axis("off")

    # ---- array: one contiguous block of values
    ax = axes[0]
    ax.set_title("Array: values packed in one block", fontsize=12)
    vals = ["1", "2", "3", "4"]
    for k, v in enumerate(vals):
        x = 1.6 + k * 1.7
        ax.add_patch(FancyBboxPatch((x - 0.75, 5.2), 1.5, 1.5, boxstyle="square,pad=0",
                                    facecolor=GREEN, edgecolor="black", alpha=0.85, lw=1.2))
        ax.text(x, 5.95, v, ha="center", va="center", fontsize=13, color="white",
                family=MONO)
        ax.text(x, 4.7, f"addr {100 + k}", ha="center", fontsize=8, color=GREY)
    ax.annotate("", xy=(8.3, 6.9), xytext=(0.85, 6.9),
                arrowprops=dict(arrowstyle="<->", color=GREY, lw=1.2))
    ax.text(4.6, 7.4, "one continuous block", ha="center", fontsize=9.5, color=GREY)
    ax.text(4.6, 3.4, "same type only, no addresses stored\n-> compact and fast",
            ha="center", fontsize=9.5, color=GREEN, style="italic")

    # ---- list: slots hold addresses, values scattered
    ax = axes[1]
    ax.set_title("List: slots hold addresses of scattered values", fontsize=12)
    # the list slots
    addrs = ["500", "820", "610", "930"]
    objs = [("1", 1.4), ("'hi'", 8.4), ("3.5", 3.2), ("[..]", 6.4)]
    slot_y = 7.4
    for k, a in enumerate(addrs):
        x = 1.2 + k * 1.35
        ax.add_patch(FancyBboxPatch((x - 0.62, slot_y - 0.6), 1.24, 1.2,
                                    boxstyle="square,pad=0", facecolor=BLUE,
                                    edgecolor="black", alpha=0.85, lw=1.2))
        ax.text(x, slot_y, a, ha="center", va="center", fontsize=9, color="white",
                family=MONO)
    ax.text(3.6, slot_y + 1.15, "the list (stores addresses)", ha="center",
            fontsize=9, color=BLUE)
    # scattered value objects along the bottom, arrows from slots
    for k, (val, vx) in enumerate(objs):
        x = 1.2 + k * 1.35
        ax.add_patch(FancyBboxPatch((vx - 0.62, 1.3), 1.24, 1.0,
                                    boxstyle="round,pad=0.02", facecolor=ORANGE,
                                    edgecolor="black", alpha=0.85, lw=1.1))
        ax.text(vx, 1.8, val, ha="center", va="center", fontsize=9.5, color="white",
                family=MONO)
        ax.annotate("", xy=(vx, 2.35), xytext=(x, slot_y - 0.65),
                    arrowprops=dict(arrowstyle="-|>", color=GREY, lw=1.1,
                                    connectionstyle="arc3,rad=0.05"))
    ax.text(5.0, 0.5, "any type allowed, values live anywhere\n-> flexible but slower and heavier",
            ha="center", fontsize=9.5, color=RED, style="italic")
    fig.suptitle("How an array and a Python list store their items",
                 y=1.0, fontsize=12.5, fontweight="bold")
    fig.tight_layout()
    save(fig, "list_vs_array_memory.png")


# ============================================================ Python sets
def set_operations():
    """The four set operations as Venn diagrams, with the selected region shaded."""
    fig, axes = plt.subplots(2, 2, figsize=(10, 8))
    specs = [
        ("Union  s1 | s2", "both circles"),
        ("Intersection  s1 & s2", "overlap only"),
        ("Difference  s1 - s2", "left only"),
        ("Symmetric difference  s1 ^ s2", "everything except overlap"),
    ]
    cx1, cx2, r = 3.7, 5.3, 2.2

    def base(ax, title):
        ax.set_xlim(0, 9)
        ax.set_ylim(0, 7)
        ax.set_aspect("equal")
        ax.axis("off")
        ax.set_title(title, fontsize=11.5)

    def circle(ax, cx, color):
        ax.add_patch(Circle((cx, 3.4), r, facecolor="none", edgecolor=color, lw=2.2))

    for ax, (title, _) in zip(axes.ravel(), specs):
        base(ax, title)

    # shade helper using clipped patches
    def shade_circle(ax, cx, color, alpha=0.5):
        ax.add_patch(Circle((cx, 3.4), r, facecolor=color, edgecolor="none", alpha=alpha))

    # Union: shade both
    ax = axes[0, 0]
    shade_circle(ax, cx1, BLUE)
    shade_circle(ax, cx2, ORANGE)

    # Intersection: shade only the lens by overlaying a green lens (two clipped circles)
    ax = axes[0, 1]
    c1 = Circle((cx1, 3.4), r, transform=ax.transData)
    lens = Circle((cx2, 3.4), r, facecolor=GREEN, edgecolor="none", alpha=0.6)
    ax.add_patch(lens)
    lens.set_clip_path(c1)

    # Difference: shade left circle, then cover the overlap with white via clip
    ax = axes[0, 2] if False else axes[1, 0]
    shade_circle(ax, cx1, BLUE)
    c2 = Circle((cx2, 3.4), r, transform=ax.transData)
    cover = Circle((cx1, 3.4), r, facecolor="white", edgecolor="none", alpha=1.0)
    ax.add_patch(cover)
    cover.set_clip_path(c2)

    # Symmetric difference: shade both, then white-out the lens
    ax = axes[1, 1]
    shade_circle(ax, cx1, BLUE)
    shade_circle(ax, cx2, ORANGE)
    cc1 = Circle((cx1, 3.4), r, transform=ax.transData)
    lens2 = Circle((cx2, 3.4), r, facecolor="white", edgecolor="none", alpha=1.0)
    ax.add_patch(lens2)
    lens2.set_clip_path(cc1)

    # draw outlines and labels on every panel last so they sit on top
    for ax in axes.ravel():
        circle(ax, cx1, BLUE)
        circle(ax, cx2, ORANGE)
        ax.text(cx1 - 1.1, 6.0, "s1", color=BLUE, fontsize=11, fontweight="bold")
        ax.text(cx2 + 0.5, 6.0, "s2", color=ORANGE, fontsize=11, fontweight="bold")

    fig.suptitle("Set operations (shaded region is the result)",
                 y=0.98, fontsize=13, fontweight="bold")
    fig.tight_layout(rect=(0, 0, 1, 0.95))
    save(fig, "set_operations.png")


# ============================================================ Python functions
def function_anatomy():
    """Labels the parts of a def, and shows input flowing in and output back out."""
    fig, ax = plt.subplots(figsize=(11, 5.6))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 9)
    ax.axis("off")

    # the definition lines as monospace text
    lines = [
        ("def is_even(num):", 7.6),
        ('    """returns odd or even"""', 6.7),
        ("    if num % 2 == 0:", 5.9),
        ("        return 'even'", 5.1),
        ("    else:", 4.3),
        ("        return 'odd'", 3.5),
    ]
    ax.add_patch(FancyBboxPatch((0.4, 3.0), 6.6, 5.2, boxstyle="round,pad=0.1",
                                facecolor="#F4F6FA", edgecolor=GREY, lw=1.3))
    for text, y in lines:
        ax.text(0.7, y, text, fontsize=11, family=MONO, va="center")

    # labels pointing to parts
    def label(x, y, tx, ty, text, color):
        ax.annotate(text, xy=(x, y), xytext=(tx, ty), fontsize=9, color=color,
                    fontweight="bold",
                    arrowprops=dict(arrowstyle="->", color=color, lw=1.3))
    label(1.0, 7.6, 7.6, 8.4, "def keyword", BLUE)
    label(2.3, 7.6, 7.6, 7.5, "function name", ORANGE)
    label(3.6, 7.6, 7.6, 6.6, "parameter (input)", GREEN)
    label(2.4, 6.7, 7.6, 5.6, "docstring (manual)", PURPLE)
    label(3.0, 5.1, 7.6, 4.4, "body (the logic)", GREY)
    label(2.4, 5.1, 7.6, 3.4, "return (output back)", RED)

    # call flow at the bottom
    _pybox(ax, 2.0, 1.4, 2.6, 0.9, "is_even(7)", GREEN, fs=10)
    _pyarrow(ax, 3.4, 1.4, 4.6, 1.4)
    _pybox(ax, 5.9, 1.4, 2.4, 0.9, "the function\nruns", ORANGE, fs=9)
    _pyarrow(ax, 7.2, 1.4, 8.4, 1.4)
    _pybox(ax, 9.7, 1.4, 2.4, 0.9, "returns 'odd'", BLUE, fs=10)
    ax.text(6, 0.5, "defining does not run it; calling it with an argument runs the body",
            ha="center", fontsize=9, color=GREY, style="italic")
    ax.set_title("Anatomy of a function")
    save(fig, "function_anatomy.png")


def function_scope():
    """Nested boxes: the global scope holds x; the function's local scope holds y.
    Local can read global, but not the reverse."""
    fig, ax = plt.subplots(figsize=(9.5, 5.6))
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 9)
    ax.axis("off")

    # global scope box
    ax.add_patch(FancyBboxPatch((0.5, 0.6), 9.0, 7.7, boxstyle="round,pad=0.1",
                                facecolor="#EAF0FA", edgecolor=BLUE, lw=1.8))
    ax.text(1.0, 7.9, "global scope (main program)", fontsize=10.5, color=BLUE,
            fontweight="bold")
    _pybox(ax, 2.4, 6.9, 2.4, 0.8, "x = 5", BLUE, fs=11, mono=True)
    ax.text(2.4, 6.2, "global variable", ha="center", fontsize=8.5, color=BLUE)

    # local scope box (nested)
    ax.add_patch(FancyBboxPatch((2.0, 1.3), 6.2, 3.9, boxstyle="round,pad=0.1",
                                facecolor="#EAF7EF", edgecolor=GREEN, lw=1.8))
    ax.text(2.4, 4.7, "local scope (inside f)", fontsize=10.5, color=GREEN,
            fontweight="bold")
    _pybox(ax, 4.0, 3.5, 2.4, 0.8, "y = 10", GREEN, fs=11, mono=True)
    ax.text(4.0, 2.85, "local variable", ha="center", fontsize=8.5, color=GREEN)

    # arrows: local can read global (up), global cannot see local (blocked)
    ax.annotate("", xy=(2.4, 6.5), xytext=(4.0, 3.9),
                arrowprops=dict(arrowstyle="-|>", color=GREEN, lw=1.6))
    ax.text(4.55, 5.5, "reads the global", fontsize=8.5, color=GREEN, ha="left")
    ax.text(6.6, 3.5, "y vanishes when\nf finishes; the global\nprogram cannot see it",
            fontsize=8.5, color=RED, va="center")
    ax.text(5, 0.15, "a function can read a global but cannot change it in place",
            ha="center", fontsize=9, color=GREY, style="italic")
    ax.set_title("Local scope sits inside global scope")
    save(fig, "function_scope.png")


def map_filter_reduce():
    """One row each: map transforms all, filter keeps some, reduce collapses to one."""
    fig, axes = plt.subplots(3, 1, figsize=(11, 7.2))
    src = [1, 2, 3, 4, 5]

    def row_boxes(ax, values, y, color, x0=1.0, w=1.2, alpha=0.9, faded=None):
        centers = []
        for k, v in enumerate(values):
            x = x0 + k * (w + 0.25)
            a = 0.25 if (faded and k in faded) else alpha
            ax.add_patch(FancyBboxPatch((x - w / 2, y - 0.45), w, 0.9,
                                        boxstyle="round,pad=0.02", facecolor=color,
                                        edgecolor="black", alpha=a, lw=1.1))
            ax.text(x, y, str(v), ha="center", va="center", fontsize=11,
                    color="white", family=MONO)
            centers.append(x)
        return centers

    # map
    ax = axes[0]
    ax.set_xlim(0, 12); ax.set_ylim(0, 4); ax.axis("off")
    ax.set_title("map(lambda x: x**2, ...)   transforms every item", fontsize=11, loc="left")
    top = row_boxes(ax, src, 3.1, BLUE)
    bot = row_boxes(ax, [v ** 2 for v in src], 0.9, GREEN)
    for xt, xb in zip(top, bot):
        _pyarrow(ax, xt, 2.65, xb, 1.35, color=GREY)

    # filter
    ax = axes[1]
    ax.set_xlim(0, 12); ax.set_ylim(0, 4); ax.axis("off")
    ax.set_title("filter(lambda x: x > 2, ...)   keeps only some items", fontsize=11, loc="left")
    keep = [v > 2 for v in src]
    faded = [k for k, ok in enumerate(keep) if not ok]
    top = row_boxes(ax, src, 3.1, BLUE, faded=faded)
    kept_vals = [v for v in src if v > 2]
    bot = row_boxes(ax, kept_vals, 0.9, GREEN, x0=3.7)
    ki = 0
    for k, ok in enumerate(keep):
        if ok:
            _pyarrow(ax, top[k], 2.65, bot[ki], 1.35, color=GREEN)
            ki += 1

    # reduce
    ax = axes[2]
    ax.set_xlim(0, 12); ax.set_ylim(0, 4); ax.axis("off")
    ax.set_title("reduce(lambda x, y: x + y, ...)   combines all into one", fontsize=11, loc="left")
    top = row_boxes(ax, src, 3.1, BLUE)
    running = ["1", "1+2=3", "3+3=6", "6+4=10", "10+5=15"]
    for k in range(len(src)):
        ax.text(top[k], 2.2, "", ha="center")
    _pybox(ax, 6.0, 0.9, 2.4, 0.9, "15", RED, fs=13, mono=True)
    for xt in top:
        _pyarrow(ax, xt, 2.65, 6.0, 1.4, color=GREY)
    ax.text(9.6, 0.9, "two at a time,\nleft to right", fontsize=8.5, color=GREY, va="center")

    fig.suptitle("map transforms, filter selects, reduce combines",
                 y=1.0, fontsize=12.5, fontweight="bold")
    fig.tight_layout()
    save(fig, "map_filter_reduce.png")


# ============================================================ OOP: class diagram
def _uml_class(ax, cx, top, w, name, attributes, methods, header=BLUE):
    """Draw a UML-style class box: name band, attributes, methods.

    Returns (bottom_y, top_y) so relationship connectors can attach.
    """
    line_h = 0.62
    pad = 0.28
    n_attr, n_meth = len(attributes), len(methods)
    name_h = 0.85
    attr_h = pad + n_attr * line_h
    meth_h = pad + n_meth * line_h
    total_h = name_h + attr_h + meth_h
    left = cx - w / 2
    bottom = top - total_h

    # section rectangles (plain squares, UML style)
    ax.add_patch(FancyBboxPatch((left, top - name_h), w, name_h,
                                boxstyle="square,pad=0", facecolor=header,
                                edgecolor="black", lw=1.4))
    ax.add_patch(FancyBboxPatch((left, top - name_h - attr_h), w, attr_h,
                                boxstyle="square,pad=0", facecolor="white",
                                edgecolor="black", lw=1.4))
    ax.add_patch(FancyBboxPatch((left, bottom), w, meth_h,
                                boxstyle="square,pad=0", facecolor="white",
                                edgecolor="black", lw=1.4))

    ax.text(cx, top - name_h / 2, name, ha="center", va="center",
            fontsize=12, fontweight="bold", color="white")
    for i, a in enumerate(attributes):
        y = top - name_h - pad / 2 - (i + 0.5) * line_h + pad / 2
        ax.text(left + 0.25, y, a, ha="left", va="center", fontsize=10.5,
                family=MONO)
    for i, m in enumerate(methods):
        y = bottom + meth_h - pad / 2 - (i + 0.5) * line_h + pad / 2
        ax.text(left + 0.25, y, m, ha="left", va="center", fontsize=10.5,
                family=MONO)
    return bottom, top


def class_diagram():
    """A UML class box (name / attributes / methods, with - private and + public),
    plus the two relationship markers: a diamond for aggregation (has-a) and a
    hollow triangle for inheritance (is-a, arrowhead pointing to the parent)."""
    fig, axes = plt.subplots(1, 2, figsize=(12, 5.6),
                             gridspec_kw={"width_ratios": [1, 1.15]})

    # ---- left: anatomy of a single class box
    ax = axes[0]
    ax.set_xlim(0, 10); ax.set_ylim(0, 10); ax.axis("off")
    ax.set_title("Anatomy of a class box", fontsize=12, fontweight="bold")
    _uml_class(ax, 5.0, 8.6, 4.6, "Atm",
               ["- pin", "- balance"],
               ["+ menu()", "+ withdraw()"])
    # side labels
    ax.annotate("class name", xy=(7.3, 8.15), xytext=(8.4, 8.9), fontsize=9,
                color=GREY, ha="center",
                arrowprops=dict(arrowstyle="->", color=GREY))
    ax.annotate("attributes\n(data)", xy=(7.3, 6.7), xytext=(8.7, 6.6), fontsize=9,
                color=GREY, ha="center",
                arrowprops=dict(arrowstyle="->", color=GREY))
    ax.annotate("methods\n(behavior)", xy=(7.3, 4.6), xytext=(8.7, 4.3), fontsize=9,
                color=GREY, ha="center",
                arrowprops=dict(arrowstyle="->", color=GREY))
    ax.text(5.0, 1.6, "-  private (hidden outside)\n+  public (usable outside)",
            ha="center", va="center", fontsize=10, family=MONO,
            bbox=dict(boxstyle="round,pad=0.4", facecolor="#f2f2f2",
                      edgecolor=GREY))

    # ---- right: the two relationships
    ax = axes[1]
    ax.set_xlim(0, 12); ax.set_ylim(0, 10); ax.axis("off")
    ax.set_title("Relationships between classes", fontsize=12, fontweight="bold")

    def small_box(cx, cy, label, color):
        w, h = 2.5, 0.95
        ax.add_patch(FancyBboxPatch((cx - w / 2, cy - h / 2), w, h,
                                    boxstyle="square,pad=0", facecolor=color,
                                    edgecolor="black", lw=1.3))
        ax.text(cx, cy, label, ha="center", va="center", fontsize=11,
                fontweight="bold", color="white")

    # aggregation (left column): Customer <>--- Address
    small_box(2.6, 8.4, "Customer", PURPLE)
    small_box(2.6, 4.2, "Address", BLUE)
    ax.plot([2.6, 2.6], [5.0, 7.35], color="black", lw=1.5, zorder=1)
    diamond = Polygon([(2.6, 7.9), (2.2, 7.5), (2.6, 7.1), (3.0, 7.5)],
                      closed=True, facecolor="white", edgecolor="black", lw=1.5,
                      zorder=2)
    ax.add_patch(diamond)
    ax.text(2.6, 9.4, "Aggregation", ha="center", fontsize=10.5, fontweight="bold")
    ax.text(4.35, 6.2, "has-a\n(diamond on\nthe owner)", ha="left", fontsize=8.5,
            color=GREY)

    # inheritance (right column): SmartPhone --|> Phone
    small_box(8.0, 8.4, "Phone", GREEN)
    small_box(8.0, 4.2, "SmartPhone", ORANGE)
    ax.plot([8.0, 8.0], [4.7, 7.5], color="black", lw=1.5, zorder=1)
    triangle = Polygon([(8.0, 7.9), (7.62, 7.5), (8.38, 7.5)],
                       closed=True, facecolor="white", edgecolor="black", lw=1.5,
                       zorder=2)
    ax.add_patch(triangle)
    ax.text(8.0, 9.4, "Inheritance", ha="center", fontsize=10.5, fontweight="bold")
    ax.text(9.05, 6.2, "is-a\n(arrowhead\npoints to\nthe parent)", ha="left",
            fontsize=8.5, color=GREY)

    fig.suptitle("Class diagram: the box notation and its relationship markers",
                 y=1.0, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "class_diagram.png")


def class_blueprint_objects():
    """One class (blueprint) stamps out many objects, each with its OWN instance
    data but the SAME methods. Shows why a class produces many distinct objects."""
    fig, ax = plt.subplots(figsize=(11, 5.2))
    ax.set_xlim(0, 13); ax.set_ylim(0, 9); ax.axis("off")

    # blueprint on the left
    ax.add_patch(FancyBboxPatch((0.5, 2.6), 3.4, 3.8,
                                boxstyle="round,pad=0.05,rounding_size=0.12",
                                facecolor="#ede9fe", edgecolor=PURPLE, lw=2))
    ax.text(2.2, 5.85, "Person", ha="center", fontsize=13, fontweight="bold",
            color=PURPLE)
    ax.text(2.2, 5.35, "class (blueprint)", ha="center", fontsize=8.5, color=GREY,
            style="italic")
    ax.text(2.2, 4.5, "attributes:\nname, country", ha="center", fontsize=9.5,
            family=MONO)
    ax.text(2.2, 3.25, "method:\ngreet()", ha="center", fontsize=9.5,
            family=MONO)

    # three objects on the right
    specs = [
        (7.2, "p1", "Aarav", "India", BLUE),
        (4.6, "p2", "Steve", "Australia", GREEN),
        (2.0, "p3", "Ankita", "Nepal", ORANGE),
    ]
    for cy, name, person, country, color in specs:
        ax.add_patch(FancyBboxPatch((8.6, cy - 0.95), 3.9, 1.9,
                                    boxstyle="round,pad=0.04,rounding_size=0.10",
                                    facecolor="white", edgecolor=color, lw=1.8))
        ax.text(8.85, cy + 0.55, name, ha="left", fontsize=11, fontweight="bold",
                color=color)
        ax.text(8.85, cy + 0.05, f"name = '{person}'", ha="left", fontsize=9.5,
                family=MONO)
        ax.text(8.85, cy - 0.45, f"country = '{country}'", ha="left", fontsize=9.5,
                family=MONO)
        _pyarrow(ax, 4.0, 4.5, 8.5, cy, color=color, lw=1.8, rad=0.0)
    ax.text(6.2, 6.7, "each call to Person(...)\nstamps out a new object",
            ha="center", fontsize=9, color=GREY, style="italic")
    ax.text(10.55, 8.4, "objects (instances)", ha="center", fontsize=8.5,
            color=GREY, style="italic")

    fig.suptitle("One class, many objects: same methods, each its own instance data",
                 y=0.99, fontsize=13, fontweight="bold")
    save(fig, "class_blueprint_objects.png")


def self_current_object():
    """`self` is not a separate thing: it is the SAME object you created, seen
    from inside a method. Two names, one address in memory."""
    fig, ax = plt.subplots(figsize=(10, 4.6))
    ax.set_xlim(0, 12); ax.set_ylim(0, 8); ax.axis("off")

    # the object in memory (center)
    ax.add_patch(FancyBboxPatch((4.6, 2.3), 3.0, 3.3,
                                boxstyle="round,pad=0.05,rounding_size=0.12",
                                facecolor="white", edgecolor=BLUE, lw=2))
    ax.text(6.1, 5.05, "Atm object", ha="center", fontsize=11, fontweight="bold",
            color=BLUE)
    ax.text(6.1, 4.4, "pin", ha="center", fontsize=10, family=MONO)
    ax.text(6.1, 3.8, "balance", ha="center", fontsize=10, family=MONO)
    ax.text(6.1, 3.05, "id: 0x7f3a...", ha="center", fontsize=8.5, color=GREY)
    ax.text(6.1, 1.9, "one object in memory", ha="center", fontsize=8.5,
            color=GREY, style="italic")

    # obj name (outside)
    _pybox(ax, 1.7, 4.2, 2.0, 0.9, "obj", PURPLE, fs=12)
    ax.text(1.7, 3.35, "name outside the class", ha="center", fontsize=8.5,
            color=GREY)
    _pyarrow(ax, 2.75, 4.2, 4.5, 4.0, color=PURPLE, lw=2.2)

    # self name (inside a method)
    _pybox(ax, 10.3, 4.2, 2.0, 0.9, "self", GREEN, fs=12)
    ax.text(10.3, 3.35, "name inside a method", ha="center", fontsize=8.5,
            color=GREY)
    _pyarrow(ax, 9.25, 4.2, 7.7, 4.0, color=GREEN, lw=2.2)

    ax.text(6.1, 6.6, "id(obj) == id(self)", ha="center", fontsize=11,
            family=MONO, fontweight="bold",
            bbox=dict(boxstyle="round,pad=0.35", facecolor="#f2f2f2",
                      edgecolor=GREY))

    fig.suptitle("self is the current object: two names for the same thing in memory",
                 y=1.0, fontsize=12.5, fontweight="bold")
    save(fig, "self_current_object.png")


def reference_variables():
    """A reference variable holds the object's ADDRESS, not the object. `q = p`
    copies the address, so both names point at one object; editing via one is
    seen via the other."""
    fig, axes = plt.subplots(1, 2, figsize=(12, 4.4))

    for ax in axes:
        ax.set_xlim(0, 10); ax.set_ylim(0, 8); ax.axis("off")

    # left: q = p makes two names for one object
    ax = axes[0]
    ax.set_title("q = p  →  two names, one object", fontsize=11, fontweight="bold")
    ax.add_patch(FancyBboxPatch((5.2, 2.6), 4.0, 2.8,
                                boxstyle="round,pad=0.05,rounding_size=0.12",
                                facecolor="white", edgecolor=BLUE, lw=2))
    ax.text(7.2, 4.8, "Person object", ha="center", fontsize=10.5,
            fontweight="bold", color=BLUE)
    ax.text(7.2, 4.15, "name = 'Aarav'", ha="center", fontsize=9.5,
            family=MONO)
    ax.text(7.2, 3.2, "id: 0x91b2...", ha="center", fontsize=8.5, color=GREY)
    _pybox(ax, 1.6, 5.4, 1.7, 0.9, "p", PURPLE, fs=12)
    _pybox(ax, 1.6, 2.6, 1.7, 0.9, "q", ORANGE, fs=12)
    _pyarrow(ax, 2.5, 5.4, 5.1, 4.4, color=PURPLE, lw=2)
    _pyarrow(ax, 2.5, 2.6, 5.1, 3.6, color=ORANGE, lw=2)

    # right: editing via q is seen via p
    ax = axes[1]
    ax.set_title("q.name = 'Ankit'  →  p sees it too", fontsize=11,
                 fontweight="bold")
    ax.add_patch(FancyBboxPatch((5.2, 2.6), 4.0, 2.8,
                                boxstyle="round,pad=0.05,rounding_size=0.12",
                                facecolor="white", edgecolor=BLUE, lw=2))
    ax.text(7.2, 4.8, "Person object", ha="center", fontsize=10.5,
            fontweight="bold", color=BLUE)
    ax.text(7.2, 4.15, "name = 'Ankit'", ha="center", fontsize=9.5,
            family=MONO, color=RED)
    ax.text(7.2, 3.2, "id: 0x91b2...", ha="center", fontsize=8.5, color=GREY)
    _pybox(ax, 1.6, 5.4, 1.7, 0.9, "p", PURPLE, fs=12)
    _pybox(ax, 1.6, 2.6, 1.7, 0.9, "q", ORANGE, fs=12)
    _pyarrow(ax, 2.5, 5.4, 5.1, 4.4, color=PURPLE, lw=2)
    _pyarrow(ax, 2.5, 2.6, 5.1, 3.6, color=ORANGE, lw=2)
    ax.annotate("edit through q", xy=(6.4, 4.15), xytext=(3.0, 6.9),
                fontsize=8.5, color=RED,
                arrowprops=dict(arrowstyle="->", color=RED))

    fig.suptitle("A reference variable holds the object's address, not a copy",
                 y=1.0, fontsize=12.5, fontweight="bold")
    fig.tight_layout()
    save(fig, "reference_variables.png")


def encapsulation_capsule():
    """Private data sealed in a capsule; the outside world can only reach it
    through the getter and setter, and the setter validates before letting a
    value in. A bad write from outside bounces off."""
    fig, ax = plt.subplots(figsize=(11, 5.4))
    ax.set_xlim(0, 13); ax.set_ylim(0, 9); ax.axis("off")

    # the capsule (the class)
    ax.add_patch(FancyBboxPatch((3.3, 1.2), 5.4, 6.4,
                                boxstyle="round,pad=0.1,rounding_size=0.3",
                                facecolor="#eef2ff", edgecolor=PURPLE, lw=2.2))
    ax.text(6.0, 7.0, "Atm class", ha="center", fontsize=12, fontweight="bold",
            color=PURPLE)

    # private core
    ax.add_patch(FancyBboxPatch((4.3, 3.9), 3.4, 1.9,
                                boxstyle="round,pad=0.05,rounding_size=0.12",
                                facecolor=RED, edgecolor="black", lw=1.5,
                                alpha=0.85))
    ax.text(6.0, 5.3, "private data", ha="center", fontsize=10, color="white",
            fontweight="bold")
    ax.text(6.0, 4.75, "__pin", ha="center", fontsize=9.5, color="white",
            family=MONO)
    ax.text(6.0, 4.25, "__balance", ha="center", fontsize=9.5, color="white",
            family=MONO)

    # getter and setter gates
    ax.add_patch(FancyBboxPatch((3.9, 2.0), 3.5, 0.85,
                                boxstyle="round,pad=0.03,rounding_size=0.08",
                                facecolor=GREEN, edgecolor="black", lw=1.3))
    ax.text(5.65, 2.42, "get_balance()  /  set_balance()", ha="center",
            fontsize=9, color="white", family=MONO)

    # allowed path: through getter/setter
    _pyarrow(ax, 0.9, 2.42, 3.85, 2.42, color=GREEN, lw=2.4)
    ax.text(0.9, 3.0, "allowed:\nvia getter/\nsetter", ha="center", fontsize=8.5,
            color=GREEN)
    _pyarrow(ax, 5.65, 2.85, 5.9, 3.85, color=GREEN, lw=2, style="-|>")

    # blocked path: direct write bounces off the capsule wall
    _pyarrow(ax, 12.2, 5.4, 9.35, 5.4, color=RED, lw=2.4)
    ax.text(10.75, 6.35, "blocked:", ha="center", fontsize=9, color=RED,
            fontweight="bold")
    ax.text(10.75, 5.95, "obj.__balance = 'x'", ha="center", fontsize=8.5,
            color=RED, family=MONO)
    # a drawn "no entry" mark (circle + slash), avoids a missing-glyph tofu box
    ax.add_patch(Circle((8.95, 5.4), 0.32, facecolor="white", edgecolor=RED,
                        lw=2.6, zorder=5))
    ax.plot([8.72, 9.18], [5.63, 5.17], color=RED, lw=2.6, zorder=6,
            solid_capstyle="round")

    ax.text(6.0, 0.55, "outside code reaches private data only through the gates",
            ha="center", fontsize=9, color=GREY, style="italic")

    fig.suptitle("Encapsulation: private data guarded by a getter and setter",
                 y=1.0, fontsize=12.5, fontweight="bold")
    save(fig, "encapsulation_capsule.png")


def inheritance_types():
    """The five shapes of inheritance, drawn as class trees so the structure of
    each is obvious at a glance."""
    fig, axes = plt.subplots(1, 5, figsize=(14, 3.6))
    titles = ["Single", "Multilevel", "Hierarchical", "Multiple", "Hybrid"]

    def node(ax, x, y, label, color=BLUE):
        w, h = 1.5, 0.72
        ax.add_patch(FancyBboxPatch((x - w / 2, y - h / 2), w, h,
                                    boxstyle="round,pad=0.03,rounding_size=0.08",
                                    facecolor=color, edgecolor="black", lw=1.2))
        ax.text(x, y, label, ha="center", va="center", fontsize=9,
                color="white", fontweight="bold")

    def link(ax, x1, y1, x2, y2):
        # arrowhead points to the PARENT (child -> parent), UML style
        _pyarrow(ax, x1, y1, x2, y2, color="black", lw=1.4, style="-|>")

    for ax, title in zip(axes, titles):
        ax.set_xlim(0, 6); ax.set_ylim(0, 10); ax.axis("off")
        ax.set_title(title, fontsize=11, fontweight="bold")

    # Single: A -> B
    ax = axes[0]
    node(ax, 3, 8.2, "A", PURPLE); node(ax, 3, 3.0, "B")
    link(ax, 3, 3.55, 3, 7.65)

    # Multilevel: A -> B -> C
    ax = axes[1]
    node(ax, 3, 8.6, "A", PURPLE); node(ax, 3, 5.0, "B", GREEN)
    node(ax, 3, 1.4, "C")
    link(ax, 3, 5.55, 3, 8.05); link(ax, 3, 1.95, 3, 4.45)

    # Hierarchical: A -> B, A -> C
    ax = axes[2]
    node(ax, 3, 8.2, "A", PURPLE); node(ax, 1.6, 3.0, "B"); node(ax, 4.4, 3.0, "C")
    link(ax, 1.6, 3.55, 2.7, 7.65); link(ax, 4.4, 3.55, 3.3, 7.65)

    # Multiple: A -> C, B -> C
    ax = axes[3]
    node(ax, 1.6, 8.2, "A", PURPLE); node(ax, 4.4, 8.2, "B", PURPLE)
    node(ax, 3, 3.0, "C")
    link(ax, 2.7, 3.55, 1.6, 7.65); link(ax, 3.3, 3.55, 4.4, 7.65)

    # Hybrid: A -> B, A -> C, (B, C) -> D
    ax = axes[4]
    node(ax, 3, 8.8, "A", PURPLE); node(ax, 1.5, 5.2, "B", GREEN)
    node(ax, 4.5, 5.2, "C", GREEN); node(ax, 3, 1.4, "D")
    link(ax, 1.5, 5.75, 2.7, 8.25); link(ax, 4.5, 5.75, 3.3, 8.25)
    link(ax, 2.7, 1.95, 1.5, 4.65); link(ax, 3.3, 1.95, 4.5, 4.65)

    fig.suptitle("The five forms of inheritance (arrowhead points to the parent)",
                 y=1.03, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "inheritance_types.png")


# ============================================================ Regression & Regularization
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
    ax.set_xlabel("CGPA (input 1)", labelpad=8)
    ax.set_ylabel("aptitude score (input 2)", labelpad=8)
    ax.set_zlabel("package in LPA (output)", labelpad=6)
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
    n = len(pts)
    for i in range(n - 1):
        x0, x1 = pts[i], pts[i + 1]
        ax.annotate("", xy=(x1, f(x1)), xytext=(x0, f(x0)),
                    arrowprops=dict(arrowstyle="->", color=ORANGE,
                                    alpha=0.35 + 0.65 * i / (n - 1), lw=1.8),
                    zorder=3)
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
    n = len(path)
    for i in range(n - 1):
        x0, x1 = path[i], path[i + 1]
        axes[0].annotate("", xy=(x1, loss(x1)), xytext=(x0, loss(x0)),
                         arrowprops=dict(arrowstyle="->", color=ORANGE,
                                         alpha=0.35 + 0.65 * i / (n - 1), lw=1.8),
                         zorder=3)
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
    save(fig, "gd_parabola_descent.png")


def learning_rate_effect():
    # The learning rate decides step size on the same parabolic loss. Too small
    # crawls and may stop short; well chosen converges in a few clean steps; too
    # large overshoots and zig-zags, risking divergence. Three panels share the
    # same loss curve and start point so only the step behaviour differs.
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

    specs = [
        (0.06, 14, "Too small: slow, may stop short", BLUE),
        (0.55, 8, "Well chosen: quick, clean descent", GREEN),
        (1.9, 8, "Too large: overshoots and diverges", RED),
    ]
    fig, axes = plt.subplots(1, 3, figsize=(12, 3.8), sharey=True)
    for ax, (lr, steps, title, col) in zip(axes, specs):
        ax.plot(bs, f(bs), color=GREY, lw=2.0, zorder=2)
        pts = run(lr, steps)
        # clip for display so a diverging path stays on the axes
        n = len(pts)
        for i in range(n - 1):
            x0, x1 = pts[i], pts[i + 1]
            if abs(x1) > 60:
                break
            ax.annotate("", xy=(x1, f(x1)), xytext=(x0, f(x0)),
                        arrowprops=dict(arrowstyle="->", color=col,
                                        alpha=0.4 + 0.6 * i / (n - 1), lw=1.6),
                        zorder=3)
        onscreen = pts[np.abs(pts) <= 9.2]
        ax.scatter(onscreen, f(onscreen), color=col, s=26, zorder=4)
        ax.scatter([start], [f(start)], color="black", s=55, zorder=5,
                   marker="s")
        ax.scatter([4.0], [1.0], color=GREEN, s=80, zorder=6, marker="o")
        ax.set_title(title, fontsize=10)
        ax.set_xlabel("parameter")
        ax.set_ylim(0, 14)
    axes[0].set_ylabel("loss")
    fig.suptitle("The learning rate sets the step size", y=1.04,
                 fontsize=13, fontweight="bold")
    fig.tight_layout()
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

    ax.annotate("total (TSS term):\nactual minus mean",
                xy=(x_total, (mean_y + py) / 2), xytext=(px - 4.9, mean_y - 1.8),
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
    ax.annotate("observed F-statistic\n(large: little variance left unexplained)",
                xy=(f_stat, 0.02), xytext=(f_stat - 0.3, 0.30), color=GREEN,
                fontsize=9, ha="right",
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
def array_axes():
    """A 2D array with axis 0 (down the rows) and axis 1 (across the columns)
    labelled, so the meaning of an `axis=` argument becomes concrete."""
    data = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]
    rows, cols = len(data), len(data[0])
    fig, ax = plt.subplots(figsize=(7.2, 4.6))
    ax.set_xlim(-1.6, cols + 0.4)
    ax.set_ylim(-1.2, rows + 0.8)
    ax.set_aspect("equal")
    ax.axis("off")
    for r in range(rows):
        for c in range(cols):
            y = rows - 1 - r
            ax.add_patch(FancyBboxPatch((c, y), 0.9, 0.9, boxstyle="square,pad=0",
                                        facecolor=BLUE, edgecolor="black",
                                        alpha=0.85, lw=1.1))
            ax.text(c + 0.45, y + 0.45, str(data[r][c]), ha="center", va="center",
                    color="white", fontsize=12, family=MONO)
    # axis 0 arrow: down the rows (left side)
    ax.annotate("", xy=(-0.7, -0.1), xytext=(-0.7, rows - 0.1),
                arrowprops=dict(arrowstyle="-|>", color=RED, lw=2.2))
    ax.text(-1.15, rows / 2 - 0.1, "axis 0\n(down rows)", ha="center", va="center",
            color=RED, fontsize=10, fontweight="bold", rotation=90)
    # axis 1 arrow: across the columns (top)
    ax.annotate("", xy=(cols - 0.1, rows + 0.3), xytext=(0.1, rows + 0.3),
                arrowprops=dict(arrowstyle="-|>", color=GREEN, lw=2.2))
    ax.text(cols / 2, rows + 0.6, "axis 1 (across columns)", ha="center",
            color=GREEN, fontsize=10, fontweight="bold")
    ax.text(cols / 2, -0.9, "shape = (3, 4)", ha="center", color=GREY, fontsize=10)
    ax.set_title("A 2D array: axis 0 runs down the rows, axis 1 across the columns")
    save(fig, "array_axes.png")


def ndarray_dimensions():
    """1D vector, 2D matrix, and 3D cube side by side, tying ndim and shape to a
    picture so the jump in dimension is visible."""
    fig, axes = plt.subplots(1, 3, figsize=(12, 4.2))
    for ax in axes:
        ax.set_xlim(0, 10)
        ax.set_ylim(0, 10)
        ax.set_aspect("equal")
        ax.axis("off")

    # ---- 1D: a row of four cells
    ax = axes[0]
    ax.set_title("1D array\nndim = 1, shape = (4,)", fontsize=11)
    for k in range(4):
        ax.add_patch(FancyBboxPatch((1.2 + k * 1.7, 4.2), 1.5, 1.5,
                                    boxstyle="square,pad=0", facecolor=BLUE,
                                    edgecolor="black", alpha=0.85, lw=1.1))
        ax.text(1.95 + k * 1.7, 4.95, str(k), ha="center", va="center",
                color="white", fontsize=12, family=MONO)

    # ---- 2D: a 3x3 grid
    ax = axes[1]
    ax.set_title("2D array\nndim = 2, shape = (3, 3)", fontsize=11)
    for r in range(3):
        for c in range(3):
            ax.add_patch(FancyBboxPatch((2.0 + c * 1.7, 6.2 - r * 1.7), 1.5, 1.5,
                                        boxstyle="square,pad=0", facecolor=GREEN,
                                        edgecolor="black", alpha=0.85, lw=1.1))

    # ---- 3D: two offset 2x2 planes suggesting depth
    ax = axes[2]
    ax.set_title("3D array\nndim = 3, shape = (2, 2, 2)", fontsize=11)
    for depth, dx, dy, alpha in [(1, 1.1, 1.1, 0.5), (0, 0, 0, 0.9)]:
        for r in range(2):
            for c in range(2):
                ax.add_patch(FancyBboxPatch((2.4 + dx + c * 1.9, 3.6 + dy - r * 1.9),
                                            1.7, 1.7, boxstyle="square,pad=0",
                                            facecolor=PURPLE, edgecolor="black",
                                            alpha=alpha, lw=1.1))
    fig.suptitle("The same data as dimensions grow: ndim counts the axes",
                 y=1.0, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "ndarray_dimensions.png")


def reshape_1d_to_2d():
    """The same twelve elements laid out as a 1D row, then folded into a 3x4
    grid, showing NumPy fills rows first (row-major order)."""
    fig, axes = plt.subplots(2, 1, figsize=(11, 5.4))
    for ax in axes:
        ax.set_xlim(0, 13)
        ax.set_ylim(0, 3)
        ax.axis("off")

    # top: flat 1D array of 0..11
    ax = axes[0]
    ax.set_title("np.arange(12)  ->  one flat row of 12 elements", fontsize=11)
    for k in range(12):
        ax.add_patch(FancyBboxPatch((0.5 + k, 1.0), 0.9, 0.9,
                                    boxstyle="square,pad=0", facecolor=BLUE,
                                    edgecolor="black", alpha=0.85, lw=1.1))
        ax.text(0.95 + k, 1.45, str(k), ha="center", va="center",
                color="white", fontsize=11, family=MONO)

    # bottom: folded into 3 rows of 4, row-major
    ax = axes[1]
    ax.set_title(".reshape(3, 4)  ->  filled one row at a time (row-major order)",
                 fontsize=11)
    ax.set_ylim(0, 3.4)
    for r in range(3):
        for c in range(4):
            val = r * 4 + c
            ax.add_patch(FancyBboxPatch((3.5 + c, 2.6 - r * 0.95), 0.9, 0.9,
                                        boxstyle="square,pad=0", facecolor=ORANGE,
                                        edgecolor="black", alpha=0.85, lw=1.1))
            ax.text(3.95 + c, 3.05 - r * 0.95, str(val), ha="center", va="center",
                    color="white", fontsize=11, family=MONO)
    ax.annotate("fill row 0, then row 1, then row 2", xy=(8.4, 2.1),
                xytext=(8.9, 0.4), fontsize=9, color=GREY,
                arrowprops=dict(arrowstyle="->", color=GREY))
    fig.tight_layout()
    save(fig, "reshape_1d_to_2d.png")


def fancy_indexing():
    """A row of cells with an index array [0, 2, 4] pulling the matching
    elements out into a new, smaller array."""
    values = [10, 20, 30, 40, 50, 60]
    picks = [0, 2, 4]
    fig, ax = plt.subplots(figsize=(9.5, 4.2))
    ax.set_xlim(0, len(values) + 1)
    ax.set_ylim(0, 6)
    ax.axis("off")

    # source row
    for k, v in enumerate(values):
        chosen = k in picks
        ax.add_patch(FancyBboxPatch((0.5 + k, 4.0), 0.9, 0.9,
                                    boxstyle="square,pad=0",
                                    facecolor=GREEN if chosen else GREY,
                                    edgecolor="black",
                                    alpha=0.9 if chosen else 0.4, lw=1.1))
        ax.text(0.95 + k, 4.45, str(v), ha="center", va="center",
                color="white", fontsize=11, family=MONO)
        ax.text(0.95 + k, 5.1, str(k), ha="center", color=BLUE, fontsize=9)
    ax.text(len(values) / 2 + 0.5, 5.6, "a = [10, 20, 30, 40, 50, 60]",
            ha="center", fontsize=10, color=GREY)

    # index array
    ax.text(0.95, 2.7, "a[[0, 2, 4]]", fontsize=12, color=GREEN,
            fontweight="bold", family=MONO)

    # result row
    for j, p in enumerate(picks):
        ax.add_patch(FancyBboxPatch((0.5 + j, 0.6), 0.9, 0.9,
                                    boxstyle="square,pad=0", facecolor=GREEN,
                                    edgecolor="black", alpha=0.9, lw=1.1))
        ax.text(0.95 + j, 1.05, str(values[p]), ha="center", va="center",
                color="white", fontsize=11, family=MONO)
        ax.annotate("", xy=(0.95 + j, 1.55), xytext=(0.95 + p, 3.95),
                    arrowprops=dict(arrowstyle="-|>", color=GREEN, lw=1.3,
                                    connectionstyle="arc3,rad=-0.1"))
    ax.text(len(picks) / 2 + 0.3, 0.1, "result = [10, 30, 50]", ha="center",
            fontsize=10, color=GREEN)
    ax.set_title("Fancy indexing: an array of positions pulls those elements out")
    save(fig, "fancy_indexing.png")


def boolean_mask():
    """An array, a boolean mask of the same shape, and the filtered result that
    keeps only the elements where the mask is True."""
    values = [12, 7, 25, 3, 40, 18]
    mask = [v > 10 for v in values]
    fig, ax = plt.subplots(figsize=(9.5, 4.6))
    ax.set_xlim(0, len(values) + 1)
    ax.set_ylim(0, 7)
    ax.axis("off")

    # source
    for k, v in enumerate(values):
        ax.add_patch(FancyBboxPatch((0.5 + k, 5.0), 0.9, 0.9,
                                    boxstyle="square,pad=0", facecolor=BLUE,
                                    edgecolor="black", alpha=0.85, lw=1.1))
        ax.text(0.95 + k, 5.45, str(v), ha="center", va="center",
                color="white", fontsize=11, family=MONO)
    ax.text(0.2, 5.45, "a", ha="right", va="center", color=GREY, fontsize=11)

    # mask row
    for k, m in enumerate(mask):
        ax.add_patch(FancyBboxPatch((0.5 + k, 3.0), 0.9, 0.9,
                                    boxstyle="square,pad=0",
                                    facecolor=GREEN if m else RED,
                                    edgecolor="black", alpha=0.8, lw=1.1))
        ax.text(0.95 + k, 3.45, "T" if m else "F", ha="center", va="center",
                color="white", fontsize=11, fontweight="bold")
    ax.text(0.2, 3.45, "a > 10", ha="right", va="center", color=GREY, fontsize=10)

    # result row: only True positions, packed left
    kept = [v for v, m in zip(values, mask) if m]
    for j, v in enumerate(kept):
        ax.add_patch(FancyBboxPatch((0.5 + j, 0.8), 0.9, 0.9,
                                    boxstyle="square,pad=0", facecolor=GREEN,
                                    edgecolor="black", alpha=0.9, lw=1.1))
        ax.text(0.95 + j, 1.25, str(v), ha="center", va="center",
                color="white", fontsize=11, family=MONO)
    ax.text(0.2, 1.25, "a[a > 10]", ha="right", va="center", color=GREEN,
            fontsize=10)
    ax.set_title("Boolean indexing: a True/False mask keeps the matching elements")
    save(fig, "boolean_mask.png")


def broadcasting_stretch():
    """The canonical broadcasting picture: a (3,1) column and a (1,3) row each
    stretched to a (3,3) grid before they are added element by element."""
    fig, axes = plt.subplots(1, 3, figsize=(12, 4.4))
    for ax in axes:
        ax.set_xlim(0, 5)
        ax.set_ylim(0, 5)
        ax.set_aspect("equal")
        ax.axis("off")

    def cell(ax, c, r, text, color, alpha=0.85):
        ax.add_patch(FancyBboxPatch((0.6 + c, 3.2 - r), 0.9, 0.9,
                                    boxstyle="square,pad=0", facecolor=color,
                                    edgecolor="black", alpha=alpha, lw=1.1))
        ax.text(1.05 + c, 3.65 - r, text, ha="center", va="center",
                color="white", fontsize=11, family=MONO)

    col = [0, 10, 20]
    row = [0, 1, 2]

    # left: the (3,1) column stretched across 3 columns
    ax = axes[0]
    ax.set_title("column (3, 1)\nstretched across", fontsize=10.5)
    for r in range(3):
        for c in range(3):
            cell(ax, c, r, str(col[r]), BLUE, alpha=0.85 if c == 0 else 0.35)

    # middle: the (1,3) row stretched down 3 rows
    ax = axes[1]
    ax.set_title("row (1, 3)\nstretched down", fontsize=10.5)
    for r in range(3):
        for c in range(3):
            cell(ax, c, r, str(row[c]), ORANGE, alpha=0.85 if r == 0 else 0.35)

    # right: the (3,3) elementwise sum
    ax = axes[2]
    ax.set_title("result (3, 3)\nelementwise sum", fontsize=10.5)
    for r in range(3):
        for c in range(3):
            cell(ax, c, r, str(col[r] + row[c]), GREEN)
    fig.suptitle("Broadcasting: a size-1 axis is stretched to match the other array",
                 y=1.0, fontsize=13, fontweight="bold")
    fig.tight_layout()
    save(fig, "broadcasting_stretch.png")


def series_anatomy():
    """A Series drawn as a column: index labels on the left, values in boxes,
    with the name and dtype called out. The index is the idea NumPy lacks."""
    labels = ["mon", "tue", "wed", "thu", "fri"]
    values = [42, 0, 65, 30, 88]
    fig, ax = plt.subplots(figsize=(8.6, 4.6))
    ax.set_xlim(0, 9)
    ax.set_ylim(0, 6.4)
    ax.axis("off")
    ax.text(2.2, 5.9, "index", ha="center", fontsize=11, color=ORANGE,
            fontweight="bold")
    ax.text(4.2, 5.9, "values", ha="center", fontsize=11, color=BLUE,
            fontweight="bold")
    for k, (lab, v) in enumerate(zip(labels, values)):
        y = 4.6 - k * 0.95
        ax.add_patch(FancyBboxPatch((1.5, y), 1.4, 0.8, boxstyle="square,pad=0",
                                    facecolor=ORANGE, edgecolor="black",
                                    alpha=0.85, lw=1.1))
        ax.text(2.2, y + 0.4, lab, ha="center", va="center", color="white",
                fontsize=11, family=MONO)
        ax.add_patch(FancyBboxPatch((3.2, y), 2.0, 0.8, boxstyle="square,pad=0",
                                    facecolor=BLUE, edgecolor="black",
                                    alpha=0.85, lw=1.1))
        ax.text(4.2, y + 0.4, str(v), ha="center", va="center", color="white",
                fontsize=11, family=MONO)
    ax.annotate("name: cycling distance (km)", xy=(5.25, 5.0), xytext=(5.9, 5.7),
                fontsize=10, color=GREEN,
                arrowprops=dict(arrowstyle="-|>", color=GREEN, lw=1.3))
    ax.annotate("dtype: int64", xy=(5.25, 0.7), xytext=(5.9, 0.2),
                fontsize=10, color=PURPLE,
                arrowprops=dict(arrowstyle="-|>", color=PURPLE, lw=1.3))
    ax.text(6.0, 3.0, "s[\"wed\"] -> 65\ns.iloc[2] -> 65", fontsize=10,
            family=MONO, color=GREY)
    ax.set_title("A Series: labelled values with a name and a dtype")
    save(fig, "series_anatomy.png")


def dataframe_anatomy():
    """A DataFrame as three Series columns sharing one row index, with the
    labels that loc uses and the positions that iloc uses."""
    cols = [("cafe", ["Brew Lab", "Bean There", "Cup & Co"], BLUE),
            ("seats", ["40", "25", "60"], GREEN),
            ("rating", ["4.6", "4.1", "4.8"], PURPLE)]
    labels = ["a", "b", "c"]
    fig, ax = plt.subplots(figsize=(10.5, 4.4))
    ax.set_xlim(0, 12.4)
    ax.set_ylim(0, 6)
    ax.axis("off")
    ax.text(1.0, 5.3, "row index", ha="center", fontsize=10, color=ORANGE,
            fontweight="bold")
    for r, lab in enumerate(labels):
        y = 3.6 - r * 1.0
        ax.add_patch(FancyBboxPatch((0.4, y), 1.2, 0.85, boxstyle="square,pad=0",
                                    facecolor=ORANGE, edgecolor="black",
                                    alpha=0.85, lw=1.1))
        ax.text(1.0, y + 0.42, lab, ha="center", va="center", color="white",
                fontsize=11, family=MONO)
        ax.text(0.2, y + 0.42, str(r), ha="right", va="center", color=GREY,
                fontsize=9)
    x = 1.9
    for name, vals, color in cols:
        w = 2.3 if name == "cafe" else 1.5
        ax.text(x + w / 2, 5.3, name, ha="center", fontsize=10, color=color,
                fontweight="bold")
        ax.text(x + w / 2, 4.85, "a Series", ha="center", fontsize=8, color=GREY)
        for r, v in enumerate(vals):
            y = 3.6 - r * 1.0
            ax.add_patch(FancyBboxPatch((x, y), w, 0.85, boxstyle="square,pad=0",
                                        facecolor=color, edgecolor="black",
                                        alpha=0.85, lw=1.1))
            ax.text(x + w / 2, y + 0.42, v, ha="center", va="center",
                    color="white", fontsize=10, family=MONO)
        x += w + 0.3
    ax.text(8.2, 4.0, "df.loc[\"b\"]  by label,\nend label included", fontsize=10,
            family=MONO, color=ORANGE)
    ax.text(8.2, 2.6, "df.iloc[1]  by position,\nend excluded", fontsize=10,
            family=MONO, color=GREY)
    ax.text(0.2, 0.3, "grey numbers: positions 0, 1, 2", fontsize=9, color=GREY)
    ax.set_title("A DataFrame: Series that share one row index")
    save(fig, "dataframe_anatomy.png")


def split_apply_combine():
    """Split a keyed table into groups, apply a mean to each, combine."""
    rows = [("U", 6.0), ("A", 7.0), ("U", 8.0), ("R", 5.0), ("A", 9.0), ("R", 7.0)]
    colors = {"U": BLUE, "A": ORANGE, "R": GREEN}
    fig, ax = plt.subplots(figsize=(11, 4.6))
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 6.4)
    ax.axis("off")

    def cell(x, y, w, text, color, fs=10):
        ax.add_patch(FancyBboxPatch((x, y), w, 0.62, boxstyle="square,pad=0",
                                    facecolor=color, edgecolor="black",
                                    alpha=0.85, lw=1.0))
        ax.text(x + w / 2, y + 0.31, text, ha="center", va="center",
                color="white", fontsize=fs, family=MONO)

    # original table
    ax.text(1.4, 5.9, "table", ha="center", fontsize=10, color=GREY,
            fontweight="bold")
    for i, (k, v) in enumerate(rows):
        y = 5.0 - i * 0.78
        cell(0.3, y, 1.0, k, colors[k])
        cell(1.35, y, 1.0, f"{v:.0f}", colors[k])

    # split groups
    ax.text(6.0, 5.9, "1. split by key", ha="center", fontsize=10, color=GREY,
            fontweight="bold")
    order = ["U", "A", "R"]
    means = {}
    for g, key in enumerate(order):
        vals = [v for k, v in rows if k == key]
        means[key] = sum(vals) / len(vals)
        top = 4.7 - g * 1.75
        for j, v in enumerate(vals):
            cell(4.7, top - j * 0.78, 1.0, key, colors[key])
            cell(5.75, top - j * 0.78, 1.0, f"{v:.0f}", colors[key])
        ax.annotate("", xy=(4.65, top + 0.1), xytext=(2.5, 3.7),
                    arrowprops=dict(arrowstyle="-|>", color=colors[key], lw=1.2,
                                    connectionstyle="arc3,rad=0.1"))
        # apply
        ax.annotate("", xy=(8.5, top - 0.1), xytext=(6.9, top - 0.1),
                    arrowprops=dict(arrowstyle="-|>", color=GREY, lw=1.2))
        ax.text(7.7, top + 0.15, "mean", ha="center", fontsize=9, color=GREY)
        cell(8.6, top - 0.35, 1.0, f"{means[key]:.1f}", colors[key])
    ax.text(8.9, 5.9, "2. apply", ha="center", fontsize=10, color=GREY,
            fontweight="bold")

    # combine
    ax.text(12.2, 5.9, "3. combine", ha="center", fontsize=10, color=GREY,
            fontweight="bold")
    for g, key in enumerate(order):
        y = 4.4 - g * 0.85
        cell(11.2, y, 1.0, key, colors[key])
        cell(12.25, y, 1.0, f"{means[key]:.1f}", colors[key])
        ax.annotate("", xy=(11.1, y + 0.31), xytext=(9.7, 4.35 - g * 1.75 - 0.04),
                    arrowprops=dict(arrowstyle="-|>", color=colors[key], lw=1.2,
                                    connectionstyle="arc3,rad=0.1"))
    ax.set_title("GroupBy: split, apply, combine")
    save(fig, "split_apply_combine.png")


def join_types():
    """Two small keyed tables and the rows kept by inner, left, right, outer."""
    left = {1: "a", 2: "b", 3: "c"}
    right = {2: "x", 3: "y", 4: "z"}
    kinds = [("inner", [2, 3]), ("left", [1, 2, 3]),
             ("right", [2, 3, 4]), ("outer", [1, 2, 3, 4])]
    fig, axes = plt.subplots(1, 4, figsize=(12.5, 3.9))
    for ax, (kind, keys) in zip(axes, kinds):
        ax.set_xlim(0, 6)
        ax.set_ylim(0, 6.2)
        ax.axis("off")
        ax.set_title(f'how="{kind}"', fontsize=11, family=MONO)
        for i, k in enumerate(keys):
            y = 4.4 - i * 0.95
            l = left.get(k)
            r = right.get(k)
            for x, txt, col in ((0.3, str(k), GREY),
                                (1.6, l if l else "NaN", BLUE if l else "#BBBBBB"),
                                (3.2, r if r else "NaN", ORANGE if r else "#BBBBBB")):
                w = 1.2 if x < 3 else 1.2
                ax.add_patch(FancyBboxPatch((x, y), w, 0.8, boxstyle="square,pad=0",
                                            facecolor=col, edgecolor="black",
                                            alpha=0.85, lw=1.0))
                ax.text(x + w / 2, y + 0.4, txt, ha="center", va="center",
                        color="white", fontsize=10, family=MONO)
        ax.text(0.9, 5.45, "key", ha="center", fontsize=9, color=GREY)
        ax.text(2.2, 5.45, "left", ha="center", fontsize=9, color=BLUE)
        ax.text(3.8, 5.45, "right", ha="center", fontsize=9, color=ORANGE)
    fig.suptitle("Left table keys 1, 2, 3 and right table keys 2, 3, 4", y=1.02,
                 fontsize=11)
    save(fig, "join_types.png")


def concat_axes():
    """concat axis=0 stacks rows, axis=1 sits side by side, merge matches keys."""
    fig, axes = plt.subplots(1, 3, figsize=(12, 3.8))
    titles = ["concat, axis=0\nstack rows", "concat, axis=1\nplace side by side",
              "merge\nmatch rows by key"]

    def block(ax, x, y, w, h, text, color):
        ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="square,pad=0",
                                    facecolor=color, edgecolor="black",
                                    alpha=0.85, lw=1.1))
        ax.text(x + w / 2, y + h / 2, text, ha="center", va="center",
                color="white", fontsize=10, family=MONO)

    for ax, t in zip(axes, titles):
        ax.set_xlim(0, 8)
        ax.set_ylim(0, 6)
        ax.axis("off")
        ax.set_title(t, fontsize=11)
    ax = axes[0]
    block(ax, 2, 4.0, 4, 1.2, "table A", BLUE)
    block(ax, 2, 2.6, 4, 1.2, "table B", ORANGE)
    ax.annotate("", xy=(7.3, 2.6), xytext=(7.3, 5.2),
                arrowprops=dict(arrowstyle="<|-|>", color=GREY, lw=1.2))
    ax.text(7.5, 3.8, "more\nrows", fontsize=8, color=GREY, va="center")
    ax.text(4, 1.4, "same columns,\nrows added", ha="center", fontsize=9, color=GREY)
    ax = axes[1]
    block(ax, 0.6, 2.6, 3, 2.6, "table A", BLUE)
    block(ax, 3.9, 2.6, 3, 2.6, "table B", ORANGE)
    ax.annotate("", xy=(6.9, 1.9), xytext=(0.6, 1.9),
                arrowprops=dict(arrowstyle="<|-|>", color=GREY, lw=1.2))
    ax.text(3.75, 1.2, "aligned by index,\ncolumns added", ha="center", fontsize=9,
            color=GREY)
    ax = axes[2]
    block(ax, 0.4, 3.9, 3, 1.1, "A: key 1", BLUE)
    block(ax, 0.4, 2.7, 3, 1.1, "A: key 2", BLUE)
    block(ax, 4.6, 3.9, 3, 1.1, "B: key 2", ORANGE)
    block(ax, 4.6, 2.7, 3, 1.1, "B: key 1", ORANGE)
    ax.annotate("", xy=(4.5, 3.3), xytext=(3.5, 4.4),
                arrowprops=dict(arrowstyle="-|>", color=GREEN, lw=1.4))
    ax.annotate("", xy=(4.5, 4.4), xytext=(3.5, 3.3),
                arrowprops=dict(arrowstyle="-|>", color=GREEN, lw=1.4))
    ax.text(4, 1.7, "rows with equal keys\nare paired", ha="center", fontsize=9,
            color=GREY)
    save(fig, "concat_axes.png")


def multiindex_stack_unstack():
    """A two-level Series on the left, the same numbers as a table on the right.
    unstack moves the inner level to the columns; stack folds it back."""
    sites = ["Leeds", "Porto"]
    quarters = ["Q1", "Q2", "Q3"]
    vals = {("Leeds", "Q1"): 310, ("Leeds", "Q2"): 280, ("Leeds", "Q3"): 295,
            ("Porto", "Q1"): 520, ("Porto", "Q2"): 540, ("Porto", "Q3"): 505}
    fig, ax = plt.subplots(figsize=(11, 4.4))
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 6.2)
    ax.axis("off")

    def cell(x, y, w, h, text, color, fs=10):
        ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="square,pad=0",
                                    facecolor=color, edgecolor="black",
                                    alpha=0.85, lw=1.0))
        ax.text(x + w / 2, y + h / 2, text, ha="center", va="center",
                color="white", fontsize=fs, family=MONO)

    ax.text(2.6, 5.7, "Series with a MultiIndex", ha="center", fontsize=10,
            color=GREY, fontweight="bold")
    ax.text(0.9, 5.2, "site", ha="center", fontsize=9, color=ORANGE)
    ax.text(2.3, 5.2, "quarter", ha="center", fontsize=9, color=PURPLE)
    ax.text(3.8, 5.2, "units", ha="center", fontsize=9, color=BLUE)
    row = 0
    for s in sites:
        for q in quarters:
            y = 4.2 - row * 0.72
            cell(0.3, y, 1.2, 0.64, s, ORANGE, 9)
            cell(1.65, y, 1.3, 0.64, q, PURPLE, 9)
            cell(3.1, y, 1.3, 0.64, str(vals[(s, q)]), BLUE, 9)
            row += 1

    ax.annotate("", xy=(8.1, 3.9), xytext=(4.8, 3.9),
                arrowprops=dict(arrowstyle="-|>", color=GREEN, lw=1.6))
    ax.text(6.45, 4.15, "unstack()", ha="center", fontsize=11, color=GREEN,
            family=MONO)
    ax.annotate("", xy=(4.8, 2.9), xytext=(8.1, 2.9),
                arrowprops=dict(arrowstyle="-|>", color=RED, lw=1.6))
    ax.text(6.45, 2.4, "stack()", ha="center", fontsize=11, color=RED,
            family=MONO)

    ax.text(11.0, 5.7, "DataFrame", ha="center", fontsize=10, color=GREY,
            fontweight="bold")
    for j, q in enumerate(quarters):
        cell(9.6 + j * 1.3, 4.7, 1.2, 0.64, q, PURPLE, 9)
    for i, s in enumerate(sites):
        cell(8.3, 3.9 - i * 0.72, 1.2, 0.64, s, ORANGE, 9)
        for j, q in enumerate(quarters):
            cell(9.6 + j * 1.3, 3.9 - i * 0.72, 1.2, 0.64, str(vals[(s, q)]),
                 BLUE, 9)
    ax.set_title("The inner index level moves to the columns and back")
    save(fig, "multiindex_stack_unstack.png")


def long_vs_wide_melt():
    """A wide table (one column per quarter) melts into a long table, one
    measurement per row; pivot goes the other way."""
    sites = ["Leeds", "Porto"]
    quarters = ["Q1", "Q2", "Q3"]
    vals = {("Leeds", "Q1"): 310, ("Leeds", "Q2"): 280, ("Leeds", "Q3"): 295,
            ("Porto", "Q1"): 520, ("Porto", "Q2"): 540, ("Porto", "Q3"): 505}
    fig, ax = plt.subplots(figsize=(11, 4.8))
    ax.set_xlim(0, 14)
    ax.set_ylim(1.2, 6.4)
    ax.axis("off")

    def cell(x, y, w, h, text, color, fs=9):
        ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="square,pad=0",
                                    facecolor=color, edgecolor="black",
                                    alpha=0.85, lw=1.0))
        ax.text(x + w / 2, y + h / 2, text, ha="center", va="center",
                color="white", fontsize=fs, family=MONO)

    ax.text(2.6, 6.0, "wide", ha="center", fontsize=11, color=GREY,
            fontweight="bold")
    cell(0.3, 5.0, 1.1, 0.64, "site", ORANGE)
    for j, q in enumerate(quarters):
        cell(1.5 + j * 1.1, 5.0, 1.0, 0.64, q, PURPLE)
    for i, s in enumerate(sites):
        cell(0.3, 4.2 - i * 0.72, 1.1, 0.64, s, ORANGE)
        for j, q in enumerate(quarters):
            cell(1.5 + j * 1.1, 4.2 - i * 0.72, 1.0, 0.64, str(vals[(s, q)]), BLUE)

    ax.annotate("", xy=(7.0, 4.6), xytext=(5.3, 4.6),
                arrowprops=dict(arrowstyle="-|>", color=GREEN, lw=1.6))
    ax.text(6.15, 4.9, "melt", ha="center", fontsize=11, color=GREEN,
            family=MONO)
    ax.annotate("", xy=(5.3, 3.4), xytext=(7.0, 3.4),
                arrowprops=dict(arrowstyle="-|>", color=RED, lw=1.6))
    ax.text(6.15, 2.9, "pivot", ha="center", fontsize=11, color=RED,
            family=MONO)

    ax.text(10.2, 6.0, "long", ha="center", fontsize=11, color=GREY,
            fontweight="bold")
    for k, (txt, col) in enumerate([("site", ORANGE), ("quarter", PURPLE),
                                    ("units", BLUE)]):
        cell(8.0 + k * 1.5, 5.2, 1.4, 0.55, txt, col)
    r = 0
    for s in sites:
        for q in quarters:
            y = 4.45 - r * 0.62
            cell(8.0, y, 1.4, 0.55, s, ORANGE)
            cell(9.5, y, 1.4, 0.55, q, PURPLE)
            cell(11.0, y, 1.4, 0.55, str(vals[(s, q)]), BLUE)
            r += 1
    ax.set_title("Wide data has a column per quarter; long data has a row per measurement")
    save(fig, "long_vs_wide_melt.png")


def pivot_table_fold():
    """A long table of (class, sex, fare) rows folded by pivot_table into a
    grid: class on the rows, sex on the columns, the mean fare in each cell."""
    rows = [("1", "F", 150), ("1", "M", 130), ("1", "F", 170), ("2", "M", 40),
            ("2", "F", 44), ("2", "M", 48)]
    fig, ax = plt.subplots(figsize=(11, 4.4))
    ax.set_xlim(0, 14)
    ax.set_ylim(0.8, 6.2)
    ax.axis("off")
    col = {"F": ORANGE, "M": BLUE}

    def cell(x, y, w, h, text, color, fs=9):
        ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="square,pad=0",
                                    facecolor=color, edgecolor="black",
                                    alpha=0.85, lw=1.0))
        ax.text(x + w / 2, y + h / 2, text, ha="center", va="center",
                color="white", fontsize=fs, family=MONO)

    ax.text(2.4, 5.8, "long table", ha="center", fontsize=10, color=GREY,
            fontweight="bold")
    for k, h in enumerate(["class", "sex", "fare"]):
        cell(0.3 + k * 1.4, 5.0, 1.3, 0.55, h, GREY)
    for i, (c, s, f) in enumerate(rows):
        y = 4.3 - i * 0.65
        cell(0.3, y, 1.3, 0.55, c, PURPLE)
        cell(1.7, y, 1.3, 0.55, s, col[s])
        cell(3.1, y, 1.3, 0.55, str(f), GREEN)

    ax.annotate("", xy=(8.2, 3.6), xytext=(5.0, 3.6),
                arrowprops=dict(arrowstyle="-|>", color=GREEN, lw=1.8))
    ax.text(6.6, 4.1, 'pivot_table(index="class",\ncolumns="sex",\nvalues="fare")',
            ha="center", fontsize=8.5, family=MONO, color=GREEN)

    ax.text(11.0, 5.8, "pivot table (mean)", ha="center", fontsize=10,
            color=GREY, fontweight="bold")
    cell(9.2, 5.0, 1.3, 0.55, "class", GREY)
    cell(10.6, 5.0, 1.3, 0.55, "F", ORANGE)
    cell(12.0, 5.0, 1.3, 0.55, "M", BLUE)
    cell(9.2, 4.3, 1.3, 0.55, "1", PURPLE)
    cell(10.6, 4.3, 1.3, 0.55, "160", GREEN)
    cell(12.0, 4.3, 1.3, 0.55, "130", GREEN)
    cell(9.2, 3.65, 1.3, 0.55, "2", PURPLE)
    cell(10.6, 3.65, 1.3, 0.55, "44", GREEN)
    cell(12.0, 3.65, 1.3, 0.55, "44", GREEN)
    ax.text(11.0, 2.8, "each cell = the mean fare of the\nrows with that class and sex",
            ha="center", fontsize=9, color=GREY)
    ax.set_title("pivot_table: fold a long table into a grid of aggregates")
    save(fig, "pivot_table_fold.png")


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
def chart_choice_guide():
    """Five questions about data, each pointing to the chart that answers it."""
    rows = [
        ("How does a value change over time?", "Line plot", BLUE, "ordered x axis, one line per series"),
        ("How do categories compare?", "Bar chart", ORANGE, "start the value axis at zero"),
        ("How is one number spread out?", "Histogram", GREEN, "pick the bin count on purpose"),
        ("Do two numbers move together?", "Scatter plot", PURPLE, "size or color adds a third variable"),
        ("What share does each part take?", "Pie chart", RED, "only a few slices, labeled"),
    ]
    fig, ax = plt.subplots(figsize=(10, 5.2))
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5.4)
    ax.axis("off")
    ax.grid(False)
    for i, (question, chart, color, hint) in enumerate(rows):
        y = 4.6 - i * 1.0
        _mlbox(ax, 2.35, y, 4.3, 0.72, question, GREY, fs=11)
        _mlarrow(ax, 4.55, y, 5.35, y)
        _mlbox(ax, 6.35, y, 1.9, 0.72, chart, color, fs=11)
        ax.text(7.5, y, hint, ha="left", va="center", fontsize=9.5, color="black")
    ax.set_title("Start from the question, then pick the chart")
    save(fig, "chart_choice_guide.png")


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

def matplotlib_two_interfaces():
    """pyplot functions on the current axes versus methods on named objects."""
    fig, axes = plt.subplots(1, 2, figsize=(10, 4.4))
    panels = [
        ("pyplot interface", "pyplot keeps track of the current axes", BLUE,
         ["plt.figure()", "plt.plot(x, y)", "plt.title(\"Sales\")", "plt.xlabel(\"Month\")", "plt.show()"],
         "Short, good for one chart"),
        ("Object-oriented interface", "you hold the Figure and Axes objects", GREEN,
         ["fig, ax = plt.subplots()", "ax.plot(x, y)", "ax.set_title(\"Sales\")", "ax.set_xlabel(\"Month\")", "plt.show()"],
         "Explicit, scales to many axes"),
    ]
    for ax, (title, sub, color, lines, foot) in zip(axes, panels):
        ax.set_xlim(0, 10)
        ax.set_ylim(0, 10)
        ax.axis("off")
        ax.grid(False)
        ax.set_title(title, color=color)
        ax.text(5, 9.2, sub, ha="center", va="center", fontsize=10, color="black")
        ax.add_patch(FancyBboxPatch((0.4, 2.2), 9.2, 6.0,
                                    boxstyle="round,pad=0.02,rounding_size=0.25",
                                    facecolor="#F4F4F4", edgecolor=color, lw=2))
        for j, line in enumerate(lines):
            ax.text(0.9, 7.4 - j * 1.1, line, family=MONO, fontsize=10.5,
                    ha="left", va="center")
        ax.text(5, 1.2, foot, ha="center", va="center", fontsize=10.5, color=color,
                fontweight="bold")
    save(fig, "matplotlib_two_interfaces.png")


def seaborn_figure_vs_axes_level():
    """Axes-level functions draw onto one Axes; figure-level functions build a grid of Axes."""
    fig, axes = plt.subplots(1, 2, figsize=(10.5, 4.6))
    for ax in axes:
        ax.set_xlim(0, 10)
        ax.set_ylim(0, 10)
        ax.axis("off")
        ax.grid(False)
    ax = axes[0]
    ax.set_title("Axes-level", color=BLUE)
    ax.text(5, 9.3, "scatterplot, lineplot, histplot, boxplot", ha="center", fontsize=9.5)
    _mlbox(ax, 5, 7.6, 7.0, 1.0, "sns.scatterplot(data=df, x=..., ax=ax)", BLUE, fs=9)
    _mlarrow(ax, 5, 7.0, 5, 6.0)
    ax.add_patch(FancyBboxPatch((1.5, 2.6), 7.0, 3.3, boxstyle="round,pad=0.02,rounding_size=0.2",
                                facecolor="#F4F4F4", edgecolor="black", lw=1.2))
    ax.text(5, 5.35, "Your Figure", ha="center", fontsize=9, color=GREY)
    ax.add_patch(Rectangle((3.0, 2.95), 4.0, 2.0, facecolor="white", edgecolor=BLUE, lw=2))
    ax.text(5, 3.95, "one Axes\n(you create it)", ha="center", va="center", fontsize=9.5)
    ax.text(5, 1.5, "Returns an Axes. Combine freely\nwith other Matplotlib calls.", ha="center",
            fontsize=9.5, color=BLUE, fontweight="bold")
    ax = axes[1]
    ax.set_title("Figure-level", color=GREEN)
    ax.text(5, 9.3, "relplot, displot, catplot, lmplot", ha="center", fontsize=9.5)
    _mlbox(ax, 5, 7.6, 7.0, 1.0, "sns.relplot(data=df, x=..., col=...)", GREEN, fs=9)
    _mlarrow(ax, 5, 7.0, 5, 6.0)
    ax.add_patch(FancyBboxPatch((0.8, 2.6), 8.4, 3.3, boxstyle="round,pad=0.02,rounding_size=0.2",
                                facecolor="#F4F4F4", edgecolor=GREEN, lw=2))
    ax.text(5, 5.55, "FacetGrid (owns the Figure)", ha="center", fontsize=9, color=GREEN)
    for k in range(3):
        ax.add_patch(Rectangle((1.2 + k * 2.7, 2.95), 2.3, 2.0, facecolor="white", edgecolor=GREEN, lw=1.6))
        ax.text(2.35 + k * 2.7, 3.95, f"Axes {k + 1}", ha="center", va="center", fontsize=9)
    ax.text(5, 1.5, "Returns a FacetGrid. Makes its own\nFigure, so use col, row, and height.", ha="center",
            fontsize=9.5, color=GREEN, fontweight="bold")
    save(fig, "seaborn_figure_vs_axes_level.png")
def seaborn_plot_families():
    """The six Seaborn plot families, the question each answers, and its main functions."""
    fig, ax = plt.subplots(figsize=(10.5, 5.6))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 6.4)
    ax.axis("off")
    ax.grid(False)
    cards = [
        ("Relational", BLUE, "How do two numbers relate?", "scatterplot, lineplot, relplot"),
        ("Distribution", ORANGE, "How are the values spread?", "histplot, kdeplot,\nrugplot, displot"),
        ("Categorical", GREEN, "How do groups compare?", "stripplot, swarmplot, boxplot,\nviolinplot, barplot, catplot"),
        ("Regression", RED, "What line fits the points?", "regplot, lmplot, residplot"),
        ("Matrix", PURPLE, "Where are the big cells?", "heatmap, clustermap"),
        ("Multi-plot grids", GREY, "Many panels from one call?", "FacetGrid, pairplot, PairGrid,\njointplot, JointGrid"),
    ]
    for i, (name, color, question, funcs) in enumerate(cards):
        col, row = i % 3, i // 3
        x0, y0 = 0.3 + col * 3.9, 3.4 - row * 3.2
        ax.add_patch(FancyBboxPatch((x0, y0), 3.5, 2.8, boxstyle="round,pad=0.02,rounding_size=0.15",
                                    facecolor="white", edgecolor=color, lw=2.2))
        ax.add_patch(Rectangle((x0, y0 + 2.0), 3.5, 0.8, facecolor=color, edgecolor=color))
        ax.text(x0 + 1.75, y0 + 2.4, name, ha="center", va="center", fontsize=12, color="white",
                fontweight="bold")
        ax.text(x0 + 1.75, y0 + 1.45, question, ha="center", va="center", fontsize=9.5, style="italic")
        ax.text(x0 + 1.75, y0 + 0.6, funcs, ha="center", va="center", fontsize=8.8, family=MONO)
    save(fig, "seaborn_plot_families.png")
def plotly_figure_structure():
    """A Plotly figure is a list of traces (data) plus one layout, drawn together."""
    fig, ax = plt.subplots(figsize=(10.5, 5.2))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 6)
    ax.axis("off")
    ax.grid(False)
    ax.add_patch(FancyBboxPatch((0.3, 0.4), 6.6, 5.2, boxstyle="round,pad=0.02,rounding_size=0.15",
                                facecolor="#F4F4F4", edgecolor="black", lw=1.4))
    ax.text(3.6, 5.25, "go.Figure", ha="center", va="center", fontsize=12, fontweight="bold")
    ax.add_patch(FancyBboxPatch((0.6, 2.55), 6.0, 2.35, boxstyle="round,pad=0.02,rounding_size=0.12",
                                facecolor="white", edgecolor=BLUE, lw=2.2))
    ax.text(0.85, 4.55, "data: a list of traces", ha="left", va="center", fontsize=10.5,
            color=BLUE, fontweight="bold")
    for k, (name, color) in enumerate([("go.Scatter", BLUE), ("go.Bar", ORANGE), ("go.Box", GREEN)]):
        _mlbox(ax, 1.75 + k * 1.95, 3.65, 1.7, 0.8, name, color, fs=9.5)
    ax.text(3.6, 2.9, "each trace holds its own x, y, name, and marker", ha="center",
            va="center", fontsize=8.8, style="italic")
    ax.add_patch(FancyBboxPatch((0.6, 0.65), 6.0, 1.6, boxstyle="round,pad=0.02,rounding_size=0.12",
                                facecolor="white", edgecolor=RED, lw=2.2))
    ax.text(0.85, 1.95, "layout: everything that is not data", ha="left", va="center",
            fontsize=10.5, color=RED, fontweight="bold")
    ax.text(3.6, 1.2, "title, axis titles and ranges, legend,\nbarmode, template, size", ha="center",
            va="center", fontsize=9.5)
    _mlarrow(ax, 7.0, 3.0, 8.3, 3.0)
    ax.text(7.65, 3.35, "renders", ha="center", va="center", fontsize=9)
    ax.add_patch(FancyBboxPatch((8.4, 1.0), 3.3, 4.0, boxstyle="round,pad=0.02,rounding_size=0.15",
                                facecolor="white", edgecolor=GREEN, lw=2.2))
    ax.text(10.05, 4.55, "Interactive chart", ha="center", va="center", fontsize=11,
            color=GREEN, fontweight="bold")
    for k, h in enumerate([1.0, 1.7, 1.3, 2.1]):
        ax.add_patch(Rectangle((8.85 + k * 0.7, 1.45), 0.45, h, facecolor=ORANGE, edgecolor="black", lw=0.8))
    ax.plot([8.85, 9.55, 10.25, 11.0], [2.4, 3.3, 2.9, 3.7], "-o", color=BLUE, lw=2, ms=4)
    ax.text(10.05, 1.2, "hover, zoom, pan, save", ha="center", va="center", fontsize=8.8)
    save(fig, "plotly_figure_structure.png")
def dash_callback_flow():
    """A Dash callback listens to component properties and writes another component's property."""
    fig, ax = plt.subplots(figsize=(10.5, 5.0))
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 6)
    ax.axis("off")
    ax.grid(False)
    ax.text(1.9, 5.5, "Browser: Input", ha="center", va="center", fontsize=11, color=BLUE, fontweight="bold")
    _mlbox(ax, 1.9, 4.3, 3.1, 1.3, "dcc.Dropdown\nid=\"country\"\nproperty: value", BLUE, fs=9.5)
    _mlbox(ax, 1.9, 2.4, 3.1, 1.3, "dcc.Slider\nid=\"year\"\nproperty: value", BLUE, fs=9.5)
    ax.add_patch(FancyBboxPatch((4.55, 1.2), 2.9, 3.6, boxstyle="round,pad=0.02,rounding_size=0.15",
                                facecolor="#F4F4F4", edgecolor=ORANGE, lw=2.4))
    ax.text(6.0, 5.5, "Server: callback", ha="center", va="center", fontsize=11, color=ORANGE, fontweight="bold")
    ax.text(6.0, 4.15, "@app.callback", ha="center", va="center", fontsize=9.5, family=MONO)
    ax.text(6.0, 3.0, "def update(country, year):\n    filter the data\n    build a figure\n    return fig", ha="center",
            va="center", fontsize=8, family=MONO)
    ax.text(10.1, 5.5, "Browser: Output", ha="center", va="center", fontsize=11, color=GREEN, fontweight="bold")
    _mlbox(ax, 10.1, 3.0, 3.2, 1.5, "dcc.Graph\nid=\"chart\"\nproperty: figure", GREEN, fs=9.5)
    _mlarrow(ax, 3.5, 4.1, 4.5, 3.6, BLUE)
    _mlarrow(ax, 3.5, 2.6, 4.5, 2.7, BLUE)
    _mlarrow(ax, 7.5, 3.0, 8.45, 3.0, ORANGE)
    ax.text(4.0, 4.1, "value", ha="center", fontsize=8.5, color=BLUE)
    ax.text(8.0, 3.3, "returned\nfigure", ha="center", fontsize=8.5, color=ORANGE)
    ax.text(6.0, 0.45, "Changing an Input property in the page runs the function again and replaces the Output property",
            ha="center", va="center", fontsize=9.5, style="italic")
    save(fig, "dash_callback_flow.png")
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
    tensor_dimensions()
    vector_components()
    dot_product_geometry()
    mean_centering()
    hyperplane()
    linear_transformation()
    matrix_composition()
    determinant_area()
    # machine learning fundamentals
    traditional_vs_ml()
    ai_ml_dl_hierarchy()
    ml_vs_dl_data()
    ml_types_supervision()
    regression_vs_classification()
    clustering_example()
    batch_vs_online()
    instance_vs_model()
    overfitting_underfitting()
    mldlc_cycle()
    # python basics
    compiler_vs_interpreter()
    variable_reference_model()
    type_conversion_new_object()
    print_sep_end()
    python_type_map()
    # python operators & control flow
    control_flow_branching()
    loop_execution()
    break_vs_continue()
    # python strings
    string_indexing()
    string_slicing()
    # python time complexity
    complexity_classes()
    # python lists
    list_vs_array_memory()
    # python tuples, sets & dicts
    set_operations()
    # python functions
    function_anatomy()
    function_scope()
    map_filter_reduce()
    # OOP & advanced python
    class_diagram()
    class_blueprint_objects()
    self_current_object()
    reference_variables()
    encapsulation_capsule()
    inheritance_types()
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
    array_axes()
    ndarray_dimensions()
    reshape_1d_to_2d()
    fancy_indexing()
    boolean_mask()
    broadcasting_stretch()
    series_anatomy()
    dataframe_anatomy()
    split_apply_combine()
    join_types()
    concat_axes()
    multiindex_stack_unstack()
    long_vs_wide_melt()
    pivot_table_fold()
    resample_up_down()
    rolling_window()
    # eda & visualization
    chart_choice_guide()
    matplotlib_figure_anatomy()
    matplotlib_two_interfaces()
    seaborn_figure_vs_axes_level()
    seaborn_plot_families()
    plotly_figure_structure()
    dash_callback_flow()
    print("\nAll diagrams generated.")
