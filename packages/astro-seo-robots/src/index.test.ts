import type { AstroConfig, IntegrationResolvedRoute } from 'astro';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import robots, { type RobotsOptions } from './index';

let root: string;
const logger = { info: vi.fn(), warn: vi.fn() };

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'astro-seo-robots-'));
  await mkdir(join(root, 'dist'));
});

afterEach(async () => {
  vi.clearAllMocks();
  await rm(root, { recursive: true, force: true });
});

const add = (path: string, content = '') =>
  writeFile(join(root, path), content);

/** Run the integration, and return the content of robots.txt */
async function run(
  options?: RobotsOptions,
  config: Partial<AstroConfig> = {},
  routes: Array<Partial<IntegrationResolvedRoute>> = []
) {
  const { hooks } = robots(options);
  const call = (name: keyof typeof hooks, params: unknown) =>
    (hooks[name] as (params: unknown) => unknown)(params);

  await call('astro:routes:resolved', { routes });
  await call('astro:config:done', {
    config: {
      site: 'https://example.com',
      base: '/',
      integrations: [],
      ...config
    }
  });
  await call('astro:build:done', {
    dir: pathToFileURL(join(root, 'dist/')),
    logger
  });

  const file = join(root, 'dist/robots.txt');
  if (!existsSync(file)) return undefined;
  const content = await readFile(file, 'utf8');
  // Astro empties the build output before each build
  await rm(file);
  return content;
}

it('allows everything by default', async () => {
  expect(await run()).toBe('User-agent: *\nAllow: /\n');
  expect(logger.warn).not.toHaveBeenCalled();
});

it('uses the options and the detected sitemap', async () => {
  await add('dist/sitemap.xml');
  const rules = [{ userAgent: '*', disallow: '/admin/' }];

  expect(await run({ rules })).toBe(
    'User-agent: *\nDisallow: /admin/\n\nSitemap: https://example.com/sitemap.xml\n'
  );
  expect(await run({ rules, sitemap: false })).toBe(
    'User-agent: *\nDisallow: /admin/\n'
  );
});

it('rejects invalid options', async () => {
  const options = { ai: false } as unknown as RobotsOptions;
  await expect(run(options)).rejects.toThrow('Invalid options');
});

it.each(['/docs', '/docs/'])('warns about the base %s', async (base) => {
  await add('dist/sitemap.xml');

  expect(await run({}, { base })).toContain(
    'Sitemap: https://example.com/docs/sitemap.xml\n'
  );
  expect(logger.warn).toHaveBeenCalledWith(
    expect.stringContaining('/docs/robots.txt')
  );
});

describe('existing robots.txt', () => {
  it('keeps the one from the build output', async () => {
    await add('dist/robots.txt', 'mine');

    expect(await run()).toBe('mine');
    expect(logger.warn).toHaveBeenCalledOnce();
  });

  it('keeps the one from an endpoint', async () => {
    expect(await run({}, {}, [{ pattern: '/robots.txt' }])).toBeUndefined();
    expect(logger.warn).toHaveBeenCalledOnce();
  });
});
