import { describe, expect, it } from 'vitest';

import { toAbsoluteUrl } from './url';

describe('toAbsoluteUrl', () => {
  const site = new URL('https://example.com');

  it('should resolve relative URLs against the site', () => {
    expect(toAbsoluteUrl('/about/', site)).toBe('https://example.com/about/');
  });

  it('should keep absolute URLs', () => {
    const url = 'https://other.com/about';
    expect(toAbsoluteUrl(url, site)).toBe(url);
    expect(toAbsoluteUrl(new URL(url))).toBe(url);
  });

  it('should keep relative URLs when the site is not set', () => {
    expect(toAbsoluteUrl('/about/')).toBe('/about/');
  });
});
