import type { FileName, PackageId, Picks } from './packages';

export interface Line {
  text: string;
  /** The package that needs this line. */
  by?: PackageId;
}
export type Files = Map<FileName, Line[]>;

/** Writes the files a project ends up with when it adds these packages. */
export function writeFiles(picks: Picks): Files {
  const files: Files = new Map();
  const has = (...ids: PackageId[]) => ids.some((id) => picks.has(id));
  const when = (by: PackageId, ...lines: string[]): Line[] =>
    picks.has(by) ? lines.map((text) => ({ text, by })) : [];
  const write = (file: FileName, ...parts: (string | Line[])[]) =>
    files.set(
      file,
      parts.flatMap((part) =>
        typeof part === 'string' ? { text: part } : part
      )
    );

  if (has('llms-txt', 'seo-robots', 'purgecss')) {
    // A page that renders on request is not in the build, so PurgeCSS has to
    // read its source, and leave the names of the CSS files alone.
    const purge = has('useragent')
      ? [
          'purgecss({',
          '  // Keeps the styles of pages that render on request',
          `  strategy: 'cache-buster',`,
          `  content: ['./src/**/*.astro'],`,
          '  safelist: [/^data-astro-cid/]',
          '})'
        ]
      : ['purgecss()'];
    // purgecss goes last: it needs the final CSS.
    const calls = [
      ...when('llms-txt', 'llmsTxt()'),
      ...when('seo-robots', 'robots({ ai: { training: false } })'),
      ...when('purgecss', ...purge)
    ];
    write(
      'astro.config.mjs',
      `import { defineConfig } from 'astro/config';`,
      when('llms-txt', `import llmsTxt from 'astro-llms-txt';`),
      when('seo-robots', `import robots from 'astro-seo-robots';`),
      when('purgecss', `import purgecss from 'astro-purgecss';`),
      '',
      'export default defineConfig({',
      when(
        has('llms-txt') ? 'llms-txt' : 'seo-robots',
        `  site: 'https://example.com',`
      ),
      when(
        'purgecss',
        '  // Lets PurgeCSS reach small stylesheets too',
        `  build: { inlineStylesheets: 'never' },`
      ),
      '  integrations: [',
      calls.map(({ text, by }) => ({
        text: `    ${text}${by === calls.at(-1)?.by ? '' : ','}`,
        by
      })),
      '  ]',
      '});'
    );
  }

  if (has('seo-meta', 'seo-schema', 'gtm')) {
    write(
      'Layout.astro',
      '---',
      when('seo-meta', `import { Seo } from 'astro-seo-meta';`),
      when('seo-schema', `import { Schema } from 'astro-seo-schema';`),
      when('gtm', `import { GoogleTagManager } from 'astro-gtm';`),
      when('seo-meta', '', 'const { title, description } = Astro.props;'),
      '---',
      '',
      '<html lang="en">',
      '  <head>',
      when('seo-meta', '    <Seo title={title} description={description} />'),
      when(
        'seo-schema',
        '    <Schema',
        '      item={{',
        `        '@context': 'https://schema.org',`,
        `        '@type': 'WebSite',`,
        `        name: 'My site',`,
        `        url: 'https://example.com'`,
        '      }}',
        '    />'
      ),
      '  </head>',
      '  <body>',
      when('gtm', '    <GoogleTagManager gtmId="GTM-XXXXXXX" />'),
      '    <slot />',
      '  </body>',
      '</html>'
    );
  }

  if (has('ui-avatars', 'svg-loaders', 'useragent')) {
    const content = [
      ...when('ui-avatars', '<Avatar name="Grace Hopper" rounded={true} />'),
      ...when(
        'svg-loaders',
        '<!-- Loaders are white, so give them a dark background -->',
        '<div role="status" style="background: #222"><TailSpin /></div>'
      ),
      ...when('useragent', '{isMobile ? <p>On mobile</p> : <p>On desktop</p>}')
    ];
    // With a layout above, the page goes inside it.
    const layout = files.has('Layout.astro');
    const props = has('seo-meta')
      ? ' title="Home" description="What my site is about"'
      : '';
    write(
      'index.astro',
      '---',
      layout ? `import Layout from '../layouts/Layout.astro';` : [],
      when('ui-avatars', `import { Avatar } from 'astro-ui-avatars';`),
      when('svg-loaders', `import { TailSpin } from 'astro-svg-loaders';`),
      when(
        'useragent',
        `import { useUserAgent } from 'astro-useragent';`,
        '',
        '// Render on request, so the header is available',
        'export const prerender = false;',
        `const ua = Astro.request.headers.get('user-agent') ?? '';`,
        'const { isMobile } = useUserAgent(ua);'
      ),
      '---',
      '',
      layout ? `<Layout${props}>` : [],
      layout
        ? content.map(({ text, by }) => ({ text: `  ${text}`, by }))
        : content,
      layout ? '</Layout>' : []
    );
  }

  if (has('webhooks')) {
    write(
      'github.ts',
      when(
        'webhooks',
        `import { defineWebhook, github } from 'astro-webhooks';`,
        `import { getSecret } from 'astro:env/server';`,
        '',
        'export const prerender = false;',
        '',
        'export const POST = defineWebhook({',
        '  ...github({',
        `    signingSecret: () => getSecret('GITHUB_WEBHOOK_SECRET')`,
        '  }),',
        '  handle: async ({ payload }) => {',
        '    // The signature is valid. Do the work here.',
        '  }',
        '});'
      )
    );
  }

  return files;
}

/** Only the lines a package added, with the file each one is in. */
export const addedLines = (files: Files) =>
  [...files].flatMap(([file, lines]) =>
    lines.flatMap(({ text, by }) => (by ? { text, by, file } : []))
  );

export const toText = (lines: Line[]) =>
  lines.map(({ text }) => text).join('\n') + '\n';
