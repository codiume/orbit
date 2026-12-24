# 🚀 Astro llms.txt

[![version][version-badge]][npm]
[![downloads][downloads-badge]][npm]
[![github actions][github-actions-badge]][github-actions]
[![typescript][typescript-badge]][typescript]
[![makepr][makepr-badge]][makepr]

Make your Astro site easy to read for LLMs. This integration generates an [llms.txt][llms-txt] file, an `llms-full.txt` file and a Markdown version of each page during build.

## 🤖 Getting Started with AI

Paste this into your AI coding tool and let it handle the setup:

```text
Install astro-llms-txt in this Astro project, then read `node_modules/astro-llms-txt/AGENTS.md` to learn the options. Add `llmsTxt()` from `astro-llms-txt` to `integrations` in my Astro config, and make sure `site` is set. Run a production build, then review the generated `llms.txt` and tell me which pages are missing a meta description.
```

## 📦 Installation

### ⚡ Quick Install

The `astro add` command-line tool automates the installation for you. Run one of the following commands in a new terminal window, then follow the prompts.

```bash
# Using PNPM
pnpm astro add astro-llms-txt
# Using NPM
npx astro add astro-llms-txt
# Using Yarn
yarn astro add astro-llms-txt
```

### 🔧 Manual Install

First, install the `astro-llms-txt` package using your package manager.

```bash
# Using PNPM
pnpm install astro-llms-txt
# Using NPM
npm install astro-llms-txt
# Using Yarn
yarn add astro-llms-txt
```

Then, apply this integration to your `astro.config.mjs` file using the integrations property:

```js
import { defineConfig } from 'astro/config';
import llmsTxt from 'astro-llms-txt';

export default defineConfig({
  site: 'https://example.com', // used to generate absolute links
  integrations: [llmsTxt()]
});
```

## 🥑 Usage

Run `astro build`, and the following files are added to your build output:

```plaintext
dist
├── llms.txt           // links to all your pages, with their descriptions
├── llms-full.txt      // the content of all your pages in one file
├── about/index.html
└── about.md           // Markdown version of the page
```

Pages are converted from the final HTML, so it works the same for `.astro`, Markdown, MDX, content collections and UI framework components.

### ✅ Good practices

- **Set a meta description on your pages.** It's displayed next to the page link in `llms.txt`:

  ```markdown
  - [Installation](https://example.com/docs/install.md): How to install Orbit
  ```

- **Wrap your content in a `<main>` element**, or set the `contentSelector` option. Otherwise the whole `<body>` is converted, without its direct `<header>` and `<footer>` children.

### 🙈 Hiding content

Add the `data-llms-ignore` attribute to leave an element out of the generated files:

```astro
<aside data-llms-ignore>Subscribe to our newsletter!</aside>
```

Navigation (`<nav>`), scripts, styles, inline SVGs, videos, buttons and `aria-hidden="true"` elements are always removed.

### 🚫 Skipped pages

Error pages (`404` and `500`), redirects, and pages with a `noindex` robots meta tag are skipped. Use the `exclude` option for any other page.

## ⚙️ Configuration

All options are optional:

```js
export default defineConfig({
  site: 'https://example.com',
  integrations: [
    llmsTxt({
      title: 'Orbit',
      description: 'Useful components for Astro',
      details: 'Prefer the TypeScript examples.',
      exclude: ['/legal/*', '/tags/**'],
      sections: [
        { title: 'Documentation', include: '/docs/**' },
        { title: 'Optional', include: '/blog/**' }
      ],
      ignoreSelectors: ['.pagination']
    })
  ]
});
```

### 📖 Available Options

| Option            | Type                                               | Default                       | Description                                                                                 |
| ----------------- | -------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------- |
| `title`           | `string`                                           | From the home page            | Main heading. Uses `og:site_name`, then `<title>`                                           |
| `description`     | `string`                                           | From the home page            | Site summary. Uses the meta description                                                     |
| `details`         | `string`                                           |                               | Extra Markdown inserted before the list of pages                                            |
| `include`         | `string \| string[]`                               | All pages                     | Only process pages matching these globs                                                     |
| `exclude`         | `string \| string[]`                               |                               | Skip pages matching these globs                                                             |
| `sections`        | `{ title: string; include: string \| string[] }[]` | Grouped by first path segment | Group pages under custom headings in `llms.txt`                                             |
| `contentSelector` | `string`                                           | `'main'`                      | CSS selector of the element holding the page content                                        |
| `ignoreSelectors` | `string[]`                                         |                               | CSS selectors of additional elements to remove                                              |
| `llmsTxt`         | `boolean`                                          | `true`                        | Generate `llms.txt`                                                                         |
| `llmsFullTxt`     | `boolean`                                          | `true`                        | Generate `llms-full.txt`                                                                    |
| `markdownPages`   | `boolean`                                          | `true`                        | Generate a Markdown version of each page. When disabled, `llms.txt` links to the HTML pages |
| `injectLinks`     | `boolean`                                          | `true`                        | Add discovery `<link>` tags to the built HTML                                               |

Globs are matched against the page path, without `base` or trailing slash: `/`, `/about`, `/blog/my-post`. `/blog/**` also matches `/blog` itself, and patterns starting with `!` exclude pages.

### 🪶 Only generate `llms.txt`

To only get the short version, with the site title, description and list of links, disable the other files:

```js
llmsTxt({
  markdownPages: false,
  llmsFullTxt: false
});
```

Links then point to your HTML pages, and no page is converted to Markdown.

### 🗂️ Sections

A page goes to the first section it matches. Remaining pages are grouped by their first path segment (`/blog/my-post` goes under "Blog"), and top-level pages go under "Pages".

A section named `Optional` is always placed last, the [llms.txt spec][llms-txt] uses it for links that can be skipped when a shorter context is needed.

### 🔗 Discovery links

With `injectLinks`, the following tags are added to the `<head>` of each processed page, so that agents can find the Markdown version:

```html
<link rel="alternate" type="text/markdown" href="/about.md" />
<link rel="describedby" type="text/plain" href="/llms.txt" />
```

### 🌍 Multilingual sites

Covering a single language is usually enough for LLMs, and keeps the files small:

```js
llmsTxt({ include: '/en/**' });
```

## ⚠️ Caveats

- Only prerendered pages are processed. Pages rendered on demand (SSR) don't exist at build time.
- Files are generated by `astro build`, they are not available in `astro dev`.
- Files provided by your project are never overwritten, for example `public/llms.txt` or a `src/pages/about.md.ts` endpoint.

**Example repository:** [example-llms-txt](../../apps/example-llms-txt)

## 📝 Changelog

Please see the [Changelog](CHANGELOG.md) for more information on what has changed recently.

## 💝 Acknowledgements

- [llms.txt][llms-txt]
- [vitepress-plugin-llms](https://github.com/okineadev/vitepress-plugin-llms), which inspired this integration

[npm]: https://npmjs.com/package/astro-llms-txt
[llms-txt]: https://llmstxt.org

<!-- Readme Badges -->

[version-badge]: https://img.shields.io/npm/v/astro-llms-txt.svg
[downloads-badge]: https://img.shields.io/npm/dt/astro-llms-txt
[github-actions]: https://github.com/codiume/orbit/actions
[github-actions-badge]: https://github.com/codiume/orbit/actions/workflows/node.js.yml/badge.svg
[typescript]: https://npmjs.com/package/astro-llms-txt
[typescript-badge]: https://img.shields.io/npm/types/astro-llms-txt
[makepr]: https://makeapullrequest.com
[makepr-badge]: https://img.shields.io/badge/PRs-welcome-brightgreen.svg
