/**
 * Section entrance island.
 *
 * Elements marked `[data-reveal]` fade up once (10px, 0.6s) the first time they
 * enter the viewport; `style="--d:0.08s"` staggers siblings. The hidden start
 * state only applies under `html.js` (set by the inline head script), so pages
 * read normally with JavaScript off, and the CSS turns the effect off entirely
 * for readers who prefer reduced motion. Used sparingly: page sections, never
 * body text inside a lesson.
 */
let io: IntersectionObserver | null = null;

function arm(): void {
  // While the one-time logo intro covers the page (`html.intro`, see the
  // Layout head script), wait for it to lift so the entrance motion is seen.
  if (document.documentElement.classList.contains('intro')) {
    document.addEventListener('cortex:intro-end', arm, { once: true });
    return;
  }
  const pending = [...document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-in)')];
  if (pending.length === 0) return;
  const reduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || typeof IntersectionObserver === 'undefined') {
    pending.forEach((el) => el.classList.add('is-in'));
    return;
  }
  io?.disconnect();
  io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io?.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
  );
  pending.forEach((el) => io!.observe(el));
}

document.addEventListener('astro:page-load', arm);
