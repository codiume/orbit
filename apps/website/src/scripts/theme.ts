// Go green: Bottle green, and less paper. Remembered on every page.
import { announce, byId, reducedMotion } from './dom';
import { loadColor, onSaved, saveColor } from './storage';

const root = document.documentElement;
const bar = document.querySelector<HTMLMetaElement>('meta[name=theme-color]');
// Not read from the page each time: a view transition paints a moment later.
let green = root.dataset.color === 'green';

function paint() {
  if (green) {
    root.dataset.color = 'green';
    root.dataset.paper = 'short';
  } else {
    delete root.dataset.color;
    delete root.dataset.paper;
  }
  const ground = getComputedStyle(root).getPropertyValue('--ground').trim();
  if (bar) bar.content = ground;
  document.dispatchEvent(new Event('recolor'));
}
paint();

byId('go').addEventListener('click', () => {
  green = !green;
  if ('startViewTransition' in document && !reducedMotion()) {
    // Another click cuts the first change short. That is not an error.
    document.startViewTransition(paint).ready.catch(() => {});
  } else {
    paint();
  }
  announce(green ? 'Green theme on, using less paper' : 'Blue theme on');
  saveColor(green ? 'green' : 'blue');
});

onSaved(() => {
  const saved = loadColor();
  if (!saved || green === (saved === 'green')) return;
  green = !green;
  paint();
});
