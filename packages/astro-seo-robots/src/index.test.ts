import type { AstroConfig, IntegrationResolvedRoute } from 'astro';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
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

async function add(path: string, content = '') {
  await mkdir(dirname(join(root, path)), { recursive: true });
  await writeFile(join(root, path), content);
}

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

const sitemapIntegration = [{ name: '@astrojs/sitemap', hooks: {} }];

describe('rules', () => {
  it('allows everything by default', async () => {
    expect(await run()).toBe('User-agent: *\nAllow: /\n');
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it('renders each rule as a group', async () => {
    const rules = [
      { userAgent: '*', allow: '/admin/help/', disallow: ['/admin/', '/*?q='] },
      { userAgent: ['AhrefsBot', 'SemrushBot'], disallow: '/', crawlDelay: 0 }
    ];

    expect(await run({ rules })).toBe(`User-agent: *
Allow: /admin/help/
Disallow: /admin/
Disallow: /*?q=

User-agent: AhrefsBot
User-agent: SemrushBot
Disallow: /
Crawl-delay: 0
`);
  });

  it('never blocks a crawler because of empty paths', async () => {
    expect(
      await run({ rules: [{ userAgent: '*', allow: [], disallow: [] }] })
    ).toBe('User-agent: *\nAllow: /\n');
    expect(await run({ rules: [{ userAgent: '*', disallow: '' }] })).toBe(
      'User-agent: *\nDisallow:\n'
    );
  });
});

describe('ai', () => {
  it('only blocks the disabled kind of crawlers', async () => {
    const training = await run({ ai: { training: false } });
    expect(training).toMatch(
      /^User-agent: \*\nAllow: \/\n\n# AI training\n(User-agent: [\w-]+\n)+Disallow: \/\n$/
    );
    expect(training).toContain('User-agent: GPTBot\n');
    expect(training).not.toContain('OAI-SearchBot');

    const search = await run({ ai: { training: true, search: false } });
    expect(search).toMatch(
      /\n# AI search\n(User-agent: [\w-]+\n)+Disallow: \/\n$/
    );
    expect(search).toContain('User-agent: OAI-SearchBot\n');
    expect(search).not.toContain('GPTBot');
  });

  it('keeps blocking AI crawlers without other rules', async () => {
    expect(await run({ rules: [], ai: { training: false } })).toMatch(
      /^# AI training\n/
    );
  });

  it('lets a rule win over the AI options, whatever its case', async () => {
    const output = await run({
      rules: [{ userAgent: 'gptbot', allow: '/' }],
      ai: { training: false }
    });

    expect(output?.match(/gptbot/gi)).toHaveLength(1);
    expect(output).toContain('User-agent: ClaudeBot\n');
  });
});

describe('contentSignal', () => {
  it('only lists the given signals', async () => {
    expect(
      await run({
        contentSignal: { aiTrain: false, search: true, aiInput: undefined }
      })
    ).toBe(
      'User-agent: *\nContent-Signal: search=yes, ai-train=no\nAllow: /\n'
    );
    expect(await run({ contentSignal: { aiInput: false } })).toContain(
      'Content-Signal: ai-input=no\n'
    );
    expect(await run({ contentSignal: {} })).toBe('User-agent: *\nAllow: /\n');
  });

  it('applies to every rule, except blocked AI crawlers', async () => {
    const output = await run({
      rules: [
        { userAgent: '*', disallow: '/admin/' },
        { userAgent: 'Googlebot', disallow: '/drafts/' }
      ],
      ai: { training: false },
      contentSignal: { aiTrain: false }
    });

    expect(output).toMatch(`User-agent: *
Content-Signal: ai-train=no
Disallow: /admin/

User-agent: Googlebot
Content-Signal: ai-train=no
Disallow: /drafts/

# AI training
`);
    expect(output?.match(/Content-Signal/g)).toHaveLength(2);
  });

  it('adds a rule for all crawlers when missing', async () => {
    const contentSignal = { aiTrain: false };
    const signal = 'User-agent: *\nContent-Signal: ai-train=no\nAllow: /\n';

    expect(await run({ rules: [], contentSignal })).toBe(signal);
    expect(
      await run({
        rules: [{ userAgent: 'AhrefsBot', disallow: '/' }],
        contentSignal
      })
    ).toContain(`\n\n${signal}`);
  });
});

describe('invalid options', () => {
  const rule = (rule: object) => ({ rules: [{ userAgent: '*', ...rule }] });

  it.each([
    [
      rule({ userAgent: undefined }),
      'Add a crawler name',
      'rules[0].userAgent'
    ],
    [rule({ userAgent: [] }), 'Add a crawler name', 'rules[0].userAgent'],
    [rule({ userAgent: 'Googlebot/2.1' }), 'crawler name only', 'userAgent[0]'],
    [
      rule({ userAgent: 'a\nDisallow: /' }),
      'crawler name only',
      'userAgent[0]'
    ],
    [rule({ disallow: 'admin' }), 'must start with "/"', 'disallow[0]'],
    [rule({ disallow: ['/', '/a#b'] }), 'must start with "/"', 'disallow[1]'],
    [rule({ allow: '/a\nDisallow: /' }), 'must start with "/"', 'allow[0]'],
    [rule({ crawlDelay: -1 }), 'expected number to be >=0', 'crawlDelay'],
    [rule({ crawlDelay: NaN }), 'expected number', 'crawlDelay'],
    [rule({ crawlDelay: Infinity }), 'expected number', 'crawlDelay'],
    [rule({ Disallow: '/' }), 'Unrecognized key: "Disallow"', 'rules[0]'],
    [
      { rules: [{ userAgent: '*' }, { userAgent: '*' }] },
      '"*" is listed',
      'rules'
    ],
    [{ rules: [{ userAgent: ['a', 'A'] }] }, '"A" is listed', 'rules'],
    [{ ai: false }, 'expected object', 'ai'],
    [{ ai: { training: 'no' } }, 'expected boolean', 'ai.training'],
    [{ contentSignal: null }, 'expected object', 'contentSignal'],
    [{ contentSignal: { aiTrain: 'no' } }, 'expected boolean', 'aiTrain'],
    [{ contentSignal: { 'ai-train': false } }, '"ai-train"', 'contentSignal'],
    [{ sitemap: true }, 'expected string', 'sitemap[0]'],
    [{ sitemap: '' }, 'Use a full URL', 'sitemap[0]'],
    [{ sitemap: ['/a.xml', 'https://'] }, 'Use a full URL', 'sitemap[1]'],
    [{ sitemaps: '/a.xml' }, 'Unrecognized key: "sitemaps"', '']
  ])('rejects %j', async (options, message, path) => {
    const error = await run(options as unknown as RobotsOptions).catch(
      (error: Error) => error.message
    );
    expect(error).toContain('[astro-seo-robots] Invalid options\n');
    expect(error).toContain(message);
    expect(error).toContain(path);
  });

  it('reports all the problems at once', async () => {
    const options = { ai: false, sitemap: true } as unknown as RobotsOptions;
    await expect(run(options)).rejects.toThrow(/at ai\n[^]*at sitemap/);
  });
});

describe('sitemap', () => {
  it('finds a sitemap file, then @astrojs/sitemap', async () => {
    const integrations = sitemapIntegration;
    expect(await run({}, { integrations })).toContain(
      '\n\nSitemap: https://example.com/sitemap-index.xml\n'
    );

    await add('dist/sitemap.xml');
    expect(await run({}, { integrations })).toContain(
      'Sitemap: https://example.com/sitemap.xml\n'
    );
  });

  it('finds a sitemap rendered on demand', async () => {
    expect(await run({}, {}, [{ pattern: '/sitemap.xml' }])).toContain(
      'Sitemap: https://example.com/sitemap.xml\n'
    );
  });

  it.each(['/docs', '/docs/'])('adds the base %s', async (base) => {
    await add('dist/sitemap.xml');

    expect(await run({}, { base })).toContain(
      'Sitemap: https://example.com/docs/sitemap.xml\n'
    );
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('/docs/robots.txt')
    );
  });

  it('uses the given sitemaps', async () => {
    await add('dist/sitemap.xml');

    expect(
      await run({ sitemap: ['/a.xml', 'https://cdn.example.com/b.xml'] })
    ).toContain(
      '\n\nSitemap: https://example.com/a.xml\nSitemap: https://cdn.example.com/b.xml\n'
    );
    expect(await run({ sitemap: false })).not.toContain('Sitemap');
    expect(await run({ sitemap: [] })).not.toContain('Sitemap');
  });

  it('skips paths without a site', async () => {
    const sitemap = ['/a.xml', 'https://example.com/b.xml'];
    const output = await run({ sitemap }, { site: undefined });

    expect(output).toContain('\n\nSitemap: https://example.com/b.xml\n');
    expect(output).not.toContain('a.xml');
    expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('`site`'));
  });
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
