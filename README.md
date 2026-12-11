<div align="center">

# 🧠 Cortex

**An engineer's open notebook. Learn engineering from first principles.**

Free, open, and no sign-up. Every lesson starts from the problem that forced an
idea to exist, builds the mechanism one step at a time, shows where it breaks,
and ends with questions that bring it back before you forget. Data science is
live today; networking, systems, and MLOps are next.

[**Visit the site →**](https://cortex-5om.pages.dev) &nbsp;·&nbsp; [**Watch the tour ↓**](#take-the-tour)

[![Built with Astro](https://img.shields.io/badge/built%20with-Astro-BC52EE?logo=astro&logoColor=white)](https://astro.build)
[![Deployed on Cloudflare Pages](https://img.shields.io/badge/deploy-Cloudflare%20Pages-F38020?logo=cloudflare&logoColor=white)](https://pages.cloudflare.com)
![Node 22](https://img.shields.io/badge/node-22%20LTS-339933?logo=node.js&logoColor=white)

</div>

---

## Take the tour

<div align="center">

<video src="./public/media/cortex-tour.mp4" poster="./public/media/cortex-tour-poster.jpg" controls muted playsinline width="860">
  <a href="https://cortex-5om.pages.dev/media/cortex-tour.mp4">
    <img src="./public/media/cortex-tour-poster.jpg" alt="Watch the Cortex tour: a short video of every feature" width="860">
  </a>
</video>

[**▶ Watch the tour in your browser**](https://cortex-5om.pages.dev/media/cortex-tour.mp4) · 2 min 18 s · silent

<sub>Every scene is the real site, recorded by a script, in light mode. The progress shown belongs to a demo learner.</sub>

</div>

The tour covers, in order: choosing where to start, the one method every lesson
follows, the subject map and optional topics, a lesson with its math, callouts,
and zoomable figures, Python running in the page on a built-in dataset, private
notes, quizzes and flashcards, "I know this" and pins, search, spaced-repetition
reviews and cumulative recall, your own learning log, the graph of ideas, the
agent files, light and dark themes, and the phone layout.

## About

Cortex is an engineer's open notebook: lessons on engineering subjects, taught
from first principles instead of as a list of definitions. It began as the way I
share my data-science learning in a structured, navigable form, and it is built
to hold more subjects. Data science is live; networking, systems, and MLOps are
mapped and waiting.

**One method, in every lesson.** The problem first, then the mental model, the
definition, the mechanism, a worked example, where it breaks, the trade-off, and
the bridge to what comes next. A networking lesson reads like a statistics lesson.

**Reading is only half of learning.** Every lesson ends with a bank of questions
that test judgement, not definitions. Cortex tracks your progress, quizzes you,
and schedules spaced-repetition reviews, all stored locally in your browser, with
no account and no tracking.

**You write Markdown, and the site does the rest.** Under the hood a plain folder
of Markdown notes becomes a browsable knowledge site: no CMS, no database, no
build step to babysit. The roadmap, the notes, and your recall stay in sync
automatically.
## Highlights

### The learning path

- 🗺️ **Subjects, tracks, and a map.** Each subject has a curriculum page
  (`/data-science`) with every track in study order, and a **Map**
  (`/data-science/map`) that draws the whole syllabus on one spine. Select any
  track or topic for what it covers, what to know first, and its lessons.
  Every topic shows its level, and topics you can safely skip on a first pass are
  tagged **Optional** on the map, the track pages, the lessons, and the catalog
  (which can show core lessons only).
  Planned subjects with a syllabus (MLOps) get the same pages. The old
  `/roadmap` URL redirects to the subject page.
- 🔗 **Automatic deep-linking.** A subject-agnostic matcher connects syllabus
  bullets to real note headings, so a topic deep-links to the right section with
  no manual wiring. Run `npm run audit:syllabus` for a coverage and gap report.
- 🎯 **Prerequisites from one source**, so the order never contradicts itself.
- 🕸️ **Graph of ideas** (`/graph`): every lesson and every link between them,
  draggable, including the lessons other notes link to that are not written yet.

### The notes

- 📝 **Markdown-first, richly presented.** Wikilinks (`[[Note]]`) with automatic
  backlinks, callouts, KaTeX math, syntax-highlighted code, tables, images, and
  auto-linked headings, all resolved at build time.
- 🧾 **Callouts drawn as things on a desk.** A note is an index card, a tip is a
  sticky note, a warning is hazard tape, and an example sits on graph paper.
- 🖼️ **Figures that zoom.** Click any figure to see it full size. The diagrams are
  HTML schematics and checked plots, not screenshots.
- ▶️ **Run the code in the page.** Python cells run in the browser (Pyodide), with a
  library of built-in datasets you load by name, for example
  `cortex_data("films")`. Nothing to install.
- 🧮 **Orientation built in.** KaTeX math, a table of contents that follows you,
  reading-progress dots, backlinks, and previous and next arrows at the end of
  every lesson.
- 🔍 **Instant full-text search** over the built site via Pagefind, with results
  linked to the matching section and the phrase highlighted on the page.

### Learn it, then keep it

- ✅ **Per-note quizzes with completion gating.** Each note carries a question
  bank; a graded attempt samples a fresh, timed, stratified subset every sitting
  (strict wall-clock timer). Pass and the topic is marked done: you earn
  completion, you don't just tick a box. Green ticks propagate to the roadmap and
  the nav.
- 🔁 **Flashcards mode.** The same banks, framed for pure recall: flip to the
  worked answer and the reasoning, then grade yourself.
- 🧠 **Spaced-repetition reviews.** Passing a topic (or marking it known) enrols
  it on a schedule that stretches as you keep getting it right and snaps back
  when you slip, surfacing each topic right before you'd forget it.
- 📚 **Cumulative recall.** Weekly and monthly sessions interleave everything
  you've covered across notes, not one topic at a time.
- 📈 **Progress tracking** across the map, the tracks, and the notes, with a
  reading position that resumes where you left off.
- ⏭️ **"I know this".** Already familiar with a lesson? Mark it known and it
  counts as complete without the quiz. Its first review comes due the next
  day, so the quiz still checks the claim (undo any time; passing the quiz
  makes it an ordinary completion).
- 📌 **Pins.** Bookmark the lessons you keep coming back to; they sit at the top
  of search and on My learning.
- 🗓️ **My learning and your learning log.** My learning shows what is due, your pins,
  and the reviews coming up. The learning log lists what you completed and
  reviewed, with a day streak and a weekly chart, all counted from your own
  progress, so it starts empty and a reset clears it.
- 🗒️ **Per-note scratchpad.** A private notepad on every page; writing a topic in
  your own words is a small act of recall. Autosaves locally.
- 🤖 **Readable by your agent.** `/llms.txt` indexes every lesson, every lesson
  has a Markdown copy at its URL plus `.md`, and `/llms-full.txt` holds the whole
  course, so a coding agent can quiz you or plan your week.

### Yours, and polished

- 🔒 **Local-first and private.** Progress, reviews, recall, and scratchpads live
  only in your browser (a versioned local store). No account, no tracking. A
  **Your data** bar lets you back up, restore, or reset anytime.
- 🌗 **Light and dark themes**, light by default, with a token-driven palette.
- ♿ **Accessibility-minded** throughout: keyboard navigation, ARIA, visible
  focus, and axe-tested markup, responsive from phone to desktop.
- 🖥️ **Best on a desktop or laptop.** The maps, the graph, and wide figures read
  best on a larger screen; the phone layout keeps everything usable.

## Tech stack

| Concern | Tool |
| :--- | :--- |
| Framework | [Astro](https://astro.build) (static output) |
| Styling | [Tailwind CSS v4](https://tailwindcss.com) (first-party Vite plugin) |
| Markdown | remark / rehype (math, callouts, wikilinks, slugs, sanitize) |
| Math | [KaTeX](https://katex.org) |
| Search | [Pagefind](https://pagefind.app) |
| State | versioned local store in the browser (progress, reviews, recall, scratchpad) |
| Tests | [Vitest](https://vitest.dev) + [fast-check](https://fast-check.dev) (property tests) + axe |
| Hosting | [Cloudflare Pages](https://pages.cloudflare.com) (auto-deploy on push) |
| Runtime | Node 22 LTS (pinned) |

## Quick start

Requires **Node 22 LTS**.

```bash
npm install
npm run dev        # dev server + live content sync, at http://localhost:4321
```

Common scripts:

```bash
npm run build            # static build into dist/ (plus the Pagefind search index)
npm run preview          # serve the production build locally
npm run typecheck        # astro check
npm test                 # unit + property tests (vitest run)
npm run audit:syllabus   # roadmap-to-notes mapping coverage report
npm run check:prereqs    # validate prerequisite links across notes
npm run check:quizzes    # validate every per-note quiz bank
```

The `prebuild` step runs the content sync and the prerequisite/quiz validators
automatically, so a bad link or malformed quiz bank fails the build early.

## Writing notes

Notes live in `content/`, one folder per roadmap track, numbered for order. Each
note can carry a quiz bank, kept in the category's `QUIZZES/` folder (like
`ASSETS/` for images) under the note's own name:

```
content/
├─ 01 - Python Foundations/
│  ├─ 01 - Python Fundamentals.md
│  ├─ ASSETS/…                             # images, referenced relatively
│  └─ QUIZZES/01 - Python Fundamentals.quiz.json   # the note's question bank
├─ 02 - OOP & Advanced Python/
├─ 06 - Descriptive Statistics/
├─ 07 - Probability Distributions/
└─ 08 - Inferential Statistics/
```

Scaffold a new note (auto-numbered, with starter frontmatter):

```bash
npm run new -- "Central Limit Theorem" --category "08 - Inferential Statistics"
```

Then just **commit and push**. See [`AUTHORING.md`](./AUTHORING.md) for the full
authoring guide (frontmatter, callouts, math, images, and quiz-bank format) and
[`DEPLOY.md`](./DEPLOY.md) for the publishing flow.

> The generated `src/content/notes/` and `dist/` are never committed. The build
> regenerates them from `content/`.

## How it deploys

```
write note  →  commit  →  push to main  →  Cloudflare Pages rebuilds  →  live in ~1-2 min
```

On push, Cloudflare runs `npm ci && npm run build`, which mirrors `content/` into
the site, validates it, renders the static pages, and builds the search index.
There is no manual deploy step.

## Project layout

```
content/            the Markdown notes + per-note quiz banks (the source of truth)
src/
├─ pages/           routes: home, subject pages and maps, lessons and tracks,
│                   My learning, graph, log, and the agent files (llms.txt, .md copies)
├─ components/      layout, nav, the map/graph/search/quiz/recall/theme islands
├─ data/            roadmap.ts and roadmap-mlops.ts (syllabus data), subjects, prerequisites
├─ lib/
│  ├─ ingest/       turns the content folder into an ordered nav tree
│  ├─ markdown/     remark/rehype plugins: callouts, wikilinks, math, blockrefs
│  ├─ syllabus/     the topic-to-heading matching engine
│  ├─ store.ts      versioned local-state store (progress, reviews, recall, …)
│  ├─ quiz*.ts      quiz loading, sampling, and grading
│  ├─ recall*.ts    cumulative-recall scheduler and sampler
│  ├─ review.ts     spaced-repetition scheduling over quizzes
│  └─ *.ts          progress, scratchpad, search, toc, seo, theme, section
└─ styles/
scripts/            content sync, note scaffolder, syllabus/prereq/quiz validators
ASSETS/             figure tools: matplotlib plots and HTML schematics, each
                    checked (and safely repaired) before it is written, and a
                    checker for the seaborn snapshots in the lessons
```

## Contributing

Suggestions, corrections, and issues are welcome. If you spot an error in a note
or want to propose a topic, please open an issue or a pull request.

## License

Released under the [MIT License](./LICENSE). The notes and content are original
work written for Cortex.

---

<div align="center">
<sub>Built and maintained as a personal learning project, shared openly with the community.</sub>
</div>
