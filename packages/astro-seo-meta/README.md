# 🚀 Astro SEO Meta

[![version][version-badge]][npm]
[![downloads][downloads-badge]][npm]
[![github actions][github-actions-badge]][github-actions]
[![typescript][typescript-badge]][typescript]
[![makepr][makepr-badge]][makepr]

This [Astro](https://astro.build/) component makes it easy to add tags that are relevant for search engine optimization (SEO) to your pages.

It supports [Facebook][facebook], [Twitter][twitter-cards], [Open Graph][og], and `meta` tags.

## 🤖 Getting Started with AI

Paste this into your AI coding tool and let it handle the setup:

### Set up SEO meta tags

```text
Install astro-seo-meta in this Astro project, then read `node_modules/astro-seo-meta/AGENTS.md` to learn the props. Add the `Seo` component from `astro-seo-meta` to the `<head>` of my base layout and expose `title`, `description` and a share image as layout props so each page can set its own. Remove any hand-written `<title>`, description, Open Graph or Twitter tags that `<Seo>` now renders, so nothing is duplicated.
```

Then fill in the content. Search engines and link previews show whatever is there, so it is worth one pass over every page:

### Write per-page metadata

```text
List my pages and give each one a specific `title` and `description`; ask me where the right wording isn't obvious from the page content. Set `facebook` and `twitter` share images, `twitter.site` if I have a handle, `themeColor`, and `robots` (use `noindex` for pages that shouldn't be searchable, and ask me which those are). Show me the rendered `<head>` of the home page before moving on.
```

## 📦 Installation

Install using pnpm:

```bash
pnpm add astro-seo-meta
```

Or using npm:

```bash
npm install astro-seo-meta
```

Or using yarn:

```bash
yarn add astro-seo-meta
```

## 🥑 Usage

To add a base set of SEO tags in any of your Astro pages, import Astro `Seo` and then use the component inside the `<head>` section of your HTML:

```astro index.astro
---
import { Seo } from 'astro-seo-meta';
---

<html lang="en">
  <head>
    <Seo
      title="My astro website"
      description="My fast astro website"
      icon="/favicon.ico"
    />
  </head>

  <body>
    <h1>Hello from astro</h1>
  </body>
</html>
```

## 📖 API Reference

### `<Seo>`

| Name                 | Required | Example                              | Description                                                       |
| :------------------- | :------: | :----------------------------------- | :---------------------------------------------------------------- |
| `title`              | `false`  | `"My Astro website"`                 | Page title.                                                       |
| `description`        | `false`  | `"My blazing fast Astro website"`    | Description of the page.                                          |
| `keywords`           | `false`  | `["website", "blog", "astro"]`       | Array of keywords.                                                |
| `icon`               | `false`  | `"/favicon.ico"`                     | Tab icon URL.                                                     |
| `themeColor`         | `false`  | `"#000000"`                          | Browser theme color.                                              |
| `colorScheme`        | `false`  | `"light"`                            | Preferred color scheme.                                           |
| `robots`             | `false`  | `"index, follow"`                    | string of robots directives (e.g., `index`, `noindex`, `follow`). |
| `canonical`          | `false`  | `"/about/"`                          | Canonical URL of the page. Also used for `og:url`.                |
| `languageAlternates` | `false`  | `[{ hreflang: "fr", href: "/fr/" }]` | Translations of the page.                                         |
| `facebook.image`     | `false`  | `"/facebook.png"`                    | Facebook share image.                                             |
| `facebook.imageAlt`  | `false`  | `"Orbit logo"`                       | Description of the Facebook share image.                          |
| `facebook.url`       | `false`  | `"https://astro.build"`              | Page URL. Defaults to `canonical`.                                |
| `facebook.type`      | `false`  | `"website"`                          | Type of resource. See all [types][types].                         |
| `twitter.image`      | `false`  | `"/twitter.png"`                     | Twitter share image.                                              |
| `twitter.imageAlt`   | `false`  | `"Orbit logo"`                       | Description of the Twitter share image.                           |
| `twitter.site`       | `false`  | `"@astrodotbuild"`                   | Twitter handle of the publishing site.                            |
| `twitter.card`       | `false`  | `"summary"`                          | Format of Twitter share card. See all [types][cards].             |

All of the `Seo` props are optional. If a prop is not provided, the associated meta tag will not be rendered.

```astro
// renders no seo tags
<Seo />

// renders all seo tags
<Seo
  title="My Astro website"
  description="My blazing fast astro website"
  keywords={['website', 'blog', 'astro']}
  icon="/favicon.ico"
  themeColor="#000000"
  colorScheme="light"
  robots="index, follow"
  facebook={{
    image: '/facebook.png',
    url: 'https://astro.build',
    type: 'website'
  }}
  twitter={{
    image: '/twitter.png',
    site: '@astrodotbuild',
    card: 'summary'
  }}
/>

// renders some seo tags
<Seo
  title="My Astro website"
  description="My blazing fast astro website"
  keywords={['website', 'blog', 'technology']}
/>
```

### Canonical URL and translations

Use `canonical` to tell search engines which URL to index, and `languageAlternates` to list the translations of the page. Relative URLs are resolved with the [`site`](https://docs.astro.build/en/reference/configuration-reference/#site) option of your Astro config, so make sure it's set:

```astro
<Seo
  title="About"
  canonical={Astro.url.pathname}
  languageAlternates={[
    { hreflang: 'en', href: '/about/' },
    { hreflang: 'fr', href: '/fr/about/' },
    { hreflang: 'x-default', href: '/about/' }
  ]}
/>
```

Every translation must list all the others, and itself.

## What does this component do, exactly?

This package adds all the necessary and SEO-relevant HTML tags inside your page's `<head>` tag.

## 📝 Changelog

Please see the [changelog](CHANGELOG.md) for more information on what has changed recently.

## Acknowledgements

Astro Seo Meta is _heavily_ inspired by [Next SEO][next-seo] and all the amazing work the Brad Garropy is doing developing it. Thanks [Brad][bradgarropy]! ❤️

Also great thanks to [Jonas Schumacher][jonasmerlin] Author of [Astro SEO](https://github.com/jonasmerlin/astro-seo). ❤️

[og]: https://ogp.me
[types]: https://ogp.me/#types
[bradgarropy]: https://github.com/bradgarropy
[npm]: https://npmjs.com/package/astro-seo-meta
[next-seo]: https://github.com/bradgarropy/next-seo
[facebook]: https://developers.facebook.com/docs/sharing/webmasters
[twitter-cards]: https://developer.twitter.com/en/docs/twitter-for-websites/cards/overview/markup
[cards]: https://developer.twitter.com/en/docs/twitter-for-websites/cards/overview/abouts-cards
[jonasmerlin]: https://github.com/jonasmerlin

<!-- Readme Badges -->

[version-badge]: https://img.shields.io/npm/v/astro-seo-meta.svg
[downloads-badge]: https://img.shields.io/npm/dt/astro-seo-meta
[github-actions]: https://github.com/codiume/orbit/actions
[github-actions-badge]: https://github.com/codiume/orbit/actions/workflows/node.js.yml/badge.svg
[typescript]: https://npmjs.com/package/astro-seo-meta
[typescript-badge]: https://img.shields.io/npm/types/astro-seo-meta
[makepr]: https://makeapullrequest.com
[makepr-badge]: https://img.shields.io/badge/PRs-welcome-brightgreen.svg
