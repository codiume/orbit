/**
 * Search engines expect absolute URLs. Resolve relative ones against the
 * `site` option of the Astro config, or keep them as-is when it's not set
 */
export function toAbsoluteUrl(url: string | URL, site?: URL): string {
  return URL.canParse(url, site) ? new URL(url, site).href : String(url);
}
