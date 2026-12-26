// How the receipt moves: it prints, tears off, and feeds out or back in.
import { reducedMotion } from './dom';

export function moving(sheet: HTMLElement) {
  const stop = () => sheet.getAnimations().forEach((move) => move.cancel());
  let feeding: Animation | undefined;

  /** Ends a feed early, so the receipt can be measured at its real height. */
  const settle = () => feeding?.cancel();

  /** The whole receipt comes out from under the rail, one line at a time. */
  function print(duration: number, delay = 0) {
    if (reducedMotion()) return;
    stop();
    const lines = Math.round(sheet.offsetHeight / 34);
    const at = (line: number, offset: number): Keyframe => ({
      translate: `0 ${(line / lines - 1) * 100}%`,
      offset,
      easing: 'ease-out'
    });
    const steps = Array.from({ length: lines }, (_, i) => [
      at(i + 1, (i + 0.7) / lines),
      at(i + 1, (i + 1) / lines)
    ]);
    sheet.animate([at(0, 0), ...steps.flat()], {
      duration,
      delay,
      fill: 'backwards'
    });
  }

  /** The old receipt comes off and falls. */
  function tear() {
    if (reducedMotion()) return;
    const old = sheet.cloneNode(true) as HTMLElement;
    for (const part of [old, ...old.querySelectorAll('[id], [name]')]) {
      part.removeAttribute('id');
      part.removeAttribute('name');
    }
    const torn = document.createElement('div');
    torn.className = 'torn';
    torn.inert = true;
    torn.setAttribute('aria-hidden', 'true');
    torn.append(old);
    sheet.closest('.lift')?.append(torn);
    torn.animate(
      [
        { translate: '0 0', rotate: '0deg', opacity: 1 },
        { opacity: 1, offset: 0.55 },
        { translate: '-1.5rem 70vh', rotate: '7deg', opacity: 0 }
      ],
      {
        duration: 520,
        easing: 'cubic-bezier(.55, 0, .9, .6)',
        fill: 'forwards'
      }
    ).onfinish = () => torn.remove();
  }

  /** One package more or less only feeds the paper out, or back in. */
  function feed(from: number) {
    settle();
    const to = sheet.offsetHeight;
    if (reducedMotion() || from === to) return;
    stop();
    feeding = sheet.animate([{ height: `${from}px` }, { height: `${to}px` }], {
      duration: 240,
      easing: 'cubic-bezier(.3, 0, .2, 1)'
    });
  }

  return { print, tear, feed, settle };
}
