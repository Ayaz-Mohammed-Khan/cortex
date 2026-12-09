/**
 * Cumulative-recall island (roadmap landing page).
 *
 * Where the "Review due today" card (see `review-due.ts`) resurfaces single
 * notes you got shaky on, this card runs the complementary habit: at the end of
 * a study WINDOW it pulls a small, interleaved set drawn from ALL the topics you
 * covered in that window and asks you to recall across them at once. Weekly
 * cycles keep the last few days coherent; a rolling monthly sweep knits the
 * whole last month back together. The scheduling is decided entirely by the
 * pure, read-only module `@/lib/recall`; the stratified cross-note question set
 * is built by `@/lib/recall-sample`. This island is only the surface.
 *
 * It owns the card rendered by `index.astro` (`[data-recall-card]`):
 *
 *   - hides the card entirely when nothing (weekly or monthly) is pending,
 *   - otherwise shows a weekly section (topic count + question estimate +
 *     "Start" button) and/or a monthly section, and
 *   - when two or more weeklies have stacked up (`isLagging()`) it flips the
 *     card into an amber PRIORITY state with a "you're N weeks behind" nudge.
 *
 * Starting a recall opens an UNTIMED cross-note stepper in a native `<dialog>`
 * (`[data-recall-dialog]`), reusing the GLOBAL `.quiz-*` stepper classes and the
 * exact one-question-at-a-time pick-and-advance UX from `quiz.ts` — but with no
 * timer, no deadline, and NO attempt/review/progress persistence. Each question
 * carries a "From: Topic" source label so the reader knows which note it tests.
 * The session ends with a score card plus a per-topic breakdown; completing a
 * cycle marks ONLY that recall cycle done (weekly `cycleEnd` appended to
 * `recallWeeklyDone`, or `recallMonthlyDone` timestamped) — recall never touches
 * progress, spaced-repetition review, or graded attempts.
 *
 * Island pattern: delegated click handling bound once on `document`, re-synced
 * on `astro:page-load` so it survives View Transitions, kept live via the
 * store's change events (`onRecallChange`). All DOM/storage access is
 * SSR-guarded by the `typeof document !== 'undefined'` block at the foot.
 */

import {
  pendingWeeklies,
  pendingMonthly,
  onRecallChange,
  type WeeklyCycle,
} from '@/lib/recall';
import {
  sampleRecall,
  WEEKLY_SAMPLE,
  MONTHLY_SAMPLE,
  type SampledQuestion,
  type SampleOptions,
} from '@/lib/recall-sample';
import { update } from '@/lib/store';
import type { Quiz } from '@/lib/quiz';

const WRAP = '[data-recall-card]';

/** Route -> Quiz, read once from the page's emitted `data-recall-banks` blob. */
let banks = new Map<string, Quiz>();
/** Route -> display label, read from the shared review-labels map. */
let labels: Record<string, string> = {};


/** Read the serialized `route -> Quiz` map, or an empty map on any failure. */
function readBanks(): Map<string, Quiz> {
  const el = document.querySelector<HTMLScriptElement>('[data-recall-banks]');
  if (!el) return new Map();
  try {
    const parsed = JSON.parse(el.textContent || '{}') as unknown;
    if (!parsed || typeof parsed !== 'object') return new Map();
    const out = new Map<string, Quiz>();
    for (const [route, quiz] of Object.entries(parsed as Record<string, Quiz>)) {
      if (quiz && Array.isArray(quiz.questions) && quiz.questions.length > 0) {
        out.set(route, quiz);
      }
    }
    return out;
  } catch {
    return new Map();
  }
}

