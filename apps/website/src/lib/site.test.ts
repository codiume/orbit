import { describe, expect, it } from 'vitest';
import { barcode } from './barcode';
import { addedLines, toText, writeFiles } from './files';
import { highlight } from './html';
import {
  IDS,
  PACKAGES,
  SETS,
  fromHash,
  installCommands,
  isSet,
  toHash
} from './packages';
import { codeHTML, serverNoteHTML } from './receipt';
import { manifest, prompts } from './source';

describe.each(IDS)('astro-%s', (id) => {
  it('only adds lines to its own file', () => {
    const files = writeFiles(new Set([id]));
    expect([...files.keys()]).toEqual([PACKAGES[id].file]);
    const lines = addedLines(files);
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.every((line) => line.by === id)).toBe(true);
    expect(toText(files.get(PACKAGES[id].file) ?? [])).toContain(
      `from 'astro-${id}'`
    );
  });

  it('adds as many lines alone as with every other package', () => {
    const count = (ids: typeof IDS) =>
      addedLines(writeFiles(new Set(ids))).filter((line) => line.by === id)
        .length;
    // One `site` line serves both of these, and llms-txt gets it.
    const shared = id === 'seo-robots' ? 1 : 0;
    // With astro-useragent, purgecss needs five more lines.
    const extra = id === 'purgecss' ? 5 : 0;
    expect(count(IDS)).toBe(count([id]) - shared + extra);
  });

  it('has a version and an AI prompt to show', () => {
    expect(manifest(id).version).toMatch(/^\d+\.\d+\.\d+/);
    expect(prompts(id)[0]?.text).toContain(`Install astro-${id}`);
  });
});

describe('installing', () => {
  it('uses astro add for integrations and brings peer packages along', () => {
    const picks = new Set(SETS.Blog);
    expect(installCommands(picks, 'npm')).toEqual([
      'npm install astro-seo-meta schema-dts@1 astro-seo-schema',
      'npx astro add astro-llms-txt astro-purgecss'
    ]);
    expect(installCommands(picks, 'pnpm')).toEqual([
      'pnpm add astro-seo-meta schema-dts@1 astro-seo-schema',
      'pnpm astro add astro-llms-txt astro-purgecss'
    ]);
    expect(installCommands(picks, 'bun')).toEqual([
      'bun add astro-seo-meta schema-dts@1 astro-seo-schema',
      'bun astro add astro-llms-txt astro-purgecss'
    ]);
  });

  it('asks for the version of a peer that the package accepts', () => {
    // `astro add` already installs what an integration needs.
    for (const id of IDS.filter((id) => !PACKAGES[id].integration)) {
      const { astro, ...peers } = manifest(id).peerDependencies;
      const wanted = Object.entries(peers).map(
        ([name, range]) => `${name}@${range.match(/\d+/)}`
      );
      expect([PACKAGES[id].peer ?? []].flat()).toEqual(wanted);
    }
  });

  it('has nothing to install when nothing is picked', () => {
    expect(installCommands(new Set(), 'npm')).toEqual([]);
    expect(writeFiles(new Set()).size).toBe(0);
    expect(barcode([])).toBe('');
  });
});

it('puts purgecss last, where it can see the final CSS', () => {
  const config = toText(writeFiles(new Set(IDS)).get('astro.config.mjs') ?? []);
  expect(config).toMatch(/purgecss\([^]*\)\n {2}\]/);
});

it('sets purgecss up for server pages only when there is one', () => {
  const config = (...ids: typeof IDS) =>
    toText(writeFiles(new Set(ids)).get('astro.config.mjs') ?? []);
  expect(config('purgecss')).toContain('purgecss()');
  expect(config('purgecss', 'useragent')).toContain('cache-buster');
});

it('puts the page in the layout only when there is one', () => {
  const page = (...ids: typeof IDS) =>
    toText(writeFiles(new Set(ids)).get('index.astro') ?? []);
  expect(page('ui-avatars')).not.toContain('Layout');
  expect(page('ui-avatars', 'gtm')).toMatch(
    /import Layout from [^]*\n<Layout>\n {2}<Avatar .*\n<\/Layout>\n$/
  );
  // This layout reads both of these.
  expect(page('ui-avatars', 'seo-meta')).toMatch(
    /<Layout title=.* description=/
  );
});

it('knows when the picks are a set', () => {
  expect(isSet(new Set(SETS.Shop), 'Shop')).toBe(true);
  expect(isSet(new Set([...SETS.Shop, 'purgecss']), 'Shop')).toBe(false);
});

it('shares picks in a link and reads them back', () => {
  const picks = new Set(SETS.Shop);
  expect(toHash(picks)).toBe('#seo-meta+seo-schema+gtm+webhooks');
  expect(fromHash(toHash(picks))).toEqual(picks);
  expect(fromHash(toHash(picks).replaceAll('+', '%2B'))).toEqual(picks);
  // Places on the page, and packages we don't know, are not picks.
  expect(fromHash('#receipt')).toBeNull();
  expect(fromHash('#gtm+left-pad')).toEqual(new Set(['gtm']));
  expect(toHash(new Set())).toBe('');
});

it('mentions the adapter only for packages that run on the server', () => {
  expect(serverNoteHTML(new Set(['gtm']))).toBe('');
  expect(serverNoteHTML(new Set(['webhooks']))).toContain('webhooks runs');
  expect(serverNoteHTML(new Set(['webhooks', 'useragent']))).toContain(
    'astro-webhooks and astro-useragent run'
  );
});

it('escapes code and does not take an arrow for a tag', () => {
  expect(highlight('<Seo />')).toBe(
    '<span class="t">&lt;Seo</span> <span class="t">/></span>'
  );
  expect(highlight('() => {}')).toBe('() => {}');
});

it('names the package beside each block it adds', () => {
  const html = codeHTML([
    { text: 'one', by: 'gtm' },
    { text: 'two', by: 'gtm' },
    { text: 'three' },
    { text: 'four', by: 'gtm' }
  ]);
  expect(html.match(/<em>astro-gtm<\/em>/g)).toHaveLength(2);
});

it('marks new lines, but not the ones that only moved sideways', () => {
  const html = codeHTML(
    [
      { text: '  <Avatar />', by: 'ui-avatars' },
      { text: '  <TailSpin />', by: 'svg-loaders' }
    ],
    new Set(['<Avatar />'])
  );
  expect(html.match(/class="[^"]*\bnew\b/g)).toHaveLength(1);
});

it('keeps every line and its spaces when the code is read as plain text', () => {
  const lines = writeFiles(new Set(['seo-meta'])).get('Layout.astro') ?? [];
  const plain = codeHTML(lines.map(({ text }) => ({ text })))
    .split(/<[^>]+>/)
    .join('')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
  expect(plain + '\n').toBe(toText(lines));
});
