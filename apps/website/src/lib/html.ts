export const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? '' : 's'}`;

const TOKENS =
  /('[^']*'|"[^"]*")|((?<!:)\/\/.*|&lt;!--.*?-->)|\b(import|from|export|default|const|async|await|return|if)\b|(&lt;\/?[A-Za-z][\w]*|(?<!=)\/?>(?=$|\s|&lt;))/g;

/** Colours one line of code: strings, comments, keywords and tags. */
export const highlight = (line: string) =>
  escape(line).replace(TOKENS, (match, string, comment, keyword) => {
    const kind = string ? 's' : comment ? 'm' : keyword ? 'k' : 't';
    return `<span class="${kind}">${match}</span>`;
  });
