import { isPackage, type PackageId, type Picks } from '../lib/packages';

// Storage is off in some private windows. The site works without it.
function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
/** Says whether it worked. */
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Your picks travel between pages. */
export function loadPicks(): Set<PackageId> | null {
  try {
    const saved: unknown = JSON.parse(read('orbit-picks') ?? 'null');
    return Array.isArray(saved) ? new Set(saved.filter(isPackage)) : null;
  } catch {
    return null;
  }
}
export const savePicks = (picks: Picks) =>
  write('orbit-picks', JSON.stringify([...picks]));

/** Layout.astro reads this one before the page paints. */
export const loadColor = () => read('orbit-color');
export const saveColor = (color: 'blue' | 'green') =>
  write('orbit-color', color);

/**
 * Runs when another page may have saved something: in another tab, or before
 * Back brought this page back just as you left it.
 */
export function onSaved(update: () => void) {
  addEventListener('storage', update);
  addEventListener('pageshow', ({ persisted }) => {
    if (persisted) update();
  });
}
