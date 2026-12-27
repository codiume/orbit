import { barcode } from '../lib/barcode';
import { addedLines, toText, writeFiles, type Files } from '../lib/files';
import { plural } from '../lib/html';
import {
  FILES,
  IDS,
  PACKAGES,
  SETS,
  fromHash,
  installCommands,
  isPackage,
  isSet,
  toHash,
  type FileName,
  type PackageId,
  type PackageManager,
  type Picks,
  type SetName
} from '../lib/packages';
import {
  codeHTML,
  commandsHTML,
  itemsHTML,
  serverNoteHTML,
  tabsHTML
} from '../lib/receipt';
import { copy } from './copy';
import { announce, byId } from './dom';
import { moving } from './paper';
import { loadPicks, onSaved, savePicks } from './storage';

const receipt = byId('receipt');
const sheet = byId('rcpt');
const bars = byId('bars');
const items = byId('items');
const empty = byId('r-none');
const list = byId('list');
const sets = byId('sets');
const tabs = byId('tabs');
const code = byId('code');
const slip = byId('slip');
const paper = moving(sheet);

/* ---- Your picks ---- */
// Saving your picks marks the address as yours. Packages in any other address
// come from a shared link, and win over the saved picks. So do your own when
// they can't be saved, as the address is then the only place that has them.
const YOURS = 'saved';

function currentPicks(): Picks {
  const linked = fromHash(location.hash);
  const saved = loadPicks();
  const found = history.state === YOURS ? (saved ?? linked) : (linked ?? saved);
  return found ?? new Set(SETS.Blog);
}
let picks = currentPicks();
let manager: PackageManager = 'npm';
let files: Files = new Map();
let open: FileName | undefined;
// What the last view showed, so new lines and packages can flash.
let shown: { picks: Picks; files: Files } | undefined;

function save() {
  const state = savePicks(picks) ? YOURS : null;
  const { pathname, search } = location;
  history.replaceState(state, '', pathname + search + toHash(picks));
}

/* ---- Drawing the page ---- */
function render(show?: FileName) {
  files = writeFiles(picks);
  if (show && files.has(show)) open = show;
  if (!open || !files.has(open)) open = [...files.keys()][0];
  const none = !picks.size;
  const lines = addedLines(files);
  const total = plural(lines.length, 'line');

  byId('total').textContent = byId('slip-total').textContent = total;
  bars.innerHTML = barcode(lines);
  bars.style.setProperty('--rows', String(bars.children.length));
  byId('slip-bars').innerHTML = barcode(lines, Infinity);
  delete sheet.dataset.at;

  items.innerHTML = itemsHTML(picks, files, shown?.picks);
  items.hidden = byId('bill').hidden = none;
  empty.hidden = !none;
  byId('cmd').innerHTML = commandsHTML(installCommands(picks, manager));
  const note = serverNoteHTML(picks);
  byId('note').innerHTML = note;
  byId('note').hidden = !note;

  for (const box of list.querySelectorAll('input')) {
    box.checked = isPackage(box.value) && picks.has(box.value);
  }
  for (const set of sets.querySelectorAll<HTMLElement>('[data-set]')) {
    const picked = isSet(picks, set.dataset.set as SetName);
    set.setAttribute('aria-pressed', String(picked));
  }

  tabs.hidden = byId('f-main').hidden = none;
  byId('f-none').hidden = !none;
  tabs.innerHTML = tabsHTML(files, open);
  if (open) {
    const old =
      shown && new Set(shown.files.get(open)?.map((l) => l.text.trim()));
    byId('f-path').textContent = FILES[open].path;
    byId('lines').innerHTML = codeHTML(files.get(open) ?? [], old);
    const tab = `t${[...files.keys()].indexOf(open)}`;
    code.setAttribute('aria-labelledby', tab);
    code.style.setProperty('--c', FILES[open].color);
  }

  shown = { picks, files };
  showSaving();
  nudge();
}

