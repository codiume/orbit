# AGENTS.md

## Install

```bash
pnpm install schema-dts@1 astro-seo-schema
```

Or:

```bash
npm install schema-dts@1 astro-seo-schema
```

## Usage

Add to `<head>` section of any Astro page:

```astro
---
import { Schema } from 'astro-seo-schema';
---

<html>
  <head>
    <Schema
      item={{
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: 'Name'
      }}
    />
  </head>
</html>
```

Use `@graph` for several items, and the `schema-dts` types to catch mistakes:

```astro
---
import { Schema } from 'astro-seo-schema';
import type { Graph } from 'schema-dts';

const item: Graph = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', name: 'Name', url: 'https://example.com' },
    { '@type': 'Organization', name: 'Name', url: 'https://example.com' }
  ]
};
---

<Schema item={item} />
```

## API Props

| Prop    | Required | Type               | Description                    |
| ------- | -------- | ------------------ | ------------------------------ |
| `item`  | Yes      | object             | Schema.org JSON-LD object      |
| `space` | No       | `string \| number` | Indentation of the JSON output |

## Build

No build step required. Component renders at build time.

## Test

View page source and verify `<script type="application/ld+json">` tag is present.
