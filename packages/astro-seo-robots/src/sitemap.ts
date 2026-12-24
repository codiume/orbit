import type {
  AstroConfig,
  AstroIntegrationLogger,
  IntegrationResolvedRoute
} from 'astro';
import { existsSync } from 'node:fs';

import type { RobotsOptions } from './types';

const SITEMAP_FILES = ['sitemap-index.xml', 'sitemap.xml'];

interface Project {
  config: AstroConfig;
  routes: IntegrationResolvedRoute[];
  /** Build output */
  dir: URL;
  /** With a trailing slash */
  base: string;
  logger: AstroIntegrationLogger;
}

/** Find the sitemap of the project, if it has one */
function detectSitemap({ config, routes, dir, base }: Project): string[] {
  const existing = SITEMAP_FILES.find(
    (name) =>
      existsSync(new URL(name, dir)) ||
      routes.some(({ pattern }) => pattern === `/${name}`)
  );
  // Its file doesn't exist yet when it comes after this integration
  const isPlanned = config.integrations.some(
    ({ name }) => name === '@astrojs/sitemap'
  );
  const name = existing ?? (isPlanned ? SITEMAP_FILES[0] : undefined);

  return name ? [`${base}${name}`] : [];
}

/** Get the absolute URLs of the sitemaps, detected unless set in the options */
export function getSitemaps(
  option: RobotsOptions['sitemap'],
  project: Project
): string[] {
  if (option === false) return [];

  const { config, logger } = project;
  const sitemaps =
    option === undefined ? detectSitemap(project) : [option].flat();
  const urls = sitemaps.filter((url) => URL.canParse(url, config.site));
  if (urls.length < sitemaps.length) {
    logger.warn(
      'Set the `site` option in your Astro config to add your sitemap, its URL must be absolute'
    );
  }

  return urls.map((url) => new URL(url, config.site).href);
}
