---
tags:
  - eda-visualization
  - matplotlib
  - plotting
  - charts
aliases:
  - Matplotlib
  - matplotlib pyplot
  - Python plotting basics
difficulty: beginner
runnable: true
prerequisites:
  - Pandas Case Studies
created: 2026-10-13
---
> [!info] Where this fits
> This builds on [[Pandas Case Studies]], where you cleaned and summarized tables. **Matplotlib** turns those tables into pictures. From here you continue to [[Advanced Matplotlib]], which adds figure objects, subplots, 3D plots, and heatmaps.

A table of 500 rows hides its own story, while a chart shows the story at a glance: a trend, a gap between groups, an outlier. Matplotlib is the base plotting library of Python, and the plotting tools in pandas and Seaborn are built on top of it. This note covers the line plot, labels, colors, legends, scatter plots, bar charts, histograms, pie charts, styles, saving a figure, and how to choose a chart for a question.

> [!info] Dataset
> - **Fictional restaurant visits** (`cortex_data("restaurant_visits")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional monthly transit riders** (`cortex_data("monthly_riders")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional marketing campaigns** (`cortex_data("marketing_campaigns")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional exam scores** (`cortex_data("exam_scores")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
>
> Full credits and license terms: [dataset licenses (Markdown file)](/datasets/LICENSES.md).

All four datasets are generated and fictional, so every pattern you see is an exercise, not a real finding.

---

## Why we plot data

A picture summarizes many numbers in one glance. Before you write a model or a report, a chart tells you whether values cluster, trend, or contain surprises. The right chart depends on what kind of data you hold and how many variables you compare.

### Numerical and categorical data

Every column is one of two broad kinds, and the kind decides which charts make sense.

| Kind | Meaning | Example from the restaurant data |
| :--- | :--- | :--- |
| **Numerical, continuous** | Any value on a scale, with decimals | `total_bill`, `tip` |
| **Numerical, discrete** | Whole-number counts | `party_size` |
| **Categorical, nominal** | Labels with no order | `seating` (Indoor, Patio, Bar) |
| **Categorical, ordinal** | Labels with a natural order | `day` (Thu, Fri, Sat, Sun) |

```python
import pandas as pd
visits = cortex_data("restaurant_visits")
print(visits.dtypes)
print(visits[["day", "meal", "seating"]].nunique())
```
```text
visit_id             int64
day                 object
meal                object
party_size           int64
smoking_section     object
seating             object
total_bill         float64
tip                float64
dtype: object
day        4
meal       2
seating    3
dtype: int64
```

Text columns appear as `object`. A column with a handful of distinct labels, like `seating`, is categorical, while `total_bill` has hundreds of distinct values and is numerical.

### Univariate, bivariate, and multivariate analysis

The number of variables in one chart names the kind of analysis.

| Analysis | Variables | Typical charts |
| :--- | :--- | :--- |
| **Univariate** | One | Histogram, bar chart of counts, pie chart |
| **Bivariate** | Two | Scatter plot, line plot, grouped bar chart |
| **Multivariate** | Three or more | Scatter with size or color for a third variable, several small charts side by side |

> [!tip] Start univariate
> Look at each column alone first. Surprises in one column, such as impossible values, are easier to spot before you combine columns.

---

## Getting started with Matplotlib

**Matplotlib** is a plotting library. Its `pyplot` module holds the functions you call to draw, and by convention it is imported as `plt`. Seaborn draws through Matplotlib, and the `plot()` method on a pandas DataFrame does too, so the vocabulary you learn here carries over.

```python
import matplotlib.pyplot as plt
visits_per_hour = [4, 9, 15, 22, 18, 11]
plt.plot(visits_per_hour)
plt.show()
```

The figure is a single blue line through six points. With one list, Matplotlib uses the positions 0 to 5 as the x values.

The official site has three places worth bookmarking: a gallery that shows every plot type with its code, a set of tutorials, and the API reference for each function's parameters. When you want a chart you have not drawn before, find it in the gallery first and adapt its code.

### Showing a figure with plt.show

`plt.plot` and the other drawing calls build a figure in memory. **`plt.show()`** displays it. In a script, `show` opens a window and pauses the program until you close it. In a notebook, figures often appear on their own, but calling `plt.show()` still ends the figure cleanly and keeps stray text such as `[<matplotlib.lines.Line2D ...>]` out of the output.

> [!note] How the cells on this page behave
> In the runnable cells here, every figure that is open when the cell ends is displayed under it. To draw two separate figures in one cell, start the second with `plt.figure()`. Otherwise Matplotlib keeps drawing on the current figure.

### The 2D line plot

A **2D line plot** joins points `(x, y)` in order with straight segments. It is a bivariate chart, and the x values should be ordered, most often as time. When x holds dates, convert the column with `pd.to_datetime` (or build it with `pd.date_range`) so Matplotlib places the points on a real time axis rather than treating each date as a label.

```python
import matplotlib.pyplot as plt
import pandas as pd
checks = pd.DataFrame({
    "day": pd.date_range("2025-03-03", periods=14),
    "covers": [88, 95, 102, 110, 131, 160, 152, 90, 97, 104, 112, 135, 168, 158],
})
plt.plot(checks["day"], checks["covers"])
plt.xticks(rotation=30)
plt.show()
```

The line shows two humps, each climbing through the week and peaking on a Saturday before dropping back on Sunday and Monday.

---

## Plotting simple functions

To draw a mathematical function, sample many x values and compute y for each. **`np.linspace(start, stop, count)`** returns `count` evenly spaced numbers, and NumPy arithmetic computes every y at once. The more points you sample, the smoother the curve looks.

```python
import numpy as np
import matplotlib.pyplot as plt
coarse = np.linspace(-6, 6, 7)
fine = np.linspace(-6, 6, 200)
plt.plot(coarse, 1 / (1 + np.exp(-coarse)), "o--", label="7 points")
plt.plot(fine, 1 / (1 + np.exp(-fine)), label="200 points")
plt.legend()
plt.show()
```

The dashed line with circles is a rough, angular version of the same S-shaped curve that the 200-point line draws smoothly.

> [!example] A damped wave
> Any expression of `x` works: `y = np.exp(-x / 4) * np.cos(2 * x)` is a wave that fades out. Change the formula and the range, and run the cell again to see how the shape responds.

### Time series as the classic line plot

A **time series** is a value recorded at regular time steps, and the line plot is its standard chart because the line makes the direction of change visible. Here, the monthly transit riders from 2018 onward.

```python
import pandas as pd
import matplotlib.pyplot as plt
riders = cortex_data("monthly_riders")
riders["date"] = pd.to_datetime(riders["year"].astype(str) + "-" + riders["month"], format="%Y-%b")
recent = riders[riders["year"] >= 2018]
plt.plot(recent["date"], recent["riders_thousands"])
plt.show()
```

Ridership rises with a yearly rhythm, drops sharply during 2020, and then recovers to a higher level.

---

## Labels, legends, multiple plots

A chart without labels forces the reader to guess. Every chart needs axis labels, a title, and, when several series share the axes, a legend.

### Axis labels and title

`plt.xlabel`, `plt.ylabel`, and `plt.title` add text. Each takes a `fontsize` argument when the default is too small to read.

```python
import matplotlib.pyplot as plt
riders = cortex_data("monthly_riders")
yearly = riders.groupby("year")["riders_thousands"].sum()
plt.plot(yearly.index, yearly.values)
plt.xlabel("Year", fontsize=12)
plt.ylabel("Riders (thousands)", fontsize=12)
plt.title("Yearly transit riders", fontsize=14)
plt.show()
```

The line now carries a title and two labeled axes, and it shows the same 2020 dip as a single sharp notch.

### Color and hex codes

The `color` argument accepts a color name (`"tomato"`), a one-letter code (`"r"`), a grey level as a string (`"0.4"`), or a **hex code**. A hex code is `#` followed by three pairs of hexadecimal digits for red, green, and blue, each pair from `00` (none) to `FF` (full). So `#FF0000` is pure red and `#2A9D8F` is a teal.

```python
import numpy as np
import matplotlib.pyplot as plt
x = np.linspace(0, 10, 100)
plt.plot(x, np.sin(x), color="tomato")
plt.plot(x, np.sin(x) + 1.5, color="#2A9D8F")
plt.plot(x, np.sin(x) + 3, color="0.4")
plt.show()
```

Three copies of the same sine wave are stacked at different heights, colored red-orange, teal, and grey.

### Line style and line width

`linestyle` changes how the line is drawn and `linewidth` (or `lw`) changes its thickness.

| Argument | Result |
| :--- | :--- |
| `linestyle="-"` | Solid, the default |
| `linestyle="--"` | Dashed |
| `linestyle=":"` | Dotted |
| `linestyle="-."` | Dash and dot |

```python
import numpy as np
import matplotlib.pyplot as plt
x = np.linspace(0, 5, 50)
plt.plot(x, x, linestyle="-", linewidth=1)
plt.plot(x, x ** 1.3, linestyle="--", linewidth=2)
plt.plot(x, x ** 1.6, linestyle=":", linewidth=3)
plt.plot(x, x ** 1.9, linestyle="-.", linewidth=4)
plt.show()
```

Four curves that bend upward more and more, each with its own dash pattern and a thicker line than the one before.

### Markers

A **marker** draws a symbol on each data point. Use `marker` for the shape and `markersize` for its size. Common shapes are `"o"` (circle), `"s"` (square), `"^"` (triangle), `"D"` (diamond), and `"x"` (cross).

```python
import matplotlib.pyplot as plt
quarters = [1, 2, 3, 4]
plt.plot(quarters, [12, 15, 14, 19], marker="o", markersize=9)
plt.plot(quarters, [10, 11, 15, 16], marker="s", markersize=7)
plt.plot(quarters, [8, 9, 9, 12], marker="^", markersize=7)
plt.show()
```

Markers make short series easy to read because each real observation is visible, not only the segments between them.

### Several lines on one figure

Call `plt.plot` once for each series. Matplotlib cycles through its default colors, so the lines stay distinguishable. The next cell sums revenue per quarter for three channels.

```python
import matplotlib.pyplot as plt
ads = cortex_data("marketing_campaigns")
by_quarter = ads.pivot_table(index="quarter", columns="channel", values="revenue", aggfunc="sum")
for channel in ["Search", "Social", "Display"]:
    plt.plot(by_quarter.index, by_quarter[channel])
plt.xticks(rotation=45)
plt.show()
```

Three lines run across eight quarters. Without a legend, you cannot tell which line is which.

### Legend and its location

Give each line a `label`, then call **`plt.legend()`**. The `loc` argument picks the corner, and `"best"` (the default) lets Matplotlib choose the emptiest spot.

| `loc` value | Position |
| :--- | :--- |
| `"best"` | Chosen automatically |
| `"upper left"`, `"upper right"` | Top corners |
| `"lower left"`, `"lower right"` | Bottom corners |
| `"center"` | Middle of the axes |

```python
import matplotlib.pyplot as plt
ads = cortex_data("marketing_campaigns")
by_quarter = ads.pivot_table(index="quarter", columns="channel", values="revenue", aggfunc="sum")
for channel in ["Search", "Social", "Display"]:
    plt.plot(by_quarter.index, by_quarter[channel], label=channel)
plt.xticks(rotation=45)
plt.legend(loc="upper left")
plt.show()
```

The same three lines now have a legend box in the upper-left corner that names each channel.

### Limiting the axes

`plt.xlim(low, high)` and `plt.ylim(low, high)` choose the visible range. This matters when one extreme value stretches the axis and flattens everything else.

```python
import numpy as np
import matplotlib.pyplot as plt
readings = np.array([21, 22, 21, 23, 22, 400, 23, 22, 24, 23])
plt.plot(readings, marker="o")
plt.ylim(15, 30)
plt.show()
```

The spike at 400 leaves the visible area, so the remaining readings spread out and their small movements become readable. Remove the `ylim` line and run the cell again to see the flattened version.

> [!warning] Limits hide data
> A narrowed axis removes information. Say in the title or a caption that an outlier was cut off.

### Grid lines

`plt.grid(True)` draws guide lines at the ticks, which helps the reader read values off the chart. Lighter lines keep the data in front.

```python
import matplotlib.pyplot as plt
riders = cortex_data("monthly_riders")
year_2019 = riders[riders["year"] == 2019]
plt.plot(year_2019["month"], year_2019["riders_thousands"], marker="o")
plt.grid(True, linestyle="--", alpha=0.4)
plt.show()
```

A faint dashed grid sits behind the twelve monthly points of 2019.

---

## Scatter plots

A **scatter plot** draws one dot per row, with one numeric column on each axis. It answers whether two numbers move together. Use it only when both variables are numerical.

### Scatter plot from two numeric columns

`plt.scatter(x, y)` accepts lists, NumPy arrays, or DataFrame columns.

```python
import matplotlib.pyplot as plt
visits = cortex_data("restaurant_visits")
plt.scatter(visits["total_bill"], visits["tip"])
plt.xlabel("Total bill")
plt.ylabel("Tip")
plt.show()
```

The dots form a rising band from the lower left to the upper right: larger bills come with larger tips, with spread that widens as the bill grows.

### Marker size and color

The parameter `s` sets each dot's area, and `c` sets its color. Passing a column to either one encodes a **third variable** in the chart, which makes a scatter plot multivariate. A scatter plot whose dot size carries a number is called a **bubble chart**.

```python
import matplotlib.pyplot as plt
ads = cortex_data("marketing_campaigns")
plt.scatter(ads["spend"], ads["revenue"], s=ads["clicks"] / 1000, alpha=0.5)
plt.xlabel("Spend")
plt.ylabel("Revenue")
plt.show()
```

Each bubble is one campaign, and bigger bubbles mean more clicks. A small group of campaigns earns far more revenue than others for similar spend. Overlapping bubbles stay readable because of `alpha=0.5`, which makes them half transparent.

```python
import matplotlib.pyplot as plt
visits = cortex_data("restaurant_visits")
plt.scatter(visits["total_bill"], visits["tip"], c=visits["party_size"], cmap="viridis")
plt.xlabel("Total bill")
plt.ylabel("Tip")
plt.show()
```

The same bill and tip dots now carry color for party size. Matplotlib picks the colors from the `cmap` color map, and the next note adds a color bar so the reader can decode them.

### plt.plot versus plt.scatter

`plt.plot(x, y, "o")` draws dots with no line, so it looks like a scatter plot. The two differ in what they allow.

| | `plt.plot(x, y, "o")` | `plt.scatter(x, y)` |
| :--- | :--- | :--- |
| Speed on large data | Faster | Slower |
| One style for every dot | Yes | Yes |
| Size or color per dot | No | Yes, through `s` and `c` |
| Best for | Many points, one look | Encoding a third variable |

```python
import matplotlib.pyplot as plt
scores = cortex_data("exam_scores")
plt.plot(scores["study_hours"], scores["math"], "o", alpha=0.4)
plt.xlabel("Study hours")
plt.ylabel("Math score")
plt.show()
```

The cloud of 800 dots rises to the right, as it would with `scatter`.

### Reading a scatter plot

Ask three questions of every scatter plot:

- **Direction.** Do the dots rise (positive relationship), fall (negative), or show no tilt?
- **Strength.** Do they hug a line, or spread like a cloud?
- **Oddities.** Are there clusters, gaps, or points far from the rest?

```python
import matplotlib.pyplot as plt
scores = cortex_data("exam_scores")
plt.scatter(scores["sleep_hours"], scores["math"], alpha=0.4)
plt.xlabel("Sleep hours")
plt.ylabel("Math score")
plt.show()
print(scores[["study_hours", "sleep_hours", "math"]].corr().round(2)["math"])
```
```text
study_hours    0.55
sleep_hours   -0.01
math           1.00
Name: math, dtype: float64
```

The sleep-hours cloud has no visible tilt, which matches a correlation near zero, while study hours show a clearly positive link.

> [!warning] A pattern is not a cause
> Dots that rise together show an association. They do not prove that one variable causes the other, because a third variable can drive both.

---

## Bar chart

A **bar chart** compares a value across categories, one bar per category with the bar's length showing the value. Aggregate first, for example with `groupby`, and then plot the small result.

### Vertical and horizontal bars

`plt.bar(labels, heights)` draws vertical bars and `plt.barh(labels, widths)` draws horizontal ones. Both accept `color`, and you add the usual labels and title.

```python
import matplotlib.pyplot as plt
visits = cortex_data("restaurant_visits")
avg_tip = visits.groupby("seating")["tip"].mean()
plt.bar(avg_tip.index, avg_tip.values, color=["#4C72B0", "#DD8452", "#55A868"])
plt.xlabel("Seating")
plt.ylabel("Average tip")
plt.title("Average tip by seating area")
plt.show()
```

Three bars of nearly equal height show that seating barely changes the average tip.

When category names are long or there are many categories, horizontal bars read better because the labels stay horizontal.

```python
import matplotlib.pyplot as plt
ads = cortex_data("marketing_campaigns")
by_channel = ads.groupby("channel")["revenue"].sum().sort_values()
plt.barh(by_channel.index, by_channel.values, color="#8172B3")
plt.xlabel("Total revenue")
plt.show()
```

Six horizontal bars are sorted so that the largest total sits at the top, and the ranking reads straight down the chart.

> [!warning] Start bars at zero
> Bar length encodes the value, so a value axis that starts above zero exaggerates differences. Use a line plot or a dot plot if you must zoom in.

### Many categories and rotated tick labels

Crowded labels overlap. Rotate them with `plt.xticks(rotation=..., ha="right")`, where `ha="right"` anchors the end of each label under its bar, and call `plt.tight_layout()` so nothing is cut off.

```python
import matplotlib.pyplot as plt
ads = cortex_data("marketing_campaigns")
combo = ads.groupby(["channel", "region"])["revenue"].sum()
labels = [f"{channel} {region}" for channel, region in combo.index]
plt.bar(labels, combo.values)
plt.xticks(rotation=60, ha="right")
plt.tight_layout()
plt.show()
```

Twenty-four bars are readable because the labels lean to the left. Without the rotation, the text would run together.

### Multiple bars side by side

To compare two groups per category, draw two bar series and shift them apart. Use `np.arange` for the category positions, give each series a `width`, offset one left and one right by half the width, and replace the numeric ticks with the labels using `plt.xticks`.

```python
import numpy as np
import matplotlib.pyplot as plt
ads = cortex_data("marketing_campaigns")
ads["year"] = ads["quarter"].str[:4]
table = ads.pivot_table(index="channel", columns="year", values="revenue", aggfunc="sum")
position = np.arange(len(table))
width = 0.4
plt.bar(position - width / 2, table["2022"], width, label="2022")
plt.bar(position + width / 2, table["2023"], width, label="2023")
plt.xticks(position, table.index)
plt.legend()
plt.show()
```

Each channel has a pair of bars, one per year, so you compare both across channels and within a channel.

### Stacked bar chart

In a **stacked bar chart**, the segments of one bar add up to a total. Draw the first series, then draw the next with `bottom=` set to the height already used.

```python
import numpy as np
import matplotlib.pyplot as plt
ads = cortex_data("marketing_campaigns")
table = ads.pivot_table(index="channel", columns="region", values="revenue", aggfunc="sum")
base = np.zeros(len(table))
for region in table.columns:
    plt.bar(table.index, table[region], bottom=base, label=region)
    base = base + table[region].to_numpy()
plt.legend()
plt.show()
```

Each channel is one bar, split into four regional segments. The bottom segment is easy to compare across bars, while the upper segments are harder because they do not share a baseline.

---

## Histogram

A **histogram** shows how one numerical variable is distributed. It cuts the number line into equal-width intervals called **bins**, counts how many values fall in each, and draws one bar per bin. The bar height is the **frequency**. Bars touch because the x axis is continuous, which separates a histogram from a bar chart.

```python
import matplotlib.pyplot as plt
scores = cortex_data("exam_scores")
counts, edges, _ = plt.hist(scores["math"], bins=10, edgecolor="black")
plt.xlabel("Math score")
plt.ylabel("Students")
plt.show()
print(counts.astype(int))
print(edges.round(1))
```
```text
[  2  16  45 107 183 223 132  64  26   2]
[13.  20.9 28.8 36.7 44.6 52.5 60.4 68.3 76.2 84.1 92. ]
```

The bars form a single hump near the middle of the score range. `plt.hist` also returns the counts and the bin edges, which is a quick way to read exact numbers.

### Bins

The `bins` parameter is either a number of equal-width bins or a list of edges. Too few bins hide the shape, and too many make it ragged.

```python
import numpy as np
import matplotlib.pyplot as plt
scores = cortex_data("exam_scores")
for number in [3, 12, 60]:
    plt.figure(figsize=(4.5, 2.6))
    plt.hist(scores["reading"], bins=number, edgecolor="black")
    plt.title(f"{number} bins")
plt.show()
edges = [0, 40, 50, 60, 70, 80, 100]
print(np.histogram(scores["reading"], bins=edges)[0])
```
```text
[ 40 130 239 239 117  35]
```

Three small figures show one dataset three ways: a blocky silhouette with 3 bins, a smooth hump with 12, and a jagged outline with 60. A list of edges, as in the last line, gives unequal bins when the ends of the range need coarser groups.

### Logarithmic scale

When a few bins hold most of the values and others hold only a few, the tall bars hide the short ones. Setting `log=True` puts the counts on a **logarithmic scale**, where each step up multiplies the count by 10, so short bars become visible.

```python
import matplotlib.pyplot as plt
ads = cortex_data("marketing_campaigns")
plt.hist(ads["revenue"], bins=20, log=True, edgecolor="black")
plt.xlabel("Campaign revenue")
plt.ylabel("Campaigns (log scale)")
plt.show()
```

Revenue is right-skewed: most campaigns are small and a few are large. On the log scale, the sparse upper bins no longer vanish.

---

## Pie chart

A **pie chart** shows how a whole splits into parts, with each slice's angle proportional to its share. It works when there are few categories and the question is "what share", never "which is bigger" by a small margin.

### Labels and percentages

Pass the values and the `labels`. The `autopct` format string prints each share on its slice, where `"%1.1f%%"` means one decimal and a percent sign.

```python
import matplotlib.pyplot as plt
ads = cortex_data("marketing_campaigns")
by_region = ads.groupby("region")["revenue"].sum()
plt.pie(by_region.values, labels=by_region.index, autopct="%1.1f%%", startangle=90)
plt.show()
```

The circle splits into four slices for the regions, each tagged with its percentage, and East holds the largest share.

### Colors, explode, and shadow

`colors` sets the slice colors. `explode` pulls slices out of the circle, with one offset per slice, and `shadow=True` adds a drop shadow. Use them to point at one slice, not to decorate.

```python
import matplotlib.pyplot as plt
visits = cortex_data("restaurant_visits")
seating = visits["seating"].value_counts()
plt.pie(seating.values, labels=seating.index, autopct="%1.0f%%",
        colors=["#4C72B0", "#DD8452", "#55A868"], explode=[0.08, 0, 0], shadow=True)
plt.show()
```

Indoor, the largest slice, is pulled slightly away from the pie.

> [!tip] When a bar chart is the better choice
> Humans compare lengths more accurately than angles. If you have more than five slices or the shares are close, use a sorted bar chart.

---

## Changing plot styles

A **style sheet** is a bundle of defaults for colors, fonts, grid, and background. Applying one restyles every chart without touching the drawing code.

### Listing and applying styles

`plt.style.available` lists the installed styles, and `plt.style.use("name")` applies one. The call changes the defaults for every later figure, so a `with plt.style.context("name"):` block is safer when you want a style for one chart only.

```python
import matplotlib.pyplot as plt
print(len(plt.style.available))
print([name for name in plt.style.available if not name.startswith(("seaborn", "_"))])
months = ["Jan", "Feb", "Mar", "Apr", "May"]
values = [12, 18, 15, 22, 27]
for style in ["ggplot", "fivethirtyeight", "classic"]:
    with plt.style.context(style):
        plt.figure(figsize=(4.5, 2.6))
        plt.plot(months, values, marker="o")
        plt.title(style)
plt.show()
```
```text
28
['Solarize_Light2', 'bmh', 'classic', 'dark_background', 'fast', 'fivethirtyeight', 'ggplot', 'grayscale', 'tableau-colorblind10']
```

The three small figures show the same line in three looks: a grey panel with white grid for `ggplot`, a bold flat look for `fivethirtyeight`, and the older default look for `classic`.

### Saving a figure

`plt.savefig("name.png")` writes the current figure to a file. Add `dpi=300` for print quality and `bbox_inches="tight"` to trim extra white space. Call `savefig` before `plt.show()`: in many setups, `show` clears the figure, so saving afterward writes a blank image.

```python
# cortex:norun
import matplotlib.pyplot as plt
plt.plot([1, 2, 3], [2, 4, 3])
plt.title("Saved figure")
plt.savefig("saved_figure.png", dpi=300, bbox_inches="tight")
plt.show()
```

The file extension picks the format: `.png`, `.jpg`, `.svg`, and `.pdf` all work. The block is copy-only because a browser page has no folder to save into.

---

## Choosing a chart

Choose the chart from the question you want to answer, then check the data kind. A wrong chart does not only look odd, it can mislead.

![A decision guide that links five questions about data to a line plot, bar chart, histogram, scatter plot, and pie chart](./ASSETS/chart_choice_guide.png)

| Question | Chart | Watch out for |
| :--- | :--- | :--- |
| How does a value change over time? | Line plot | Unordered x values draw a tangle |
| How do categories compare? | Bar chart | A value axis that does not start at zero |
| How is one number spread out? | Histogram | A bin count that hides the shape |
| Do two numbers move together? | Scatter plot | Reading a link as a cause |
| What share does each part take? | Pie chart | More than five slices |

> [!example] Same data, different question
> The restaurant data can answer three different questions. "Does the tip grow with the bill?" calls for a scatter plot of two numeric columns. "Which seating earns the highest average tip?" calls for a bar chart of group means. "How are bills distributed?" calls for a histogram of `total_bill`.

---

## Summary

1. Plots summarize data, and the right chart depends on whether columns are numerical or categorical and how many variables you compare (univariate, bivariate, multivariate).
2. Matplotlib's `pyplot` module, imported as `plt`, is the base of Seaborn and pandas plotting; `plt.show()` displays the finished figure.
3. A line plot joins ordered points; convert dates with `pd.to_datetime`, and sample a function with `np.linspace` before plotting it.
4. Label every chart with `xlabel`, `ylabel`, and `title`; style lines with `color` (names or hex codes), `linestyle`, `linewidth`, and `marker`.
5. Several `plt.plot` calls share one figure; add `label=` to each and call `plt.legend(loc=...)`; limit the axes with `xlim` and `ylim`, and add a grid with `plt.grid`.
6. A scatter plot shows two numeric columns; `s` and `c` add a third variable, and `plt.plot(x, y, "o")` is a faster option when every dot looks alike.
7. Read a scatter plot for direction, strength, and oddities, and remember that association is not causation.
8. Bar charts compare aggregated categories with `bar` and `barh`; rotate crowded labels, offset bars with `width` for side-by-side groups, and use `bottom` to stack them.
9. A histogram counts values in bins; the bin count changes the story, and `log=True` reveals sparse bins in skewed data.
10. A pie chart shows shares of a whole with `autopct`, `explode`, and `shadow`, but a bar chart is clearer when slices are many or close.
11. Style sheets (`plt.style.use` or `plt.style.context`) restyle charts, and `plt.savefig` must come before `plt.show`.
12. Choose the chart from the question: line for change, bar for comparison, histogram for spread, scatter for relationship, pie for a few shares.

---

> [!info] Continues to
> Next is [[Advanced Matplotlib]], which covers the Figure and Axes objects, color maps and color bars, annotations, subplots, 3D plots, contours, heatmaps, and the pandas `plot()` method.
