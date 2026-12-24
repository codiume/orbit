# AGENTS.md

## Install

```bash
pnpm add astro-webhooks
```

Or:

```bash
npm install astro-webhooks
```

Requires an Astro adapter, endpoints run on demand. Nothing to add to `astro.config.mjs`.

## Usage

Create one endpoint per webhook, e.g. `src/pages/webhooks/github.ts`:

```typescript
import { defineWebhook, github } from 'astro-webhooks';
import { getSecret } from 'astro:env/server';
import { z } from 'astro/zod';

export const prerender = false; // only needed in static output mode

export const POST = defineWebhook({
  ...github({ signingSecret: () => getSecret('GITHUB_WEBHOOK_SECRET') }),
  // `ref` is only sent with some events, GitHub also sends a `ping` on setup
  schema: z.object({ ref: z.string().optional() }).passthrough(),
  handle: async ({ payload, request }) => {
    if (request.headers.get('x-github-event') !== 'push') return; // ignore
    // Do the work. Throw to respond with a 500.
  }
});
```

On Cloudflare, read the secret from the request context:

```typescript
signingSecret: (ctx) => ctx.locals.runtime.env.WEBHOOK_SECRET;
```

## Presets

| Preset      | Header                  | Replay protection |
| ----------- | ----------------------- | ----------------- |
| `github()`  | `X-Hub-Signature-256`   | No                |
| `shopify()` | `X-Shopify-Hmac-Sha256` | No                |
| `slack()`   | `X-Slack-Signature`     | Yes               |
| `stripe()`  | `Stripe-Signature`      | Yes               |

All presets take `{ signingSecret }`. `slack()` and `stripe()` also take `tolerance`, the maximum request age in seconds (default `300`).

Slack sends a signed `url_verification` event when registering the endpoint. Answer it from `handle` with `Response.json({ challenge: payload.challenge })`.

## API Options

| Option                | Required | Default       | Description                                             |
| --------------------- | -------- | ------------- | ------------------------------------------------------- |
| `signingSecret`       | Yes      | -             | String, array (key rotation) or function of the context |
| `handle`              | Yes      | -             | Receives `{ payload, rawBody, request, context, name }` |
| `schema`              | No       | -             | Any object with a `parse` method, e.g. a zod schema     |
| `signatureHeaderName` | No       | `'Signature'` | Header holding the signature                            |
| `signatureValidator`  | No       | `hmac()`      | Signature check, HMAC-SHA256 hex by default             |
| `name`                | No       | -             | Used in log messages                                    |

## Custom Providers

```typescript
import { defineWebhook, hmac } from 'astro-webhooks';
import { getSecret } from 'astro:env/server';

export const POST = defineWebhook({
  signingSecret: () => getSecret('WEBHOOK_SECRET'),
  signatureHeaderName: 'X-Signature',
  signatureValidator: hmac({
    algorithm: 'sha256', // or 'sha1', 'sha512'
    encoding: 'base64', // or 'hex'
    prefix: 'sha256='
  }),
  handle
});
```

For other schemes, write a validator receiving `{ request, rawBytes, rawBody, secret, headerName }`, using the `digest`, `concatBytes`, `safeEqual` and `isFresh` helpers. Sign `rawBytes`, not `rawBody`.

## Responses

| Outcome                            | Status        |
| ---------------------------------- | ------------- |
| `handle` returns nothing           | `200`         |
| `handle` returns a `Response`      | That response |
| Invalid payload                    | `400`         |
| Invalid or missing signature       | `401`         |
| `handle` throws, or missing secret | `500`         |

Many providers retry after a `500`, but GitHub doesn't redeliver failed webhooks automatically. [Redeliver them](https://docs.github.com/en/webhooks/using-webhooks/handling-failed-webhook-deliveries) manually or with a script.

## Test

Send a signed request to the endpoint and expect a `200`, then an unsigned one and expect a `401`.