/** How much shorter this receipt is than the blue one, measured on the page. */
function showSaving() {
  const { dataset } = document.documentElement;
  const saved = byId('saved');
  saved.hidden = dataset.paper !== 'short' || !picks.size;
  if (saved.hidden) return;
  paper.settle();
  const short = sheet.offsetHeight;
  delete dataset.paper;
  const full = sheet.offsetHeight;
  dataset.paper = 'short';
  saved.textContent = `${Math.round((1 - short / full) * 100)}% less paper`;
}
document.addEventListener('recolor', showSaving);
document.fonts.ready.then(showSaving);

/* ---- Changing your picks ---- */
interface Change {
  /** The file to show. */
  file?: FileName;
  /** Tear the receipt off and print a new one. */
  whole?: boolean;
}
const same = (a: Picks, b: Picks) =>
  a.size === b.size && [...a].every((id) => b.has(id));

function show(next: Picks, said: string, { file, whole }: Change = {}) {
  const changed = !same(next, picks);
  const height = sheet.offsetHeight;
  if (whole && changed) paper.tear();
  if (whole && shown) shown.picks = next;
  picks = next;
  render(file);
  announce(said);
  if (!whole) paper.feed(height);
  else if (changed) paper.print(620, 140);
}

function change(next: Picks, said: string, how?: Change) {
  show(next, said, how);
  save();
}

function toggle(id: PackageId, add: boolean) {
  const next = new Set(picks);
  if (add) next.add(id);
  else next.delete(id);
  change(next, `astro-${id} ${add ? 'added' : 'removed'}`, {
    file: add ? PACKAGES[id].file : undefined
  });
}

const focusEmpty = () =>
  empty.querySelector('button')?.focus({ preventScroll: true });

function openFile(file: FileName, focus?: FocusOptions) {
  render(file);
  code.scrollTo(0, 0);
  tabs
    .querySelector<HTMLElement>('[aria-selected=true]')
    ?.focus(focus ?? { preventScroll: true });
}

document.addEventListener('click', ({ target }) => {
  const button = (target as Element).closest<HTMLElement>('button');
  const { set, open: file, tab, remove } = button?.dataset ?? {};
  if (set) {
    const name = set as SetName;
    const lonely = empty.contains(button);
    change(new Set(SETS[name]), `${name} set picked`, { whole: true });
    // That button is gone now, so go on to the next one.
    if (lonely) copyInstall.focus({ preventScroll: true });
  } else if (file) {
    openFile(file as FileName);
    byId('files').scrollIntoView();
  } else if (tab) {
    openFile(tab as FileName);
  } else if (remove && isPackage(remove)) {
    const crosses = () => [...items.querySelectorAll<HTMLElement>('.rm')];
    const at = crosses().findIndex((cross) => cross === button);
    toggle(remove, false);
    // On to the package that took its place, or the last one.
    const next = crosses()[at] ?? crosses().at(-1);
    if (next) next.focus({ preventScroll: true });
    else focusEmpty();
  }
});

list.addEventListener('change', ({ target }) => {
  const { value, checked } = target as HTMLInputElement;
  if (isPackage(value)) toggle(value, checked);
});

byId('clear').addEventListener('click', () => {
  change(new Set(), 'Receipt cleared', { whole: true });
  focusEmpty();
});

byId('pm').addEventListener('change', ({ target }) => {
  manager = (target as HTMLInputElement).value as PackageManager;
  render();
});

tabs.addEventListener('keydown', (event) => {
  const steps: Record<string, number> = {
    ArrowDown: 1,
    ArrowRight: 1,
    ArrowUp: -1,
    ArrowLeft: -1
  };
  const names = [...files.keys()];
  const at = open ? names.indexOf(open) : 0;
  const to: Record<string, number> = { Home: 0, End: -1 };
  const step = steps[event.key];
  const index = step ? (at + step) % names.length : to[event.key];
  if (index === undefined) return;
  event.preventDefault();
  const next = names.at(index);
  if (next) openFile(next, {});
});

