import { expect, it } from 'vitest';

import { AI_CRAWLERS } from './crawlers';

const names = Object.values(AI_CRAWLERS).flat();

it.each(names)('%s is a valid crawler name', (name) => {
  expect(name).toMatch(/^[\w-]+$/);
});

it('lists each crawler once', () => {
  const unique = new Set(names.map((name) => name.toLowerCase()));
  expect(unique.size).toBe(names.length);
});
