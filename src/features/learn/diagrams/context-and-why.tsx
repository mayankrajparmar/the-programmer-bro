import RUNS from "../../../../content/prompt-lab/context-and-why.runs.json";
import {
  rangeText,
  ranOnDate,
  replyStats as sharedReplyStats,
  type RunFact,
  RunsPanel,
  runsPanelMarkdown,
  wordScale,
} from "./prompt-runs";

/*
 * Prompt Engineering lesson 3's figures, from real replies the prompt lab saved
 * (content/prompt-lab/context-and-why.runs.json): a leave request asked for with no
 * background, with background, and with background plus the reason for its one rule, five
 * runs each on Gemini. Every number is worked out here from the saved text.
 */

export { RUNS as LEAVE_RUNS };

export type LeavePromptId = "bare" | "context" | "reason";

export const replyStats = (id: LeavePromptId) => sharedReplyStats(RUNS, id);

/** The date the replies were made, as the lesson writes it. */
export const ranOn = ranOnDate(RUNS);

/** How many of a prompt's replies contain some text. */
export const repliesWith = (id: LeavePromptId, text: string) =>
  replyStats(id).replies.filter((reply) => reply.includes(text)).length;

const PANELS: readonly { id: LeavePromptId; title: string }[] = [
  { id: "bare", title: "No background" },
  { id: "context", title: "With background" },
  { id: "reason", title: "Background, and the reason for the rule" },
];

const SCALE = wordScale(...PANELS.map((panel) => replyStats(panel.id).words));

const facts = (id: LeavePromptId): RunFact[] => {
  const stats = replyStats(id);
  return [
    { label: "Median length", value: `${stats.medianWords} words` },
    { label: "Blanks left to fill in", value: rangeText(stats.blankRange) },
  ];
};

/** Figure 1: five replies to each of the three prompts, measured. */
export function LeaveResultsDiagram() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {PANELS.map(({ id, title }) => {
        const stats = replyStats(id);
        return (
          <RunsPanel
            key={id}
            title={title}
            prompt={stats.prompt}
            words={stats.words}
            scale={SCALE}
            facts={facts(id)}
          />
        );
      })}
    </div>
  );
}

/**
 * What a leave request needs, the blank the bare prompt's replies left for it, and what the
 * background gave. The last row is the one thing the background never said.
 */
export const NEEDS: readonly { need: string; blank: string; given: string }[] = [
  { need: "Your manager's name", blank: "[Manager's Name]", given: "Priya" },
  { need: "The dates", blank: "[Start Date]", given: "13 to 15 January" },
  { need: "Who covers your work", blank: "Colleague's Name", given: "Arjun" },
  { need: "Your own name", blank: "[Your Name]", given: "[Your Name]" },
];

const count = (n: number, of: number) => `${n} of ${of}`;

/** Figure 2: the blanks, and what the background put in their place. */
export function BlanksFilledDiagram() {
  const total = replyStats("bare").replies.length;
  return (
    <div className="overflow-x-auto rounded-md border border-border bg-surface-raised">
      <table className="w-full border-collapse text-small">
        <caption className="sr-only">
          What each leave request needs, how often the replies without background left it blank, and
          what the replies with background wrote instead
        </caption>
        <thead>
          <tr className="border-b border-border text-left">
            <th scope="col" className="p-3 font-semibold">
              What the email needs
            </th>
            <th scope="col" className="p-3 font-semibold">
              No background: left blank
            </th>
            <th scope="col" className="p-3 font-semibold">
              With background: written in
            </th>
          </tr>
        </thead>
        <tbody>
          {NEEDS.map((row) => {
            const stillBlank = row.given === row.blank;
            return (
              <tr key={row.need} className="border-b border-border last:border-b-0">
                <th scope="row" className="p-3 text-left font-normal">
                  {row.need}
                </th>
                <td className="p-3">
                  <code className="font-mono text-code-small">{row.blank}</code>
                  <span className="text-text-muted">
                    {" "}
                    in {count(repliesWith("bare", row.blank), total)}
                  </span>
                </td>
                <td className="p-3">
                  {stillBlank ? (
                    <>
                      <span>Still blank</span>
                      <span className="text-text-muted">
                        {" "}
                        in {count(repliesWith("context", row.given), total)}: the background never
                        said it
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="font-semibold">{row.given}</span>
                      <span className="text-text-muted">
                        {" "}
                        in {count(repliesWith("context", row.given), total)}
                      </span>
                    </>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Figure 1 as text, for the Markdown copy of the lesson (llms-full.txt). */
export const leaveResultsMarkdown = PANELS.map(({ id, title }) => {
  const stats = replyStats(id);
  return runsPanelMarkdown(title, stats.prompt, stats.words, facts(id));
}).join("\n\n");

/** Figure 2 as text. */
export const blanksFilledMarkdown = (() => {
  const total = replyStats("bare").replies.length;
  return [
    "| What the email needs | No background: left blank | With background: written in |",
    "| --- | --- | --- |",
    ...NEEDS.map((row) => {
      const given =
        row.given === row.blank
          ? `Still blank in ${count(repliesWith("context", row.given), total)}`
          : `${row.given} in ${count(repliesWith("context", row.given), total)}`;
      return `| ${row.need} | ${row.blank} in ${count(repliesWith("bare", row.blank), total)} | ${given} |`;
    }),
  ].join("\n");
})();
