import type {
  AstroConfig,
  AstroIntegration,
  IntegrationResolvedRoute
} from 'astro';
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { renderRobotsTxt, renderRules } from './output';
import type { RobotsOptions } from './types';

export type { ContentSignal, RobotsOptions, RobotsRule } from './types';

const INTEGRATION_NAME = 'astro-seo-robots' as const;
const SITEMAP_FILES = ['sitemap-index.xml', 'sitemap.xml'];

/**
 * Astro integration that generates a `robots.txt`
 * @param options - configuration options
 * @returns AstroIntegration - The configured Astro integration
 */
function Plugin(options: RobotsOptions = {}): AstroIntegration {
  let config: AstroConfig;
  let rules: string[];
  let routes: IntegrationResolvedRoute[] = [];

  return {
    name: INTEGRATION_NAME,
    hooks: {
      'astro:config:done': ({ config: cfg }) => {
        config = cfg;
        // Report invalid options right away, in dev too
        rules = renderRules(options);
      },
      'astro:routes:resolved': ({ routes: resolved }) => {
        routes = resolved;
      },
      'astro:build:done': async ({ dir, logger }) => {
        const file = new URL('robots.txt', dir);
        const hasRoute = (path: string) =>
          routes.some(({ pattern }) => pattern === path);

        // On-demand endpoints have no file, e.g. `[file].txt.ts`
        const hasEndpoint = routes.some(
          ({ type, isPrerendered, pattern, patternRegex }) =>
            type === 'endpoint' &&
            !isPrerendered &&
            pattern.endsWith('.txt') &&
            patternRegex.test('/robots.txt')
        );

        // Includes the public folder, already copied to the build output
        if (hasRoute('/robots.txt') || hasEndpoint || existsSync(file)) {
          logger.warn(
            'Skipped robots.txt, your project already provides it. Remove it to use this integration'
          );
          return;
        }

        const base = config.base.replace(/\/*$/, '/');
        if (base !== '/') {
          logger.warn(
            `Crawlers only read robots.txt at the root of a domain, make sure it's not served from ${base}robots.txt`
          );
        }

        const findSitemap = () => {
          const name = SITEMAP_FILES.find(
            (name) => existsSync(new URL(name, dir)) || hasRoute(`/${name}`)
          );
          // Its file doesn't exist yet when it comes after this integration
          const isPlanned = config.integrations.some(
            ({ name }) => name === '@astrojs/sitemap'
          );
          return name ?? (isPlanned ? SITEMAP_FILES[0] : undefined);
        };

        let sitemaps: string[] = [];
        if (options.sitemap === undefined) {
          const name = findSitemap();
          if (name) sitemaps = [`${base}${name}`];
        } else if (options.sitemap !== false) {
          sitemaps = [options.sitemap].flat();
        }

        const urls = sitemaps.filter((url) => URL.canParse(url, config.site));
        if (urls.length < sitemaps.length) {
          logger.warn(
            'Set the `site` option in your Astro config to add your sitemap, its URL must be absolute'
          );
        }

        await writeFile(
          fileURLToPath(file),
          renderRobotsTxt(
            rules,
            urls.map((url) => new URL(url, config.site).href)
          ),
          'utf8'
        );
        logger.info('Generated robots.txt');
      }
    }
  };
}

export default Plugin;
