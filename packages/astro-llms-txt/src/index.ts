import type {
  AstroConfig,
  AstroIntegration,
  IntegrationResolvedRoute
} from 'astro';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { extractContent, injectHead, parseHtml, toMarkdown } from './html';
import {
  createMatcher,
  renderLlmsFullTxt,
  renderLlmsTxt,
  renderPage
} from './output';
import type { LlmsTxtOptions, Page } from './types';
import { createUrls, toPagePath } from './urls';

export type { LlmsTxtOptions, LlmsTxtSection } from './types';

const INTEGRATION_NAME = 'astro-llms-txt' as const;

/**
 * Astro integration that generates `llms.txt`, `llms-full.txt` and a Markdown
 * version of each prerendered page
 * @param options - configuration options
 * @returns AstroIntegration - The configured Astro integration
 */
function Plugin(options: LlmsTxtOptions = {}): AstroIntegration {
  const {
    include,
    exclude,
    sections,
    contentSelector,
    ignoreSelectors,
    llmsTxt = true,
    llmsFullTxt = true,
    markdownPages = true,
    injectLinks = true
  } = options;
  let config: AstroConfig;
  let onDemandEndpoints: IntegrationResolvedRoute[] = [];

  return {
    name: INTEGRATION_NAME,
    hooks: {
      'astro:config:done': ({ config: cfg }) => {
        config = cfg;
      },
      'astro:routes:resolved': ({ routes }) => {
        // Limited to endpoints serving these file types, so that a catch-all
        // such as `[...path].ts` doesn't disable the integration
        onDemandEndpoints = routes.filter(
          ({ type, isPrerendered, pattern }) =>
            type === 'endpoint' && !isPrerendered && /\.(md|txt)$/.test(pattern)
        );
      },
      'astro:build:done': async ({ dir, assets, logger }) => {
        const outDir = fileURLToPath(dir);
        const publicDir = fileURLToPath(config.publicDir);
        const urls = createUrls(config);
        const isIncluded = include ? createMatcher(include) : () => true;
        const isExcluded = exclude ? createMatcher(exclude) : () => false;

        if (!config.site) {
          logger.warn(
            'Set the `site` option in your Astro config to generate absolute links'
          );
        }

        // Every file generated from a route: pages, endpoints and redirects
        const routeFiles = new Set(
          [...assets.values()].flat().map((url) => fileURLToPath(url))
        );

        /** Write a file, unless it's already provided by the user */
        const write = async (path: string, content: string) => {
          const file = join(outDir, path);
          if (
            routeFiles.has(file) ||
            existsSync(join(publicDir, path)) ||
            // Static files are served before on-demand routes
            onDemandEndpoints.some(({ patternRegex }) =>
              patternRegex.test(`/${path}`)
            )
          ) {
            logger.warn(`Skipped ${path}, your project already provides it`);
            return;
          }
          await mkdir(dirname(file), { recursive: true });
          await writeFile(file, content, 'utf8');
        };

        const htmlFiles = [...routeFiles]
          .filter((file) => file.endsWith('.html') && existsSync(file))
          .map((file) => {
            const htmlPath = relative(outDir, file).replace(/\\/g, '/');
            return { file, htmlPath, path: toPagePath(htmlPath) };
          })
          // Keep the output stable, with parents before their children
          .sort((a, b) => (a.path < b.path ? -1 : 1));

        const pages: Page[] = [];
        let home: ReturnType<typeof parseHtml> | undefined;

        for (const { file, htmlPath, path } of htmlFiles) {
          if (path === '/404' || path === '/500') continue;

          const isPage = isIncluded(path) && !isExcluded(path);
          // The home page is always read, it describes the site
          if (!isPage && path !== '/') continue;

          const html = await readFile(file, 'utf8');
          const parsed = parseHtml(html);
          if (path === '/') home = parsed;
          if (!isPage || parsed.skip) continue;

          const markdownPath = path === '/' ? '/index.md' : `${path}.md`;

          if (injectLinks) {
            const tags = [
              markdownPages &&
                `<link rel="alternate" type="text/markdown" href="${urls.toPathname(markdownPath)}">`,
              llmsTxt &&
                `<link rel="describedby" type="text/plain" href="${urls.toPathname('/llms.txt')}">`
            ].filter((tag) => tag !== false);
            const updated = injectHead(html, parsed.tree, tags);
            if (updated !== html) await writeFile(file, updated, 'utf8');
          }

          const pageUrl = urls.toPageUrl(htmlPath);
          const { heading, root } = extractContent(parsed.tree, {
            contentSelector,
            ignoreSelectors,
            resolveUrl: (url) => urls.resolve(url, pageUrl)
          });
          const page: Page = {
            path,
            url: pageUrl,
            markdownUrl: urls.toUrl(markdownPath),
            title: heading ?? parsed.title ?? path,
            description: parsed.description,
            // Not needed when only the list of links is generated
            content: markdownPages || llmsFullTxt ? toMarkdown(root) : ''
          };
          pages.push(page);

          if (markdownPages) {
            await write(markdownPath.slice(1), renderPage(page));
          }
        }

        if (pages.length === 0) {
          logger.warn('No prerendered pages found, nothing was generated');
          return;
        }

        const site = {
          title:
            options.title ??
            home?.siteName ??
            home?.title ??
            (config.site ? new URL(config.site).hostname : 'Documentation'),
          description: options.description ?? home?.description,
          details: options.details
        };

        if (llmsTxt) {
          await write(
            'llms.txt',
            renderLlmsTxt(site, pages, {
              sections,
              markdownLinks: markdownPages
            })
          );
        }
        if (llmsFullTxt) {
          await write('llms-full.txt', renderLlmsFullTxt(site, pages));
        }

        logger.info(
          `Processed ${pages.length} ${pages.length === 1 ? 'page' : 'pages'}`
        );
      }
    }
  };
}

export default Plugin;
