import { FILES } from './packages';
import type { addedLines } from './files';

type Added = ReturnType<typeof addedLines>;

const barWidth = (word: string) =>
  word.length < 3 ? 1 : word.length < 8 ? 2 : word.length < 16 ? 3 : 4;

/**
 * Draws the added code as a barcode: one bar for each word, wider for longer
 * words, in the colour of its file. More code prints more rows.
 */
export function barcode(lines: Added, unitsPerRow = 230) {
  const bars = lines.flatMap(({ text, by, file }) => {
    let path = '';
    let width = 0;
    for (const word of text.split(/\s+/).filter(Boolean)) {
      const bar = barWidth(word);
      path += `M${width} 0h${bar}v1h-${bar}z`;
      width += bar + 1;
    }
    // One more unit leaves a gap between lines.
    return path ? { by, file, path, width: width + 1 } : [];
  });

  const total = bars.reduce((sum, bar) => sum + bar.width, 0);
  const rowCount = Math.max(1, Math.ceil(total / unitsPerRow));
  const rows: { width: number; html: string }[] = [];
  for (const bar of bars) {
    let row = rows.at(-1);
    const full = row && row.width > total / rowCount - bar.width / 2;
    if (!row || (full && rows.length < rowCount)) {
      row = { width: 0, html: '' };
      rows.push(row);
    }
    row.html += `<path data-by="${bar.by}" style="fill:${FILES[bar.file].color}" transform="translate(${row.width})" d="${bar.path}"/>`;
    row.width += bar.width;
  }

  return rows
    .map(({ width, html }) => {
      const units = width - 2;
      return `<svg viewBox="0 0 ${units} 1" preserveAspectRatio="none" style="width:min(100%, ${units * 3}px)">${html}</svg>`;
    })
    .join('');
}
