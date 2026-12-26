// The parts of the landing page that change with your picks. The same functions
// run when the site is built, for the first view, and then in the browser.
import { highlight, plural } from './html';
import type { Files, Line } from './files';
import {
  FILES,
  IDS,
  PACKAGES,
  type FileName,
  type PackageId,
  type Picks
} from './packages';

const CROSS =
  '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

const added = (lines: Line[], id?: PackageId) =>
  lines.filter(({ by }) => (id ? by === id : by)).length;

/** Your packages under the file they change, with the lines each one adds. */
export function itemsHTML(picks: Picks, files: Files, before?: Picks) {
  return [...files]
    .map(([file, lines]) => {
      const { path, color } = FILES[file];
      const items = IDS.filter(
        (id) => picks.has(id) && PACKAGES[id].file === file
      ).map((id) => {
        const count = added(lines, id);
        const fresh = before && !before.has(id) ? ' in' : '';
        return `<li class="r-item${fresh}" data-item="${id}"><b>astro-${id}</b><i aria-hidden="true"></i><span>+${count}<span class="sr"> ${count === 1 ? 'line' : 'lines'}</span></span><button class="rm" data-remove="${id}" aria-label="Remove astro-${id}">${CROSS}</button></li>`;
      });
      return `<li><button class="r-file" data-open="${file}" aria-label="Show ${path}"><span class="dot" style="--c:${color}">${file}</span></button><ul>${items.join('')}</ul></li>`;
    })
    .join('');
}

export const commandsHTML = (commands: string[]) =>
  commands
    .map((command) => {
      const words = command.split(' ').map((word) => `<span>${word}</span>`);
      return `<div>${words.join(' ')}</div>`;
    })
    .join('');

/** Some packages run on the server, which Astro only does with an adapter. */
export function serverNoteHTML(picks: Picks) {
  const names = IDS.filter((id) => picks.has(id) && PACKAGES[id].server).map(
    (id) => `astro-${id}`
  );
  if (!names.length) return '';
  return `${names.join(' and ')} ${names.length > 1 ? 'run' : 'runs'} on the server, so your site also needs an <a class="lnk" href="https://docs.astro.build/en/guides/on-demand-rendering/">Astro adapter</a>.`;
}

export const tabsHTML = (files: Files, open?: FileName) =>
  [...files]
    .map(([file, lines], i) => {
      const selected = file === open;
      return `<button role="tab" id="t${i}" data-tab="${file}" aria-controls="code" aria-selected="${selected}" tabindex="${selected ? 0 : -1}" style="--c:${FILES[file].color}"><b>${file}</b><small>${plural(added(lines), 'line')} added</small></button>`;
    })
    .join('');

/**
 * Numbered code, for inside a <code>. Each block a package adds is named after
 * it. `before` holds the lines that were there already, without their indent.
 */
export function codeHTML(lines: Line[], before?: Set<string>) {
  let last: PackageId | undefined;
  return lines
    .map(({ text, by }, i) => {
      const blank = !text.trim();
      const lead = by && by !== last && !blank;
      if (!blank || !by) last = by;
      const names = [
        'ln',
        by && 'by',
        lead && 'lead',
        by && before && !before.has(text.trim()) && 'new'
      ].filter(Boolean);
      const label = lead ? `<em>astro-${by}</em>` : '';
      return `<span class="${names.join(' ')}" data-n="${i + 1}"><span>${highlight(text)}</span>${label}</span>`;
    })
    .join('\n');
}
