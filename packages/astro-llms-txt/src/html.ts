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
  'video',
  'audio',
  'button',
  'select',
  'textarea',
  // Checkboxes are kept, they are used by GFM task lists
  'input:not([type="checkbox"])',
  'img[src^="data:"]',
  // Starlight links next to headings
  '.sl-anchor-link'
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
  // Tags such as `<noscript><img></noscript>` end the head early, the parser
  // then moves the remaining ones to the body
  const metas = selectAll('head > meta, body > meta', tree);

  const metaAll = (key: string) =>
    metas
      .filter(({ properties }) =>
        [properties.name, properties.property].some(
          (name) => String(name).toLowerCase() === key
        )
      )
      .map(({ properties }) =>
        String(properties.content ?? '')
          .replace(/\s+/g, ' ')
          .trim()
      );
  const meta = (key: string) => metaAll(key)[0] || undefined;

  // A delay without a target only reloads the page
  const isRedirect = metas.some(
    ({ properties }) =>
      /^refresh$/i.test(String(properties.httpEquiv)) &&
      !/^[\s\d.;,]*$/.test(String(properties.content ?? ''))
  );

  // Directives of all robots tags are combined, a layout and a page can both
  // set one. Compare them whole, `max-image-preview:none` doesn't hide the page
  const robots = metaAll('robots')
    .join(',')
    .toLowerCase()
    .split(/\s*,\s*/);

  return {
    tree,
    title: text(select('head > title, body > title', tree)),
    siteName: meta('og:site_name'),
    description: meta('description') ?? meta('og:description'),
    skip: isRedirect || robots.includes('noindex') || robots.includes('none')
  };
}

function normalizeCode(pre: Element) {
  const code = pre.children.find(
    (child): child is Element =>
      child.type === 'element' && child.tagName === 'code'
  );
  if (!code) return;

  // Shiki sets the language on <pre>, Markdown tools expect it on <code>
  if (pre.properties.dataLanguage) {
    code.properties.className = [`language-${pre.properties.dataLanguage}`];
  }

  // Expressive Code uses a block per line, and empty ones hold a line break
  const lines = code.children.filter((child) => child.type === 'element');
  if (lines.length > 0 && lines.every(({ tagName }) => tagName === 'div')) {
    const value = lines
      .map((line) => toString(line).replace(/\n$/, ''))
      .join('\n');
    code.children = [{ type: 'text', value }];
  }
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
    } else if (node.tagName === 'math') {
      // Markdown has no equivalent for MathML, keep the TeX source
      const tex = select('annotation[encoding="application/x-tex"]', node);
      if (tex) {
        node.tagName = 'code';
        node.properties = {};
        node.children = [{ type: 'text', value: toString(tex).trim() }];
      }
    }
  });

  // Runs once ignored elements are gone, for example icons inside links
  visit(tree, 'element', (node, index, parent) => {
    if (node.tagName === 'pre') {
      normalizeCode(node);
    } else if (node.tagName === 'a' && !text(node) && !select('img', node)) {
      const label = String(node.properties.ariaLabel ?? '').trim();
      if (label) {
        node.children = [{ type: 'text', value: label }];
      } else if (parent && index !== undefined) {
        parent.children.splice(index, 1);
        return [SKIP, index];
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

// Comments and scripts are matched first, to skip the tags they contain
const HEAD_END =
  /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1\s*>|<\/head\s*>|<body\b/gi;

/** Insert tags before `</head>`, leaving the rest of the document untouched */
export function injectHead(html: string, tree: Root, tags: string[]): string {
  const missing = tags.filter((tag) => !html.includes(tag));
  const end = select('head', tree)?.position?.end.offset;
  if (missing.length === 0 || end === undefined) return html;

  const start = end - '</head>'.length;
  // The head can end before its closing tag, which can also be omitted
  const boundary = [...html.slice(start).matchAll(HEAD_END)].find(([match]) =>
    /^<(\/head|body)/i.test(match)
  );
  const index = boundary?.[0].startsWith('</') ? start + boundary.index : end;
  return html.slice(0, index) + missing.join('') + html.slice(index);
}
