import type { Element, Root } from 'hast';
import { select, selectAll } from 'hast-util-select';
import { toString } from 'hast-util-to-string';
import rehypeParse from 'rehype-parse';
import rehypeRemark from 'rehype-remark';
import remarkGfm from 'remark-gfm';
import remarkStringify from 'remark-stringify';
import { unified } from 'unified';
import { SKIP, visit } from 'unist-util-visit';

// Elements that carry no meaningful content once converted to Markdown
const IGNORED_SELECTORS = [
  '[data-llms-ignore]',
  '[aria-hidden="true"]',
  'script',
  'style',
  'noscript',
  'template',
  'nav',
  'svg',
  'canvas',
  'iframe',
  'button',
  'select',
  'textarea',
  // Checkboxes are kept, they are used by GFM task lists
  'input:not([type="checkbox"])',
  'img[src^="data:"]'
];

// Site-wide chrome, only relevant when a page has no content element
const BODY_SELECTORS = ['body > header', 'body > footer'];

const parser = unified().use(rehypeParse);
const converter = unified()
  .use(rehypeRemark)
  .use(remarkGfm)
  .use(remarkStringify, { bullet: '-', rule: '-' });

export interface ParsedHtml {
  tree: Root;
  /** Content of the `<title>` tag */
  title?: string;
  siteName?: string;
  description?: string;
  /** The page is a redirect, or opted out of indexing */
  skip: boolean;
}

export interface ExtractOptions {
  /** Resolve links and image sources found in the page */
  resolveUrl: (url: string) => string;
  contentSelector?: string;
  ignoreSelectors?: string[];
}

const text = (node: Element | undefined) =>
  (node && toString(node).replace(/\s+/g, ' ').trim()) || undefined;

export function parseHtml(html: string): ParsedHtml {
  const tree = parser.parse(html);
  const metas = selectAll('head > meta', tree);

  const meta = (key: string) => {
    const node = metas.find(({ properties }) =>
      [properties.name, properties.property].some(
        (name) => String(name).toLowerCase() === key
      )
    );
    return (
      String(node?.properties.content ?? '')
        .replace(/\s+/g, ' ')
        .trim() || undefined
    );
  };

  const isRedirect = metas.some(({ properties }) =>
    /^refresh$/i.test(String(properties.httpEquiv))
  );

  // Compare whole directives, `max-image-preview:none` doesn't hide the page
  const robots = (meta('robots') ?? '').toLowerCase().split(/\s*,\s*/);

  return {
    tree,
    title: text(select('head > title', tree)),
    siteName: meta('og:site_name'),
    description: meta('description') ?? meta('og:description'),
    skip: isRedirect || robots.includes('noindex') || robots.includes('none')
  };
}

/** Find the main content of a page, and clean it up */
export function extractContent(
  tree: Root,
  { resolveUrl, contentSelector, ignoreSelectors = [] }: ExtractOptions
): { heading?: string; root: Root } {
  const main =
    (contentSelector && select(contentSelector, tree)) || select('main', tree);
  const ignored = [
    ...IGNORED_SELECTORS,
    ...ignoreSelectors,
    ...(main ? [] : BODY_SELECTORS)
  ];

  // Selectors are matched on the whole document, so that they can rely on
  // ancestors of the content element
  const removed = new Set<Element>(selectAll(ignored.join(','), tree));

  visit(tree, 'element', (node, index, parent) => {
    if (parent && index !== undefined && removed.has(node)) {
      parent.children.splice(index, 1);
      return [SKIP, index];
    }

    const { properties } = node;
    if (node.tagName === 'a' && properties.href) {
      properties.href = resolveUrl(String(properties.href));
    } else if (node.tagName === 'img' && properties.src) {
      properties.src = resolveUrl(String(properties.src));
    } else if (node.tagName === 'pre' && properties.dataLanguage) {
      // Shiki sets the language on <pre>, Markdown tools expect it on <code>
      const code = node.children.find(
        (child): child is Element =>
          child.type === 'element' && child.tagName === 'code'
      );
      if (code) {
        code.properties.className = [`language-${properties.dataLanguage}`];
      }
    }
  });

  // The content element itself, or one of its ancestors, can be ignored
  const content = main ?? select('body', tree);
  let isAttached = false;
  visit(tree, 'element', (node) => {
    if (node === content) isAttached = true;
    return !isAttached;
  });
  const root: Root = {
    type: 'root',
    children: content && isAttached ? [content] : []
  };
  const heading = text(select('h1', root) ?? select('h1', tree));

  return { heading, root };
}

export function toMarkdown(root: Root): string {
  return converter.stringify(converter.runSync(root)).trim();
}

/** Insert tags before `</head>`, leaving the rest of the document untouched */
export function injectHead(html: string, tree: Root, tags: string[]): string {
  const missing = tags.filter((tag) => !html.includes(tag));
  const end = select('head', tree)?.position?.end.offset;
  if (missing.length === 0 || end === undefined) return html;

  const start = end - '</head>'.length;
  // The closing tag can be omitted in HTML
  const index = /^<\/head>$/i.test(html.slice(start, end)) ? start : end;
  return html.slice(0, index) + missing.join('') + html.slice(index);
}
