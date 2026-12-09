/**
 * `/llms-full.txt`: every lesson's Markdown copy in one file, in study order,
 * for agents that want the whole course in context at once. The same text as
 * the per-lesson `.md` copies (`@/lib/llms` `lessonMarkdown`), joined after
 * the `/llms.txt` preamble. Prerendered on every build.
 */
import type { APIRoute } from 'astro';
import { llmsFull } from '@/lib/llms';
import { llmsData } from '@/lib/llms-data';

export const prerender = true;

export const GET: APIRoute = async ({ site }) => {
  const origin = (site?.origin ?? 'https://cortex-5om.pages.dev').replace(/\/$/, '');
  const { lessons, resolve, imagesFor } = await llmsData();
  const text = llmsFull({ origin, lessons, optional: [] }, resolve, imagesFor);
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