/** Read the shared route -> label map emitted for the review card. */
function readLabels(): Record<string, string> {
  const el = document.querySelector<HTMLScriptElement>('[data-rm-review-labels]');
  if (!el) return {};
  try {
    const parsed = JSON.parse(el.textContent || '{}') as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

/** A short, human label for a route (falls back to the last path segment). */
function labelFor(route: string): string {
  if (labels[route]) return labels[route]!;
  const seg = route.split('/').filter(Boolean).pop() ?? route;
  return seg.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Escape text for safe insertion into innerHTML. */
function escapeHtml(s: string): string {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

/**
 * Allow a small, safe subset of inline formatting authors use in questions:
 * `code` spans (backticks) become <code>. Everything else is escaped first, so
 * no raw HTML from the quiz file can execute. (Mirrors `quiz.ts`'s `fmt`.)
 */
function fmt(s: string): string {
  return escapeHtml(s).replace(/`([^`]+)`/g, '<code>$1</code>');
}

/**
 * Estimate how many questions a session over `routes` will hold, without
 * committing to a particular random draw: the sampler caps at `opts.max` and
 * never pads, so the count is `min(max, sum of per-topic picks)`, where a topic
 * contributes up to `perTopic` but no more than it actually has. Only routes
 * that have a quiz in the banks map count. Used for the card's "~N questions".
 */
function estimateCount(routes: string[], opts: SampleOptions): number {
  let total = 0;
  for (const route of routes) {
    const quiz = banks.get(route);
    if (!quiz) continue;
    total += Math.min(opts.perTopic, quiz.questions.length);
  }
  return Math.min(opts.max, total);
}

/** How many of `routes` actually have a quiz in the banks (contribute topics). */
function topicsWithQuiz(routes: string[]): number {
  let n = 0;
  for (const route of routes) if (banks.has(route)) n += 1;
  return n;
}

// ----------------------------------------------------------------------------
// Card sync
// ----------------------------------------------------------------------------

/** Fill the card from the current pending state, or hide it when nothing is due. */
function sync(): void {
  const wrap = document.querySelector<HTMLElement>(WRAP);
  if (!wrap) return;

  // Only count cycles the reader can actually act on — those whose topics
  // still have a quiz to recall from. A cycle whose notes all lost their quiz
  // is not something the reader can clear, so it must not inflate the backlog
  // count or the "behind" message (the card can only start actionable cycles).
  const actionableWeeklies = pendingWeeklies().filter((c) => topicsWithQuiz(c.routes) > 0);
  const monthly = pendingMonthly();

  // The oldest actionable weekly is the one we surface first.
  const oldestWeekly = actionableWeeklies[0] ?? null;
  const monthlyRoutes = monthly ? monthly.routes.filter((r) => banks.has(r)) : [];
  const hasMonthly = monthlyRoutes.length > 0;

  if (!oldestWeekly && !hasMonthly) {
    wrap.hidden = true;
    wrap.classList.remove('recall-lagging');
    wrap.removeAttribute('data-recall-lagging');
    return;
  }
  wrap.hidden = false;

  // --- Lagging / priority state (two or more ACTIONABLE weeklies pending). ---
  // Derived from the actionable set, not the raw schedule, so the count the
  // reader sees always matches the number of cycles they can clear.
  const lagging = actionableWeeklies.length >= 2;
  const laggingMsg = wrap.querySelector<HTMLElement>('[data-recall-lagging-msg]');
  if (lagging) {
    wrap.classList.add('recall-lagging');
    wrap.setAttribute('data-recall-lagging', '');
    if (laggingMsg) {
      const n = actionableWeeklies.length;
      laggingMsg.hidden = false;
      laggingMsg.textContent = `Priority: you're ${n} week${n === 1 ? '' : 's'} behind on recall. Clear the oldest first.`;
    }
  } else {
    wrap.classList.remove('recall-lagging');
    wrap.removeAttribute('data-recall-lagging');
    if (laggingMsg) {
      laggingMsg.hidden = true;
      laggingMsg.textContent = '';
    }
  }

  // --- Weekly section --------------------------------------------------------
  const weeklySection = wrap.querySelector<HTMLElement>('[data-recall-weekly]');
  if (weeklySection) {
    if (oldestWeekly) {
      weeklySection.hidden = false;
      const topics = topicsWithQuiz(oldestWeekly.routes);
      const est = estimateCount(oldestWeekly.routes, WEEKLY_SAMPLE);
      const topicsEl = weeklySection.querySelector<HTMLElement>('[data-recall-weekly-topics]');
      const estEl = weeklySection.querySelector<HTMLElement>('[data-recall-weekly-est]');
      const startEl = weeklySection.querySelector<HTMLButtonElement>('[data-recall-weekly-start]');
      if (topicsEl) topicsEl.textContent = `${topics} topic${topics === 1 ? '' : 's'}`;
      if (estEl) estEl.textContent = `~${est} question${est === 1 ? '' : 's'}`;
      // Pin the exact cycle being offered onto the button so a store change
      // between render and click cannot start the wrong cycle.
      if (startEl) startEl.dataset.cycleEnd = String(oldestWeekly.cycleEnd);
    } else {
      weeklySection.hidden = true;
    }
  }

  // --- Monthly section -------------------------------------------------------
  const monthlySection = wrap.querySelector<HTMLElement>('[data-recall-monthly]');
  if (monthlySection) {
    if (hasMonthly) {
      monthlySection.hidden = false;
      const topics = monthlyRoutes.length;
      const est = estimateCount(monthlyRoutes, MONTHLY_SAMPLE);
      const topicsEl = monthlySection.querySelector<HTMLElement>('[data-recall-monthly-topics]');
      const estEl = monthlySection.querySelector<HTMLElement>('[data-recall-monthly-est]');
      if (topicsEl) topicsEl.textContent = `${topics} topic${topics === 1 ? '' : 's'}`;
      if (estEl) estEl.textContent = `~${est} question${est === 1 ? '' : 's'}`;
    } else {
      monthlySection.hidden = true;
    }
  }
}

// ----------------------------------------------------------------------------
// Session modal
// ----------------------------------------------------------------------------

/** Which kind of recall a live session is running. */
type RecallKind = 'weekly' | 'monthly';

/** The active recall session, or null when the dialog is closed/idle. */
interface Session {
  kind: RecallKind;
  /** The weekly cycle boundary to mark done on completion (weekly only). */
  cycleEnd?: number;
  /** The interleaved cross-note question set. */
  questions: SampledQuestion[];
  /** Index of the question being shown. */
  index: number;
  /** Per-question outcome: true = correct (or self-graded "got it"). */
  outcomes: boolean[];
}

let session: Session | null = null;

function dialog(): HTMLDialogElement | null {
  return document.querySelector<HTMLDialogElement>('[data-recall-dialog]');
}
function modal(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-recall-modal]');
}

