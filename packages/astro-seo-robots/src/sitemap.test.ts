import type {
  AstroConfig,
  AstroIntegrationLogger,
  IntegrationResolvedRoute
} from 'astro';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getSitemaps } from './sitemap';

let dir: string;
const warn = vi.fn();

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'astro-seo-robots-'));
});

afterEach(async () => {
  vi.clearAllMocks();
  await rm(dir, { recursive: true, force: true });
});

const add = (name: string) => writeFile(join(dir, name), '');

function get(
  option?: string[],
  config: Partial<AstroConfig> = {},
  { base = '/', routes = [] as Array<Partial<IntegrationResolvedRoute>> } = {}
) {
  return getSitemaps(option, {
    config: {
      site: 'https://example.com',
      integrations: [],
      ...config
    } as unknown as AstroConfig,
    routes: routes as IntegrationResolvedRoute[],
    dir: pathToFileURL(`${dir}/`),
    base,
    logger: { warn } as unknown as AstroIntegrationLogger
  });
}

describe('detection', () => {
  it('finds nothing without a sitemap', () => {
    expect(get()).toEqual([]);
    expect(get(undefined, { site: undefined })).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('finds a sitemap file, then @astrojs/sitemap', async () => {
    const integrations = [{ name: '@astrojs/sitemap', hooks: {} }];
    expect(get(undefined, { integrations })).toEqual([
      'https://example.com/sitemap-index.xml'
    ]);

    await add('sitemap.xml');
    expect(get(undefined, { integrations })).toEqual([
      'https://example.com/sitemap.xml'
    ]);
  });

  it('finds a sitemap rendered on demand', () => {
    const routes = [{ pattern: '/sitemap.xml' }];
    expect(get(undefined, {}, { routes })).toEqual([
      'https://example.com/sitemap.xml'
    ]);
  });

  it('adds the base', async () => {
    await add('sitemap.xml');
    expect(get(undefined, {}, { base: '/docs/' })).toEqual([
      'https://example.com/docs/sitemap.xml'
    ]);
  });
});

describe('option', () => {
  it('replaces the detected sitemap', async () => {
    await add('sitemap.xml');
    expect(get(['/a.xml', 'https://cdn.example.com/b.xml'])).toEqual([
      'https://example.com/a.xml',
      'https://cdn.example.com/b.xml'
    ]);
    expect(get([])).toEqual([]);
  });

  it('skips paths without a site', () => {
    const sitemaps = ['/a.xml', 'https://example.com/b.xml'];
    expect(get(sitemaps, { site: undefined })).toEqual([
      'https://example.com/b.xml'
    ]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`site`'));
  });
});
