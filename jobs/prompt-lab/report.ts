import { countWords, median, replyShape } from "../../src/lib/words.ts";
import type { ReplyMetrics, SavedRuns } from "./experiment.ts";

/** Median time and tokens per reply, leaving out what the API didn't report. */
function metricsLine(metrics: ReplyMetrics[]): string {
  const middle = (values: (number | undefined)[]) => {
    const known = values.filter((value): value is number => value !== undefined);
    return known.length ? median(known) : undefined;
  };
  const parts = [`median ${middle(metrics.map((metric) => metric.ms))} ms`];
  const output = middle(metrics.map((metric) => metric.outputTokens));
  const thoughts = middle(metrics.map((metric) => metric.thoughtsTokens));
  if (output !== undefined) parts.push(`${output} reply tokens`);
  if (thoughts !== undefined) parts.push(`${thoughts} thinking tokens`);
  return `Per reply: ${parts.join(", ")}.`;
}

/** A Markdown summary of a run, for the terminal and the GitHub Actions run page. */
export function formatReport(runs: SavedRuns): string {
  const lines = [
    `## Prompt lab: ${runs.experiment}`,
    "",
    `Model: ${runs.modelVersion ?? runs.model}, ${runs.ranAt}. Each run was a new chat${runs.settings.systemPrompt === "none" ? " with no system prompt" : ""}.`,
    "",
  ];
  for (const prompt of runs.prompts) {
    const words = prompt.replies.map(countWords);
    lines.push(
      `### ${prompt.label} (\`${prompt.id}\`)`,
      "",
      ...(prompt.system ? ["System prompt:", "", "```text", prompt.system, "```", ""] : []),
      ...(prompt.thinking ? [`Thinking level: ${prompt.thinking}.`, ""] : []),
      ...(prompt.schema ? ["The API made the reply follow a JSON Schema.", ""] : []),
      ...(prompt.before ?? []).flatMap((step, index) => [
        `Step ${index + 1} (\`${step.id}\`):`,
        "",
        "```text",
        step.text,
        "```",
        "",
      ]),
      ...(prompt.before ? ["Last step:", ""] : []),
      "```text",
      prompt.text,
      "```",
      "",
      `Words per reply: ${words.join(", ")} (median ${median(words)}).`,
      ...(prompt.metrics ? [metricsLine(prompt.metrics)] : []),
      "",
      "| Run | Words | Headings | List items | Paragraphs |",
      "| --- | ---: | ---: | ---: | ---: |",
      ...prompt.replies.map((reply, index) => {
        const shape = replyShape(reply);
        return `| ${index + 1} | ${words[index]} | ${shape.headings} | ${shape.listItems} | ${shape.paragraphs} |`;
      }),
      "",
    );
  }
  return lines.join("\n");
}