/** The modal header (reuses the global quiz header markup/classes). */
const ARROW = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

/** The session header, as in the approved design (mirrors `quiz.ts`). */
function headHtml(position: string): string {
  const kind = session?.kind === 'monthly' ? 'Monthly sweep' : 'Weekly recall';
  return (
    '<div class="ses-h">' +
    `<div class="ses-ti"><span class="label">${escapeHtml(kind)} · untimed · does not change review dates</span>` +
    '<h2 class="ses-name">Mixed recall</h2></div>' +
    `<div class="ses-meta"><span class="label">Untimed</span><span class="label">${escapeHtml(position)}</span></div>` +
    '<button type="button" class="ib quiz-close" data-recall-close aria-label="Close">' +
    '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
    '</div>'
  );
}

/** One thin bar per question: right, wrong, current, or to come. */
function progressHtml(): string {
  if (!session) return '';
  const bars = session.questions
    .map((_, k) => {
      const cls = k < session!.index ? (session!.outcomes[k] ? 'ok' : 'no') : k === session!.index ? 'cur' : '';
      return `<i class="${cls}"></i>`;
    })
    .join('');
  return `<div class="ses-pills" aria-hidden="true">${bars}</div>`;
}

/** Index of the picked, not yet checked option. */
let picked: number | null = null;

