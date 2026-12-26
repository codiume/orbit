import llmsTxt from 'astro-llms-txt';
import robots from 'astro-seo-robots';
import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
  // Canonical links and llms.txt are built from this address.
  site: 'https://orbit.codiume.com',
  prefetch: { prefetchAll: true },
  // Scoped styles weigh the same as the shared ones in styles/base.css.
  scopedStyleStrategy: 'where',
  integrations: [
    llmsTxt({
      title: 'Orbit',
      sections: [{ title: 'Packages', include: '/packages/**' }]
    }),
    robots(),
    {
      name: 'og-image',
      hooks: {
        'astro:config:setup': ({ command, injectRoute }) => {
          if (command !== 'dev') return;
          injectRoute({
            pattern: '/og-image',
            entrypoint: './src/og-image.astro'
          });
        }
      }
    }
  ],
  // The files come from npm packages, so a build never waits on a font service.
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
            src: [
              '@fontsource-variable/georama/files/georama-latin-wdth-normal.woff2'
            ],
            weight: '100 900',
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
