import { AI_CRAWLERS } from './crawlers';
import type { RobotsOptions, RobotsRule } from './types';

const toArray = <T>(value: T | T[] | undefined): T[] =>
  value === undefined ? [] : ([value].flat() as T[]);

function validate({ userAgent, allow, disallow, crawlDelay }: RobotsRule) {
  const userAgents = toArray(userAgent);
  if (userAgents.length === 0) {
    throw new Error('[astro-seo-robots] A rule is missing its `userAgent`');
  }
  for (const name of userAgents) {
    // `Googlebot/2.1` or a full user agent string never match a crawler
    if (!/^(\*|[\w.-]+)$/.test(name)) {
      throw new Error(
        `[astro-seo-robots] Invalid user agent "${name}", use the crawler name only, e.g. "Googlebot"`
      );
    }
  }
  for (const path of [...toArray(allow), ...toArray(disallow)]) {
    // An empty path is valid, and matches nothing
    if (!/^([/*][^\s#]*)?$/.test(path)) {
      throw new Error(
        `[astro-seo-robots] Invalid path "${path}", it must start with "/" and be URL-encoded`
      );
    }
  }
  if (crawlDelay !== undefined && !(crawlDelay >= 0)) {
    throw new Error(`[astro-seo-robots] Invalid crawl delay "${crawlDelay}"`);
  }
}

function renderRule(rule: RobotsRule) {
  validate(rule);
  const { userAgent, allow, disallow, crawlDelay } = rule;
  const lines = [
    ...toArray(allow).map((path) => `Allow: ${path}`),
    ...toArray(disallow).map((path) => `Disallow: ${path}`.trim())
  ];

  return [
    ...toArray(userAgent).map((name) => `User-agent: ${name}`),
    ...(lines.length > 0 ? lines : ['Allow: /']),
    ...(crawlDelay === undefined ? [] : [`Crawl-delay: ${crawlDelay}`])
  ].join('\n');
}

export function renderRules({
  rules = [{ userAgent: '*', allow: '/' }],
  ai = {}
}: RobotsOptions): string[] {
  // Crawlers combine the rules matching their name, so a crawler with its own
  // rule is left out of the AI ones
  const configured = new Set(
    rules.flatMap(({ userAgent }) =>
      toArray(userAgent).map((name) => name.toLowerCase())
    )
  );
  const block = (kind: keyof typeof AI_CRAWLERS) => {
    const userAgent = AI_CRAWLERS[kind].filter(
      (name) => !configured.has(name.toLowerCase())
    );
    return ai[kind] === false && userAgent.length > 0
      ? [`# AI ${kind}\n${renderRule({ userAgent, disallow: '/' })}`]
      : [];
  };

  return [...rules.map(renderRule), ...block('training'), ...block('search')];
}

export function renderRobotsTxt(rules: string[], sitemaps: string[]): string {
  return (
    [...rules, sitemaps.map((url) => `Sitemap: ${url}`).join('\n')]
      .filter(Boolean)
      .join('\n\n') + '\n'
  );
}