/* ---- Pointing at a package on the receipt shows which bars are its lines ---- */
function point({ type, target }: Event) {
  // Only for keyboards: a tap also moves focus, and would leave the bars faded.
  if (type === 'focusin' && !(target as Element).matches(':focus-visible'))
    return;
  const item = (target as Element).closest<HTMLElement>('[data-item]');
  const id = item?.dataset.item;
  if (id === sheet.dataset.at) return;
  if (id) sheet.dataset.at = id;
  else delete sheet.dataset.at;
  for (const bar of bars.querySelectorAll('path')) {
    bar.classList.toggle('at', bar.dataset.by === id);
  }
}
sheet.addEventListener('pointerover', point);
sheet.addEventListener('pointerleave', point);
sheet.addEventListener('focusin', point);

/* ---- Copying ---- */
function stamp(word: string) {
  const mark = byId('stamp');
  mark.textContent = word;
  mark.classList.remove('show');
  void mark.offsetWidth; // starts the animation again
  mark.classList.add('show');
  // Or it would start again on every copy of the receipt that is torn off.
  mark.onanimationend = () => mark.classList.remove('show');
}

const copyInstall = byId('c-install');
copyInstall.addEventListener('click', async () => {
  const commands = installCommands(picks, manager).join('\n');
  if (await copy(copyInstall, commands)) stamp('Copied');
});

const copyPrompt = byId('c-prompt');
const prompts: Record<PackageId, string> = JSON.parse(
  copyPrompt.dataset.prompts ?? '{}'
);
copyPrompt.addEventListener('click', async () => {
  const text = IDS.filter((id) => picks.has(id)).map((id) => prompts[id]);
  if (await copy(copyPrompt, text.join('\n\n'))) stamp('Prompt copied');
});

const copyLink = byId('c-link');
copyLink.addEventListener('click', () =>
  copy(copyLink, location.origin + location.pathname + toHash(picks))
);

const copyFile = byId('c-file');
copyFile.addEventListener('click', () => {
  const lines = open && files.get(open);
  if (lines) copy(copyFile, toText(lines));
});

/* ---- Keeping the receipt in reach ---- */
// On narrow screens it sits below the list, so a slip links to it until then.
const narrow = matchMedia('(max-width: 1040px)');
let ahead = false;
function nudge() {
  slip.classList.toggle('show', narrow.matches && ahead && picks.size > 0);
}
narrow.addEventListener('change', nudge);
new IntersectionObserver(
  ([entry]) => {
    if (!entry) return;
    ahead = !entry.isIntersecting;
    nudge();
  },
  // Everything above the screen counts too, so jumping past the receipt is seen.
  { rootMargin: '9999999px 0px -12% 0px' }
).observe(receipt);

// A receipt taller than the window scrolls until its foot shows, then sticks.
function stick() {
  const top = Math.min(28, innerHeight - receipt.offsetHeight - 16);
  receipt.style.setProperty('--stick', `${top}px`);
}
new ResizeObserver(stick).observe(receipt);
addEventListener('resize', stick);

byId('date').textContent = new Date().toLocaleDateString('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});
render();
// On a slow connection the receipt already shows by itself. Leave it then.
if (sheet.getAnimations().length) paper.print(950, 150);

/* ---- Your picks on other pages ---- */
// A package page adds to the receipt you see here, so save it before you go.
for (const press of ['click', 'auxclick']) {
  list.addEventListener(press, ({ target }) => {
    if ((target as Element).closest('a')) save();
  });
}
// Then show what changed there, or in another tab.
function follow() {
  const next = currentPicks();
  if (!same(next, picks)) show(next, 'Receipt updated');
  if (history.state === YOURS) save();
}
onSaved(follow);
// Someone can also paste a shared link into this tab, then go back. Any other
// ending, such as #receipt, is a place on the page.
addEventListener('hashchange', () => {
  if (!location.hash || fromHash(location.hash)) follow();
});
if (history.state === YOURS) save();
