export interface LlmsTxtSection {
  /** Heading of the section in `llms.txt` */
  title: string;
  /** Glob pattern(s) matched against page paths, e.g. `/docs/**` */
  include: string | string[];
}

export interface LlmsTxtOptions {
  /**
   * Name of the site, used as the main heading.
   * @default the home page `og:site_name`, then its `<title>`, then the hostname
   */
  title?: string;
  /**
   * Short summary of the site.
   * @default the home page meta description
   */
  description?: string;
  /** Extra Markdown inserted before the list of pages */
  details?: string;
  /** Only process pages matching these globs, e.g. `/docs/**` */
  include?: string | string[];
  /** Skip pages matching these globs, e.g. `/legal/*` */
  exclude?: string | string[];
  /**
   * Group pages under custom headings. The first matching section wins.
   * Remaining pages are grouped by their first path segment.
   */
  sections?: LlmsTxtSection[];
  /**
   * CSS selector of the element holding the page content.
   * Falls back to `main`, then `body`, on pages without a match.
   * @default 'main'
   */
  contentSelector?: string;
  /** CSS selectors of additional elements to remove from the Markdown */
  ignoreSelectors?: string[];
  /**
   * Generate `llms.txt`.
   * @default true
   */
  llmsTxt?: boolean;
  /**
   * Generate `llms-full.txt`, holding the content of every page.
   * @default true
   */
  llmsFullTxt?: boolean;
  /**
   * Generate a Markdown version of each page, e.g. `/about.md`.
   * @default true
   */
  markdownPages?: boolean;
  /**
   * Add `<link>` tags to the built HTML pointing to the Markdown version
   * of the page and to `llms.txt`.
   * @default true
   */
  injectLinks?: boolean;
}

export interface Page {
  /** Path without base or trailing slash, e.g. `/blog/post` */
  path: string;
  /** Link to the HTML page */
  url: string;
  /** Link to the Markdown page */
  markdownUrl: string;
  title: string;
  description?: string;
  /** Page content as Markdown */
  content: string;
}
