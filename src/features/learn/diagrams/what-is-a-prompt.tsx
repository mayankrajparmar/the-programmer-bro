import { cn } from "@/lib/utils";
import { type BarRow, ChanceBars, percentText } from "./chance-bars";
import DATA from "./what-is-a-prompt.json";

/*
 * Prompt Engineering lesson 1's figures. Figure 1 sets a short chat, as you see it in an
 * app, beside the one piece of text the model reads, in the Zephyr chat format that
 * Hugging Face's chat-templating guide shows. Figure 2 is real GPT-2 numbers
 * (scripts/lessons/what-is-a-prompt.py writes what-is-a-prompt.json): its chances for the
 * next word after the same ending, with and without a little context, and five draws.
 */

export { DATA as CONTEXT_TEST };

type Role = "system" | "user" | "assistant";

interface Message {
  role: Role;
  content: string;
}

/** A made-up chat. The system prompt is a short stand-in: real ones run to thousands of words. */
export const CHAT: readonly Message[] = [
  { role: "system", content: "You are a helpful assistant. Today's date is 22 November 2026." },
  { role: "user", content: "I'm opening a chai stall outside a college in Pune." },
  { role: "assistant", content: "That sounds like a great spot! How can I help?" },
  { role: "user", content: "Suggest a name for it." },
];

/** One message in Zephyr's format: the role's marker, the text, then the end token </s>. */
const zephyr = ({ role, content }: Message) => `<|${role}|>\n${content}</s>\n`;

/** The cue that the assistant's turn starts here, so the model answers instead of carrying on. */
export const CUE = "<|assistant|>\n";

/** The whole chat as the model reads it: one piece of text. */
export const CHAT_TEXT = CHAT.map(zephyr).join("") + CUE;

interface Part {
  label: string;
  text: string;
  tone: "hidden" | "earlier" | "new" | "cue";
}

/** The model's text, split into the parts the figure labels. */
export const PARTS: readonly Part[] = [
  { label: "The app's system prompt, hidden from you", text: zephyr(CHAT[0]!), tone: "hidden" },
  {
    label: "Earlier messages, sent again",
    text: CHAT.slice(1, 3).map(zephyr).join(""),
    tone: "earlier",
  },
  { label: "Your new message", text: zephyr(CHAT[3]!), tone: "new" },
  { label: "The cue: the assistant's turn starts here", text: CUE, tone: "cue" },
];

const TONE: Record<Part["tone"], string> = {
  hidden: "border-amber border-dashed bg-amber-subtle",
  earlier: "border-border bg-surface",
  new: "border-amber bg-surface",
  cue: "border-amber bg-amber-subtle",
};

/** Figure 1: the chat as you see it, and as the model reads it. */
export function ChatAsTextDiagram() {
  const visible = CHAT.filter((message) => message.role !== "system");
  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <section
        aria-label="The chat as you see it in the app"
        className="grid content-start gap-3 rounded-md border border-border bg-surface-raised p-4"
      >
        <h3 className="m-0 font-display text-label">What you see</h3>
        <ol className="m-0 grid list-none gap-2 p-0">
          {visible.map((message) => (
            <li
              key={message.content}
              className={cn(
                "max-w-[85%] rounded-md px-3 py-2 text-small",
                message.role === "user"
                  ? "justify-self-end bg-amber-subtle"
                  : "justify-self-start border border-border bg-surface",
              )}
            >
              <span className="sr-only">{message.role === "user" ? "You: " : "Assistant: "}</span>
              {message.content}
            </li>
          ))}
        </ol>
      </section>
      <section
        aria-label="The same chat as the model reads it, as one piece of text"
        className="grid content-start gap-3 rounded-md border border-border bg-surface-raised p-4"
      >
        <h3 className="m-0 font-display text-label">What the model reads</h3>
        <ol className="m-0 grid list-none gap-2 p-0">
          {PARTS.map((part) => (
            <li key={part.label} className="grid gap-1">
              <span className="text-caption text-text-muted">{part.label}</span>
              <span
                className={cn(
                  "block rounded-sm border px-3 py-2 font-mono text-code-small break-words whitespace-pre-wrap",
                  TONE[part.tone],
                )}
              >
                {part.text.trimEnd()}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

type PromptName = keyof typeof DATA.prompts;

/** GPT-2's six most likely next tokens, then everything else together. */
export const chanceRows = (name: PromptName): readonly BarRow[] => {
  const { top } = DATA.prompts[name];
  const shown = top.reduce((sum, token) => sum + token.percent, 0);
  return [
    ...top,
    { text: "every other token", percent: Math.round((100 - shown) * 10) / 10, muted: true },
  ];
};

function ChancePanel({ name, title }: { name: PromptName; title: string }) {
  const { prompt, draws } = DATA.prompts[name];
  return (
    <section
      aria-label={title}
      className="grid content-start gap-3 rounded-md border border-border bg-surface-raised p-4"
    >
      <h3 className="m-0 font-display text-label">{title}</h3>
      <p className="m-0 rounded-sm border border-border bg-surface px-3 py-2 font-mono text-code-small">
        {prompt} <span className="text-text-muted">___</span>
      </p>
      <ChanceBars
        label={`GPT-2's chances for the word after “${prompt}”`}
        rows={chanceRows(name)}
        compact
      />
      <div className="grid gap-1 border-t border-border pt-3">
        <p className="m-0 text-caption text-text-muted">Five draws, weighted by these chances</p>
        <ol aria-label="Five draws" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {draws.map((draw, index) => (
            <li
              key={index}
              className="rounded-sm border border-border bg-surface px-2 py-0.5 font-mono text-code-small"
            >
              {draw.trim()}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Figure 2: the same ending, with and without a little context. */
export function ContextChancesDiagram() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <ChancePanel name="bare" title="No context" />
      <ChancePanel name="context" title="A little context" />
    </div>
  );
}

/** Figure 1 as text, for the Markdown copy of the lesson (llms-full.txt). */
export const chatAsTextMarkdown = [
  "What you see in the app:",
  "",
  ...CHAT.filter((message) => message.role !== "system").map(
    (message) => `- ${message.role === "user" ? "You" : "Assistant"}: ${message.content}`,
  ),
  "",
  "What the model reads, as one piece of text:",
  "",
  "```text",
  CHAT_TEXT,
  "```",
  "",
  `In order: ${PARTS.map((part) => part.label.toLowerCase()).join("; ")}.`,
].join("\n");

const panelMarkdown = (name: PromptName, title: string) => {
  const { prompt, draws } = DATA.prompts[name];
  return [
    `${title}: "${prompt} ___"`,
    "",
    ...chanceRows(name).map((row) => `- "${row.text}": ${percentText(row.percent)}`),
    "",
    `Five draws: ${draws.map((draw) => draw.trim()).join(", ")}.`,
  ].join("\n");
};

/** Figure 2 as text. */
export const contextChancesMarkdown = [
  panelMarkdown("bare", "No context"),
  panelMarkdown("context", "A little context"),
].join("\n\n");
