import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const option = z.object({
  name: z.string(),
  text: z.string(),
  example: z.string().optional()
});

// What the pages say about each package. Versions and AI prompts are not here:
// lib/source.ts reads them from the package itself.
const packages = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/packages' }),
  schema: z.strictObject({
    group: z.enum([
      'Search and sharing',
      'Speed and analytics',
      'Server',
      'Interface'
    ]),
    /** Friendly name, for the sets only. */
    nickname: z.string(),
    /** What it does in a few words, for the page title. */
    title: z.string(),
    summary: z.string(),
    usage: z.array(z.object({ title: z.string(), code: z.string() })).min(1),
    options: z
      .object({
        title: z.string(),
        groups: z.array(z.object({ title: z.string(), items: z.array(option) }))
      })
      .optional(),
    related: z.array(reference('packages')).min(1)
  })
});

export const collections = { packages };
