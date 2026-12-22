import { countBlanks } from "@/lib/words";
import RUNS from "../../../content/prompt-lab/context-and-why.runs.json";
import type { ComparedPrompt } from "./components/prompt-compare";
import { replyParagraphs } from "./reply";

/*
 * The home page's Prompt Engineering exhibit: a leave email asked for with and without the
 * background, from the saved runs behind that lesson. Every number is counted from the text.
 */

const LABELS: Record<string, string> = { bare: "Short prompt", context: "Prompt with background" };

const plural = (count: number) => `${count} ${count === 1 ? "blank" : "blanks"}`;

function compared(id: string): ComparedPrompt {
  const run = RUNS.prompts.find((prompt) => prompt.id === id);
  const reply = run?.replies[0];
  if (!run || !reply) throw new Error(`context-and-why.runs.json has no "${id}" replies`);
  const blanks = run.replies.map(countBlanks);
  const range =
    Math.min(...blanks) === Math.max(...blanks)
      ? plural(Math.min(...blanks))
      : `${Math.min(...blanks)} to ${Math.max(...blanks)} blanks`;
  return {
    id,
    label: LABELS[id] ?? run.label,
    prompt: run.text,
    reply: replyParagraphs(reply),
    verdict: `This reply leaves ${plural(countBlanks(reply))} for you to fill in. Across ${run.replies.length} runs of the same prompt, it was ${range}.`,
  };
}

export const COMPARED_PROMPTS: ComparedPrompt[] = [compared("bare"), compared("context")];
export const COMPARE_LESSON = "context-and-why";
export const COMPARE_MODEL = "Gemini 3.5 Flash-Lite";
export const COMPARE_DATE = new Date(RUNS.ranAt).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
if (RUNS.model !== "gemini-3.5-flash-lite")
  throw new Error("Update COMPARE_MODEL to match the runs");
