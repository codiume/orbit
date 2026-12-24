import type {
  AstroConfig,
  AstroIntegration,
  IntegrationResolvedRoute
} from 'astro';
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { parseOptions, type ParsedOptions } from './options';
import { renderRobotsTxt, renderRules } from './output';
import { getSitemaps } from './sitemap';
import type { RobotsOptions } from './types';

export type { ContentSignal, RobotsOptions, RobotsRule } from './types';

const INTEGRATION_NAME = 'astro-seo-robots' as const;

/**
 * Astro integration that generates a `robots.txt`
 * @param options - configuration options
 * @returns AstroIntegration - The configured Astro integration
 */
function Plugin(options: RobotsOptions = {}): AstroIntegration {
  let config: AstroConfig;
  let parsed: ParsedOptions;
  let routes: IntegrationResolvedRoute[] = [];

  return {
    name: INTEGRATION_NAME,
    hooks: {
      'astro:config:done': ({ config: cfg }) => {
        config = cfg;
        // Report invalid options right away, in dev too
        parsed = parseOptions(options);
      },
      'astro:routes:resolved': ({ routes: resolved }) => {
        routes = resolved;
      },
      'astro:build:done': async ({ dir, logger }) => {
        const file = new URL('robots.txt', dir);
        const hasRoute = routes.some(
          ({ pattern }) => pattern === '/robots.txt'
        );

        // Includes the public folder, already copied to the build output
        if (hasRoute || existsSync(file)) {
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

        const sitemaps = getSitemaps(parsed.sitemap, {
          config,
          routes,
          dir,
          base,
          logger
        });
        await writeFile(
          fileURLToPath(file),
          renderRobotsTxt(renderRules(parsed), sitemaps),
          'utf8'
        );
        logger.info('Generated robots.txt');
      }
    }
  };
}

export default Plugin;
