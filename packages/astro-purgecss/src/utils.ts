import { dim, green, red } from 'kleur/colors';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export async function readFileContent(filePath: string): Promise<string> {
  try {
    return await readFile(filePath, 'utf8');
  } catch (err) {
    error(`Error reading file ${filePath}: ${err}`);
    throw err;
  }
}

/**
 * Write a file atomically: the content goes to a temporary file next to the
 * target, which is then renamed over it. A failed write never truncates or
 * corrupts an existing file, and the error is propagated to the caller.
 */
export async function writeFileContent(filePath: string, content: string) {
  // Same directory keeps the rename atomic, a short name independent of the
  // target avoids exceeding the filesystem limit for long file names
  const tempPath = join(
    dirname(filePath),
    `.astro-purgecss-${randomUUID().slice(0, 8)}.tmp`
  );
  try {
    await writeFile(tempPath, content, 'utf8');
    await rename(tempPath, filePath);
  } catch (err) {
    // Best-effort cleanup, the original error is the one that matters
    await unlink(tempPath).catch(() => {});
    error(`Error writing file ${filePath}: ${err}`);
    throw err;
  }
}

/** Remove a file if it exists */
export async function removeFile(filePath: string) {
  if (existsSync(filePath)) {
    await unlink(filePath);
  }
}

export async function writeCssFile(
  newFilePath: string,
  css: string,
  oldFilePath: string
) {
  // Throws on failure, so the old file is only removed once the new one is written
  await writeFileContent(newFilePath, css);

  // Remove old file if it is different from new file
  if (oldFilePath !== newFilePath) {
    await removeFile(oldFilePath);
  }
}

export function generateFileHash(filePath: string, content: string) {
  // Get content hash before writing to file
  const hash = createHash('sha256').update(content).digest('hex').slice(0, 8);

  // Generate new file name with hash
  // Astro original hash is 8 characters long
  return `${filePath.slice(0, -13)}.${hash}.css`;
}

// Clean from trailing slash and extra leading slash on windows
export function cleanPath(file: URL): string {
  if (!(file instanceof URL)) {
    throw new TypeError('Expected a URL object');
  }

  // Remove trailing slash if present
  let path = fileURLToPath(file).replace(/(?:\/+|\\+)$/, '');

  // Remove leading forward slash on windows if present
  return process.platform === 'win32' ? path.replace(/^\/+/, '') : path;
}

export const dt = new Intl.DateTimeFormat('en-us', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false
});

export function success(message: string) {
  const date = dt.format(new Date());
  console.log(dim(date), green('▶'), message);
}

export function error(message: string) {
  const date = dt.format(new Date());
  console.error(dim(date), red('■'), message);
}
