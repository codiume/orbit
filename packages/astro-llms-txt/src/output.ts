import picomatch from 'picomatch';
import type { LlmsTxtSection, Page } from './types';

export interface SiteInfo {
  title: string;
  description?: string;
  details?: string;
}

/** Match any of the patterns, except the ones starting with `!` */
export function createMatcher(patterns: string | string[]) {
  const globs = [patterns].flat();
  if (globs.length === 0) return () => false;

  const compile = (list: string[]) =>
    // Page paths always start with a slash, don't require it in patterns
    picomatch(
      list.map((glob) => glob.replace(/^!?\/*/, '/')),
      { dot: true }
    );

  const included = globs.filter((glob) => !glob.startsWith('!'));
  const excluded = globs.filter((glob) => glob.startsWith('!'));
  const isIncluded = included.length > 0 ? compile(included) : () => true;
  const isExcluded = excluded.length > 0 ? compile(excluded) : () => false;

  return (path: string) => isIncluded(path) && !isExcluded(path);
}

/** `getting-started` -> `Getting started` */
function humanize(segment: string) {
  const words = segment.replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function groupPages(
  pages: Page[],
  sections: LlmsTxtSection[] = []
): Array<{ title: string; pages: Page[] }> {
  const matchers = sections.map(({ title, include }) => ({
    title,
    isMatch: createMatcher(include)
  }));

  // Segments having nested pages, `/about` alone doesn't deserve a section
  const parents = new Set(
    pages
      .filter(({ path }) => path.split('/').length > 2)
      .map(({ path }) => path.split('/')[1])
  );

  const groups = new Map<string, Page[]>(
    // Keep the configured order
    sections.map(({ title }) => [title, []])
  );

  for (const page of pages) {
    const segment = page.path.split('/')[1] ?? '';
    const title =
      matchers.find(({ isMatch }) => isMatch(page.path))?.title ??
      (parents.has(segment) ? humanize(segment) : 'Pages');
    const group = groups.get(title);
    if (group) group.push(page);
    else groups.set(title, [page]);
  }

  return (
    [...groups]
      .map(([title, pages]) => ({ title, pages }))
      .filter(({ pages }) => pages.length > 0)
      // The spec gives a special meaning to "Optional", which comes last
      .sort(
        (a, b) =>
          Number(a.title === 'Optional') - Number(b.title === 'Optional')
      )
  );
}

function renderHeader({ title, description, details }: SiteInfo) {
  const summary = description?.replace(/\s+/g, ' ').trim();
  return [`# ${title}`, summary && `> ${summary}`, details?.trim()]
    .filter(Boolean)
    .join('\n\n');
}

export function renderLlmsTxt(
  site: SiteInfo,
  pages: Page[],
  {
    sections,
    markdownLinks
  }: { sections?: LlmsTxtSection[]; markdownLinks: boolean }
): string {
  const groups = groupPages(pages, sections).map(({ title, pages }) => {
    const links = pages.map((page) => {
      const label = page.title.replace(/[\\[\]]/g, '\\$&');
      const url = markdownLinks ? page.markdownUrl : page.url;
      return `- [${label}](${url})${page.description ? `: ${page.description}` : ''}`;
    });
    return `## ${title}\n\n${links.join('\n')}`;
  });

  return [renderHeader(site), ...groups].join('\n\n') + '\n';
}

export function renderPage({ title, description, url, content }: Page) {
  // JSON strings are valid YAML strings
  const frontmatter = [
    `title: ${JSON.stringify(title)}`,
    description && `description: ${JSON.stringify(description)}`,
    `url: ${JSON.stringify(url)}`
  ].filter(Boolean);

  return `---\n${frontmatter.join('\n')}\n---\n\n${content}\n`;
}

export function renderLlmsFullTxt(site: SiteInfo, pages: Page[]): string {
  return [renderHeader(site) + '\n', ...pages.map(renderPage)].join('\n');
}