/** Render the current question (or the score card when past the end). */
function render(): void {
  const m = modal();
  if (!session || !m) return;
  if (session.index >= session.questions.length) {
    renderScore(m);
    return;
  }
  const q = session.questions[session.index]!;
  const total = session.questions.length;
  picked = null;

  // "From: Topic", the one piece unique to a cross-lesson session.
  const source = `<span class="from recall-source"><span class="sw"></span>From: ${escapeHtml(q.sourceLabel)}</span>`;
  const scenario =
    'scenario' in q && q.scenario
      ? `<blockquote class="quiz-scenario"><b>Scenario.</b> ${fmt(q.scenario)}</blockquote>`
      : '';
  let body = source + scenario + `<h3 class="ses-q">${fmt(q.question)}</h3>`;

  if (q.type === 'card') {
    const note = q.explanation ?? '';
    body +=
      '<p class="ses-hint" data-recall-card-hint>Answer in your head or out loud, then reveal.</p>' +
      '<div class="quiz-card-answer fb" data-recall-card-answer hidden role="status">' +
      `<b>Model answer.</b> ${fmt(q.answer)}` +
      (note ? `<div class="mis">${fmt(note)}</div>` : '') +
      '</div>' +
      '<div class="rv-act" data-recall-reveal-row>' +
      '<button type="button" class="btn pri lg" data-recall-flip>Reveal the answer</button>' +
      '<span class="ses-keys">Space to reveal</span></div>' +
      '<div class="rv-act" data-recall-grade hidden>' +
      '<button type="button" class="btn lg" data-recall-grade-val="0">I missed it</button>' +
      '<button type="button" class="btn lg" data-recall-grade-val="1">Partly</button>' +
      '<button type="button" class="btn pri lg" data-recall-grade-val="1">I knew it</button>' +
      '<span class="ses-keys">Keys 1, 2, 3</span></div>';
  } else {
    const opts = q.options
      .map(
        (o, k) =>
          `<button type="button" class="quiz-opt" data-recall-opt="${k}" aria-pressed="false">` +
          `<span class="quiz-mk">${k + 1}</span><span>${fmt(o)}</span></button>`,
      )
      .join('');
    body +=
      `<div class="quiz-opts" role="group" aria-label="Answer options">${opts}</div>` +
      '<div class="rv-act">' +
      '<button type="button" class="btn pri lg" data-recall-check disabled>Check answer</button>' +
      `<button type="button" class="btn lg" data-recall-skip>I don't know</button>` +
      `<span class="ses-keys">Keys 1 to ${Math.min(9, q.options.length)}, then Enter</span></div>`;
  }

  m.innerHTML =
    headHtml(`Question ${session.index + 1} of ${total}`) +
    progressHtml() +
    `<div class="ses-b quiz-body">${body}</div>` +
    '<p class="ses-foot">Recall checks that ideas still connect after time apart. It never changes progress or review dates.</p>';
}

/** Render the final score card plus the per-topic breakdown. */
function renderScore(m: HTMLElement): void {
  if (!session) return;

  // Mark the cycle done: the ONLY store write recall ever makes. No progress,
  // review, or attempt slices are touched.
  markCycleDone(session);

  const total = session.questions.length;
  const correct = session.outcomes.filter(Boolean).length;
  const kindLabel = session.kind === 'weekly' ? 'Weekly recall' : 'Monthly sweep';

  // Per-topic breakdown: correct / total grouped by the question's source note,
  // in first-seen order so the list reads in the order topics appeared.
  const order: string[] = [];
  const tally = new Map<string, { correct: number; total: number }>();
  session.questions.forEach((q, k) => {
    const key = q.sourceLabel;
    let row = tally.get(key);
    if (!row) {
      row = { correct: 0, total: 0 };
      tally.set(key, row);
      order.push(key);
    }
    row.total += 1;
    if (session!.outcomes[k]) row.correct += 1;
  });
  const weak = order.filter((label) => {
    const row = tally.get(label)!;
    return row.correct < row.total;
  });
  const msg =
    weak.length === 0
      ? `${kindLabel} is marked done. Everything still connects.`
      : `${kindLabel} is marked done. Weak spots: ${weak.slice(0, 3).join(', ')}${weak.length > 3 ? ', and more' : ''}.`;
  const breakdown =
    '<ul class="recall-breakdown">' +
    order
      .map((label) => {
        const row = tally.get(label)!;
        const ok = row.correct === row.total;
        return (
          `<li class="recall-breakdown-row${ok ? ' is-ok' : ''}">` +
          `<span class="recall-breakdown-topic">${escapeHtml(label)}</span>` +
          `<span class="recall-breakdown-score">${row.correct}/${row.total}</span>` +
          '</li>'
        );
      })
      .join('') +
    '</ul>';

  m.innerHTML =
    headHtml('Finished') +
    '<div class="ses-b res">' +
    `<span class="label">${escapeHtml(kindLabel)} complete</span>` +
    `<div class="res-score">${correct}<small> of ${total}</small></div>` +
    `<p class="res-v ${weak.length ? 'no' : 'ok'}">${escapeHtml(msg)}</p>` +
    breakdown +
    '<div class="rv-act"><button type="button" class="btn pri lg" data-recall-close>Back to My learning</button></div>' +
    '</div>';
}

