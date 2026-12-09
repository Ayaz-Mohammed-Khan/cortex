/**
 * Outbound links used across the UI, kept in one place so the repository can
 * move without hunting for hard-coded URLs.
 *
 * Visitors never write to the content. They can suggest a topic or report an
 * error, and both open a GitHub issue form (`.github/ISSUE_TEMPLATE/`), which
 * the author triages before any lesson is drafted.
 */
export const GITHUB_REPO_URL = 'https://github.com/Ayaz-Mohammed-Khan/cortex';

/** Opens the "Suggest a topic" issue form. */
export const SUGGEST_TOPIC_URL = `${GITHUB_REPO_URL}/issues/new?template=topic-request.yml`;

/** Opens the "Report an error" issue form, pre-filled with the lesson. */
export function reportErrorUrl(lessonTitle: string, route: string): string {
  const title = encodeURIComponent(`Error in "${lessonTitle}"`);
  const lesson = encodeURIComponent(route);
  return `${GITHUB_REPO_URL}/issues/new?template=error-report.yml&title=${title}&lesson=${lesson}`;
}
