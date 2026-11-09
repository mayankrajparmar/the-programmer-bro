import { cn } from "@/lib/utils";
import CAPSTONE from "./capstone.json";
import { Flow, type FlowStage, flowMarkdown } from "./flow";
import GPT2_DATA from "./gpt2-attention.json";
import { TokenChips } from "./tokens";

/*
 * Lesson 16's figures, the journey of one prompt. Figure 1 maps the whole trip, with the
 * lesson that explains each step. Figures 2 to 4 are real numbers from GPT-2 for the
 * prompt "Mumbai is the capital of the state of" (scripts/lessons/capstone.py writes
 * capstone.json): its tokens, its chances for the next token, and the reply it writes when
 * it always takes the top token. One colour; every value is text.
 */

export { CAPSTONE };
export const MODEL = GPT2_DATA.model;

const count = (n: number) => n.toLocaleString("en-IN");

export const JOURNEY: readonly FlowStage[] = [
  {
    name: "You press Enter",
    badge: "lesson 15",
    detail: "Your message leaves your device for the company's computers.",
  },
  {
    name: "The app builds the context",
    badge: "lessons 5, 8, 12 and 14",
    detail:
      "It writes the system message, the chat so far and your message into one long text, marked with special tokens. It may add search results or descriptions of tools.",
  },
  {
    name: "Tokens",
    badge: "lesson 5",
    detail: "The text is split into tokens, and each token becomes its ID number.",
    result: `${CAPSTONE.tokens.length} tokens, for our prompt.`,
  },
  {
    name: "Embeddings",
    badge: "lessons 7 and 10",
    detail: "Each ID picks out a list of numbers, and the token's position is added.",
    result: `${CAPSTONE.tokens.length} lists of ${count(MODEL.width)} numbers each, in GPT-2.`,
  },
  {
    name: "Transformer blocks",
    badge: "lessons 9 and 10",
    detail:
      "In each block, attention lets the tokens share information, and a small neural network works on each one. The block repeats, again and again.",
    result: `${MODEL.layers} blocks, with ${MODEL.layers * MODEL.heads} attention heads, in GPT-2.`,
    highlight: true,
  },
  {
    name: "Chances for the next token",
    badge: "lesson 4",
    detail: "The last token's numbers become a chance for every token the model knows.",
    result: `${count(MODEL.vocab)} chances, in GPT-2.`,
  },
  {
    name: "Pick one, and go round again",
    badge: "lessons 4 and 13",
    detail:
      "One token is picked, guided by the temperature, added to the text, and everything runs again. A reasoning model writes its thinking in this loop before its answer.",
  },
  {
    name: "Stop and show",
    badge: "lesson 12",
    detail:
      "A chatbot stops when it writes its end-of-turn token. The app shows the words as they arrive.",
  },
  {
    name: "You check it",
    badge: "lessons 6 and 15",
    detail: "Is it true? Does it leave something out? Is it safe to use?",
  },
];

export function JourneyDiagram() {
  return <Flow label="The journey of a prompt, from your keyboard to the reply" stages={JOURNEY} />;
}

export function PromptTokensDiagram() {
  return (
    <div className="grid gap-4">
      <p className="m-0 font-mono text-code">{CAPSTONE.prompt}</p>
      <TokenChips
        label={`“${CAPSTONE.prompt}” as ${CAPSTONE.tokens.length} GPT-2 tokens, each with its ID`}
        tokens={CAPSTONE.tokens}
      />
    </div>
  );
}

const percentText = (percent: number) => `${percent.toFixed(1)}%`;

interface BarRow {
  text: string;
  percent: number;
  /** A summary row ("the other tokens"): plain muted text and a grey bar. */
  muted?: boolean;
}

/** The five most likely next tokens at temperature 1, then everything else. */
export const NEXT_ROWS: readonly BarRow[] = [
  ...CAPSTONE.next.map((choice) => ({ text: choice.text, percent: choice.percent["1"] })),
  {
    text: `the other ${count(MODEL.vocab - CAPSTONE.next.length)} tokens`,
    percent: CAPSTONE.restPercent["1"],
    muted: true,
  },
];

/** Tokens with their chances, as bars on a 0–100% scale. */
function ChanceBars({ label, rows }: { label: string; rows: readonly BarRow[] }) {
  return (
    <ol aria-label={label} className="m-0 grid list-none gap-2 p-0">
      {rows.map((row, index) => (
        <li
          key={`${index}-${row.text}`}
          className="grid grid-cols-[minmax(0,9rem)_1fr_3.25rem] items-center gap-2 text-small sm:grid-cols-[11rem_1fr_3.5rem]"
        >
          {row.muted ? (
            <span className="text-text-muted">{row.text}</span>
          ) : (
            <span className="font-mono text-code-small whitespace-pre">
              {row.text.startsWith(" ") && <span className="text-text-muted">·</span>}
              {row.text.trimStart()}
            </span>
          )}
          <span aria-hidden className="h-3 border-l border-border-strong">
            <span
              className={cn(
                "block h-full min-w-px rounded-r-sm",
                row.muted ? "bg-border-strong" : "bg-amber",
              )}
              style={{ width: `${row.percent}%` }}
            />
          </span>
          <span className="text-right tabular-nums">{percentText(row.percent)}</span>
        </li>
      ))}
    </ol>
  );
}

export function NextChancesDiagram() {
  return (
    <div className="grid gap-3">
      <p className="m-0 font-mono text-code-small">
        {CAPSTONE.prompt} <span className="text-text-muted">___</span>
      </p>
      <ChanceBars label="GPT-2's chances for the next token" rows={NEXT_ROWS} />
      <p className="m-0 text-caption text-text-muted">
        A dot marks a space at the start of a token.
      </p>
    </div>
  );
}

export const REPLY_TEXT = CAPSTONE.reply.map((token) => token.text).join("");

export function ReplyDiagram() {
  return (
    <div className="grid gap-3">
      <p className="m-0 rounded-sm border border-border bg-surface px-3 py-2 font-mono text-code-small">
        <span className="text-text-muted">{CAPSTONE.prompt}</span>
        <span className="font-semibold">{REPLY_TEXT}</span>…
      </p>
      <ChanceBars
        label="Each token GPT-2 picked, in order, with the chance it gave that token"
        rows={CAPSTONE.reply}
      />
    </div>
  );
}

/** Figure 1 as text, for the Markdown copy of the lesson (llms-full.txt). */
export const journeyMarkdown = flowMarkdown(JOURNEY);

/** Figure 2 as text. */
export const promptTokensMarkdown = [
  `"${CAPSTONE.prompt}" as ${CAPSTONE.tokens.length} GPT-2 tokens, with their IDs:`,
  "",
  ...CAPSTONE.tokens.map((token) => `- "${token.text}": ${token.id}`),
].join("\n");

/** Figure 3 as text. */
export const nextChancesMarkdown = [
  `GPT-2's chances for the token after "${CAPSTONE.prompt}":`,
  "",
  ...NEXT_ROWS.map((row) => `- "${row.text}": ${percentText(row.percent)}`),
].join("\n");

/** Figure 4 as text. */
export const replyMarkdown = [
  `GPT-2's reply, always taking its top token: "${CAPSTONE.prompt}${REPLY_TEXT}…"`,
  "",
  ...CAPSTONE.reply.map((token) => `- "${token.text}": ${percentText(token.percent)}`),
].join("\n");