/** Pick an option; checking is a separate step. */
function pickOption(optBtn: HTMLElement): void {
  const m = modal();
  if (!session || !m) return;
  const q = session.questions[session.index]!;
  if (q.type === 'card' || session.outcomes[session.index] !== undefined) return;
  picked = Number(optBtn.dataset.recallOpt);
  m.querySelectorAll<HTMLElement>('[data-recall-opt]').forEach((btn) => {
    const on = Number(btn.dataset.recallOpt) === picked;
    btn.setAttribute('aria-pressed', String(on));
    btn.classList.toggle('is-picked', on);
  });
  m.querySelector('[data-recall-check]')?.removeAttribute('disabled');
}

/** Check the picked option (or "I don't know") and explain it, as in the design. */
function checkAnswer(skip = false): void {
  const m = modal();
  if (!session || !m) return;
  const q = session.questions[session.index]!;
  if (q.type === 'card' || session.outcomes[session.index] !== undefined) return;
  if (!skip && picked === null) return;
  const right = !skip && picked === q.answer;
  session.outcomes[session.index] = right;
  m.querySelectorAll<HTMLButtonElement>('[data-recall-opt]').forEach((b) => {
    const k = Number(b.dataset.recallOpt);
    b.disabled = true;
    b.classList.toggle('is-correct', k === q.answer);
    b.classList.toggle('is-wrong', !right && k === picked);
  });
  const last = session.index + 1 >= session.questions.length;
  const row = m.querySelector('.ses-b .rv-act');
  row?.insertAdjacentHTML(
    'beforebegin',
    '<div class="fb" role="status">' +
      `<b>${right ? 'Correct.' : skip ? 'The answer is marked.' : 'Not quite.'}</b> ${fmt(q.explanation)}` +
      (q.misconception ? `<div class="mis">${fmt(q.misconception)}</div>` : '') +
      '</div>',
  );
  if (row) {
    row.innerHTML =
      `<button type="button" class="btn pri lg" data-recall-next>${last ? 'See result' : 'Next question'}${ARROW}</button>` +
      '<span class="ses-keys">Enter to continue</span>';
    row.querySelector<HTMLButtonElement>('[data-recall-next]')?.focus();
  }
}

/**
 * Persist the completed cycle. Weekly appends its `cycleEnd` to
 * `recallWeeklyDone` (the store dedupes on save); monthly stamps
 * `recallMonthlyDone` with the current time. Idempotent: if the dialog's score
 * card re-renders, the dedupe/overwrite keeps the slice stable.
 */
function markCycleDone(s: Session): void {
  if (s.kind === 'weekly') {
    if (typeof s.cycleEnd !== 'number') return;
    const cycleEnd = s.cycleEnd;
    update((doc) => ({
      ...doc,
      recallWeeklyDone: [...doc.recallWeeklyDone, cycleEnd],
    }));
  } else {
    update((doc) => ({ ...doc, recallMonthlyDone: Date.now() }));
  }
}

/** Build and open an untimed recall session over `routes` for `kind`. */
function startSession(kind: RecallKind, routes: string[], cycleEnd?: number): void {
  const opts = kind === 'weekly' ? WEEKLY_SAMPLE : MONTHLY_SAMPLE;
  const usable = routes.filter((r) => banks.has(r));
  const { questions } = sampleRecall(usable, banks, labelFor, opts);
  if (questions.length === 0) return; // nothing to recall — leave the card as-is

  session = {
    kind,
    ...(typeof cycleEnd === 'number' ? { cycleEnd } : {}),
    questions,
    index: 0,
    outcomes: [],
  };
  render();
  if (!dialog()?.open) dialog()?.showModal();
}

/** Start the pending WEEKLY recall for the given cycle boundary. */
function startWeekly(cycleEnd: number): void {
  const cycle: WeeklyCycle | undefined = pendingWeeklies().find((c) => c.cycleEnd === cycleEnd);
  if (!cycle) {
    // The offered cycle is gone (store changed under us) — re-sync and bail.
    sync();
    return;
  }
  startSession('weekly', cycle.routes, cycle.cycleEnd);
}

/** Start the pending MONTHLY sweep. */
function startMonthly(): void {
  const monthly = pendingMonthly();
  if (!monthly) {
    sync();
    return;
  }
  startSession('monthly', monthly.routes);
}

/** Flip a self-grade card to reveal the model answer and the grade buttons. */
function flipCard(): void {
  const m = modal();
  if (!m) return;
  m.querySelector('[data-recall-card-answer]')?.removeAttribute('hidden');
  m.querySelector('[data-recall-card-hint]')?.remove();
  m.querySelector('[data-recall-reveal-row]')?.remove();
  const grade = m.querySelector<HTMLElement>('[data-recall-grade]');
  grade?.removeAttribute('hidden');
  grade?.querySelector<HTMLButtonElement>('.btn.pri')?.focus();
}

