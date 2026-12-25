import type { AstroConfig } from 'astro';
import * as fsp from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PurgeCSS } from 'purgecss';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import purgecss from './index';

// Use the real filesystem, but allow failures to be injected per path
const failures = vi.hoisted(() => ({
  read: undefined as RegExp | undefined,
  write: undefined as RegExp | undefined
}));

vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>();
  const fail = (path: unknown) =>
    Promise.reject(
      Object.assign(new Error(`EIO: injected failure, ${path}`), {
        code: 'EIO'
      })
    );
  return {
    ...actual,
    readFile: ((path: string, ...args: unknown[]) =>
      failures.read?.test(String(path))
        ? fail(path)
        : (actual.readFile as Function)(
            path,
            ...args
          )) as typeof actual.readFile,
    writeFile: ((path: string, ...args: unknown[]) =>
      failures.write?.test(String(path))
        ? fail(path)
        : (actual.writeFile as Function)(
            path,
            ...args
          )) as typeof actual.writeFile
  };
});

const CSS_FILE = '_astro/index.12345678.css';
const CSS = '.used { color: red; } .unused { color: blue; }';
const HTML = `<html><head><link rel="stylesheet" href="/${CSS_FILE}"></head><body class="used"></body></html>`;

let root: string;
let dist: string;
const logger = { info: vi.fn(), warn: vi.fn() };

beforeEach(async () => {
  root = await fsp.mkdtemp(join(tmpdir(), 'astro-purgecss-'));
  dist = join(root, 'dist');
  await fsp.mkdir(join(dist, '_astro'), { recursive: true });
  await fsp.writeFile(join(dist, CSS_FILE), CSS);
  await fsp.writeFile(join(dist, 'index.html'), HTML);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(async () => {
  failures.read = undefined;
  failures.write = undefined;
  vi.restoreAllMocks();
  await fsp.rm(root, { recursive: true, force: true });
});

/** Run the integration's build hooks against the temporary dist directory */
async function run(
  pages: Array<{ pathname: string }> = [{ pathname: '' }],
  format: AstroConfig['build']['format'] = 'directory'
) {
  const { hooks } = purgecss();
  const call = (name: keyof typeof hooks, params: unknown) =>
    (hooks[name] as (params: unknown) => unknown)(params);

  await call('astro:config:done', {
    config: {
      output: 'static',
      build: { format, assets: '_astro' }
    } as Partial<AstroConfig>
  });
  await call('astro:build:done', {
    dir: pathToFileURL(join(dist, '/')),
    pages,
    logger
  });
}

const read = (path: string) => fsp.readFile(join(dist, path), 'utf8');
const listAssets = () => fsp.readdir(join(dist, '_astro'));

describe('astro:build:done', () => {
  it('replaces the CSS file with a purged, rehashed one and updates HTML', async () => {
    await run();

    const assets = await listAssets();
    expect(assets).toHaveLength(1);
    const [newCss] = assets;
    expect(newCss).toMatch(/^index\.[a-f0-9]{8}\.css$/);
    expect(newCss).not.toBe('index.12345678.css');

    const css = await read(`_astro/${newCss}`);
    expect(css).toContain('.used');
    expect(css).not.toContain('.unused');

    const html = await read('index.html');
    expect(html).toContain(`href="/_astro/${newCss}"`);
    expect(html).not.toContain(CSS_FILE);
  });

  it('preserves the original CSS file when writing the replacement fails', async () => {
    failures.write = /[\\/]_astro[\\/]\.astro-purgecss-/;

    await expect(run()).rejects.toThrow('EIO');

    expect(await listAssets()).toEqual(['index.12345678.css']);
    expect(await read(CSS_FILE)).toBe(CSS);
    expect(await read('index.html')).toBe(HTML);
  });

  it('does not delete anything when reading CSS fails', async () => {
    vi.spyOn(PurgeCSS.prototype, 'purge').mockRejectedValueOnce(
      Object.assign(new Error('EIO: cannot read css'), { code: 'EIO' })
    );

    await expect(run()).rejects.toThrow('EIO');

    expect(await listAssets()).toEqual(['index.12345678.css']);
    expect(await read(CSS_FILE)).toBe(CSS);
    expect(await read('index.html')).toBe(HTML);
  });

  it('does not overwrite HTML with empty content when reading it fails', async () => {
    failures.read = /index\.html$/;

    await expect(run()).rejects.toThrow('EIO');
    failures.read = undefined;

    expect(await read('index.html')).toBe(HTML);
    // The original CSS is still referenced, so it must be kept
    expect(await read(CSS_FILE)).toBe(CSS);
  });

  it('propagates HTML write failures and keeps the original files', async () => {
    failures.write = /[\\/]dist[\\/]\.astro-purgecss-/;

    await expect(run()).rejects.toThrow('EIO');

    expect(await read('index.html')).toBe(HTML);
    expect(await read(CSS_FILE)).toBe(CSS);
    // No temporary files are left behind
    expect(await fsp.readdir(dist)).toEqual(['_astro', 'index.html']);
  });

  it('updates HTML files whose name is close to the filesystem limit', async () => {
    // 250 bytes, a temporary name derived from it would exceed 255 bytes
    const pathname = 'a'.repeat(245);
    await fsp.writeFile(join(dist, `${pathname}.html`), HTML);

    await run([{ pathname: '' }, { pathname }], 'file');

    const [newCss] = await listAssets();
    expect(await read(`${pathname}.html`)).toContain(`/_astro/${newCss}`);
  });
});
