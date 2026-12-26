// The facts the picker needs in the browser. Words live in src/content/packages.

export const FILES = {
  'astro.config.mjs': { path: 'astro.config.mjs', color: 'var(--f-config)' },
  'Layout.astro': {
    path: 'src/layouts/Layout.astro',
    color: 'var(--f-layout)'
  },
  'index.astro': { path: 'src/pages/index.astro', color: 'var(--f-page)' },
  'github.ts': {
    path: 'src/pages/webhooks/github.ts',
    color: 'var(--f-endpoint)'
  }
};
export type FileName = keyof typeof FILES;

interface Package {
  /** The file its code goes in. */
  file: FileName;
  /** Installed with `astro add`, which also edits the Astro config. */
  integration?: boolean;
  /** Installed along with it, in the version it accepts. */
  peer?: string;
  /** Its code runs on the server, so the site needs an adapter. */
  server?: boolean;
}

const packages = {
  'seo-meta': { file: 'Layout.astro' },
  'seo-schema': { file: 'Layout.astro', peer: 'schema-dts@1' },
  'seo-robots': { file: 'astro.config.mjs', integration: true },
  'llms-txt': { file: 'astro.config.mjs', integration: true },
  purgecss: { file: 'astro.config.mjs', integration: true },
  gtm: { file: 'Layout.astro' },
  webhooks: { file: 'github.ts', server: true },
  useragent: { file: 'index.astro', server: true },
  'ui-avatars': { file: 'index.astro' },
  'svg-loaders': { file: 'index.astro' }
} satisfies Record<string, Package>;

export type PackageId = keyof typeof packages;
export type Picks = ReadonlySet<PackageId>;

export const PACKAGES: Record<PackageId, Package> = packages;
/** Every package, in the order the site lists them. */
export const IDS = Object.keys(PACKAGES) as PackageId[];
export const isPackage = (id: string): id is PackageId =>
  Object.hasOwn(PACKAGES, id);

export const SETS = {
  Blog: ['seo-meta', 'seo-schema', 'llms-txt', 'purgecss'],
  Shop: ['seo-meta', 'seo-schema', 'gtm', 'webhooks'],
  App: ['ui-avatars', 'svg-loaders', 'useragent', 'webhooks'],
  Everything: IDS
} satisfies Record<string, PackageId[]>;
export type SetName = keyof typeof SETS;
export const SET_NAMES = Object.keys(SETS) as SetName[];

export const isSet = (picks: Picks, name: SetName) =>
  SETS[name].length === picks.size && SETS[name].every((id) => picks.has(id));

/** Picks travel at the end of a link: `#seo-meta+gtm`. */
export const toHash = (picks: Picks) =>
  picks.size ? `#${[...picks].join('+')}` : '';

export function fromHash(hash: string): Picks | null {
  // Some apps change the plus signs of a link into %2B or %20.
  const ids = hash
    .slice(1)
    .split(/\+|%2B|%20/i)
    .filter(isPackage);
  return ids.length ? new Set(ids) : null;
}

export type PackageManager = 'npm' | 'pnpm' | 'yarn';
const COMMANDS = {
  npm: { add: 'npm install', astro: 'npx astro add' },
  pnpm: { add: 'pnpm add', astro: 'pnpm astro add' },
  yarn: { add: 'yarn add', astro: 'yarn astro add' }
};

/** The commands that install these packages. */
export function installCommands(picks: Picks, manager: PackageManager) {
  const ids = IDS.filter((id) => picks.has(id));
  const plain = ids.filter((id) => !PACKAGES[id].integration);
  const integrations = ids.filter((id) => PACKAGES[id].integration);
  const names = (list: PackageId[]) =>
    list.flatMap((id) => [PACKAGES[id].peer ?? [], `astro-${id}`].flat());
  const { add, astro } = COMMANDS[manager];
  return [
    plain.length && [add, ...names(plain)].join(' '),
    integrations.length && [astro, ...names(integrations)].join(' ')
  ].filter((command) => typeof command === 'string');
}
