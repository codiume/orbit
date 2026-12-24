import llmsTxt from 'astro-llms-txt';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://example.com',
  redirects: {
    '/old-docs': '/docs'
  },
  integrations: [
    llmsTxt({
      details: 'Orbit is a fictional product used to showcase the integration.',
      exclude: '/legal',
      sections: [{ title: 'Documentation', include: '/docs/**' }]
    })
  ]
});
