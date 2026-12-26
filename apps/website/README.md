# Orbit website

The landing page for Orbit, and a page for each package. You pick packages, and a receipt lists what they add to your project.

```bash
pnpm --filter @orbit/website dev
```

Build the packages once first with `pnpm build`, the site uses a few of them itself.

## Where things are

| Path                                               | What it holds                                                                  |
| -------------------------------------------------- | ------------------------------------------------------------------------------ |
| `src/lib/packages.ts`                              | The packages, the sets, and the file each package changes                      |
| `src/lib/files.ts`                                 | The code each package adds to a project                                        |
| `src/content/packages`                             | Descriptions, examples and options, one file for each package                  |
| `src/lib/source.ts`                                | Reads versions and AI prompts from `packages/*/package.json` and `README.md`   |
| `src/lib/receipt.ts`                               | Draws the receipt and the code, during the build and then again in the browser |
| `src/scripts/landing.ts`, `src/scripts/package.ts` | What happens in the browser on each kind of page                               |
| `src/styles/base.css`                              | Colours, type, and the shared parts: paper, rails, buttons, code               |

## Adding a package

1. Add it to `packages` in `src/lib/packages.ts`. The order there is the order on the site.
2. Add the lines it needs to `src/lib/files.ts`.
3. Describe it in `src/content/packages/<name>.yaml`, without `astro-` in the name.

Its version and AI prompts come from the package itself, so its README needs a "Getting Started with AI" section.

## The Open Graph image

`public/og-image.png` is the picture that goes with links on social media. It shows the real headline and receipt, from `src/og-image.astro`. That file is not a page of the site, so to make the image again:

1. Add its route back to `integrations` in `astro.config.ts`:

   ```ts
   {
     name: 'og-image',
     hooks: {
       'astro:config:setup': ({ injectRoute }) =>
         injectRoute({
           pattern: '/og-image',
           entrypoint: './src/og-image.astro'
         })
     }
   }
   ```

2. Start the dev server, open `/og-image` and save a 1200 × 630 screenshot of the page as `public/og-image.png`.
3. Remove the route again, or the page gets published with the site.

## The title font

`src/assets/fonts/georama-titles.woff2` is Georama with only what the titles use: weights 800 to 900, every width, and plain English letters and punctuation. That is less than half the size of the full file. Other characters show in a system font, and lighter weights come out as 800. If a title needs more, change the values below and make the file again, from this folder and with [uv](https://docs.astral.sh/uv/) installed:

```bash
uvx --from 'fonttools[woff]' fonttools varLib.instancer node_modules/@fontsource-variable/georama/files/georama-latin-wdth-normal.woff2 wght=800:900 -o /tmp/georama.woff2
uvx --from 'fonttools[woff]' pyftsubset /tmp/georama.woff2 --flavor=woff2 --unicodes='U+20-7E,U+A0,U+A9,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026' --output-file=src/assets/fonts/georama-titles.woff2
```

## Rules of the design

- Colour means a file: green for the Astro config, orange for the layout, light blue for a page, pink for an endpoint. Yellow is for actions, never for labels.
- Georama is for titles, Inter for normal text, Martian Mono for the receipt and code.
- Every sheet of paper hangs from a rail that reaches just past it, never to the side of the screen.
- The barcode is the added code: one bar for each word, wider for longer words.
- The "less paper" number is measured on the page. Never claim that the green theme saves energy.
- Nothing here is for sale, so avoid words like order, ticket or menu.
- Don't write how many packages there are. The number changes.
