import {
  installCommands,
  isPackage,
  toHash,
  type PackageId,
  type PackageManager
} from '../lib/packages';
import { plural } from '../lib/html';
import { copy } from './copy';
import { announce, byId } from './dom';
import { loadPicks, onSaved, savePicks } from './storage';

const add = byId('add');
const view = byId<HTMLAnchorElement>('view');
const count = byId('count');
const command = byId('cmd');
const related = byId('related');
const id = add.dataset.id as PackageId;

let picks = loadPicks() ?? new Set<PackageId>();
let saved = true;
let manager: PackageManager = 'npm';

const install = () => installCommands(new Set([id]), manager).join('\n');

function render() {
  const mine = picks.has(id);
  add.setAttribute('aria-pressed', String(mine));
  add.textContent = mine ? 'On your receipt' : 'Add to receipt';
  view.hidden = !picks.size;
  view.setAttribute(
    'aria-label',
    `View receipt, ${plural(picks.size, 'package')}`
  );
  // Picks that can't be saved travel in the link.
  view.href = `/${saved ? '#receipt' : toHash(picks)}`;
  count.textContent = String(picks.size);
  for (const box of related.querySelectorAll('input')) {
    box.checked = isPackage(box.value) && picks.has(box.value);
  }
  command.textContent = install();
}

function toggle(which: PackageId) {
  const had = picks.delete(which);
  if (!had) picks.add(which);
  saved = savePicks(picks);
  render();
  view.classList.remove('bump');
  void view.offsetWidth; // starts the animation again
  view.classList.add('bump');
  announce(`astro-${which} ${had ? 'removed' : 'added'}`);
}

add.addEventListener('click', () => toggle(id));
related.addEventListener('change', ({ target }) => {
  const { value } = target as HTMLInputElement;
  if (isPackage(value)) toggle(value);
});
byId('pm').addEventListener('change', ({ target }) => {
  manager = (target as HTMLInputElement).value as PackageManager;
  render();
});
const copyInstall = byId('c-install');
copyInstall.addEventListener('click', () => copy(copyInstall, install()));
for (const button of document.querySelectorAll<HTMLElement>('[data-copy]')) {
  button.addEventListener('click', () =>
    copy(button, button.dataset.copy ?? '')
  );
}
onSaved(() => {
  picks = loadPicks() ?? picks;
  render();
});
render();
