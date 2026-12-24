# AGENTS.md

## Install

```bash
pnpm install astro-useragent
```

Or:

```bash
npm install astro-useragent
```

## Client-Side Usage

```astro
<script type="module">
  import { useUserAgent } from 'astro-useragent';

  const { source, isMobile, browser } = useUserAgent(navigator.userAgent);
</script>
```

## SSR Usage

Requires an adapter, and pages rendered on demand. Enable it for all pages in `astro.config.mjs`:

```javascript
export default {
  output: 'server'
};
```

Or per page or endpoint, with `export const prerender = false;`.

Use in Astro pages:

```astro
---
import { useUserAgent } from 'astro-useragent';

const uaString = Astro.request.headers.get('user-agent') ?? '';
const { source, isMobile } = useUserAgent(uaString);
---
```

Use in API routes:

```typescript
import type { APIRoute } from 'astro';
import { useUserAgent } from 'astro-useragent';

export const GET: APIRoute = ({ request }) => {
  const uaString = request.headers.get('user-agent');
  const { isMobile } = useUserAgent(uaString);

  if (isMobile) {
    return Response.redirect('https://mobile.site.com/', 307);
  }
  return new Response('Hello');
};
```

## Parsed Properties

Returns object with:

- `source` - Original UA string
- `browser` - Browser name
- `browserVersion` - Browser version number
- `isBot` - Boolean, any bot
- `isAIBot` - Boolean, AI crawlers
- `isMobile` - Boolean
- `isDesktop` - Boolean
- `isTablet` - Boolean
- `isAndroid` - Boolean
- `isIos` - Boolean
- `isChrome` - Boolean
- `isFirefox` - Boolean
- `isSafari` - Boolean
- `isEdge` - Boolean
- `os` - OS name
- `deviceType` - Device type

## Build

No build step required. Package exports utility function.

## Test

Verify parsing returns correct values for known user agents.
