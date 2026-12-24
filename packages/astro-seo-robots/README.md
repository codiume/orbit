# 🤖 Astro SEO Robots

[![version][version-badge]][npm]
[![downloads][downloads-badge]][npm]
[![github actions][github-actions-badge]][github-actions]
[![typescript][typescript-badge]][typescript]
[![makepr][makepr-badge]][makepr]

Generate a `robots.txt` for your Astro site during build. Block AI crawlers with a single option, and link to your sitemap if you have one.

## 🤖 Getting Started with AI

Paste this into your AI coding tool and let it handle the setup:

```text
Install astro-seo-robots in this Astro project, then read `node_modules/astro-seo-robots/AGENTS.md` to learn the options. Add `robots()` from `astro-seo-robots` to `integrations` in my Astro config. If the project has a sitemap, make sure `site` is set. If the project already has a robots.txt, move its rules to the integration options and ask me before deleting it. Ask me whether to allow AI training and AI search crawlers. Run a production build, then show me the generated `robots.txt`.
```

## 📦 Installation

### ⚡ Quick Install

The `astro add` command-line tool automates the installation for you. Run one of the following commands in a new terminal window, then follow the prompts.

```bash
# Using PNPM
pnpm astro add astro-seo-robots
# Using NPM
npx astro add astro-seo-robots
# Using Yarn
yarn astro add astro-seo-robots
```

### 🔧 Manual Install

First, install the `astro-seo-robots` package using your package manager.

```bash
# Using PNPM
pnpm install astro-seo-robots
# Using NPM
npm install astro-seo-robots
# Using Yarn
yarn add astro-seo-robots
```

Then, apply this integration to your `astro.config.mjs` file using the integrations property:

```js
import { defineConfig } from 'astro/config';
import robots from 'astro-seo-robots';

export default defineConfig({
  integrations: [robots()]
});
```

## 🥑 Usage

Run `astro build`, and a `robots.txt` is added to your build output. By default, everything can be crawled:

```plaintext
User-agent: *
Allow: /
```