/** Record a self-grade outcome and advance. */
function gradeCard(got: boolean): void {
  if (!session) return;
  session.outcomes[session.index] = got;
  session.index += 1;
  render();
}

// ----------------------------------------------------------------------------
// Delegated events
// ----------------------------------------------------------------------------

/** Delegated click handling for every recall control. */
function onClick(event: MouseEvent): void {
  const target = event.target as Element | null;
  if (!target) return;

  const weeklyStart = target.closest<HTMLElement>('[data-recall-weekly-start]');
  if (weeklyStart) {
    event.preventDefault();
    startWeekly(Number(weeklyStart.dataset.cycleEnd));
    return;
  }
  if (target.closest('[data-recall-monthly-start]')) {
    event.preventDefault();
    startMonthly();
    return;
  }
  if (target.closest('[data-recall-close]')) {
    dialog()?.close();
    return;
  }
  const opt = target.closest<HTMLElement>('[data-recall-opt]');
  if (opt) {
    pickOption(opt);
    return;
  }
  if (target.closest('[data-recall-check]')) {
    checkAnswer();
    return;
  }
  if (target.closest('[data-recall-skip]')) {
    checkAnswer(true);
    return;
  }
  if (target.closest('[data-recall-next]')) {
    if (session) {
      session.index += 1;
      render();
    }
    return;
  }
  if (target.closest('[data-recall-flip]')) {
    flipCard();
    return;
  }
  const grade = target.closest<HTMLElement>('[data-recall-grade-val]');
  if (grade) {
    gradeCard(grade.dataset.recallGradeVal === '1');
    return;
  }
}

/**
 * Keyboard answering, as in the design: digits pick an option or grade a
 * revealed card, Enter checks or continues, Space reveals a card.
 */
function onKeydown(event: KeyboardEvent): void {
  const dlg = dialog();
  if (!dlg || !dlg.open || event.metaKey || event.ctrlKey || event.altKey) return;
  const el = event.target as HTMLElement | null;
  if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
  if (/^[1-9]$/.test(event.key)) {
    const n = Number(event.key) - 1;
    const grades = dlg.querySelector<HTMLElement>('[data-recall-grade]:not([hidden])');
    const target = grades
      ? grades.querySelectorAll<HTMLButtonElement>('[data-recall-grade-val]')[n]
      : dlg.querySelectorAll<HTMLButtonElement>('[data-recall-opt]')[n];
    if (target && !target.disabled) {
      event.preventDefault();
      target.click();
    }
    return;
  }
  if (event.key === 'Enter' && el?.tagName !== 'BUTTON') {
    const go = dlg.querySelector<HTMLButtonElement>('[data-recall-next]') ?? dlg.querySelector<HTMLButtonElement>('[data-recall-check]');
    if (go && !go.disabled) {
      event.preventDefault();
      go.click();
    }
    return;
  }
  if (event.key === ' ' && el?.tagName !== 'BUTTON') {
    const flip = dlg.querySelector<HTMLButtonElement>('[data-recall-flip]');
    if (flip) {
      event.preventDefault();
      flip.click();
    }
  }
}

/** Close on a backdrop click (native dialog reports target === dialog). */
function onDialogClick(event: MouseEvent): void {
  const dlg = dialog();
  if (dlg && event.target === dlg) dlg.close();
}

/**
 * The dialog closed (Esc, backdrop, close button, or Done). Drop the session
 * state so a reopen starts fresh, and re-sync the card: a just-completed cycle
 * is now done, so its section should disappear (or the whole card hide).
 */
function onDialogClose(): void {
  session = null;
  sync();
}

if (typeof document !== 'undefined') {
  const init = (): void => {
    banks = readBanks();
    labels = readLabels();
    const dlg = dialog();
    // Re-bind the dialog-scoped listeners each init: a View Transition can swap
    // the dialog element, and these are cheap/idempotent on a fresh node.
    dlg?.addEventListener('click', onDialogClick);
    dlg?.addEventListener('close', onDialogClose);
    sync();
  };
  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKeydown);
  document.addEventListener('astro:page-load', init);
  onRecallChange(sync);
  init();
}

export {};
