---
tags:
  - eda-visualization
  - seaborn
  - statistical-plots
  - data-visualization
aliases:
  - Seaborn
  - Seaborn statistical plots
  - sns plots
difficulty: beginner
runnable: true
prerequisites:
  - Advanced Matplotlib
created: 2026-10-13
---
> [!info] Where this fits
> This builds on [[Advanced Matplotlib]], where you met the Figure and Axes objects, subplots, and the pandas `plot()` method. Seaborn draws on those same objects, so everything you learned there still applies. From here you continue to [[Plotly & Dash]].

Matplotlib gives full control, and that control costs code: a grouped, colored, labeled chart can take a dozen lines. **Seaborn** is a statistical plotting library built on top of Matplotlib. You hand it a DataFrame and the names of columns, and it handles grouping, color, aggregation, and legends. This note covers the six plot families, the difference between figure-level and axes-level functions, and the plots in each family.

> [!info] Dataset
> - **Fictional restaurant visits** (`cortex_data("restaurant_visits")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional monthly transit riders** (`cortex_data("monthly_riders")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional country indicators** (`cortex_data("country_panel")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional exam scores** (`cortex_data("exam_scores")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional flower measurements** (`cortex_data("flower_measurements")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional patient vitals** (`cortex_data("patient_vitals")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
>
> Full credits and license terms: [dataset licenses (Markdown file)](/datasets/LICENSES.md).

Every dataset here is generated and fictional, so the patterns are for practice and are not real findings.

> [!warning] Seaborn cells are copy-only on this page
> The Python runtime in the browser ships Matplotlib, NumPy, pandas, and SciPy, but not Seaborn. Every cell that imports `seaborn` therefore has no Run button, and the image below it is a static snapshot produced by running that exact code on a computer with Seaborn 0.13.2, Matplotlib 3.8.4, and pandas 2.3.3. Copy the cell into a local Python environment with `pip install seaborn` to run and edit it. The pandas helper cells that prepare matrices and quartiles run on the page.

---

## Why Seaborn? & Seaborn roadmap

Seaborn exists because three things are tedious in plain Matplotlib: loops over groups, consistent styling, and statistical summaries such as confidence intervals.

| Reason | What it means in practice |
| :--- | :--- |
| **Abstraction** | One call such as `sns.boxplot(data=df, x="school", y="math")` replaces a loop over groups plus manual placement |
| **Aesthetics** | Clean default styles, color palettes, and legends without extra calls |
| **More plot types** | Violin plots, pair plots, clustered heatmaps, and regression plots have no one-line Matplotlib equivalent |
| **Statistics built in** | Plots estimate means, confidence intervals, density curves, and regression lines for you |
| **Popularity** | It is the usual first choice for exploratory analysis, so most examples and tutorials use it |

Seaborn sits on Matplotlib. Its functions return Matplotlib objects, so `plt.title`, `plt.xlabel`, and `plt.savefig` still work on a Seaborn chart. The reverse is also true: Seaborn cannot draw what Matplotlib cannot, and it has no pie chart and no 3D plot. For those, return to Matplotlib.

The roadmap for this note follows the six families below. Each section covers one family, from relational plots to grids that combine several plots.

### Figure-level versus axes-level functions

Every Seaborn plotting function is one of two kinds, and the kind decides how you place, size, and combine the chart.

![Axes-level functions such as scatterplot draw onto one Axes you provide, while figure-level functions such as relplot create a FacetGrid that owns the Figure and holds several Axes](./ASSETS/seaborn_figure_vs_axes_level.png)

| | Axes-level | Figure-level |
| :--- | :--- | :--- |
| **Examples** | `scatterplot`, `lineplot`, `histplot`, `boxplot`, `heatmap` | `relplot`, `displot`, `catplot`, `lmplot`, `pairplot` |
| **Draws onto** | One Axes, current or passed with `ax=` | A new Figure that Seaborn creates |
| **Returns** | A Matplotlib `Axes` | A grid object such as `FacetGrid` |
| **Size set with** | `plt.figure(figsize=...)` or the Axes you passed | `height` and `aspect` per panel |
| **Facets with `col` and `row`** | No | Yes |
| **Legend** | Inside the plot area | Outside, to the right |

Use an axes-level function when you want to place a chart inside your own subplot layout. Use a figure-level function when you want Seaborn to split the data into panels for you.

### The six plot families

![Six boxes naming the Seaborn plot families (relational, distribution, categorical, regression, matrix, and multi-plot grids) with the question each answers and its main functions](./ASSETS/seaborn_plot_families.png)

Choosing a family starts with the question, not the function name:

- **Relational:** how do two numbers move together, such as bill and tip?
- **Distribution:** how are the values of one column, or one pair of columns, spread?
- **Categorical:** how does a number differ across groups?
- **Regression:** what straight line fits the points, and how uncertain is it?
- **Matrix:** which cells of a grid are large or small?
- **Multi-plot grids:** how do I see many relationships at once?

Each family can use **hue**, which colors the marks by a third column. Hue is an extra layer of information on top of the x and y positions, so reach for it before adding a second chart.

### Data used in these notes

Seaborn ships small example datasets that `sns.load_dataset` downloads from a GitHub repository at call time. These notes never use that function: it needs the network, it depends on a third-party file that can change, and it cannot run in the page. Every cell loads a bundled dataset with `cortex_data("name")` instead, which returns an ordinary pandas DataFrame, so every Seaborn function works the same way.

Seaborn prefers **long-form** data, where each row is one observation and each column is one variable. The restaurant data is already in that shape.

```python
visits = cortex_data("restaurant_visits")
print(visits.shape)
print(visits.head(3))
print(visits["day"].unique())
```
```text
(500, 8)
   visit_id  day    meal  party_size smoking_section seating  total_bill    tip
0         1  Sun  Dinner           2              No   Patio       28.57   4.33
1         2  Sun  Dinner           2             Yes  Indoor       27.49   4.48
2         3  Sat  Dinner           5              No  Indoor       67.01  11.06
['Sun' 'Sat' 'Thu' 'Fri']
```

Each row is one table's visit, with the day, meal, party size, bill, and tip as separate columns. **Wide-form** data, such as a grid with one column per year, suits matrix plots and is covered in the heatmap section.

---

## Relational plots

A **relational plot** shows how one number changes with another. Two functions cover it: `scatterplot` for points and `lineplot` for an ordered trend. Both are axes-level, and `relplot` wraps both in a figure-level interface.

### Scatter plot with hue, style, and size

A scatter plot places one point per row. Three more columns can change how the points look:

- **`hue`:** color of the point, best for a category such as the meal.
- **`style`:** marker shape, best for a second category with few values.
- **`size`:** marker area, best for a number such as party size.

```python
# cortex:norun
import matplotlib.pyplot as plt
import seaborn as sns

visits = cortex_data("restaurant_visits")
plt.figure(figsize=(7, 4.5))
sns.scatterplot(
    data=visits,
    x="total_bill",
    y="tip",
    hue="meal",
    style="smoking_section",
    size="party_size",
    sizes=(20, 140),
    alpha=0.7,
)
plt.legend(bbox_to_anchor=(1.02, 1), loc="upper left")
plt.show()
```

![Scatter plot of tip against total bill with color for meal, marker shape for smoking section, and marker size for party size](./ASSETS/sb_scatter_hue_style.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

Tips rise with the bill in a roughly straight band, and the dinner and lunch colors overlap along it. Larger parties sit toward the right because bigger groups run bigger bills. Encoding four extra variables on one chart is possible, but each added encoding makes the legend harder to read.

### Line plot

A **line plot** connects points in order, so the x column should be ordered, such as a year. When several rows share one x value, `lineplot` draws the mean and shades a band for its 95% confidence interval. `hue`, `style`, and `size` work as before; with `size`, the line thickness changes by group.

```python
# cortex:norun
import matplotlib.pyplot as plt
import seaborn as sns
from matplotlib.ticker import MaxNLocator

riders = cortex_data("monthly_riders")
summer_winter = riders[riders["month"].isin(["Jan", "Jul"])]
fig, axes = plt.subplots(1, 2, figsize=(9, 3.6), sharey=True)
sns.lineplot(data=riders, x="year", y="riders_thousands", ax=axes[0])
sns.lineplot(
    data=summer_winter,
    x="year",
    y="riders_thousands",
    hue="month",
    style="month",
    markers=True,
    ax=axes[1],
)
axes[0].set_title("All months, mean with band")
axes[1].set_title("January and July")
for ax in axes:
    ax.xaxis.set_major_locator(MaxNLocator(integer=True))
plt.show()
```

![Two line charts of monthly riders by year: the left shows the yearly mean with a shaded confidence band, the right shows January and July as separate lines with different markers](./ASSETS/sb_line_riders.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

The left chart collapses twelve months into one mean per year, and the band shows how much the months disagree. The right chart splits two months into their own lines, so the seasonal gap is visible: July sits above January in every year. The mean dips in 2020, and the July line shows that dip most clearly.

### relplot

**`relplot`** is the figure-level version of both functions. Choose the plot with `kind="scatter"` (the default) or `kind="line"`. It returns a `FacetGrid`, creates its own Figure, and places the legend outside the plot area. The axes-level functions keep the legend inside the axes.

```python
# cortex:norun
import seaborn as sns
import matplotlib.pyplot as plt

panel = cortex_data("country_panel")
latest = panel[panel["year"] == 2022]
sns.relplot(
    data=latest,
    x="gdp_per_capita",
    y="life_expectancy",
    hue="continent",
    size="population",
    sizes=(30, 400),
    height=4.5,
    aspect=1.4,
)
plt.show()
```

![Scatter plot of life expectancy against income per person for countries in 2022, colored by continent with marker area for population, and the legend outside on the right](./ASSETS/sb_relplot_scatter.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

Countries with higher income per person tend to have higher life expectancy, though countries at similar income still differ widely. The legend sits to the right of the plot, which is the figure-level default.

The cell below draws a similar chart with plain Matplotlib, so it runs on this page. Marker area comes from `s`, and each continent is one `scatter` call.

```python
import matplotlib.pyplot as plt

panel = cortex_data("country_panel")
latest = panel[panel["year"] == 2022]

fig, ax = plt.subplots(figsize=(6, 4))
for continent, group in latest.groupby("continent"):
    ax.scatter(
        group["gdp_per_capita"],
        group["life_expectancy"],
        s=group["population"] / group["population"].max() * 300 + 20,
        alpha=0.7,
        label=continent,
    )
ax.set_xlabel("GDP per capita")
ax.set_ylabel("Life expectancy (years)")
ax.legend(title="Continent", fontsize=8)
plt.show()
```

### Facets with col and row

A **facet** is one panel of a grid that repeats the same chart for each value of a category. Only figure-level functions support it: pass `col` for one panel per value across the page, `row` for one per value down the page, or both for a grid. `col_wrap` breaks a long row of panels into several rows.

```python
# cortex:norun
import seaborn as sns
import matplotlib.pyplot as plt

panel = cortex_data("country_panel")
sns.relplot(
    data=panel,
    x="year",
    y="life_expectancy",
    kind="line",
    col="continent",
    col_wrap=3,
    units="country",
    estimator=None,
    height=2.2,
    aspect=1.3,
    color="#4C72B0",
    linewidth=1,
)
plt.show()
```

![Six small line charts, one per continent, each showing life expectancy over the years with one thin line per country](./ASSETS/sb_relplot_facets.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

Setting `units="country"` with `estimator=None` draws one line per country instead of a mean. Every panel shares the same axes, so continents compare directly.

A facet differs from a subplot in who does the work. With subplots you create each Axes, filter the data, and call a plot function in a loop. With facets, Seaborn splits the data by the category and keeps the axes, scales, and legend consistent.

### Height and aspect

A figure-level function sizes each panel, not the whole Figure.

| Parameter | Meaning | Example |
| :--- | :--- | :--- |
| **`height`** | Height of each panel in inches | `height=2.2` |
| **`aspect`** | Panel width divided by height | `aspect=1.3` gives a width of 2.86 inches |

Total width is therefore `height * aspect * panels per row`. Use these two parameters instead of `figsize`, which a figure-level function ignores.

---

## Distribution plots & KDE plot

A **distribution plot** shows how the values of a column spread: the range, the center, the number of peaks, and any outliers. The examples use exam scores, a column of whole numbers from 0 to 100.

### histplot

**`histplot`** counts how many rows fall in each bin. The two controls for the bins are `bins` (how many) and `binwidth` (how wide). Too few bins hides structure, and too many shows noise.

### Bins and categorical histograms

Give `histplot` a categorical column and it counts each category, a count-like bar chart. Add `hue` to compare groups, and `element="step"` to draw outlines so overlapping groups stay readable.

```python
# cortex:norun
import matplotlib.pyplot as plt
import seaborn as sns

exams = cortex_data("exam_scores")
visits = cortex_data("restaurant_visits")
fig, axes = plt.subplots(1, 3, figsize=(11, 3.4))
sns.histplot(data=exams, x="math", bins=15, ax=axes[0])
sns.histplot(data=exams, x="math", hue="prep_course", element="step", binwidth=5, ax=axes[1])
sns.histplot(data=visits, x="day", ax=axes[2])
axes[0].set_title("bins=15")
axes[1].set_title("hue and step")
axes[2].set_title("categorical column")
plt.tight_layout()
plt.show()
```

![Three histograms: math scores in 15 bins, math scores split by test prep as outlined steps, and the number of restaurant visits per day](./ASSETS/sb_hist_hue.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

### displot

**`displot`** is the figure-level distribution function. Choose `kind="hist"` (the default), `"kde"`, or `"ecdf"`, and facet with `col` or `row`.

```python
# cortex:norun
import seaborn as sns
import matplotlib.pyplot as plt

exams = cortex_data("exam_scores")
sns.displot(
    data=exams,
    x="math",
    hue="prep_course",
    kind="kde",
    fill=True,
    col="school",
    col_wrap=2,
    height=2.6,
    aspect=1.3,
)
plt.show()
```

![Four density charts of math scores, one per school, each with two shaded curves for students with and without test prep](./ASSETS/sb_displot_kde.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

### kdeplot

A **kernel density estimate (KDE)** replaces the bars of a histogram with a smooth curve. Each value contributes a small bump, and the curve is the sum of all bumps. The height of the curve is a **density**, not a count: the area under the whole curve is 1, and the area over a range is the share of rows in it. Peaks mark common values, and the smoothness is set by `bw_adjust`.

### rugplot

A **rug plot** draws one tick on the axis per row. It shows the raw values that a curve smooths away, so it pairs well with a KDE.

```python
# cortex:norun
import matplotlib.pyplot as plt
import seaborn as sns

flowers = cortex_data("flower_measurements")
fig, ax = plt.subplots(figsize=(6.5, 3.8))
sns.kdeplot(data=flowers, x="petal_length", hue="species", fill=True, ax=ax)
sns.rugplot(data=flowers, x="petal_length", hue="species", height=0.05, ax=ax)
plt.show()
```

![Density curves of petal length for three flower species with small tick marks along the bottom for every flower](./ASSETS/sb_kde_rug.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

One species (dune) forms a tall, narrow peak at small petal lengths by itself, while ridge and marsh overlap into a shared stretch. The rug ticks confirm that the overlap is real: the two groups interleave along the axis.

### Bivariate histogram and KDE

Giving both `x` and `y` turns a histogram into a grid of rectangles shaded by count, and a KDE into contour lines of equal density. Both reveal where points crowd together, which a scatter plot of many points hides.

```python
# cortex:norun
import matplotlib.pyplot as plt
import seaborn as sns

flowers = cortex_data("flower_measurements")
fig, axes = plt.subplots(1, 2, figsize=(9, 3.8))
sns.histplot(data=flowers, x="petal_length", y="petal_width", ax=axes[0])
sns.kdeplot(data=flowers, x="petal_length", y="petal_width", hue="species", ax=axes[1])
plt.tight_layout()
plt.show()
```

![Left: a two-dimensional histogram of petal length and width. Right: contour lines of density for each of three species](./ASSETS/sb_bivariate.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

### Uses of distribution plots

Read a distribution plot for four things:

- **Range:** the lowest and highest values.
- **Center:** where most of the values sit.
- **Modes:** the number of peaks; two peaks often mean two mixed groups.
- **Outliers:** isolated values far from the rest.

---

## Matrix plot

A **matrix plot** draws a grid of numbers as colored cells. It needs **wide-form** data: one row label, one column label, and a number in each cell.

### heatmap

**`heatmap`** colors each cell by its value. A **pivot table** turns long-form rows into that grid: it picks which column becomes the row labels, which becomes the column labels, and how to combine the values in each cell. The pandas cell below runs on the page.

```python
import pandas as pd

riders = cortex_data("monthly_riders")
recent = riders[riders["year"] >= 2018]
order = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
grid = recent.pivot_table(index="month", columns="year", values="riders_thousands").reindex(order)
print(grid.round(0).astype(int))
```
```text
year   2018  2019  2020  2021  2022
month
Jan     585   602   629   695   687
Feb     624   624   649   679   717
Mar     673   692   442   748   788
Apr     703   754   473   794   811
May     723   746   483   831   853
Jun     779   844   505   854   877
Jul     805   812   673   881   936
Aug     802   822   668   887   924
Sep     760   752   636   838   839
Oct     696   729   617   784   833
Nov     650   665   587   764   771
Dec     623   664   524   696   722
```

Each row is a month and each column is a year, which is the shape `heatmap` expects.

### Annotation and color map

Three parameters shape the result:

- **`annot=True`** prints the value in each cell; `fmt` sets the number format.
- **`linewidths`** draws a gap between cells.
- **`cmap`** chooses the color map; use a sequential map for values that run from low to high, and a diverging map centered at zero for correlations.

```python
# cortex:norun
import matplotlib.pyplot as plt
import seaborn as sns
from matplotlib.ticker import MaxNLocator

riders = cortex_data("monthly_riders")
recent = riders[riders["year"] >= 2018]
order = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
grid = recent.pivot_table(index="month", columns="year", values="riders_thousands").reindex(order)
plt.figure(figsize=(7, 5))
sns.heatmap(grid, annot=True, fmt=".0f", linewidths=0.5, cmap="YlGnBu")
plt.show()
```

![Heatmap of monthly riders in thousands with months down the side and years from 2018 across the top, each cell annotated with its value and shaded from light to dark blue](./ASSETS/sb_heatmap.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

Darker cells mark busier months. The 2020 column is lighter than its neighbors, which matches the dip in the line plot earlier.

### clustermap

**`clustermap`** is a heatmap whose rows and columns are reordered so that similar ones sit together. It uses **hierarchical clustering**: it repeatedly merges the two closest rows or columns, and the merge history is drawn as a **dendrogram**, a tree on the margin. The input is often a correlation matrix, which pandas builds with `corr()`.

```python
import pandas as pd

patients = cortex_data("patient_vitals")
numbers = patients[["age", "bmi", "blood_pressure", "cholesterol", "annual_cost"]]
print(numbers.corr().round(2))
```
```text
                 age   bmi  blood_pressure  cholesterol  annual_cost
age             1.00  0.21            0.72         0.42         0.27
bmi             0.21  1.00            0.47         0.33         0.16
blood_pressure  0.72  0.47            1.00         0.40         0.26
cholesterol     0.42  0.33            0.40         1.00         0.15
annual_cost     0.27  0.16            0.26         0.15         1.00
```

Every diagonal value is 1 because a column correlates perfectly with itself. Now cluster that matrix.

```python
# cortex:norun
import seaborn as sns
import matplotlib.pyplot as plt

patients = cortex_data("patient_vitals")
numbers = patients[["age", "bmi", "blood_pressure", "cholesterol", "annual_cost"]]
sns.clustermap(numbers.corr(), annot=True, fmt=".2f", cmap="coolwarm", vmin=-1, vmax=1, figsize=(6, 6))
plt.show()
```

![Clustered heatmap of correlations among age, body mass index, blood pressure, cholesterol, and annual cost, with dendrograms above and to the left](./ASSETS/sb_clustermap.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

Variables that move together end up next to each other, and the dendrogram shows how tightly. `clustermap` is figure-level, so it makes its own Figure.

---

## Categorical plots: strip, swarm

A **categorical plot** compares a number across groups. The simplest kind draws every row, so the reader sees each value and the count.

- **`stripplot`** puts one dot per row along a category. Dots at the same value land on top of each other, so `jitter` shifts them sideways by a random amount to separate them.
- **`swarmplot`** moves the dots sideways by the minimum needed to avoid overlap, so the shape of the distribution shows and no dot hides another.

Strip plots scale to thousands of rows because jitter is cheap. Swarm plots compute positions and get slow and crowded as the row count grows, so use them for a few hundred points or fewer.

```python
# cortex:norun
import matplotlib.pyplot as plt
import seaborn as sns

visits = cortex_data("restaurant_visits")
days = ["Thu", "Fri", "Sat", "Sun"]
fig, axes = plt.subplots(1, 2, figsize=(9, 3.8), sharey=True)
sns.stripplot(data=visits, x="day", y="total_bill", order=days, jitter=0.25, alpha=0.5, ax=axes[0])
sns.swarmplot(data=visits.sample(150, random_state=3), x="day", y="total_bill", order=days, size=3, ax=axes[1])
axes[0].set_title("stripplot, 500 rows")
axes[1].set_title("swarmplot, 150 rows")
plt.tight_layout()
plt.show()
```

![Two dot charts of restaurant bill by day: a strip plot with jittered dots on the left and a swarm plot with non-overlapping dots on the right](./ASSETS/sb_strip_swarm.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

---

## Boxplot & violinplot

Both plots summarize a distribution per group, so many groups fit side by side.

### Boxplot

A **box plot** draws the **five-number summary**: the minimum, first quartile ($Q_1$), median, third quartile ($Q_3$), and maximum. The box spans $Q_1$ to $Q_3$, and its length is the **interquartile range (IQR)**. The line inside is the median. The **whiskers** extend to the most extreme values within 1.5 IQR of the box, and points beyond them are drawn individually as **outliers**.

$$
\text{IQR} = Q_3 - Q_1, \qquad \text{upper fence} = Q_3 + 1.5 \times \text{IQR}
$$

Here $Q_1$ and $Q_3$ are the 25th and 75th percentiles. A value above the upper fence, or below the lower fence $Q_1 - 1.5 \times \text{IQR}$, counts as an outlier. The pandas cell below computes the numbers behind the box.

```python
import pandas as pd

exams = cortex_data("exam_scores")
stats = exams.groupby("school")["math"].quantile([0.25, 0.5, 0.75]).unstack()
stats.columns = ["q1", "median", "q3"]
stats["iqr"] = stats["q3"] - stats["q1"]
stats["upper_fence"] = stats["q3"] + 1.5 * stats["iqr"]
print(stats)
```
```text
          q1  median    q3   iqr  upper_fence
school
A       51.0    58.0  68.0  17.0         93.5
B       47.0    55.0  62.0  15.0         84.5
C       45.0    53.0  60.0  15.0         82.5
D       41.0    49.0  57.0  16.0         81.0
```

Add `hue` to split each school by another column, or use `catplot(kind="box")` to facet.

### Violinplot

A **violin plot** is a box plot plus a KDE: the width of the shape at each height shows how dense the data is there. It reveals two humps that a box would hide. With a `hue` that has two values, `split=True` draws one half per value, and `inner="quart"` draws the quartiles inside.

```python
# cortex:norun
import matplotlib.pyplot as plt
import seaborn as sns

exams = cortex_data("exam_scores")
order = ["A", "B", "C", "D"]
fig, axes = plt.subplots(1, 2, figsize=(9.5, 3.8), sharey=True)
sns.boxplot(data=exams, x="school", y="math", hue="prep_course", order=order, ax=axes[0], legend=False)
sns.violinplot(
    data=exams, x="school", y="math", hue="prep_course", order=order,
    split=True, inner="quart", ax=axes[1],
)
sns.move_legend(axes[1], "upper left", bbox_to_anchor=(1, 1))
axes[0].set_title("boxplot")
axes[1].set_title("violinplot, split by hue")
plt.tight_layout()
plt.show()
```

![Left: box plots of math score for four schools, with two boxes per school for students with and without test prep. Right: violin plots of the same data with the two groups as left and right halves](./ASSETS/sb_box_violin.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

Both panels use the same colors, so one legend is enough: `legend=False` drops the box plot's copy, and `sns.move_legend` moves the other outside the axes, where it hides no whisker or violin tail.

| | Box plot | Violin plot |
| :--- | :--- | :--- |
| **Shows** | Quartiles, whiskers, outliers | Full density shape, optionally quartiles |
| **Best for** | Many groups, quick comparison | Spotting multiple peaks |
| **Risk** | Hides two humps | Smoothing can invent shape for small groups |

---

## Barplot, pointplot, countplot

These three summarize a number per group with one mark, instead of showing the raw rows.

- **`barplot`** draws the **mean** of a column per group as a bar, with an error bar for the 95% confidence interval estimated by bootstrapping. The `estimator` argument swaps the mean for another summary, such as `"median"` or `"sum"`.
- **`pointplot`** draws the same estimate as a dot joined by lines, which makes it easy to compare how a trend differs across a `hue`.
- **`countplot`** counts rows per category, so it needs no `y`.

To remove the error bars, pass `errorbar=None`. Older Seaborn versions used `ci=None` for this; that argument was deprecated and replaced by `errorbar` in version 0.12, so use `errorbar` in new code. The regression functions later still use `ci`.

A `countplot` shows the same numbers as `value_counts()`. The pandas cell below prints both the counts and the mean and median tip that the bar charts draw.

```python
import pandas as pd

visits = cortex_data("restaurant_visits")
print(visits["day"].value_counts())
print(visits.groupby("day")["tip"].agg(["mean", "median"]).round(2))
```
```text
day
Sat    158
Sun    151
Thu    106
Fri     85
Name: count, dtype: int64
     mean  median
day
Fri  4.58    3.79
Sat  5.62    4.67
Sun  5.68    4.96
Thu  4.71    3.96
```

```python
# cortex:norun
import matplotlib.pyplot as plt
import seaborn as sns

visits = cortex_data("restaurant_visits")
days = ["Thu", "Fri", "Sat", "Sun"]
fig, axes = plt.subplots(2, 2, figsize=(9, 6.2))
sns.barplot(data=visits, x="day", y="tip", order=days, ax=axes[0][0])
sns.barplot(data=visits, x="day", y="tip", order=days, estimator="median", errorbar=None, ax=axes[0][1])
sns.pointplot(data=visits, x="day", y="tip", hue="meal", order=days, ax=axes[1][0])
sns.countplot(data=visits, x="day", order=days, ax=axes[1][1])
axes[0][0].set_title("barplot, mean with 95% interval")
axes[0][1].set_title("median, errorbar=None")
axes[1][0].set_title("pointplot by meal")
axes[1][1].set_title("countplot")
plt.tight_layout()
plt.show()
```

![Four charts of restaurant data by day: bars of mean tip with error bars, bars of median tip without error bars, lines of mean tip for lunch and dinner, and bars counting visits](./ASSETS/sb_bar_point_count.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

| | `barplot` | `pointplot` |
| :--- | :--- | :--- |
| **Mark** | Bar from zero | Dot with a line between groups |
| **Best for** | One value per group | Comparing a pattern across a hue |
| **Zero baseline** | Always, so bar length is honest | Not required, so it can zoom in |

> [!warning] A bar of means hides the data
> A bar with an error bar summarizes many rows into two numbers. Two widely different distributions can give the same bar. Check a strip plot or box plot before trusting a bar chart.

---

## Figure level function catplot

**`catplot`** is the figure-level function for every categorical plot. The `kind` argument picks the chart: `"strip"` (the default), `"swarm"`, `"box"`, `"violin"`, `"bar"`, `"point"`, or `"count"`. Because it is figure-level, it accepts `col` and `row` for facets, `height` and `aspect` for size, and puts the legend outside.

```python
# cortex:norun
import seaborn as sns
import matplotlib.pyplot as plt

visits = cortex_data("restaurant_visits")
sns.catplot(
    data=visits,
    x="day",
    y="tip",
    hue="smoking_section",
    col="meal",
    kind="box",
    order=["Thu", "Fri", "Sat", "Sun"],
    height=3.4,
    aspect=1.1,
)
plt.show()
```

![Two box plot panels, one for dinner and one for lunch, each showing tip by day with two boxes per day for the smoking section](./ASSETS/sb_catplot_facets.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

Change `kind="box"` to `"violin"` or `"strip"` and the rest of the call stays the same. That makes `catplot` a quick way to try several views of one question.

---

## Regression plots: regplot, lmplot

A **regression plot** draws a scatter plot plus a fitted straight line:

$$
y = m x + b
$$

where $m$ is the slope (how much $y$ changes per unit of $x$) and $b$ is the intercept (the value of $y$ when $x$ is 0). The line is the least-squares fit, and the shaded band around it is the 95% confidence interval for the line, drawn by bootstrapping.

- **`regplot`** is axes-level and fits one line on one Axes.
- **`lmplot`** is figure-level. It accepts `hue`, `col`, and `row`, and fits a **separate line per group**.

```python
# cortex:norun
import matplotlib.pyplot as plt
import seaborn as sns

exams = cortex_data("exam_scores")
sample = exams.sample(250, random_state=5)
plt.figure(figsize=(6, 4))
sns.regplot(data=sample, x="study_hours", y="math", scatter_kws={"alpha": 0.5})
plt.show()
```

![Scatter plot of math score against weekly study hours with a rising straight line and a narrow shaded band around it](./ASSETS/sb_regplot.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

```python
# cortex:norun
import seaborn as sns
import matplotlib.pyplot as plt

exams = cortex_data("exam_scores")
sample = exams.sample(250, random_state=5)
sns.lmplot(data=sample, x="study_hours", y="math", hue="prep_course", height=4, aspect=1.3)
plt.show()
```

![Scatter plot of math score against study hours with two fitted lines, one for students who took test prep and one for those who did not](./ASSETS/sb_lmplot.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

The first chart answers "how much does an extra hour of study add on average?" The second asks whether the answer depends on the group. Use `regplot` inside your own layout, and `lmplot` when you want one fit per group or one panel per group.

---

## Residual plot

A **residual** is the gap between an actual value and the value the fitted line predicts. **`residplot`** fits the line and plots the residuals against $x$. If a straight line is a good model, residuals scatter randomly around zero with no pattern. A curve, a funnel, or a drift means the line misses something.

```python
# cortex:norun
import matplotlib.pyplot as plt
import seaborn as sns

exams = cortex_data("exam_scores")
sample = exams.sample(250, random_state=5)
plt.figure(figsize=(6, 3.6))
sns.residplot(data=sample, x="study_hours", y="math", scatter_kws={"alpha": 0.5})
plt.axhline(0, color="black", linewidth=0.8)
plt.show()
```

![Scatter plot of residuals against study hours, scattered around a horizontal line at zero](./ASSETS/sb_residplot.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

---

## FacetGrid, pairplot, PairGrid

A **grid** object is the machinery that figure-level functions use internally. You can build one yourself when you want a layout that no ready-made function covers.

**`FacetGrid`** splits the data by `col`, `row`, or `hue` into panels. You then call `.map` with a plotting function and the column names to draw the same chart in every panel, and `.add_legend()` to add a legend.

```python
# cortex:norun
import matplotlib.pyplot as plt
import seaborn as sns

visits = cortex_data("restaurant_visits")
grid = sns.FacetGrid(visits, col="meal", hue="seating", height=3.4)
grid.map(plt.scatter, "total_bill", "tip", alpha=0.6)
grid.add_legend()
plt.show()
```

![Two scatter plot panels of tip against total bill, one for dinner and one for lunch, with points colored by seating area and a legend on the right](./ASSETS/sb_facetgrid.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

**`pairplot`** draws every numeric column against every other in a square grid, with a distribution on the diagonal. It is the fastest first look at a dataset. `hue` colors by group, and `diag_kind` picks `"hist"` or `"kde"` for the diagonal.

```python
# cortex:norun
import seaborn as sns
import matplotlib.pyplot as plt

flowers = cortex_data("flower_measurements")
sns.pairplot(
    flowers,
    vars=["calyx_length", "petal_length", "petal_width"],
    hue="species",
    diag_kind="kde",
    height=1.5,
    plot_kws={"s": 10},
)
plt.show()
```

![A three by three grid of scatter plots comparing calyx length, petal length, and petal width, colored by species, with density curves on the diagonal](./ASSETS/sb_pairplot.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

**`PairGrid`** is the same grid with control: you choose a plot for the diagonal with `map_diag`, for the cells above it with `map_upper`, and for the cells below it with `map_lower`. `pairplot` is a shortcut for the most common `PairGrid` setup.

```python
# cortex:norun
import seaborn as sns
import matplotlib.pyplot as plt

flowers = cortex_data("flower_measurements")
grid = sns.PairGrid(flowers, vars=["calyx_length", "petal_length", "petal_width"], hue="species", height=1.5)
grid.map_diag(sns.histplot)
grid.map_upper(sns.scatterplot, s=14)
grid.map_lower(sns.kdeplot, levels=4)
grid.add_legend()
plt.show()
```

![A three by three grid for calyx length, petal length, and petal width: histograms on the diagonal, scatter plots above it, and density contours below it, colored by species](./ASSETS/sb_pairgrid.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

| Function | Use when |
| :--- | :--- |
| **`pairplot`** | You want the standard grid in one line |
| **`PairGrid`** | You want different plot types on the diagonal, above, and below |
| **`FacetGrid`** | You want one chart repeated per group |

---

## JointGrid and jointplot

A **joint plot** shows a relationship between two numbers in the center and each number's own distribution on the margins. **`jointplot`** is the quick version. `kind` picks the center plot: `"scatter"` (the default), `"kde"`, `"hist"`, `"hex"`, or `"reg"`.

```python
# cortex:norun
import seaborn as sns
import matplotlib.pyplot as plt

patients = cortex_data("patient_vitals")
sns.jointplot(data=patients, x="bmi", y="annual_cost", hue="smoker", kind="scatter", height=5, alpha=0.5)
plt.show()
```

![A scatter plot of annual cost against body mass index colored by smoker status, with density curves along the top and right edges](./ASSETS/sb_jointplot.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

**`JointGrid`** is the same layout with control. `plot_joint` draws the center, and `plot_marginals` draws the two margins.

```python
# cortex:norun
import seaborn as sns
import matplotlib.pyplot as plt

patients = cortex_data("patient_vitals")
grid = sns.JointGrid(data=patients, x="age", y="annual_cost", height=5)
grid.plot_joint(sns.scatterplot, alpha=0.4)
grid.plot_marginals(sns.histplot, kde=True)
plt.show()
```

![A scatter plot of annual cost against age with a histogram and density curve along the top and right margins](./ASSETS/sb_jointgrid.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

---

## Themes and color palettes

Seaborn separates how a chart looks from what it shows. A call to `sns.set_theme()` changes every later chart.

| Control | What it changes | Examples |
| :--- | :--- | :--- |
| **`style`** | Background and grid | `"darkgrid"`, `"whitegrid"`, `"dark"`, `"white"`, `"ticks"` |
| **`context`** | Size of labels and lines | `"paper"`, `"notebook"`, `"talk"`, `"poster"` |
| **`palette`** | Colors used for `hue` | `"deep"`, `"pastel"`, `"viridis"`, `"coolwarm"` |

Three utility functions come up often. `sns.despine()` removes the top and right border lines. `sns.axes_style("name")` used in a `with` block applies a style to one chart only. `sns.color_palette("name", n)` returns a list of `n` colors.

```python
# cortex:norun
import matplotlib.pyplot as plt
import seaborn as sns

exams = cortex_data("exam_scores")
fig = plt.figure(figsize=(10, 5.6))
for i, style in enumerate(["darkgrid", "whitegrid", "ticks"]):
    with sns.axes_style(style):
        ax = fig.add_subplot(2, 3, i + 1)
    sns.boxplot(data=exams, x="school", y="math", order=["A", "B", "C", "D"], ax=ax)
    ax.set_title(style)
    if style == "ticks":
        sns.despine(ax=ax)
for i, name in enumerate(["deep", "pastel", "viridis"]):
    ax = fig.add_subplot(2, 3, i + 4)
    ax.bar(range(6), 1, color=sns.color_palette(name, 6), width=1.0)
    ax.set_title(f"palette: {name}")
    ax.set_axis_off()
plt.tight_layout()
plt.show()
```

![Top row: the same box plot in three styles named darkgrid, whitegrid, and ticks. Bottom row: swatches of six colors from the deep, pastel, and viridis palettes](./ASSETS/sb_themes_palettes.png)

*Static snapshot of the cell above, drawn locally with seaborn 0.13.2.*

Choose a palette by the kind of data: a **qualitative** palette such as `deep` for unordered groups, a **sequential** palette such as `viridis` for low-to-high values, and a **diverging** palette such as `coolwarm` for values around a midpoint.

---

## Summary

1. **Seaborn** is built on Matplotlib. It turns a DataFrame and column names into statistical charts, and it cannot draw pie or 3D charts.
2. **Axes-level** functions draw onto one Axes and return it. **Figure-level** functions make their own Figure, return a grid object, support `col` and `row`, and size panels with `height` and `aspect`.
3. The six families are relational, distribution, categorical, regression, matrix, and multi-plot grids. Choose by the question, and use `hue` as an extra information layer.
4. Notes use `cortex_data` instead of `sns.load_dataset`, and Seaborn cells are copy-only on this page, with static snapshots.
5. `scatterplot` takes `hue`, `style`, and `size`; `lineplot` summarizes repeated x values with a confidence band; `relplot` is the figure-level form of both.
6. `histplot` chooses bins with `bins` or `binwidth`, `kdeplot` draws a smooth density whose area is 1, `rugplot` shows raw values, and `displot` is the figure-level form.
7. `heatmap` needs wide-form data, which a pivot table creates; `annot`, `linewidths`, and `cmap` shape it, and `clustermap` reorders it by similarity.
8. `stripplot` keeps every row with jitter, and `swarmplot` avoids overlap but suits fewer rows.
9. A box plot shows quartiles, whiskers, and outliers; a violin plot adds the density shape.
10. `barplot` shows a mean and an error bar, `pointplot` suits comparing across a hue, `countplot` counts rows, and `errorbar=None` removes the bars (older code used `ci=None`).
11. `catplot` runs every categorical plot with facets; change `kind` to change the chart.
12. `regplot` fits a line on one Axes, `lmplot` fits a line per group, and `residplot` shows what the line misses.
13. `FacetGrid` repeats a chart per group, `pairplot` and `PairGrid` compare every pair of columns, and `jointplot` and `JointGrid` pair a relationship with its two distributions.
14. `set_theme`, `axes_style`, `despine`, and `color_palette` control styles and colors.

---

> [!info] Continues to
> Next is [[Plotly & Dash]], where charts become interactive, with hover text, zoom, and dashboards in the browser.
