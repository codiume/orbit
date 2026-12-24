/** Without `allow` and `disallow`, everything can be crawled */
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

export interface ContentSignal {
  /** Build a search index, and show links and short excerpts */
  search?: boolean;
  /** Use the content in AI answers, e.g. AI search summaries */
  aiInput?: boolean;
  /** Train or fine-tune AI models */
  aiTrain?: boolean;
}

export interface RobotsOptions {
  /**
   * Rules for crawlers.
   * @default [{ userAgent: '*', allow: '/' }]
   */
  rules?: RobotsRule[];
  /** Block known AI crawlers from the whole site, by kind */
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
   * How crawlers can use your content, as a `Content-Signal` line. Omitted
   * signals express no preference.
   * @see https://contentsignals.org
   */
  contentSignal?: ContentSignal;
  /**
   * Sitemap URL(s) or path(s), or `false` to leave them out.
   * @default the sitemap found in the project
   */
  sitemap?: string | string[] | false;
}
