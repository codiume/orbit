import { describe, expect, it } from 'vitest';

import { parseOptions } from './options';
import type { RobotsOptions } from './types';

describe('valid options', () => {
  it('fills in the defaults', () => {
    expect(parseOptions({})).toEqual({
      rules: [{ userAgent: ['*'], allow: ['/'], disallow: [] }],
      ai: { training: true, search: true },
      contentSignal: {},
      sitemap: undefined
    });
  });

  it('turns single values into lists', () => {
    const { rules, sitemap } = parseOptions({
      rules: [{ userAgent: 'Googlebot', disallow: '/a' }],
      sitemap: '/a.xml'
    });
    expect(rules).toEqual([
      { userAgent: ['Googlebot'], allow: [], disallow: ['/a'] }
    ]);
    expect(sitemap).toEqual(['/a.xml']);
  });

  it('has no sitemap when disabled', () => {
    expect(parseOptions({ sitemap: false }).sitemap).toEqual([]);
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
    [{ sitemaps: '/a.xml' }, 'Unrecognized key', '"sitemaps"']
  ])('rejects %j', (options, message, path) => {
    const parse = () => parseOptions(options as unknown as RobotsOptions);
    expect(parse).toThrow('[astro-seo-robots] Invalid options\n');
    expect(parse).toThrow(message);
    expect(parse).toThrow(path);
  });

  it('reports all the problems at once', () => {
    const options = { ai: false, sitemap: true } as unknown as RobotsOptions;
    expect(() => parseOptions(options)).toThrow(/at ai\n[^]*at sitemap/);
  });
});
