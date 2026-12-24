/**
 * Crawlers documented by their vendors, or by https://github.com/ai-robots-txt
 * when the vendor has no documentation (Bytespider and Cohere).
 *
 * Agents fetching a page on behalf of a user, such as `ChatGPT-User`, are left
 * out on purpose: most vendors state that they can ignore robots.txt.
 */
export const AI_CRAWLERS = {
  training: [
    'Amazonbot',
    'Applebot-Extended',
    'Bytespider',
    'CCBot',
    'ClaudeBot',
    'cohere-training-data-crawler',
    'Google-Extended',
    'GPTBot',
    'meta-externalagent',
    'MistralAI-Training'
  ],
  search: [
    'Amzn-SearchBot',
    'Claude-SearchBot',
    'meta-webindexer',
    'MistralAI-Index',
    'OAI-SearchBot',
    'PerplexityBot'
  ]
} as const;
