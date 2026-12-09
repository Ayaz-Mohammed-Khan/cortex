/**
 * remark plugin: Obsidian callouts (Task 2).
 *
 * Transforms Obsidian's callout blockquotes into the markup the site styles as
 * its callouts ("the desk", `src/styles/cortex/content.css`). Obsidian authors
 * callouts as a blockquote whose first line is a type marker:
 *
 *   > [!TYPE] Optional title on the same line
 *   > body line(s)…
 *
 * It also supports the collapsible markers `[!type]+` / `[!type]-` (the fold
 * state is irrelevant for a static site, so the marker is parsed and dropped),
 * and the single-line form where only a title/marker is present with no body.
 *
 * ## Emitted markup (classes and two inert `data-*` attributes, no handlers)
 *
 *   <blockquote class="callout callout-<type>"
 *               data-callout-title="<title as a slug>"
 *               data-callout-untitled>            <!-- only when no title was written -->
 *     <div class="callout-title"><span class="callout-title-text">Title</span></div>
 *     <div class="callout-body"> …rendered children… </div>   <!-- omitted if empty -->
 *   </blockquote>
 *
 * - `data-callout-title` is the title run through the ingestion `slugify`
 *   ("Where this fits" -> `where-this-fits`), so the stylesheet can give the
 *   two context callouts that open and close every lesson their own look
 *   (a bookmark and a ticket) without the author marking them.
 * - `data-callout-untitled` marks a callout of a known type written without a
 *   title. Its title is still the capitalized type ("Tip"), so the text reads
 *   the same with no stylesheet, but the styles hide it, because the kind's
 *   word label already says "Tip". An unknown type keeps its title visible,
 *   since its label would say "Note".
 *
 * Both attributes are allowed on `<blockquote>` by the sanitize schema
 * (`src/lib/sanitize.ts`); every other wrapper is a plain `<div>`/`<span>`
 * carrying only `class`. The body keeps its original mdast children, so
 * Markdown inside a callout (lists, math, code, bold, wikilinks, …) still
 * renders normally.
 *
 * ## Types
 *
 * `note`, `info`, `tip`, `warning`, `example`, and `important` (a key idea:
 * a definition, a theorem's statement, the one thing to keep). Any other type
 * falls back to `note`.
 *
 * ## The title is the whole marker line
 *
 * As in Obsidian, everything after `[!type]` up to the end of that line is the
 * title, including inline formatting: `> [!important] Intervals are for
 * **parameters**, not statistics` keeps "parameters, not statistics" in the
 * title (bold included) instead of spilling it into the body.
 *
 * ## How it works
 *
 * remark-math parses `$…$` into `inlineMath`/`math` nodes at PARSE time, before
 * this tree transformer runs, so callout bodies containing math are preserved as
 * math nodes. The marker sits at the start of the FIRST text node of a
 * callout's first paragraph. When that line ends inside the same text node, the
 * title is plain text; otherwise the inline nodes that follow, up to the first
 * line break, join the title. Every other child is moved verbatim into the body
 * wrapper.
 */
import { visit } from 'unist-util-visit';
import type { Root, Blockquote, Paragraph, PhrasingContent, Text, RootContent } from 'mdast';
import { slugify } from '../ingest/slug';
/** Canonical callout types we style. Unknown types fall back to "note". */
const KNOWN_TYPES = new Set(['note', 'info', 'tip', 'warning', 'example', 'important']);
/**
 * Marker at the very start of a callout's first paragraph text node:
 *   group 1: type (letters, e.g. "info")
 *   group 2: optional collapse marker `+` / `-` (parsed, then discarded)
 *   group 3: the rest of the marker LINE within this text node = the start of
 *            the title (may be empty)
 *   group 4: everything from the first newline onward = body carried in the
 *            same text node (undefined when the marker line does not end in
 *            this text node)
 */
const CALLOUT_MARKER =
  /^\s*\[!([^\]\n]+)\]([+-]?)[ \t]*([^\n]*)(\n[\s\S]*)?$/;
