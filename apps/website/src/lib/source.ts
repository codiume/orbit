// Reads each package's own package.json and README when the site is built,
// so versions and AI prompts here always match what is published.
import type { PackageId } from './packages';

interface Manifest {
  version: string;
  license: string;
  peerDependencies: Record<string, string>;
}
export interface Prompt {
  title: string;
  text: string;
}

const manifests = import.meta.glob<Manifest>(
  '../../../../packages/astro-*/package.json',
  { eager: true, import: 'default' }
);
const readmes = import.meta.glob<string>(
  '../../../../packages/astro-*/README.md',
  { eager: true, query: '?raw', import: 'default' }
);

function read<T>(files: Record<string, T>, id: PackageId, name: string): T {
  const file = files[`../../../../packages/astro-${id}/${name}`];
  if (!file) throw new Error(`astro-${id} has no ${name}`);
  return file;
}

export const manifest = (id: PackageId) => read(manifests, id, 'package.json');

/** The prompts under "Getting Started with AI" in the README. */
export function prompts(id: PackageId): Prompt[] {
  const section = read(readmes, id, 'README.md')
    .split(/^## /m)
    .find((part) => part.includes('Getting Started with AI'));
  const found = [
    ...(section ?? '').matchAll(/(?:^### (.+)$[^`]*?)?^```text\n([^]*?)\n```/gm)
  ].map(([, title = 'Set it up', text = '']) => ({ title, text }));
  if (!found.length)
    throw new Error(`astro-${id} has no AI prompt in its README`);
  return found;
}
