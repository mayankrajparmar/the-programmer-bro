/*
 * Counting words and spotting layout in a model's reply, for the lessons that report real
 * runs (Prompt Engineering) and the prompt lab's run report. Framework-free, so jobs/ can
 * import it too.
 */

/** Markdown markers that aren't words: heading hashes, list bullets, bold and italic stars. */
const MARKUP = /^(#{1,6}|[-*+]|\d+[.)])$|^\*+|\*+$|^_+|_+$/g;

/**
 * Words as a reader counts them: runs of letters or digits, with markup removed, so
 * "**UPI** is fast" is 3 words and "₹10,000" is one.
 */
export function countWords(text: string): number {
  return text
    .split(/\s+/)
    .map((token) => token.replace(MARKUP, ""))
    .filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

/** The parts of a reply that show its layout: headings, list items and paragraphs. */
export function replyShape(text: string): {
  headings: number;
  listItems: number;
  paragraphs: number;
} {
  const lines = text.split("\n").map((line) => line.trim());
  const headings = lines.filter((line) => /^#{1,6}\s/.test(line) || /^\*\*[^*]+\*\*:?$/.test(line));
  const listItems = lines.filter((line) => /^([-*+]|\d+[.)])\s/.test(line));
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(
      (block) =>
        block.length > 0 &&
        !/^#{1,6}\s/.test(block) &&
        !/^([-*+]|\d+[.)])\s/.test(block) &&
        !/^\*\*[^*]+\*\*:?$/.test(block) &&
        !/^(-{3,}|\*{3,}|_{3,})$/.test(block),
    );
  return { headings: headings.length, listItems: listItems.length, paragraphs: paragraphs.length };
}

/**
 * Blanks a reply leaves for the reader to fill in, written in square brackets, like
 * "[Your Name]" or "[Start Date]". Markdown links, "[text](url)", aren't blanks.
 */
export function countBlanks(text: string): number {
  return text.match(/\[[^\]\n]+\](?!\()/g)?.length ?? 0;
}

/** The middle value: half the numbers are at or below it. */
export function median(values: readonly number[]): number {
  if (values.length === 0) return Number.NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}