If your project has a sitemap, [a link to it](#️-sitemap) is added too.

### 🧠 AI crawlers

AI companies use separate crawlers to train their models and to power their search. To stay visible in AI search without being used for training:

```js
robots({ ai: { training: false } });
```

| Option        | Blocked crawlers when `false`                                                                                                                                                 |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ai.training` | `Amazonbot`, `Applebot-Extended`, `Bytespider`, `CCBot`, `ClaudeBot`, `cohere-training-data-crawler`, `Google-Extended`, `GPTBot`, `meta-externalagent`, `MistralAI-Training` |
| `ai.search`   | `Amzn-SearchBot`, `Claude-SearchBot`, `meta-webindexer`, `MistralAI-Index`, `OAI-SearchBot`, `PerplexityBot`                                                                  |

A crawler with its own entry in `rules` is left out of these lists, so your rule wins. For example, to block AI training except for `CCBot`:

```js
robots({
  rules: [
    { userAgent: '*', allow: '/' },
    { userAgent: 'CCBot', allow: '/' }
  ],
  ai: { training: false }
});
```

Agents that open a page because a user asked for it, such as `ChatGPT-User` or `Perplexity-User`, are not covered. Most vendors state that these can ignore `robots.txt`.

### 📜 Content signals

Blocking only covers the crawlers we know about. [Content signals][content-signals] tell every crawler how it can use your content:

```js
robots({ contentSignal: { search: true, aiTrain: false } });
```

```plaintext
User-agent: *
Content-Signal: search=yes, ai-train=no
Allow: /
```

| Signal    | Use of your content                                  |
| --------- | ---------------------------------------------------- |
| `search`  | Search results, with links and short excerpts        |
| `aiInput` | AI answers generated from your pages, e.g. AI search |
| `aiTrain` | Training or fine-tuning AI models                    |

`true` allows the use, `false` refuses it, and a signal you leave out expresses no preference. This is a [draft standard][content-signals-draft] backed by Cloudflare, and crawlers are free to ignore it. Use it along with the `ai` option, not as a replacement. Google Search Console may report the line as `Syntax not understood`, [Cloudflare has seen no impact on SEO][content-signals-seo].

## ⚙️ Configuration

All options are optional:

```js
export default defineConfig({
  site: 'https://example.com',
  integrations: [
    robots({
      rules: [
        {
          userAgent: '*',
          allow: '/admin/help/',
          disallow: ['/admin/', '/cart']
        },
        { userAgent: ['AhrefsBot', 'SemrushBot'], disallow: '/' }
      ],
      ai: { training: false, search: true },
      contentSignal: { search: true, aiInput: true, aiTrain: false },
      sitemap: '/my-sitemap.xml'
    })
  ]
});
```

### 📖 Available Options

| Option          | Type                              | Default                            | Description                                  |
| --------------- | --------------------------------- | ---------------------------------- | -------------------------------------------- |
| `rules`         | `RobotsRule[]`                    | `[{ userAgent: '*', allow: '/' }]` | Rules for crawlers                           |
| `ai.training`   | `boolean`                         | `true`                             | Set to `false` to block AI training crawlers |
| `ai.search`     | `boolean`                         | `true`                             | Set to `false` to block AI search crawlers   |
| `contentSignal` | `{ search?, aiInput?, aiTrain? }` |                                    | How crawlers can use your content            |
| `sitemap`       | `string \| string[] \| false`     | Detected                           | Sitemap URLs or paths, `false` for none      |

Each rule accepts:

| Property     | Type                 | Description                                                        |
| ------------ | -------------------- | ------------------------------------------------------------------ |
| `userAgent`  | `string \| string[]` | Crawler names, or `*` for all the crawlers without their own rule  |
| `allow`      | `string \| string[]` | Paths that can be crawled                                          |
| `disallow`   | `string \| string[]` | Paths that can't be crawled                                        |
| `crawlDelay` | `number`             | Seconds between requests. Many crawlers ignore it, Google included |

A rule without `allow` and `disallow` lets the crawler read everything, and is written as `Allow: /`.

A crawler with its own rule ignores the `*` one, so repeat the paths you want to block for it too. Each crawler can only be in one rule, since some crawlers ignore the other ones.

### 🗺️ Sitemap

A sitemap is optional. If your project has one, search engines can find it from your `robots.txt`:

```plaintext
Sitemap: https://example.com/sitemap-index.xml
```

This link must be a full URL, so set `site` in your Astro config, or use a full URL in the `sitemap` option. Otherwise the line is left out and a warning is shown.

The integration looks for:

1. `sitemap-index.xml` or `sitemap.xml`, from your `public` folder or your pages
2. The sitemap of [`@astrojs/sitemap`][astrojs-sitemap], when it's in your `integrations`

Set the `sitemap` option when yours has another name, for example if you changed `filenameBase` in `@astrojs/sitemap`. Paths start from the root of your domain, so include your `base` if you have one. Use `sitemap: false` to never add the line.

## ⚠️ Caveats

- `robots.txt` controls crawling, not indexing. A blocked page can still show up in search results if other sites link to it. To keep a page out, use a `noindex` robots meta tag and let it be crawled.
- It's not a security measure. Crawlers choose to follow it, and anyone can read the paths it lists.
- Crawlers only read it at the root of a domain. With a `base`, the file has to be served from `/robots.txt`.
- The file is generated by `astro build`, it's not available in `astro dev`.
- A `robots.txt` provided by your project is never overwritten, for example `public/robots.txt`, `src/pages/robots.txt.ts` or a file written by an integration listed before this one. Remove it to use this integration. Only an on-demand endpoint with a dynamic name, such as `src/pages/[file].txt.ts`, isn't detected: use `robots.txt.ts` instead.

## 📝 Changelog

Please see the [Changelog](CHANGELOG.md) for more information on what has changed recently.

## 💝 Acknowledgements

- [ai.robots.txt](https://github.com/ai-robots-txt/ai.robots.txt), a community list of AI crawlers

[npm]: https://npmjs.com/package/astro-seo-robots
[content-signals]: https://contentsignals.org
[content-signals-draft]: https://datatracker.ietf.org/doc/draft-romm-aipref-contentsignals/
[content-signals-seo]: https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/
[astrojs-sitemap]: https://docs.astro.build/en/guides/integrations-guide/sitemap/

<!-- Readme Badges -->

[version-badge]: https://img.shields.io/npm/v/astro-seo-robots.svg
[downloads-badge]: https://img.shields.io/npm/dt/astro-seo-robots
[github-actions]: https://github.com/codiume/orbit/actions
[github-actions-badge]: https://github.com/codiume/orbit/actions/workflows/node.js.yml/badge.svg
[typescript]: https://npmjs.com/package/astro-seo-robots
[typescript-badge]: https://img.shields.io/npm/types/astro-seo-robots
[makepr]: https://makeapullrequest.com
[makepr-badge]: https://img.shields.io/badge/PRs-welcome-brightgreen.svg