/** Capitalize the first character (e.g. "example" -> "Example"). */
function capitalize(value: string): string {
  return value.length === 0 ? value : value[0]!.toUpperCase() + value.slice(1);
}
/** The plain text of inline nodes (math contributes its TeX source). */
function plainText(nodes: readonly RootContent[]): string {
  return nodes
    .map((n) => {
      if ('value' in n && typeof n.value === 'string') return n.value;
      if ('children' in n && Array.isArray(n.children)) return plainText(n.children as RootContent[]);
      return '';
    })
    .join('');
}
/** Build a `<div class="…">` container node wrapping the given children. */
function divNode(className: string, children: RootContent[]): RootContent {
  return {
    // The node `type` is arbitrary for a container that carries `hName`;
    // mdast-util-to-hast renders it using `data.hName` + `data.hProperties`.
    type: 'calloutContainer',
    data: { hName: 'div', hProperties: { className: [className] } },
    children,
  } as unknown as RootContent;
}
/** Build the `<div class="callout-title"><span …>Title</span></div>` node. */
function titleNode(children: PhrasingContent[]): RootContent {
  const span = {
    type: 'calloutTitleText',
    data: { hName: 'span', hProperties: { className: ['callout-title-text'] } },
    children,
  } as unknown as RootContent;
  return divNode('callout-title', [span]);
}
/** Trim the outer whitespace of a run of title nodes (inner spacing stays). */
function trimEdges(nodes: PhrasingContent[]): PhrasingContent[] {
  const out = nodes.filter((n) => n.type !== 'text' || n.value.length > 0);
  const first = out[0];
  if (first?.type === 'text') first.value = first.value.replace(/^\s+/, '');
  const last = out[out.length - 1];
  if (last?.type === 'text') last.value = last.value.replace(/\s+$/, '');
  return out.filter((n) => n.type !== 'text' || n.value.length > 0);
}
/**
 * remark plugin factory. Registered in `astro.config.mjs` `remarkPlugins`.
 */
export default function remarkCallouts() {
  return (tree: Root): void => {
    visit(tree, 'blockquote', (node: Blockquote) => {
      const firstChild = node.children[0];
      if (!firstChild || firstChild.type !== 'paragraph') return;
      const paragraph = firstChild as Paragraph;
      const firstInline = paragraph.children[0];
      if (!firstInline || firstInline.type !== 'text') return;
      const match = CALLOUT_MARKER.exec((firstInline as Text).value);
      if (!match) return;
      const rawType = match[1]!.trim();
      const type = rawType.toLowerCase();
      const cssType = KNOWN_TYPES.has(type) ? type : 'note';

      // The title: the rest of the marker line.
      const written: PhrasingContent[] = [{ type: 'text', value: match[3]! }];
      if (match[4] !== undefined) {
        // The line ends inside the marker's text node. `match[4]` starts with
        // that newline; strip it to recover the body's first line, and drop
        // the node when no body text is left in it.
        (firstInline as Text).value = match[4].replace(/^\n/, '');
        if ((firstInline as Text).value.length === 0) paragraph.children.shift();
      } else {
        // The line runs on past the marker's text node (bold, code, or math
        // in the title): every inline node up to the first line break joins
        // the title.
        paragraph.children.shift();
        while (paragraph.children.length > 0) {
          const next = paragraph.children[0]!;
          if (next.type === 'break') {
            paragraph.children.shift();
            break;
          }
          if (next.type === 'text' && next.value.includes('\n')) {
            const cut = next.value.indexOf('\n');
            written.push({ type: 'text', value: next.value.slice(0, cut) });
            next.value = next.value.slice(cut + 1);
            if (next.value.length === 0) paragraph.children.shift();
            break;
          }
          written.push(paragraph.children.shift()!);
        }
      }
      const titleNodes = trimEdges(written);
      const untitled = titleNodes.length === 0;
      const title: PhrasingContent[] = untitled ? [{ type: 'text', value: capitalize(rawType) }] : titleNodes;

      // If the first paragraph is now empty, remove it entirely.
      if (paragraph.children.length === 0) {
        node.children.shift();
      }
      // Whatever remains in the blockquote is the callout body.
      const bodyChildren = [...node.children];
      const newChildren: RootContent[] = [titleNode(title)];
      if (bodyChildren.length > 0) {
        newChildren.push(divNode('callout-body', bodyChildren));
      }
      node.children = newChildren as Blockquote['children'];
      // Tag the blockquote itself so it renders as the callout container.
      node.data = node.data || {};
      const props = ((node.data as { hProperties?: Record<string, unknown> })
        .hProperties ??= {});
      props.className = ['callout', `callout-${cssType}`];
      // `slugify` falls back to "untitled" for a title with no letters or
      // digits; such a title gets no slug rather than a misleading one.
      const plain = plainText(title);
      if (/[\p{L}\p{N}]/u.test(plain)) props.dataCalloutTitle = slugify(plain);
      // A known type's word label names the kind, so a callout written without
      // a title needs no visible "Tip" title as well.
      if (untitled && KNOWN_TYPES.has(type)) props.dataCalloutUntitled = '';
    });
  };
}
