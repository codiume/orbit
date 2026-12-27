import sitemap from '@astrojs/sitemap';
import llmsTxt from 'astro-llms-txt';
import robots from 'astro-seo-robots';
import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
  // Canonical links, the sitemap and llms.txt are built from this address.
  site: 'https://orbit.codiume.com',
  prefetch: { prefetchAll: true },
  // The styles are small, so pages paint sooner without separate requests.
  build: { inlineStylesheets: 'always' },
  // Scoped styles weigh the same as the shared ones in styles/base.css.
  scopedStyleStrategy: 'where',
  integrations: [
    llmsTxt({
      title: 'Orbit',
      details:
        'Every package includes an AGENTS.md. Once a package is installed, read `node_modules/<package>/AGENTS.md` before you use it.',
      sections: [{ title: 'Packages', include: '/packages/**' }]
    }),
    sitemap(),
    // Finds the sitemap by itself and links it in robots.txt.
    robots()
  ],
  // The files come from npm packages or this repo, so a build never waits on a font service.
  fonts: [
    {
      name: 'Georama',
      cssVariable: '--font-georama',
      provider: fontProviders.local(),
      // base.css has a narrow stand-in that fits better than a generated one.
      fallbacks: [],
      options: {
        variants: [
          {
            // Trimmed to what titles use. The README has the steps to make it again.
            src: ['./src/assets/fonts/georama-titles.woff2'],
            weight: '800 900',
            stretch: '62.5% 150%',
            style: 'normal'
          }
        ]
      }
    },
    {
      name: 'Inter',
      cssVariable: '--font-inter',
      provider: fontProviders.local(),
      fallbacks: ['system-ui', 'sans-serif'],
      options: {
        variants: [
          {
            src: [
              '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'
            ],
            weight: '100 900',
            style: 'normal'
          }
        ]
      }
    },
    {
      name: 'Martian Mono',
      cssVariable: '--font-martian-mono',
      provider: fontProviders.local(),
      fallbacks: ['ui-monospace', 'Menlo', 'monospace'],
      options: {
        variants: [
          {
            src: [
              '@fontsource-variable/martian-mono/files/martian-mono-latin-wdth-normal.woff2'
            ],
            weight: '100 800',
            stretch: '75% 112.5%',
            style: 'normal'
          }
        ]
      }
    }
  ]
});
