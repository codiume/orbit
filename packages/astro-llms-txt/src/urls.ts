import type { AstroConfig } from 'astro';

// Stands for the missing `site`, and is removed from the generated links
const PLACEHOLDER_ORIGIN = 'https://astro-llms-txt.invalid';

/** `blog/post/index.html` or `blog/post.html` -> `/blog/post` */
export function toPagePath(htmlPath: string): string {
  return `/${htmlPath}`.replace(/(\/index)?\.html$/, '') || '/';
}

export function createUrls({
  site,
  base,
  trailingSlash
}: Pick<AstroConfig, 'site' | 'base' | 'trailingSlash'>) {
  const origin = site ? new URL(site).origin : PLACEHOLDER_ORIGIN;
  const basePath = base.replace(/^\/*|\/*$/g, '');

  const build = (path: string) => {
    const url = new URL(origin);
    // `?` and `#` are escaped by the setter, other characters are encoded
    url.pathname = `${basePath && `/${basePath}`}${path}`.replace(/%/g, '%25');
    // Parentheses would end Markdown links
    url.pathname = url.pathname.replace(/\(/g, '%28').replace(/\)/g, '%29');
    return url;
  };

  const format = (url: URL) =>
    url.origin === PLACEHOLDER_ORIGIN
      ? url.pathname + url.search + url.hash
      : url.href;

  return {
    /** Path of a file, including the base */
    toPathname: (path: string) => build(path).pathname,
    /** Link to a file */
    toUrl: (path: string) => format(build(path)),
    /** Link to a page, following the trailing slash of the built site */
    toPageUrl: (htmlPath: string) => {
      const path = toPagePath(htmlPath);
      const hasSlash =
        trailingSlash === 'always' ||
        (trailingSlash === 'ignore' && /(^|\/)index\.html$/.test(htmlPath));
      return format(build(path !== '/' && hasSlash ? `${path}/` : path));
    },
    /** Resolve a link found in a page */
    resolve: (url: string, pageUrl: string) => {
      // In-page anchors still work in the Markdown version
      if (url.startsWith('#')) return url;
      try {
        return format(new URL(url, new URL(pageUrl, origin)));
      } catch {
        return url;
      }
    }
  };
}
