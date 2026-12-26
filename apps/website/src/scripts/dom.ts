/** Finds an element the page can't work without. */
export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id}`);
  return element as T;
}

export const motion = matchMedia('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => motion.matches;

/** Tells screen readers what just changed. */
export const announce = (text: string) => {
  byId('live').textContent = text;
};
