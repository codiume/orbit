import { describe, expect, it } from 'vitest';

import { parseOptions } from './options';
import { renderRobotsTxt, renderRules } from './output';
import type { RobotsOptions } from './types';

const render = (options: RobotsOptions = {}, sitemaps: string[] = []) =>
  renderRobotsTxt(renderRules(parseOptions(options)), sitemaps);

describe('rules', () => {
  it('allows everything by default', () => {
    expect(render()).toBe('User-agent: *\nAllow: /\n');
  });

  it('renders each rule as a group', () => {
    const rules = [
      { userAgent: '*', allow: '/admin/help/', disallow: ['/admin/', '/*?q='] },
      { userAgent: ['AhrefsBot', 'SemrushBot'], disallow: '/', crawlDelay: 0 }
    ];

    expect(render({ rules })).toBe(`User-agent: *
Allow: /admin/help/
Disallow: /admin/
Disallow: /*?q=

User-agent: AhrefsBot
User-agent: SemrushBot
Disallow: /
Crawl-delay: 0
`);
  });

  it('never blocks a crawler because of empty paths', () => {
    expect(
      render({ rules: [{ userAgent: '*', allow: [], disallow: [] }] })
    ).toBe('User-agent: *\nAllow: /\n');
    expect(render({ rules: [{ userAgent: '*', disallow: '' }] })).toBe(
      'User-agent: *\nDisallow:\n'
    );
  });
});

describe('ai', () => {
  it('only blocks the disabled kind of crawlers', () => {
    const training = render({ ai: { training: false } });
    expect(training).toMatch(
      /^User-agent: \*\nAllow: \/\n\n# AI training\n(User-agent: [\w-]+\n)+Disallow: \/\n$/
    );
    expect(training).toContain('User-agent: GPTBot\n');
    expect(training).not.toContain('OAI-SearchBot');

    const search = render({ ai: { training: true, search: false } });
    expect(search).toMatch(
      /\n# AI search\n(User-agent: [\w-]+\n)+Disallow: \/\n$/
    );
    expect(search).toContain('User-agent: OAI-SearchBot\n');
    expect(search).not.toContain('GPTBot');
  });

  it('keeps blocking AI crawlers without other rules', () => {
    expect(render({ rules: [], ai: { training: false } })).toMatch(
      /^# AI training\n/
    );
  });

  it('lets a rule win over the AI options, whatever its case', () => {
    const output = render({
      rules: [{ userAgent: 'gptbot', allow: '/' }],
      ai: { training: false }
    });

    expect(output?.match(/gptbot/gi)).toHaveLength(1);
    expect(output).toContain('User-agent: ClaudeBot\n');
  });
});

describe('contentSignal', () => {
  it('only lists the given signals', () => {
    expect(
      render({
        contentSignal: { aiTrain: false, search: true, aiInput: undefined }
      })
    ).toBe(
      'User-agent: *\nContent-Signal: search=yes, ai-train=no\nAllow: /\n'
    );
    expect(render({ contentSignal: { aiInput: false } })).toContain(
      'Content-Signal: ai-input=no\n'
    );
    expect(render({ contentSignal: {} })).toBe('User-agent: *\nAllow: /\n');
  });

  it('applies to every rule, except blocked AI crawlers', () => {
    const output = render({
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

  it('adds a rule for all crawlers when missing', () => {
    const contentSignal = { aiTrain: false };
    const signal = 'User-agent: *\nContent-Signal: ai-train=no\nAllow: /\n';

    expect(render({ rules: [], contentSignal })).toBe(signal);
    expect(
      render({
        rules: [{ userAgent: 'AhrefsBot', disallow: '/' }],
        contentSignal
      })
    ).toContain(`\n\n${signal}`);
  });
});

describe('sitemaps', () => {
  it('adds them after the rules', () => {
    expect(render({}, ['https://a.com/1.xml', 'https://a.com/2.xml'])).toBe(
      'User-agent: *\nAllow: /\n\nSitemap: https://a.com/1.xml\nSitemap: https://a.com/2.xml\n'
    );
  });
});
