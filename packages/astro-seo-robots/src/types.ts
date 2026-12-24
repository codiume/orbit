export interface RobotsRule {
  /** Crawler name(s) the rule applies to, `*` for the ones without a rule */
  userAgent: string | string[];
  /** Path(s) that can be crawled, e.g. `/admin/public/` */
  allow?: string | string[];
  /** Path(s) that can't be crawled, e.g. `/admin/` */
  disallow?: string | string[];
  /** Seconds between requests. Ignored by Google, among others */
  crawlDelay?: number;
}

export interface RobotsOptions {
  /**
   * Rules for crawlers.
   * @default [{ userAgent: '*', allow: '/' }]
   */
  rules?: RobotsRule[];
  /** Set to `false` to block AI crawlers from the whole site */
  ai?: {
    /**
     * Crawlers collecting content to train AI models, e.g. `GPTBot`.
     * @default true
     */
    training?: boolean;
    /**
     * Crawlers indexing content for AI search, e.g. `OAI-SearchBot`.
     * @default true
     */
    search?: boolean;
  };
  /**
   * Sitemap URL(s) or path(s), or `false` to leave them out.
   * @default the sitemap found in the project
   */
  sitemap?: string | string[] | false;
}
