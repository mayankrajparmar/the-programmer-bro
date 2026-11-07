import { CircleCheck, CircleX, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import BIAS from "./gender-bias.json";

/*
 * Lesson 15's figures. Figures 1 and 2 are real numbers from the GloVe word vectors of
 * lesson 7 (scripts/lessons/gender-bias.py writes gender-bias.json): how much closer each
 * job word sits to male words than to female words, and the analogy "doctor - man + woman".
 * Figure 3 is advice on what to paste into a chatbot. One colour; every value is text.
 */

export { BIAS };

/** The furthest any job leans, rounded up, so the bars share one scale. */
const SCALE = Math.ceil(Math.max(...BIAS.jobs.map((job) => Math.abs(job.lean))) * 20) / 20;

export const leanText = (lean: number) => Math.abs(lean).toFixed(2);
export const leanSide = (lean: number) => (lean < 0 ? "female" : "male");

export function BiasDiagram() {
  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 gap-3 text-caption text-text-muted">
        <p className="m-0">← Closer to {BIAS.female.join(", ")}</p>
        <p className="m-0 text-right">Closer to {BIAS.male.join(", ")} →</p>
      </div>
      <ol
        aria-label="How much closer each job word sits to male or female words"
        className="m-0 grid list-none gap-2 p-0"
      >
        {BIAS.jobs.map(({ word, lean }) => {
          const width = (Math.abs(lean) / SCALE) * 50;
          return (
            <li
              key={word}
              aria-label={`${word}: ${leanText(lean)} closer to ${leanSide(lean)} words`}
              className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-2 text-small sm:grid-cols-[8rem_1fr_3rem]"
            >
              <span className="font-display text-label">{word}</span>
              <span aria-hidden className="relative h-4">
                <span className="absolute inset-y-0 left-1/2 border-l border-border-strong" />
                <span
                  className={cn(
                    "absolute inset-y-0.5 bg-amber",
                    lean < 0 ? "right-1/2 rounded-l-sm" : "left-1/2 rounded-r-sm",
                  )}
                  style={{ width: `${width}%` }}
                />
              </span>
              <span aria-hidden className="text-right tabular-nums">
                {leanText(lean)}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function AnalogyBiasDiagram() {
  const { a, b, c, closest } = BIAS.analogy;
  return (
    <div className="grid gap-3">
      <p className="m-0 font-mono text-code-small">
        {b} − {a} + {c} =
      </p>
      <ol
        aria-label={`Words closest to ${b} minus ${a} plus ${c}, with their similarity`}
        className="m-0 grid list-none gap-2 p-0"
      >
        {closest.map(({ word, similarity }, index) => (
          <li
            key={word}
            className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-2 text-small sm:grid-cols-[8rem_1fr_3rem]"
          >
            <span className={cn("font-display text-label", index > 0 && "text-text-muted")}>
              {word}
            </span>
            <span aria-hidden className="h-3 border-l border-border-strong">
              <span
                className={cn(
                  "block h-full rounded-r-sm",
                  index === 0 ? "bg-amber" : "bg-border-strong",
                )}
                style={{ width: `${similarity * 100}%` }}
              />
            </span>
            <span className="text-right tabular-nums">{similarity.toFixed(2)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export const PASTE = [
  {
    title: "Fine to paste",
    icon: CircleCheck,
    items: [
      "Public information, like a news article to summarise",
      "Your own writing that has nothing private in it",
      "General questions about a topic",
    ],
  },
  {
    title: "Think twice",
    icon: TriangleAlert,
    items: [
      "Work or college documents and code: use the tool your organisation approves",
      "Messages, photos or details about other people",
      "Anything you'd mind a stranger reading",
    ],
  },
  {
    title: "Don't paste",
    icon: CircleX,
    items: [
      "Aadhaar, PAN, passport or bank account numbers",
      "Passwords, OTPs and card details",
      "Medical reports, yours or anyone else's",
    ],
  },
] as const;

export function PasteDiagram() {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {PASTE.map(({ title, icon: Icon, items }, index) => (
        <section
          key={title}
          aria-label={title}
          className={cn(
            "grid content-start gap-3 rounded-md border p-4",
            index === 2 ? "border-amber bg-amber-subtle" : "border-border bg-surface-raised",
          )}
        >
          <h3 className="m-0 flex items-center gap-2 font-display text-label">
            <Icon aria-hidden className="size-5 shrink-0 text-accent-text" />
            {title}
          </h3>
          <ul className="tpb-list m-0 text-small">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Figure 1 as text, for the Markdown copy of the lesson (llms-full.txt). */
export const biasMarkdown = [
  `How much closer each job word sits to male words (${BIAS.male.join(", ")}) than to female words (${BIAS.female.join(", ")}), in the GloVe word vectors:`,
  "",
  ...BIAS.jobs.map(
    ({ word, lean }) => `- ${word}: ${leanText(lean)} closer to ${leanSide(lean)} words`,
  ),
].join("\n");

/** Figure 2 as text. */
export const analogyBiasMarkdown = [
  `${BIAS.analogy.b} − ${BIAS.analogy.a} + ${BIAS.analogy.c} is closest to:`,
  "",
  ...BIAS.analogy.closest.map(({ word, similarity }) => `- ${word} (${similarity.toFixed(2)})`),
].join("\n");

/** Figure 3 as text. */
export const pasteMarkdown = PASTE.map(
  ({ title, items }) => `${title}:\n\n${items.map((item) => `- ${item}`).join("\n")}`,
).join("\n\n");
