---
tags:
  - eda-visualization
  - matplotlib
  - subplots
  - 3d-plots
  - heatmaps
aliases:
  - Advanced Matplotlib
  - Matplotlib subplots and 3D plots
  - Matplotlib Figure and Axes
difficulty: intermediate
runnable: true
prerequisites:
  - Matplotlib
created: 2026-10-13
---
> [!info] Where this fits
> This builds on [[Matplotlib]], where you drew line plots, scatter plots, bars, histograms, and pies with `plt` functions. Here you move to the objects behind those functions, then to subplots, 3D plots, contours, heatmaps, and the pandas `plot()` method. From here you continue to [[Seaborn]].

The functions in the previous note are enough for one quick chart. Real analysis needs several charts side by side, a third variable shown as color, a labeled point, or a surface over two inputs. This note covers the anatomy of a figure, colored scatter plots, figure size and annotations, subplots, 3D plots, contour plots, heatmaps, and the plotting shortcut built into pandas.

> [!info] Dataset
> - **Fictional flower measurements** (`cortex_data("flower_measurements")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional patient vitals** (`cortex_data("patient_vitals")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional daily stock prices (ticker CRTX)** (`cortex_data("stock_prices")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional daily retail sales** (`cortex_data("retail_daily")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional monthly transit riders** (`cortex_data("monthly_riders")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional daily new subscribers** (`cortex_data("subscribers")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
>
> Full credits and license terms: [dataset licenses (Markdown file)](/datasets/LICENSES.md).

Every dataset here is generated and fictional, so the patterns are for practice and are not real findings. The 3D and contour sections build their grids with NumPy, so they need no dataset.

---

## Anatomy of a figure

Every Matplotlib chart is a tree of named objects. Knowing the names lets you change exactly one part without redrawing everything.

![A line chart with its parts labeled: the Figure canvas, the Axes plotting area, the title, the line and markers, the legend, the tick labels, and the x and y axis labels](./ASSETS/matplotlib_figure_anatomy.png)

| Part | What it is | Typical control |
| :--- | :--- | :--- |
| **Figure** | The whole canvas that holds everything, including several charts | `figsize`, `fig.suptitle` |
| **Axes** | One chart: the plotting area with its data, title, and labels | `ax.plot`, `ax.set_title` |
| **Axis** | One of the number lines (x or y) of an Axes, with ticks and tick labels | `ax.set_xlim`, `ax.tick_params` |
| **Artist** | Anything drawn: a line, a marker, a text label, a legend | Returned by plotting calls |

A Figure holds one or more Axes, and each Axes holds two Axis objects and the artists you draw. The word "axes" here means one whole chart, which is a common source of confusion.

```python
import matplotlib.pyplot as plt
fig, ax = plt.subplots()
print(type(fig).__name__)
print(type(ax).__name__)
print(type(ax.xaxis).__name__)
low, high = ax.get_xlim()
print(low, high)
plt.show()
```
```text
Figure
Axes
XAxis
0.0 1.0
```

The cell draws an empty chart with default limits from 0 to 1 on both axes. The printed type names confirm the hierarchy: a `Figure`, an `Axes`, and an `XAxis`.

---

## Colored scatterplot

A scatter plot shows two numbers. Color adds a third piece of information: either a category (a group the point belongs to) or a number (a value on a scale).

### Encoding a category as color

The `c` argument of `plt.scatter` takes one color per point. To color by category, map each label to a color with a dictionary and pass the result.

```python
import matplotlib.pyplot as plt
flowers = cortex_data("flower_measurements")
palette = {"dune": "#4C72B0", "ridge": "#DD8452", "marsh": "#55A868"}
plt.scatter(flowers["petal_length"], flowers["petal_width"], c=flowers["species"].map(palette))
plt.xlabel("Petal length (cm)")
plt.ylabel("Petal width (cm)")
plt.show()
```

Three groups appear: one small-petal cluster by itself, and two larger groups that touch each other. There is no legend yet, because Matplotlib does not know that the colors stand for species.

To get a legend, draw each category with its own `plt.scatter` call and a `label`.

```python
import matplotlib.pyplot as plt
flowers = cortex_data("flower_measurements")
palette = {"dune": "#4C72B0", "ridge": "#DD8452", "marsh": "#55A868"}
for name, group in flowers.groupby("species"):
    plt.scatter(group["petal_length"], group["petal_width"], c=palette[name], label=name)
plt.xlabel("Petal length (cm)")
plt.ylabel("Petal width (cm)")
plt.legend(title="Species")
plt.show()
```

The same three clusters now come with a legend titled Species, listing dune, marsh, and ridge.

### Color maps and the color bar

When `c` holds numbers, Matplotlib converts them to colors through a **color map** (`cmap`). A **color bar** (`plt.colorbar`) is the key that tells the reader which color means which value.

| Kind | Examples | Use for |
| :--- | :--- | :--- |
| **Sequential** | `viridis`, `plasma`, `Blues` | Values that run from low to high |
| **Diverging** | `coolwarm`, `RdBu` | Values with a meaningful middle, such as zero |
| **Qualitative** | `tab10`, `Set2` | Categories with no order |

Add `_r` to a name, as in `viridis_r`, to reverse a color map.

```python
import matplotlib.pyplot as plt
patients = cortex_data("patient_vitals")
plt.scatter(patients["age"], patients["annual_cost"], c=patients["bmi"], cmap="plasma")
plt.colorbar(label="BMI")
plt.xlabel("Age")
plt.ylabel("Annual cost")
plt.show()
```

Costs rise with age in two separate bands, and the color bar shows body mass index (BMI) for each point, with higher BMI toward yellow.

### Transparency with alpha

The `alpha` argument sets opacity from 0 (invisible) to 1 (solid). When many points overlap, a value below 1 shows density: dense regions look darker because the translucent dots stack.

```python
import matplotlib.pyplot as plt
flowers = cortex_data("flower_measurements")
plt.figure(figsize=(5, 3.5))
plt.scatter(flowers["calyx_length"], flowers["calyx_width"], color="#4C72B0")
plt.title("alpha = 1")
plt.figure(figsize=(5, 3.5))
plt.scatter(flowers["calyx_length"], flowers["calyx_width"], color="#4C72B0", alpha=0.35)
plt.title("alpha = 0.35")
plt.show()
```

In the first figure, overlapping dots merge into solid blobs. In the second, the busiest area appears darker, so you can see where the points concentrate.

---

## Plot size & annotations

### Figure size

`plt.figure(figsize=(width, height))` sets the canvas size in inches. Wide figures suit time series, and square ones suit scatter plots with equal scales. Create the figure before the drawing calls.

```python
import pandas as pd
import matplotlib.pyplot as plt
stocks = cortex_data("stock_prices")
stocks["Date"] = pd.to_datetime(stocks["Date"])
last_year = stocks[stocks["Date"] >= "2023-01-01"]
plt.figure(figsize=(10, 3))
plt.plot(last_year["Date"], last_year["Close"])
plt.ylabel("Close price")
plt.show()
```

A wide, short figure stretches the 2023 price line across the screen, so slow trends and sudden moves stay easy to follow.

### Annotating points with text

`plt.text(x, y, string)` writes a label at a data position. Looping over the rows of a small table labels every point.

```python
import matplotlib.pyplot as plt
flowers = cortex_data("flower_measurements")
centers = flowers.groupby("species")[["petal_length", "petal_width"]].mean()
plt.scatter(centers["petal_length"], centers["petal_width"], s=120)
for name, row in centers.iterrows():
    plt.text(row["petal_length"] + 0.1, row["petal_width"], name, fontsize=11)
plt.xlabel("Mean petal length")
plt.ylabel("Mean petal width")
plt.show()
```

Three large dots mark the species averages, and each dot has its species name beside it.

### Reference lines with axhline and axvline

`plt.axhline(y)` draws a horizontal line across the chart and `plt.axvline(x)` draws a vertical one. Drawn at the averages of two variables, they split a scatter plot into four quadrants, which makes it quick to describe a point as above or below average on each variable.

```python
import matplotlib.pyplot as plt
patients = cortex_data("patient_vitals")
plt.scatter(patients["age"], patients["blood_pressure"], alpha=0.4)
plt.axvline(patients["age"].mean(), color="#C44E52", linestyle="--")
plt.axhline(patients["blood_pressure"].mean(), color="#C44E52", linestyle="--")
plt.xlabel("Age")
plt.ylabel("Blood pressure")
plt.show()
```

Two dashed red lines cross at the mean age and mean blood pressure. The upper-right quadrant holds older patients with above-average blood pressure.

---

## Subplots

A **subplot** is one Axes inside a Figure that holds several. Subplots let you compare charts that must be read together.

### Figure and Axes objects

`plt.subplots()` creates a Figure and its Axes in one call and returns both. You then draw with methods of the Axes, such as `ax.plot` and `ax.set_title`.

```python
import matplotlib.pyplot as plt
retail = cortex_data("retail_daily")
retail["date"] = retail["date"].astype("datetime64[ns]")
grocery = retail[retail["category"] == "Grocery"].set_index("date")["revenue"]
monthly = grocery.resample("ME").sum()
fig, ax = plt.subplots(figsize=(8, 3))
ax.plot(monthly.index, monthly.values)
ax.set_title("Grocery revenue per month")
ax.set_ylabel("Revenue")
plt.show()
```

The line shows monthly grocery revenue for three years, with a steady climb and a repeating yearly bump.

### The two interfaces

Matplotlib offers two ways to draw. The **pyplot interface** uses `plt` functions that act on the "current" chart, which pyplot tracks for you. The **object-oriented interface** keeps the Figure and Axes in variables and calls their methods.

![The pyplot interface on the left calls plt functions on the current axes. The object-oriented interface on the right creates fig and ax with plt.subplots and calls methods on ax](./ASSETS/matplotlib_two_interfaces.png)

| | pyplot interface | Object-oriented interface |
| :--- | :--- | :--- |
| Drawing | `plt.plot(x, y)` | `ax.plot(x, y)` |
| Title | `plt.title("...")` | `ax.set_title("...")` |
| Labels | `plt.xlabel("...")` | `ax.set_xlabel("...")` |
| Limits | `plt.xlim(0, 5)` | `ax.set_xlim(0, 5)` |
| Best for | One quick chart | Several charts, reusable functions |

Methods on an Axes use `set_` in front of the property name. Use the object-oriented form as soon as a figure has more than one chart, because `plt.title` can only reach the current one.

```python
import matplotlib.pyplot as plt
x = [1, 2, 3, 4]
y = [3, 5, 4, 8]
plt.figure(figsize=(4, 2.6))
plt.plot(x, y)
plt.title("pyplot interface")
fig, ax = plt.subplots(figsize=(4, 2.6))
ax.plot(x, y)
ax.set_title("object-oriented interface")
plt.show()
```

Two figures show the identical line. The only difference is the code that built them.

### A grid of subplots

`plt.subplots(rows, cols)` returns the Figure and a 2D array of Axes. Pick one with `axes[row][col]`, or loop over `axes.flat` to visit all of them in order.

```python
import matplotlib.pyplot as plt
flowers = cortex_data("flower_measurements")
columns = ["calyx_length", "calyx_width", "petal_length", "petal_width"]
fig, axes = plt.subplots(2, 2, figsize=(8, 5))
for ax, column in zip(axes.flat, columns):
    ax.hist(flowers[column], bins=15, color="#8172B3", edgecolor="white")
    ax.set_title(column)
plt.tight_layout()
plt.show()
```

A two-by-two grid has one histogram for each flower measurement, and the two petal histograms show two separate humps.

### Sharing axes and tight layout

`sharex=True` and `sharey=True` give the subplots a common scale, which makes them comparable. `plt.tight_layout()` adjusts the spacing so titles and labels do not collide.

```python
import matplotlib.pyplot as plt
flowers = cortex_data("flower_measurements")
fig, axes = plt.subplots(1, 3, figsize=(10, 3), sharex=True, sharey=True)
for ax, (name, group) in zip(axes, flowers.groupby("species")):
    ax.scatter(group["petal_length"], group["petal_width"], alpha=0.6)
    ax.set_title(name)
    ax.set_xlabel("Petal length")
axes[0].set_ylabel("Petal width")
plt.tight_layout()
plt.show()
```

Three side-by-side panels use identical axes, so the move from small petals in dune to large petals in marsh is visible at a glance.

> [!tip] Share axes for comparison
> Charts with different scales cannot be compared by eye, so default to shared axes when the reader's job is to compare panels.

---

## 3D plots

A 3D plot places points on three axes. Create an Axes with `projection="3d"`, and the usual methods gain a third coordinate. Use 3D when the third dimension carries information, and prefer a color or a contour when a flat view is enough, since depth can hide points.

### 3D scatter

`ax.scatter(x, y, z)` draws points in space. With flower data, three measurements place each flower in a 3D cloud.

```python
import matplotlib.pyplot as plt
flowers = cortex_data("flower_measurements")
palette = {"dune": "#4C72B0", "ridge": "#DD8452", "marsh": "#55A868"}
fig = plt.figure(figsize=(7, 5.5))
ax = fig.add_subplot(projection="3d")
ax.scatter(flowers["calyx_length"], flowers["petal_length"], flowers["petal_width"],
           c=flowers["species"].map(palette))
ax.set_xlabel("Calyx length")
ax.set_ylabel("Petal length")
ax.set_zlabel("Petal width")
ax.set_box_aspect(None, zoom=0.85)
plt.show()
```

The three species form separate clouds in space, with the dune group far from the other two.

A moving object leaves a trajectory: its position at each time. Giving the points a color that follows time shows the direction of travel.

```python
import numpy as np
import matplotlib.pyplot as plt
t = np.linspace(0, 4 * np.pi, 80)
x, y, z = np.cos(t), np.sin(t), t / 4
fig = plt.figure(figsize=(6, 5))
ax = fig.add_subplot(projection="3d")
points = ax.scatter(x, y, z, c=t, cmap="viridis")
fig.colorbar(points, label="Time")
plt.show()
```

The points spiral upward, and the color bar shows that later times sit higher.

### 3D line

`ax.plot(x, y, z)` joins the points in order, which suits paths.

```python
import numpy as np
import matplotlib.pyplot as plt
t = np.linspace(0, 4 * np.pi, 200)
fig = plt.figure(figsize=(6, 5))
ax = fig.add_subplot(projection="3d")
ax.plot(np.cos(t), np.sin(t), t / 4, color="#C44E52", linewidth=2)
plt.show()
```

A smooth red helix winds around the vertical axis twice.

### Surface plot

A **surface plot** shows a value $z$ that depends on two inputs $x$ and $y$, as in $z = f(x, y)$. To compute $z$ for every combination, build a grid with `np.meshgrid`: given a list of x values and a list of y values, it returns two matrices `X` and `Y` that hold the x and y coordinates of every grid point. Apply the formula to the matrices, then call `ax.plot_surface(X, Y, Z)`.

Two classic shapes are the bowl, built from a **parabola** in each direction:

$$
z = x^2 + y^2
$$

and an egg tray, which repeats a wave in both directions:

$$
z = \cos x + \sin y
$$

Here $x$ and $y$ are the grid coordinates and $z$ is the height of the surface above the point.

```python
import numpy as np
import matplotlib.pyplot as plt
x = np.linspace(-3, 3, 60)
y = np.linspace(-3, 3, 60)
X, Y = np.meshgrid(x, y)
Z = X ** 2 + Y ** 2
fig = plt.figure(figsize=(6, 5))
ax = fig.add_subplot(projection="3d")
ax.plot_surface(X, Y, Z, cmap="viridis")
ax.set_zlabel("z")
plt.show()
```

A smooth bowl opens upward with its lowest point at the center.

```python
import numpy as np
import matplotlib.pyplot as plt
x = np.linspace(-6, 6, 80)
y = np.linspace(-6, 6, 80)
X, Y = np.meshgrid(x, y)
Z = np.cos(X) + np.sin(Y)
fig = plt.figure(figsize=(6, 5))
ax = fig.add_subplot(projection="3d")
ax.plot_surface(X, Y, Z, cmap="coolwarm")
plt.show()
```

The surface rises and falls in a repeating grid of hills and dips, like an egg tray.

---

## Contour plots

### Contour lines

A **contour plot** is the top-down view of a surface. Each **contour line** joins the points that have the same height, like the elevation lines on a hiking map. `plt.contour(X, Y, Z)` draws them, and `plt.clabel` writes the height on each line.

```python
import numpy as np
import matplotlib.pyplot as plt
x = np.linspace(-3, 3, 100)
y = np.linspace(-3, 3, 100)
X, Y = np.meshgrid(x, y)
Z = X ** 2 + Y ** 2
lines = plt.contour(X, Y, Z, levels=8)
plt.clabel(lines)
plt.gca().set_aspect("equal")
plt.show()
```

The bowl becomes a set of concentric circles, and each circle is labeled with its height.

### Filled contours

`plt.contourf` fills the bands between the lines with color, and a color bar translates the colors back to heights. Plain contour lines give exact levels and filled contours give a quick overall impression.

```python
import numpy as np
import matplotlib.pyplot as plt
x = np.linspace(-6, 6, 120)
y = np.linspace(-6, 6, 120)
X, Y = np.meshgrid(x, y)
Z = np.cos(X) + np.sin(Y)
filled = plt.contourf(X, Y, Z, levels=12, cmap="coolwarm")
plt.colorbar(filled, label="z")
plt.show()
```

The egg-tray surface appears as a checkerboard of warm peaks and cool dips.

### Reading contours against the surface

Contours turn heights into patterns you can read:

- **Lines close together** mean a steep slope, because the height changes fast over a short distance.
- **Lines far apart** mean a gentle slope or a flat area.
- **Closed rings** surround a peak or a pit, and the labels tell you which.
- **Lines that cross in an X shape** around a middle point suggest a saddle, where the surface rises in one direction and falls in the other.

```python
import numpy as np
import matplotlib.pyplot as plt
x = np.linspace(-3, 4, 100)
y = np.linspace(-3, 4, 100)
X, Y = np.meshgrid(x, y)
Z = np.exp(-(X ** 2 + Y ** 2)) + 0.6 * np.exp(-((X - 2) ** 2 + (Y - 1.5) ** 2))
fig = plt.figure(figsize=(10, 4))
left = fig.add_subplot(1, 2, 1, projection="3d")
left.plot_surface(X, Y, Z, cmap="viridis")
right = fig.add_subplot(1, 2, 2)
shape = right.contour(X, Y, Z, levels=10, cmap="viridis")
right.clabel(shape, fontsize=8)
right.set_aspect("equal")
plt.show()
```

On the left, a tall hill sits at the origin with a smaller one at the upper right. On the right, the same shape appears as two sets of rings, tight where the hills are steep and wide at the base.

---

## Heatmaps

A **heatmap** colors each cell of a grid by its value. It is the right chart when you have a value for every combination of two categories, because the eye finds bright and dark regions faster than it reads a table of numbers.

### imshow

`plt.imshow(matrix)` draws a 2D array as a grid of colored cells. The patient data gives a natural matrix: the correlation between each pair of columns.

```python
import matplotlib.pyplot as plt
patients = cortex_data("patient_vitals")
corr = patients[["age", "bmi", "blood_pressure", "cholesterol", "annual_cost"]].corr()
plt.imshow(corr, cmap="coolwarm", vmin=-1, vmax=1)
plt.xticks(range(len(corr)), corr.columns, rotation=45, ha="right")
plt.yticks(range(len(corr)), corr.columns)
plt.show()
```

A five-by-five grid has a bright red diagonal (each column correlates perfectly with itself) and mostly pale off-diagonal cells, because most of these correlations are modest. Age and blood pressure form the one clearly stronger pair.

The `vmin` and `vmax` arguments fix the color scale to the possible range of a correlation, from -1 to 1, so a cell color means the same thing on every chart you make.

### Annotated cells and color bar

Without numbers, the reader must guess a value from its color. Write each value into its cell with a loop of `plt.text`, and add `plt.colorbar()` for the scale.

```python
import matplotlib.pyplot as plt
patients = cortex_data("patient_vitals")
corr = patients[["age", "bmi", "blood_pressure", "cholesterol", "annual_cost"]].corr().round(2)
plt.figure(figsize=(6, 5))
plt.imshow(corr, cmap="coolwarm", vmin=-1, vmax=1)
plt.colorbar(label="Correlation")
labels = list(corr.columns)
plt.xticks(range(len(labels)), labels, rotation=45, ha="right")
plt.yticks(range(len(labels)), labels)
for i in range(len(labels)):
    for j in range(len(labels)):
        plt.text(j, i, corr.iloc[i, j], ha="center", va="center", fontsize=9)
plt.show()
```

Each cell now shows its correlation, such as 0.27 between age and annual cost, so the exact values are readable beside the colors.

### Month by year grid

A pivot table turns long data into the grid a heatmap needs: one axis holds years, the other months, and each cell holds the value for that combination. Seasonal patterns appear as vertical stripes, and long-term trends appear as a left-to-right color change.

```python
import matplotlib.pyplot as plt
riders = cortex_data("monthly_riders")
months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
grid = riders.pivot_table(index="year", columns="month", values="riders_thousands")[months]
plt.figure(figsize=(8, 5))
plt.imshow(grid, cmap="YlGnBu", aspect="auto")
plt.colorbar(label="Riders (thousands)")
plt.xticks(range(12), months)
plt.yticks(range(len(grid)), grid.index)
plt.show()
```

Rows run from 2008 at the top to 2022 at the bottom. Colors darken downward as ridership grows, with a pale stretch in the spring and early summer of 2020 and a darker band in the middle months of every year.

---

## Pandas plot()

Pandas can draw straight from a Series or DataFrame, which saves the step of pulling out the columns. It is a thin layer over Matplotlib, so everything above still applies.

### The plot method and kind

`df.plot()` draws a line plot of every numeric column against the index. The `kind` argument switches the chart type: `"line"`, `"bar"`, `"barh"`, `"hist"`, `"box"`, `"pie"`, `"scatter"`, or `"area"`. The shorter forms `df.plot.bar()` and `df.plot.hist()` do the same.

```python
import pandas as pd
import matplotlib.pyplot as plt
stocks = cortex_data("stock_prices")
stocks["Date"] = pd.to_datetime(stocks["Date"])
closes = stocks.set_index("Date")["Close"]
closes.resample("QE").mean().plot(figsize=(8, 3), title="Average close per quarter")
plt.show()
```

The index (dates) becomes the x axis automatically, and the line shows the quarterly average price over ten years.

### Several kinds

The same method covers the main chart types. The `ax=` argument tells pandas which Axes to draw on, and a scatter plot needs the column names for `x` and `y`.

```python
import matplotlib.pyplot as plt
subs = cortex_data("subscribers")
patients = cortex_data("patient_vitals")
fig1, ax1 = plt.subplots(figsize=(5, 3))
subs["new_subscribers"].plot(kind="hist", bins=25, ax=ax1, title="Daily new subscribers")
fig2, ax2 = plt.subplots(figsize=(5, 3))
patients.groupby("region")["annual_cost"].mean().plot(kind="bar", ax=ax2, title="Mean cost by region")
fig3, ax3 = plt.subplots(figsize=(5, 3))
patients[["age", "bmi"]].plot(kind="box", ax=ax3, title="Age and BMI")
plt.show()
```

The first figure is a histogram with a long tail on the right, the second compares four regional averages, and the third shows a box plot for each of two columns.

```python
import matplotlib.pyplot as plt
patients = cortex_data("patient_vitals")
fig1, ax1 = plt.subplots(figsize=(5, 3.5))
patients.plot(kind="scatter", x="age", y="annual_cost", alpha=0.4, ax=ax1)
fig2, ax2 = plt.subplots(figsize=(3.5, 3.5))
patients["smoker"].value_counts().plot(kind="pie", autopct="%1.0f%%", ax=ax2)
plt.show()
```

The scatter plot rises with age and splits into two bands, and the pie chart shows the share of smokers and non-smokers.

### Subplots from a DataFrame

`subplots=True` gives each column its own chart, and `layout=(rows, cols)` arranges them. Add `sharex=True` to align the time axis.

```python
import matplotlib.pyplot as plt
retail = cortex_data("retail_daily")
retail["date"] = retail["date"].astype("datetime64[ns]")
wide = retail.pivot_table(index="date", columns="category", values="revenue")
wide.resample("ME").mean().plot(subplots=True, sharex=True, figsize=(8, 6))
plt.show()
```

Three stacked panels, one per category, share one time axis, and each panel keeps its own vertical scale.

### pandas plot versus matplotlib

`df.plot()` calls Matplotlib and returns an `Axes`, so you can pass an existing Axes with `ax=` and keep customizing with `ax.set_title` and the other methods from this note.

| | pandas `plot()` | Matplotlib directly |
| :--- | :--- | :--- |
| Input | A Series or DataFrame | Arrays or columns you pass in |
| Axis labels | Taken from the index and column names | You write them |
| Return value | An `Axes` | Lines, collections, and other artists |
| Best for | A fast first look at a table | Full control over each element |

```python
import matplotlib.pyplot as plt
retail = cortex_data("retail_daily")
retail["date"] = retail["date"].astype("datetime64[ns]")
orders = retail.pivot_table(index="date", columns="category", values="orders")
fig, ax = plt.subplots(figsize=(8, 3))
orders.resample("QE").sum().plot(ax=ax)
ax.set_title("Orders per quarter")
ax.set_ylabel("Orders")
ax.legend(title="Category", loc="center left")
plt.show()
```

Pandas draws three category lines on the Axes that you created, and the title and y label are then set with Matplotlib methods.

---

## Summary

1. A **Figure** is the canvas, an **Axes** is one chart on it, and each Axes has two **Axis** objects plus the artists you draw.
2. Color a scatter plot by category with a dictionary and `c=`, add a legend by looping over groups, and color by a number with `cmap` and `plt.colorbar`.
3. Use `alpha` to reveal density where points overlap.
4. `figsize` sets the canvas in inches, `plt.text` labels points, and `axhline` and `axvline` draw reference lines such as the mean.
5. `fig, ax = plt.subplots()` is the object-oriented way to start; it uses `ax.set_title` where pyplot uses `plt.title`.
6. A grid of subplots gives an array of Axes, to index with `axes[i][j]` or loop over with `axes.flat`; use `sharex`, `sharey`, and `tight_layout` for readable comparison.
7. A 3D Axes comes from `projection="3d"`; use `scatter`, `plot`, and `plot_surface` for points, paths, and surfaces.
8. `np.meshgrid` builds the coordinate matrices for $z = f(x, y)$, and a color or a trajectory can carry time.
9. `contour` draws lines of equal height, `contourf` fills them, and lines packed together mean a steep slope.
10. `imshow` draws a matrix as a heatmap; fix `vmin` and `vmax`, annotate cells, and add a color bar.
11. A pivot table gives a month by year grid, and its stripes show seasonality.
12. `df.plot(kind=...)` draws from pandas objects, `subplots=True` gives one chart per column, and the result is an `Axes` you can keep customizing.

---

> [!info] Continues to
> Next is [[Seaborn]], a library built on Matplotlib that draws statistical charts, such as distributions, categorical comparisons, and regression fits, with far less code.
