import { countWords, median, replyShape } from "../../src/lib/words.ts";
import type { SavedRuns } from "./experiment.ts";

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
      "```text",
      prompt.text,
      "```",
      "",
      `Words per reply: ${words.join(", ")} (median ${median(words)}).`,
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
