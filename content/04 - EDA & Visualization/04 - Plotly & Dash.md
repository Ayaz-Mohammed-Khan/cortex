---
tags:
  - eda-visualization
  - plotly
  - dash
  - interactive-charts
aliases:
  - Plotly & Dash
  - Plotly
  - Dash
  - Interactive charts and dashboards
difficulty: intermediate
runnable: true
prerequisites:
  - Seaborn
created: 2026-10-13
---
> [!info] Where this fits
> This follows [[Seaborn]], where charts were static pictures. Plotly keeps the same grammar of columns, colors, and facets, and adds hover, zoom, and pan. Dash then wraps those charts in a web page that reacts to dropdowns and sliders.

Static charts answer one question for one reader. **Plotly** is a charting library whose output is a small web page, so the reader can hover to read exact values, zoom into a crowded region, and switch traces on and off. **Dash** is a Python framework that serves such charts, plus buttons and menus, as a dashboard. This note covers the Plotly figure, the common chart types, graph objects versus Express, Dash layouts and callbacks, deployment, and a small map project.

> [!info] Dataset
> - **Fictional exam scores** (`cortex_data("exam_scores")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional country indicators** (`cortex_data("country_panel")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional marketing campaigns** (`cortex_data("marketing_campaigns")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **Fictional store network** (`cortex_data("store_locations")`): synthetic data generated for Cortex, not real records. License: [MIT](https://github.com/Ayaz-Mohammed-Khan/cortex/blob/main/LICENSE).
> - **COVID-19 confirmed cases by country (weekly)** (`cortex_data("covid_confirmed")`) from [COVID-19 Data Repository by the Center for Systems Science and Engineering (CSSE) at Johns Hopkins University](https://github.com/CSSEGISandData/COVID-19). License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Trimmed: kept the 4 identifier columns and every 7th date column from 1/22/20 (one date per week). Line endings normalized to LF.
>
> Full credits and license terms: [dataset licenses (Markdown file)](/datasets/LICENSES.md).

Four of these datasets are generated and fictional, so their patterns are for practice and are not real findings. The case counts are the publisher's data, trimmed to one column per week.

> [!warning] Plotly and Dash cells are copy-only on this page
> No cell in this note has a Run button. Plotly writes HTML and JavaScript, not a picture, and the Python runtime in the browser does not include `plotly` or `dash`. A Dash app is also a web server, which a page cannot host. Every cell was run on a computer with Plotly 6.3.0, pandas 2.3.3, and NumPy 2.2.5, and the images below are static snapshots made by Plotly's own image exporter from the code shown. The `cortex_data` helper exists only on this page. On your computer, download the file from `/datasets/<name>.csv` and call `pd.read_csv("<name>.csv")` instead.

---

## About Plotly & its disadvantages

**Plotly** is a company and an open-source charting library, written in JavaScript (plotly.js) with wrappers for Python, R, and Julia. The Python wrapper builds a description of the chart as a Python dictionary, and the JavaScript engine in the browser draws it.

Four reasons to choose it:

- **Many languages:** the same figure model works from Python, R, and Julia, so a team can share ideas across languages.
- **Many chart types:** scatter, line, bar, box, histogram, heatmap, 3D surfaces, contours, and maps all come from one library.
- **Interactive by default:** hover text, zoom, pan, and legend toggles need no extra code.
- **Good looks:** the default template is clean, so a first chart is already presentable.

It also has costs:

- **No live data source of its own.** A figure is built from a table that already exists in memory. A chart does not refresh itself when the underlying data changes; you rebuild the figure, or Dash does it in a callback.
- **Heavier output.** An HTML chart embeds the data and about 3 MB of JavaScript unless it loads the library from a CDN (content delivery network), so thousands of points slow the page.
- **Static export needs extra software.** Saving a PNG or PDF needs the `kaleido` package, which uses a headless browser.

Install the library with `pip`:

```bash
pip install plotly pandas
```

There are two kinds of output. An **interactive** chart is HTML plus JavaScript, shown with `fig.show()` in a notebook or browser tab, or saved with `fig.write_html`. A **static** image is a PNG, SVG, or PDF from `fig.write_image`, which loses hover and zoom.

### Why interactive output cannot run on this page

Three facts block it, and none is a bug in the page:

| Reason | Detail |
| :--- | :--- |
| **Output type** | `fig.show()` emits HTML and JavaScript. The page's Python runner prints text and draws Matplotlib pictures only. |
| **Missing packages** | The in-browser Python distribution has no `plotly`, `kaleido`, or `dash`, and cells cannot install packages. |
| **Dash needs a server** | `app.run` starts a web server that answers browser requests. A static web page cannot host one. |

So every figure below is shown as code plus a snapshot of the real Plotly output. Read the code, copy it into a local script, and the hover and zoom come back.

---

## Plotly Go, Plotly Express, Dash

Plotly has three parts that share one figure model:

| Part | Import | What it is for |
| :--- | :--- | :--- |
| **Plotly Express** | `import plotly.express as px` | One-call charts from a DataFrame, such as `px.scatter(df, x=..., y=...)` |
| **Graph objects** | `import plotly.graph_objects as go` | Full control: build each trace and the layout yourself |
| **Dash** | `from dash import Dash, dcc, html` | A web framework that serves figures with controls |

**Express versus graph objects.** Express is a thin layer that creates graph objects for you. A line such as `px.scatter(df, x="a", y="b", color="g")` splits the data by `g`, builds one `go.Scatter` per group, and sets axis titles from the column names. Reach for Express first, because it is shorter and its defaults are good. Switch to graph objects when you need a chart type Express lacks, such as `go.Surface`, or when you add several different trace types to one figure.

Both return the same `go.Figure`, so you can start in Express and then edit the result with `fig.update_layout` and `fig.add_trace`.

---

## Hands-on Plotly

### Figure, data, layout, and traces

A **figure** has two parts. **Data** is a list of **traces**, where each trace is one series drawn in one style, such as a scatter series or a bar series. **Layout** holds everything else: titles, axis ranges, legend, bar mode, template, and size.

![A go.Figure box splits into a data list of traces such as go.Scatter, go.Bar, and go.Box, and a layout holding the title, axes, legend, bar mode, and template, which together render as one interactive chart](./ASSETS/plotly_figure_structure.png)

```python
# cortex:norun
import plotly.graph_objects as go

fig = go.Figure(
    data=[go.Scatter(x=[1, 2, 3], y=[4, 1, 3], name="demo")],
    layout=go.Layout(title="A figure is data plus layout"),
)
print(type(fig).__name__)
print(len(fig.data), fig.data[0].type)
print(fig.layout.title.text)
print(list(fig.to_dict().keys()))
```

```text
Figure
1 scatter
A figure is data plus layout
['data', 'layout']
```

Every figure, whether it came from Express or graph objects, answers the same two questions: which traces are in `fig.data`, and what is in `fig.layout`.

### Scatter plot

A scatter plot places one marker per row. Plotly adds a hover box for each marker, so the table's other columns can ride along without cluttering the axes.

```python
# cortex:norun
import plotly.express as px

scores = cortex_data("exam_scores")
fig = px.scatter(
    scores,
    x="study_hours",
    y="math",
    color="prep_course",
    hover_name="student_id",
    hover_data=["school", "sleep_hours"],
    title="Math score against weekly study hours",
)
fig.update_traces(marker=dict(size=7, opacity=0.7))
fig.show()
```

![A scatter plot of math score against study hours with two colors for students who did and did not take a prep course, showing a rising trend](./ASSETS/plotly_scatter_hover.png)

*Static snapshot of an interactive chart: on a live page you can hover, zoom, and pan.*

`hover_name` becomes the bold title of the hover box, and `hover_data` adds extra lines. `color` splits the points into one trace per value, which also builds the legend. The `marker` dictionary sets size and opacity for every trace. Because the data is generated, the upward trend is a property of the generator, not a finding.

### The mode bar and saving to HTML

Hover over any Plotly chart and a **mode bar** appears at the top right. Its buttons zoom with a box, pan, reset the axes, toggle **spike lines** (guide lines from a point to both axes), and download the current view as a PNG. Double-click the plot to reset the view, and click a legend entry to hide a trace.

Save an interactive page with `write_html`. The output file name is whatever path you pass:

```python
# cortex:norun
import plotly.express as px

scores = cortex_data("exam_scores")
fig = px.scatter(scores, x="study_hours", y="math", color="prep_course")
fig.update_xaxes(showspikes=True)
fig.update_yaxes(showspikes=True)
fig.write_html("study_vs_math.html", include_plotlyjs="cdn")
fig.write_image("study_vs_math.png", width=900, height=520)
```

`include_plotlyjs="cdn"` keeps the file small by loading the library from the internet, and the default embeds all of it so the file works offline. `write_image` needs `pip install kaleido` and produces a static file with no mode bar.

### Line chart

A Plotly line chart is a scatter trace whose `mode` is `"lines"`. The mode is a string built from `lines`, `markers`, and `text`, joined by `+`, so `"lines+markers"` draws both.

```python
# cortex:norun
import plotly.graph_objects as go

panel = cortex_data("country_panel")
fig = go.Figure()
for name in ["Japan", "Brazil", "Nigeria", "Germany"]:
    sub = panel[panel["country"] == name]
    fig.add_trace(
        go.Scatter(
            x=sub["year"],
            y=sub["life_expectancy"],
            mode="lines+markers",
            name=name,
        )
    )
fig.update_layout(
    title="Fictional life expectancy by country",
    xaxis_title="Year",
    yaxis_title="Life expectancy (years)",
)
fig.show()
```

![A line chart with four colored lines for Japan, Brazil, Nigeria, and Germany showing fictional life expectancy rising from 2000 to 2022](./ASSETS/plotly_line_countries.png)

*Static snapshot of an interactive chart: on a live page you can hover, zoom, and pan.*

The `name` of each trace builds the legend entry, so looping over names gives one line per country. Express does the loop for you: `px.line(panel, x="year", y="life_expectancy", color="country")` makes one trace per country.

### Bar charts: nested, stacked, overlaid

A bar chart compares one number across categories. When a second category splits each bar, the **barmode** setting chooses how the pieces are arranged.

| `barmode` | Layout | Best for |
| :--- | :--- | :--- |
| `"group"` (nested) | Side by side, one bar per sub-category | Comparing sub-categories directly |
| `"stack"` | Pieces stacked into one bar | Seeing the total and its parts |
| `"overlay"` | Bars drawn on top of each other, usually with `opacity` | Two or three series on the same scale |

```python
# cortex:norun
import plotly.express as px

camp = cortex_data("marketing_campaigns")
totals = camp.groupby(["channel", "region"], as_index=False)["revenue"].sum()
fig = px.bar(
    totals,
    x="channel",
    y="revenue",
    color="region",
    barmode="group",
    title="Fictional revenue by channel and region",
)
fig.show()
```

![A grouped bar chart of fictional revenue with six channels on the x axis and four colored bars per channel for the regions](./ASSETS/plotly_bar_group.png)

*Static snapshot of an interactive chart: on a live page you can hover, zoom, and pan.*

Change `barmode="group"` to `"stack"` to see totals, or call `fig.update_layout(barmode="overlay")` after the figure exists. Stacking hides comparisons of the upper pieces, so use `group` when readers compare regions.

### Bubble plot

A **bubble plot** is a scatter plot with a third number mapped to marker size. Color can carry a category, so one chart shows four columns.

```python
# cortex:norun
import plotly.express as px

panel = cortex_data("country_panel")
latest = panel[panel["year"] == 2022]
fig = px.scatter(
    latest,
    x="gdp_per_capita",
    y="life_expectancy",
    size="population",
    color="continent",
    hover_name="country",
    log_x=True,
    size_max=40,
    title="Fictional indicators, 2022",
)
fig.show()
```

![A bubble chart on a logarithmic x axis of income against life expectancy where bubble size is population and color is continent](./ASSETS/plotly_bubble.png)

*Static snapshot of an interactive chart: on a live page you can hover, zoom, and pan.*

`size_max` caps the largest bubble in pixels. `log_x=True` spreads out incomes that differ by factors of ten. Marker area, not width, should track the number, and Plotly scales area by default.

### Box plot

A **box plot** draws the quartiles of a column: the box spans the middle half of the rows, the line inside is the median, whiskers reach to the last non-outlier value, and dots are outliers. Hover shows the exact five numbers.

```python
# cortex:norun
import plotly.express as px

scores = cortex_data("exam_scores")
fig = px.box(
    scores,
    x="school",
    y="math",
    color="prep_course",
    title="Math score by school and prep course",
)
fig.show()
```

![Box plots of math score for four schools, each with two colored boxes for the prep course groups](./ASSETS/plotly_box.png)

*Static snapshot of an interactive chart: on a live page you can hover, zoom, and pan.*

With graph objects, build one `go.Box` per group by filtering with a boolean mask, such as `scores[scores["prep_course"] == "Yes"]["math"]`, and add each trace to one figure.

### Distribution plot

A distribution plot shows how values spread. Express offers `px.histogram` with a `marginal` argument, which adds a small box, violin, or rug plot above the histogram.

```python
# cortex:norun
import plotly.express as px

scores = cortex_data("exam_scores")
fig = px.histogram(
    scores,
    x="math",
    color="prep_course",
    marginal="box",
    barmode="overlay",
    opacity=0.65,
    nbins=25,
    title="Math score distribution",
)
fig.show()
```

![Two overlaid histograms of math score for students with and without a prep course, with a box plot of each group above](./ASSETS/plotly_histogram_marginal.png)

*Static snapshot of an interactive chart: on a live page you can hover, zoom, and pan.*

The **figure factory** can also combine a histogram, a smooth density curve, and a rug of raw values in one call. It needs SciPy, and `bin_size` sets the bar width in score points.

```python
# cortex:norun
import plotly.figure_factory as ff

scores = cortex_data("exam_scores")
with_prep = scores.loc[scores["prep_course"] == "Yes", "math"]
without_prep = scores.loc[scores["prep_course"] == "No", "math"]
fig = ff.create_distplot(
    [with_prep, without_prep],
    ["Prep course", "No prep course"],
    bin_size=4,
)
fig.show()
```

### Histogram

A histogram counts rows per bin. Plotly picks bins automatically; control them with `xbins`, which takes a `start`, an `end`, and a `size`.

```python
# cortex:norun
import plotly.graph_objects as go

scores = cortex_data("exam_scores")
fig = go.Figure(go.Histogram(x=scores["reading"], name="reading"))
fig.update_traces(xbins=dict(start=20, end=100, size=10))
fig.update_layout(xaxis_title="Reading score", yaxis_title="Students")
fig.show()
```

Bins of size 10 from 20 to 100 give eight bars. Smaller bins show more detail and more noise.

### Heatmap

A **heatmap** colors each cell of a grid by a number. Graph objects take three pieces: `x` labels, `y` labels, and a 2D array `z`.

```python
# cortex:norun
import plotly.graph_objects as go

camp = cortex_data("marketing_campaigns")
grid = camp.pivot_table(index="channel", columns="region", values="revenue", aggfunc="sum")
fig = go.Figure(
    go.Heatmap(z=grid.values, x=grid.columns, y=grid.index, colorscale="Blues")
)
fig.update_layout(title="Fictional revenue by channel and region")
fig.show()
```

![A heatmap with six channels down the side and four regions across the top, each cell shaded blue by fictional revenue](./ASSETS/plotly_heatmap.png)

*Static snapshot of an interactive chart: on a live page you can hover, zoom, and pan.*

The pivot table is the same wide-form grid that Seaborn's heatmap needs, so the step carries over.

### Facet plots with Plotly Express

**Facets** split one chart into small panels, one per value of a column. In Express, `facet_col` makes columns of panels, `facet_row` makes rows, and `facet_col_wrap` wraps a long row into several lines. `color` still works inside each panel.

```python
# cortex:norun
import plotly.express as px

panel = cortex_data("country_panel")
fig = px.scatter(
    panel,
    x="gdp_per_capita",
    y="life_expectancy",
    color="year",
    facet_col="continent",
    facet_col_wrap=3,
    log_x=True,
    title="Fictional indicators by continent",
)
fig.show()
```

![Six small scatter panels, one per continent, plotting income on a logarithmic axis against life expectancy with points colored by year](./ASSETS/plotly_facets.png)

*Static snapshot of an interactive chart: on a live page you can hover, zoom, and pan.*

Read a facet plot by comparing panels with the same axes: every panel shares the scales, so differences in position are real differences between groups. Panels with few points, such as Oceania with two countries, show a pattern that may not generalize.

---

## Plotly graph objects

### 3D surface plot

A **surface** draws a height `z` over a grid of `x` and `y`. Express has no surface, so this is a graph-objects chart. Build the grid with NumPy and drag the result with the mouse to rotate it.

```python
# cortex:norun
import numpy as np
import plotly.graph_objects as go

x = np.linspace(-4, 4, 60)
y = np.linspace(-4, 4, 60)
xx, yy = np.meshgrid(x, y)
zz = np.sin(np.sqrt(xx**2 + yy**2)) * np.exp(-0.1 * (xx**2 + yy**2) ** 0.5)
fig = go.Figure(go.Surface(x=x, y=y, z=zz, colorscale="Viridis"))
fig.update_layout(title="Damped ripple", scene=dict(zaxis_title="height"))
fig.show()
```

`z` must be a 2D array with one row per `y` value and one column per `x` value. The `scene` dictionary holds the 3D axis settings.

### Contour plot

A **contour plot** is the surface seen from above, with lines or filled bands at equal heights. Use it when the exact height matters more than the 3D look.

```python
# cortex:norun
import numpy as np
import plotly.graph_objects as go

x = np.linspace(-4, 4, 60)
y = np.linspace(-4, 4, 60)
xx, yy = np.meshgrid(x, y)
zz = np.sin(np.sqrt(xx**2 + yy**2)) * np.exp(-0.1 * (xx**2 + yy**2) ** 0.5)
fig = go.Figure(go.Contour(x=x, y=y, z=zz, colorscale="Viridis", contours=dict(showlabels=True)))
fig.update_layout(title="Damped ripple from above")
fig.show()
```

### Subplots with make_subplots

`make_subplots` creates an empty grid of panels. Add each trace with `add_trace`, naming its `row` and `col`.

```python
# cortex:norun
import plotly.graph_objects as go
from plotly.subplots import make_subplots

scores = cortex_data("exam_scores")
fig = make_subplots(rows=1, cols=2, subplot_titles=("Study hours and math", "Math score counts"))
fig.add_trace(
    go.Scatter(x=scores["study_hours"], y=scores["math"], mode="markers", name="students"),
    row=1,
    col=1,
)
fig.add_trace(go.Histogram(x=scores["math"], name="math"), row=1, col=2)
fig.update_layout(showlegend=False, title="Two views of the same students")
fig.show()
```

Traces from an Express figure can join a grid as well: loop over `px_fig.data` and pass each trace to `add_trace`. Older code sometimes failed with that, so check your Plotly version if it does.

### Building a figure from traces

A common pattern ties several steps together: create the figure, add traces one at a time, then style everything with `update_layout`. This example draws revenue as bars and clicks as a line with a second y axis.

```python
# cortex:norun
import plotly.graph_objects as go
from plotly.subplots import make_subplots

camp = cortex_data("marketing_campaigns")
by_quarter = camp.groupby("quarter", as_index=False)[["revenue", "clicks"]].sum()
fig = make_subplots(specs=[[{"secondary_y": True}]])
fig.add_trace(go.Bar(x=by_quarter["quarter"], y=by_quarter["revenue"], name="Revenue"), secondary_y=False)
fig.add_trace(go.Scatter(x=by_quarter["quarter"], y=by_quarter["clicks"], name="Clicks", mode="lines+markers"), secondary_y=True)
fig.update_layout(title="Fictional revenue and clicks by quarter", template="plotly_white", legend=dict(orientation="h"))
fig.update_yaxes(title_text="Revenue", secondary_y=False)
fig.update_yaxes(title_text="Clicks", secondary_y=True)
fig.show()
```

Two y axes can make unrelated series look related, so label both and use them only for numbers on different scales.

---

## Basic introduction to Dash

**Dash** is a Python web framework built on Flask for the server and React for the browser. You describe a page in Python, and Dash turns it into a web app with no JavaScript written by you. Install it with `pip install dash`.

A Dash app has two halves: a **layout**, which is the tree of components on the page, and **callbacks**, which are functions that run when a component changes.

### Dash HTML and core components

Components come from two modules:

| Module | Content | Examples |
| :--- | :--- | :--- |
| `dash.html` | One class per HTML tag | `html.Div`, `html.H1`, `html.P` |
| `dash.dcc` (core components) | Interactive widgets | `dcc.Dropdown`, `dcc.Slider`, `dcc.Input`, `dcc.Checklist`, `dcc.RadioItems`, `dcc.Graph` |

Buttons come from `html.Button`. Every component takes keyword arguments for its properties, and `children` holds the content.

### A first layout

```python
# cortex:norun
from dash import Dash, html

app = Dash(__name__)
app.layout = html.Div(
    [
        html.H1("Exam dashboard"),
        html.P("Pick a school to see its scores."),
    ]
)

if __name__ == "__main__":
    app.run(debug=True)
```

`Dash(__name__)` creates the **app object**. Assigning `app.layout` sets the page. `app.run(debug=True)` starts a local server on port 8050 and reloads on code changes, so open `http://127.0.0.1:8050` in a browser.

### Styling and the grid

Each component accepts a `style` dictionary whose keys are CSS properties in camelCase, so `text-align` becomes `textAlign`.

```python
# cortex:norun
from dash import html

header = html.H1(
    "Exam dashboard",
    style={"color": "#4C72B0", "textAlign": "center"},
)
card = html.Div(
    "Average math score",
    style={"border": "1px solid #8C8C8C", "width": "30%", "float": "left", "padding": "8px"},
)
page = html.Div([header, card], style={"maxWidth": "1100px", "margin": "0 auto"})
```

A layout of side-by-side blocks uses `width` and `float`, with an outer container that centers everything. Hand-built grids get awkward quickly, which is why the dashboard section below uses a 12-column grid from a CSS framework.

### Graphs in a layout

A Plotly figure joins a Dash page through `dcc.Graph`. Give it an `id`, so a callback can find it later, and a `figure`.

```python
# cortex:norun
import pandas as pd
import plotly.express as px
from dash import Dash, dcc, html

scores = pd.read_csv("exam_scores.csv")
app = Dash(__name__)
app.layout = html.Div(
    [
        html.H1("Exam dashboard"),
        dcc.Graph(id="score-hist", figure=px.histogram(scores, x="math")),
    ]
)
```

### Callbacks

A **callback** is a function Dash runs whenever an input property changes. The `@app.callback` decorator names what it reads (`Input`) and what it writes (`Output`), each as a component `id` plus a property.

![Two input components, a dropdown and a slider, send their value properties to a callback function that filters data and builds a figure, which replaces the figure property of a graph component](./ASSETS/dash_callback_flow.png)

```python
# cortex:norun
import pandas as pd
import plotly.express as px
from dash import Dash, Input, Output, dcc, html

scores = pd.read_csv("exam_scores.csv")
app = Dash(__name__)
app.layout = html.Div(
    [
        dcc.Dropdown(sorted(scores["school"].unique()), "A", id="school"),
        dcc.Graph(id="score-hist"),
    ]
)

@app.callback(Output("score-hist", "figure"), Input("school", "value"))
def update_hist(school):
    sub = scores[scores["school"] == school]
    return px.histogram(sub, x="math", nbins=20, title=f"School {school}")

if __name__ == "__main__":
    app.run(debug=True)
```

Dash finds components by `id`, which must be unique on the page, so an id is how a callback connects to a widget. The arguments of the function arrive in the order of the `Input` list, and the return value replaces the `Output` property. A callback can take several inputs, as in `@app.callback(Output(...), Input("school", "value"), Input("year", "value"))`. When a component is created later, such as inside a tab, Dash complains that the id does not exist yet. Setting `suppress_callback_exceptions=True` in `Dash(...)` silences that check, so use it only for layouts that build components late.

> [!note] Callbacks run on the server
> Each time a reader moves a slider, the browser sends the new value to the server, Python runs the function, and the new figure travels back. A dashboard therefore needs a running Python process, which is why it cannot live on a static site.

---

## Building a COVID-19 dashboard

This project builds a small dashboard from the weekly case table: four KPI cards, a country dropdown, and a bar chart of new cases per week.

First prepare the numbers with pandas. The file is wide, with one column per week. Group by country, because some countries report by province, then take weekly differences of the cumulative counts.

```python
# cortex:norun
import pandas as pd

raw = cortex_data("covid_confirmed")
week_cols = list(raw.columns[4:])
by_country = raw.groupby("Country/Region")[week_cols].sum()
world = by_country.sum()
new_per_week = world.diff().fillna(0)

print("Countries:", len(by_country))
print("Weeks:", len(week_cols), "from", week_cols[0], "to", week_cols[-1])
print("Total confirmed:", int(world.iloc[-1]))
print("New in last week:", int(new_per_week.iloc[-1]))
print("Peak week:", new_per_week.idxmax(), int(new_per_week.max()))
```

```text
Countries: 201
Weeks: 164 from 1/22/20 to 3/8/23
Total confirmed: 676392824
New in last week: 849972
Peak week: 1/26/22 23625882
```

The table holds confirmed cases only. A dashboard with active, recovered, and deceased cards needs a source that carries those columns, so the cards here use numbers this table can support.

The next file builds the app. It links an **external stylesheet**, Bootstrap, from a CDN. Bootstrap's **12-column grid** has a `container`, rows made with `row`, and columns whose widths add up to 12, such as `col-md-3` for a quarter of the row. Files placed in an `assets` folder next to `app.py`, such as `assets/style.css`, load automatically too.

```python
# cortex:norun
import pandas as pd
import plotly.express as px
from dash import Dash, Input, Output, dcc, html

BOOTSTRAP = "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css"

raw = pd.read_csv("covid_confirmed.csv")
week_cols = list(raw.columns[4:])
by_country = raw.groupby("Country/Region")[week_cols].sum()
world = by_country.sum()
world_new = world.diff().fillna(0)

def kpi(title, value):
    return html.Div(
        html.Div(
            [html.Div(title, className="text-muted"), html.H3(f"{value:,}")],
            className="card card-body text-center",
        ),
        className="col-md-3",
    )

app = Dash(__name__, external_stylesheets=[BOOTSTRAP])
server = app.server
app.layout = html.Div(
    [
        html.H1("Weekly confirmed cases", className="my-3"),
        html.Div(
            [
                kpi("Total confirmed", int(world.iloc[-1])),
                kpi("Countries reporting", len(by_country)),
                kpi("New in last week", int(world_new.iloc[-1])),
                kpi("Peak weekly new", int(world_new.max())),
            ],
            className="row mb-3",
        ),
        html.Div(
            [
                html.Div(
                    dcc.Dropdown(list(by_country.index), "India", id="country", clearable=False),
                    className="col-md-4",
                ),
            ],
            className="row mb-3",
        ),
        html.Div(html.Div(dcc.Graph(id="weekly"), className="col-12"), className="row"),
    ],
    className="container",
)

@app.callback(Output("weekly", "figure"), Input("country", "value"))
def update_weekly(country):
    new = by_country.loc[country].diff().fillna(0)
    frame = pd.DataFrame({"week": new.index, "new_cases": new.values})
    return px.bar(frame, x="week", y="new_cases", title=f"New confirmed cases per week: {country}")

if __name__ == "__main__":
    app.run(debug=True)
```

The dropdown callback is the same pattern as before: the selected country is the input, the bar figure is the output, and the function filters one row of the table.

**Live data versus a snapshot.** This app reads a CSV file once, when the server starts, so every reader sees the same table until you redeploy. To show live data, read from a URL inside the callback, or schedule a refresh with `dcc.Interval`. Live reads add a failure mode: the source can be slow or offline, so a snapshot file is the safer default.

---

## Deploying a Dash app

Deployment means running the app on a machine that stays on. Dash exposes the underlying Flask object as `app.server`, and a production web server such as **gunicorn** calls that object.

The pieces:

- **A repository** with `app.py`, the data file, an `assets` folder if you use one, and a `requirements.txt`.
- **A requirements file** listing every library with a version, so the host installs the same packages.
- **A start command** that points gunicorn at the server object.
- **A hosting service** that runs Python web apps, such as a platform as a service (PaaS) or a small virtual machine.

```text
dash==3.2.0
plotly==6.3.0
pandas==2.3.3
gunicorn==23.0.0
```

The start command reads as `module:variable`, so `app:server` means the variable `server` in `app.py`:

```bash
gunicorn app:server
```

Many hosts take a `Procfile` with the line `web: gunicorn app:server`. The flow is the same everywhere: push the repository, the host installs `requirements.txt`, then runs the start command. Keep `debug=True` out of production, because debug mode exposes a code console.

---

## Geospatial indexing project

A map needs a latitude and a longitude per row. `px.scatter_geo` draws points on a built-in world map, so it needs no account token and no shipped map file. Marker `size` and `color` carry two more numbers.

```python
# cortex:norun
import plotly.express as px

stores = cortex_data("store_locations")
fig = px.scatter_geo(
    stores,
    lat="latitude",
    lon="longitude",
    size="monthly_orders",
    color="avg_rating",
    hover_name="city",
    projection="natural earth",
    title="Fictional store network",
)
fig.show()
```

![A world map with circles at store cities, where circle size is monthly orders and color is average rating](./ASSETS/plotly_store_map.png)

*Static snapshot of an interactive chart: on a live page you can hover, zoom, and pan.*

### Coarse cell indexing

A **spatial index** groups nearby points under one key, so counting per area is a normal group-by. The coarsest version rounds each coordinate: every point inside the same 10 degree by 10 degree square gets the same cell id.

```python
# cortex:norun
import pandas as pd

stores = cortex_data("store_locations")
stores["cell"] = (
    (stores["latitude"] / 10).round().astype(int).astype(str)
    + "_"
    + (stores["longitude"] / 10).round().astype(int).astype(str)
)
per_cell = stores.groupby("cell").agg(stores=("store_id", "count"), orders=("monthly_orders", "sum"))
print(per_cell.sort_values("stores", ascending=False).head(5))
print("cells:", len(per_cell), "of", len(stores), "stores")
```

```text
       stores  orders
cell
5_0         3   22114
5_2         2   35355
-3_-6       1    4144
-2_-5       1    7506
-1_11       1    5221
cells: 37 of 40 stores
```

Rounding to a 10 degree grid is crude, because a cell near the poles is narrower than one at the equator. Real systems use hierarchical indexes such as geohash or H3, but the idea is the same: a key that turns a map question into a group-by.

### Joining coordinates to numbers

A coordinate table is useful once it meets a numeric table. Here the store network joins the country indicators, and a **derived rate** compares orders against population.

```python
# cortex:norun
import pandas as pd

stores = cortex_data("store_locations")
panel = cortex_data("country_panel")
latest = panel[panel["year"] == 2022][["country", "population"]]
by_country = stores.groupby("country", as_index=False).agg(
    stores=("store_id", "count"), orders=("monthly_orders", "sum")
)
merged = by_country.merge(latest, on="country", how="inner")
merged["orders_per_million"] = (merged["orders"] / merged["population"] * 1_000_000).round(1)
print(merged.sort_values("orders_per_million", ascending=False).head(5).to_string(index=False))
```

```text
       country  stores  orders  population  orders_per_million
 United States       3   35908    18725593              1917.6
United Kingdom       1    8565     6522099              1313.2
        Poland       1   21226    17239785              1231.2
   New Zealand       1   11527    11843246               973.3
     Australia       2   17111    25086091               682.1
```

Counting rows per country is not enough, because a big country naturally has more orders. Dividing by population gives a rate, so countries of different sizes compare fairly. The same merged table can feed `px.scatter_geo` with a country's mean latitude and longitude, or a choropleth when you have ISO country codes.

---

## Summary

1. **Plotly** draws charts as HTML and JavaScript, with hover, zoom, and pan built in. Its costs are heavier pages, no live data of its own, and `kaleido` for static export.
2. Interactive output cannot run on the page because the runtime has no `plotly` or `dash`, and Dash needs a server, so every cell is copy-only with a static snapshot.
3. **Express** builds a chart from a DataFrame in one call, **graph objects** give full control and extra chart types, and **Dash** serves figures with controls. Both Plotly layers return the same `go.Figure`.
4. A figure is **data** (a list of traces) plus **layout**. The mode bar offers zoom, pan, spike lines, and PNG download, and `write_html` saves an interactive file.
5. A line chart is a scatter trace with `mode="lines"`; the trace `name` builds the legend.
6. `barmode` picks `group`, `stack`, or `overlay`. Bubble plots map a third number to `size`, and box plots show quartiles and outliers.
7. `px.histogram` with `marginal` and `ff.create_distplot` show distributions, `xbins` controls bin size, and a heatmap needs `x`, `y`, and a 2D `z`.
8. `facet_col`, `facet_row`, and `facet_col_wrap` split one chart into panels with shared axes.
9. `go.Surface` and `go.Contour` take a 2D grid, and `make_subplots` with `add_trace(row=, col=)` builds multi-panel figures.
10. A Dash layout is a tree of `html` and `dcc` components, styled with a `style` dictionary or a CSS grid.
11. A **callback** reads `Input` properties and writes an `Output` property by component `id`, and it runs on the server.
12. Deployment needs `requirements.txt`, a repository, `gunicorn app:server`, and a host. Turn `debug` off in production.
13. `px.scatter_geo` maps latitude and longitude with `size` and `color`, rounding coordinates makes a coarse cell index, and a merge plus a derived rate makes counts comparable.

---

> [!info] Continues to
> The visualization track ends here. Next, return to the roadmap for data collection and cleaning, where the tables you plotted here come from.
