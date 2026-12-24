import { z } from 'astro/zod';

import type { RobotsOptions } from './types';

/** Accept a single value or a list, and always return a list */
const list = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (value === undefined ? value : [value].flat()),
    schema
  );

const crawler = z
  .string()
  .regex(
    /^(\*|[\w.-]+)$/,
    'Use the crawler name only, e.g. "Googlebot" and not "Googlebot/2.1"'
  );

// An empty path is valid, and matches nothing
const path = z
  .string()
  .regex(/^([/*][^\s#]*)?$/, 'Paths must start with "/" and be URL-encoded');

const sitemap = z
  .string()
  .refine(
    (url) =>
      /^(\/|https?:\/\/)/.test(url) && URL.canParse(url, 'https://example.com'),
    'Use a full URL, or a path starting with "/"'
  );

const rule = z.strictObject({
  userAgent: list(
    z.array(crawler, 'Add a crawler name, or "*"').min(1, 'Add a crawler name')
  ),
  allow: list(z.array(path).default([])),
  disallow: list(z.array(path).default([])),
  crawlDelay: z.number().min(0).optional()
});

const rules = z.array(rule).superRefine((rules, ctx) => {
  const names = new Set<string>();
  for (const name of rules.flatMap(({ userAgent }) => userAgent)) {
    // Some crawlers only read the first rule matching their name
    if (names.has(name.toLowerCase())) {
      ctx.addIssue(`"${name}" is listed more than once, use a single rule`);
    }
    names.add(name.toLowerCase());
  }
});

const optionsSchema = z.strictObject({
  rules: rules.prefault([{ userAgent: '*', allow: '/' }]),
  ai: z
    .strictObject({
      training: z.boolean().default(true),
      search: z.boolean().default(true)
    })
    .prefault({}),
  contentSignal: z
    .strictObject({
      search: z.boolean().optional(),
      aiInput: z.boolean().optional(),
      aiTrain: z.boolean().optional()
    })
    .prefault({}),
  /** `undefined` to detect it, and an empty list for none */
  sitemap: z.preprocess(
    (value) => (value === false ? [] : value),
    list(z.array(sitemap).optional())
  )
});

export type ParsedOptions = z.output<typeof optionsSchema>;
export type ParsedRule = ParsedOptions['rules'][number];

/** Validate the options, as types aren't checked during build */
export function parseOptions(options: RobotsOptions): ParsedOptions {
  const { data, error } = optionsSchema.safeParse(options);
  if (error) {
    throw new Error(
      `[astro-seo-robots] Invalid options\n${z.prettifyError(error)}`
    );
  }
  return data;
}
