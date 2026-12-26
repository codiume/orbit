import { announce } from './dom';

const timers = new WeakMap<HTMLElement, number>();
const labels = new WeakMap<HTMLElement, string>();

function copyWithoutClipboard(text: string) {
  const area = document.createElement('textarea');
  area.value = text;
  area.style.cssText = 'position:fixed;top:0;opacity:0';
  document.body.append(area);
  area.select();
  const copied = document.execCommand('copy');
  area.remove();
  return copied;
}

/** Copies text and says so on the button that was pressed. */
export async function copy(button: HTMLElement, text: string) {
  const label = labels.get(button) ?? button.innerHTML;
  labels.set(button, label);
  let copied = true;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    copied = copyWithoutClipboard(text);
    button.focus();
  }
  button.textContent = copied ? 'Copied' : 'Could not copy';
  announce(button.textContent);
  clearTimeout(timers.get(button));
  timers.set(
    button,
    window.setTimeout(() => (button.innerHTML = label), 1600)
  );
  return copied;
}
