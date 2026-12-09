/**
 * `/notes/<track>/<lesson>.md`: one lesson as plain Markdown, for AI agents
 * and anyone who wants the source text (the llmstxt.org convention: the page's
 * URL plus `.md`). A short header places the lesson (subject, track, level,
 * page URL, summary, prerequisites, objectives); the body is the authored
 * Markdown with wikilinks made absolute and figures linked to their optimized
 * images (`@/lib/llms` `lessonMarkdown`). One file per published lesson,
 * prerendered beside its HTML page.
 */
import type { APIRoute } from 'astro';
import { lessonMarkdown } from '@/lib/llms';
import { llmsData } from '@/lib/llms-data';

export const prerender = true;

export async function getStaticPaths() {
  const { lessons } = await llmsData();
  return lessons.map((l) => ({
    params: { slug: l.route.replace(/^\/notes\//, '') },
    props: { route: l.route },
  }));
}

export const GET: APIRoute = async ({ props, site }) => {
  const origin = (site?.origin ?? 'https://cortex-5om.pages.dev').replace(/\/$/, '');
  const { lessons, resolve, imagesFor } = await llmsData();
  const route = (props as { route: string }).route;
  const lesson = lessons.find((l) => l.route === route);
  if (!lesson) return new Response('Not found', { status: 404 });
  return new Response(lessonMarkdown(lesson, origin, resolve, imagesFor(route)), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
};
