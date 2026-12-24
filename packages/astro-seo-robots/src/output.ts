import { AI_CRAWLERS } from './crawlers';
import type { ParsedOptions, ParsedRule } from './options';

function renderContentSignal({
  search,
  aiInput,
  aiTrain
}: ParsedOptions['contentSignal']) {
  const signals = Object.entries({
    search,
    'ai-input': aiInput,
    'ai-train': aiTrain
  })
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${name}=${value ? 'yes' : 'no'}`);

  return signals.length > 0 ? [`Content-Signal: ${signals.join(', ')}`] : [];
}

function renderRule(
  { userAgent, allow, disallow, crawlDelay }: ParsedRule,
  contentSignal: string[] = []
) {
  const lines = [
    ...allow.map((path) => `Allow: ${path}`),
    ...disallow.map((path) => `Disallow: ${path}`.trim())
  ];

  return [
    ...userAgent.map((name) => `User-agent: ${name}`),
    ...contentSignal,
    // Without a path, the crawler would be read as part of the next rule
    ...(lines.length > 0 ? lines : ['Allow: /']),
    ...(crawlDelay === undefined ? [] : [`Crawl-delay: ${crawlDelay}`])
  ].join('\n');
}

export function renderRules({
  rules,
  ai,
  contentSignal
}: ParsedOptions): string[] {
  const configured = new Set(
    rules.flatMap(({ userAgent }) =>
      userAgent.map((name) => name.toLowerCase())
    )
  );
  const block = (kind: keyof typeof AI_CRAWLERS) => {
    // A crawler with its own rule only follows that one
    const userAgent = AI_CRAWLERS[kind].filter(
      (name) => !configured.has(name.toLowerCase())
    );
    return !ai[kind] && userAgent.length > 0
      ? [
          `# AI ${kind}\n${renderRule({ userAgent, allow: [], disallow: ['/'] })}`
        ]
      : [];
  };

  const signal = renderContentSignal(contentSignal);
  // Crawlers without their own rule need one to read the signal from
  const groups =
    signal.length > 0 && !configured.has('*')
      ? [...rules, { userAgent: ['*'], allow: ['/'], disallow: [] }]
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
