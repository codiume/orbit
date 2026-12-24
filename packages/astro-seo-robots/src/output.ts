import { AI_CRAWLERS } from './crawlers';
import type { ContentSignal, RobotsOptions, RobotsRule } from './types';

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
  if (
    crawlDelay !== undefined &&
    !(Number.isFinite(crawlDelay) && crawlDelay >= 0)
  ) {
    throw new Error(`[astro-seo-robots] Invalid crawl delay "${crawlDelay}"`);
  }
}

/** Configs are often plain JavaScript, where `'no'` would be read as `true` */
function validateFlags(option: string, flags: object) {
  if (typeof flags !== 'object' || flags === null) {
    throw new Error(`[astro-seo-robots] \`${option}\` must be an object`);
  }
  for (const [name, value] of Object.entries(flags)) {
    if (value !== undefined && typeof value !== 'boolean') {
      throw new Error(
        `[astro-seo-robots] \`${option}.${name}\` must be \`true\` or \`false\``
      );
    }
  }
}

function renderContentSignal({ search, aiInput, aiTrain }: ContentSignal) {
  const signals = Object.entries({
    search,
    'ai-input': aiInput,
    'ai-train': aiTrain
  })
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${name}=${value ? 'yes' : 'no'}`);

  return signals.length > 0 ? [`Content-Signal: ${signals.join(', ')}`] : [];
}

function renderRule(rule: RobotsRule, contentSignal: string[] = []) {
  validate(rule);
  const { userAgent, allow, disallow, crawlDelay } = rule;
  const lines = [
    ...toArray(allow).map((path) => `Allow: ${path}`),
    ...toArray(disallow).map((path) => `Disallow: ${path}`.trim())
  ];

  return [
    ...toArray(userAgent).map((name) => `User-agent: ${name}`),
    ...contentSignal,
    // Without a path, the crawler would be read as part of the next rule
    ...(lines.length > 0 ? lines : ['Allow: /']),
    ...(crawlDelay === undefined ? [] : [`Crawl-delay: ${crawlDelay}`])
  ].join('\n');
}

export function renderRules({
  rules = [{ userAgent: '*', allow: '/' }],
  ai = {},
  contentSignal = {}
}: RobotsOptions): string[] {
  validateFlags('ai', ai);
  validateFlags('contentSignal', contentSignal);

  const configured = new Set<string>();
  for (const name of rules.flatMap(({ userAgent }) => toArray(userAgent))) {
    // Some crawlers only read the first rule matching their name
    if (configured.has(name.toLowerCase())) {
      throw new Error(
        `[astro-seo-robots] "${name}" is listed more than once in \`rules\`, keep it in a single rule`
      );
    }
    configured.add(name.toLowerCase());
  }
  // For the same reason, a crawler with its own rule is left out of the AI ones
  const block = (kind: keyof typeof AI_CRAWLERS) => {
    const userAgent = AI_CRAWLERS[kind].filter(
      (name) => !configured.has(name.toLowerCase())
    );
    return ai[kind] === false && userAgent.length > 0
      ? [`# AI ${kind}\n${renderRule({ userAgent, disallow: '/' })}`]
      : [];
  };

  const signal = renderContentSignal(contentSignal);
  // Crawlers without their own rule need one to read the signal from
  const groups =
    signal.length > 0 && !configured.has('*')
      ? [...rules, { userAgent: '*', allow: '/' }]
      : rules;

  return [
    // Repeated, as crawlers with their own rule ignore the `*` one
    ...groups.map((rule) => renderRule(rule, signal)),
    ...block('training'),
    ...block('search')
  ];
}

export function renderRobotsTxt(rules: string[], sitemaps: string[]): string {
  return (
    [...rules, sitemaps.map((url) => `Sitemap: ${url}`).join('\n')]
      .filter(Boolean)
      .join('\n\n') + '\n'
  );
}
