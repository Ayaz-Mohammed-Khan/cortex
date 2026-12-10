/**
 * `/llms.txt`: the index of every lesson for AI agents (llmstxt.org format),
 * one section per track in study order, each link to the lesson's `.md` copy.
 * Text shaped by `@/lib/llms`, data from `@/lib/llms-data`; prerendered, so it
 * is rebuilt on every push with the rest of the site.
 */
import type { APIRoute } from 'astro';
import { llmsIndex } from '@/lib/llms';
import { llmsData } from '@/lib/llms-data';

export const prerender = true;

export const GET: APIRoute = async ({ site }) => {
  const origin = (site?.origin ?? 'https://cortex-5om.pages.dev').replace(/\/$/, '');
  const { lessons } = await llmsData();
  const text = llmsIndex({
    origin,
    lessons,
    optional: [
      ['Learning log', `${origin}/log`, "the reader's own activity, kept in their browser"],
      ['Graph of ideas', `${origin}/graph`, 'how the lessons link to each other'],
      ['Every lesson (HTML)', `${origin}/notes`, 'the catalog, filterable by track and level'],
    ],
  });
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
