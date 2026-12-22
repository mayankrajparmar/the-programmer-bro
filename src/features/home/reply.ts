/*
 * Cuts a model's saved reply into paragraphs of words, so the home page can show it word by
 * word and mark the blanks it leaves, like "[Your Name]". The words are the model's own; only
 * Markdown's bold marks and divider lines go.
 */

export interface ReplyPiece {
  text: string;
  /** A blank left for the reader to fill in. */
  blank: boolean;
}

/** The same blanks countBlanks (src/lib/words.ts) counts. */
const PIECE = /\[[^\]\n]+\](?!\()|[^\s[]+|\[/g;

export function replyParagraphs(reply: string): ReplyPiece[][][] {
  return reply
    .split(/\n\s*\n/)
    .map((block) => block.replace(/\*\*/g, "").trim())
    .filter((block) => block && !/^[-*_]{1,}$/.test(block))
    .map((block) =>
      block.split("\n").map((line) => {
        const pieces: ReplyPiece[] = [];
        let end = 0;
        for (const match of line.matchAll(PIECE)) {
          const blank = match[0].startsWith("[") && match[0].length > 1;
          const last = pieces.at(-1);
          const joined = match.index === end && last !== undefined;
          // Punctuation right after a word or a blank stays with what it follows.
          if (joined && !blank && !last.blank) last.text += match[0];
          else pieces.push({ text: joined ? match[0] : `${end > 0 ? " " : ""}${match[0]}`, blank });
          end = match.index + match[0].length;
        }
        return pieces;
      }),
    );
}
