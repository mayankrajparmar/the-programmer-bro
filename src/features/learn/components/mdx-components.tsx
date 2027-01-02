import type { MDXComponents } from "mdx/types";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { Callout, type CalloutKind } from "@/components/ui/callout";
import { CodeBlock, InlineCode } from "@/components/ui/code-block";
import { isCodeLanguage } from "@/lib/highlight";
import { cn } from "@/lib/utils";
import { isLessonComingSoon } from "../server/content";
import { AiLayersDiagram } from "../diagrams/ai-layers";
import { AiTimelineDiagram } from "../diagrams/ai-timeline";
import {
  BaseModelDiagram,
  BasePatternDiagram,
  TrainingStagesDiagram,
} from "../diagrams/base-model";
import {
  JourneyDiagram,
  NextChancesDiagram,
  PromptTokensDiagram,
  ReplyDiagram,
} from "../diagrams/capstone";
import { LlmSizesDiagram } from "../diagrams/llm-sizes";
import { DigitGuessesDiagram, DigitNetworkDiagram } from "../diagrams/digit-network";
import { AttentionDiagram, TransformerPipelineDiagram } from "../diagrams/gpt2-attention";
import { LossCurveDiagram, SamosaHillDiagram } from "../diagrams/how-models-learn";
import { MeaningMapDiagram } from "../diagrams/meaning-map";
import { NeuronDiagram } from "../diagrams/neuron";
import { NextTokenDiagram } from "../diagrams/next-token";
import { RagPipelineDiagram } from "../diagrams/rag-pipeline";
import { AgentRunDiagram, PatchesDiagram, VoiceDiagram } from "../diagrams/multimodal-agents";
import { AimeDiagram, ThinkingDiagram } from "../diagrams/reasoning";
import { AnalogyBiasDiagram, BiasDiagram, PasteDiagram } from "../diagrams/responsible-ai";
import { BlockDiagram } from "../diagrams/transformer-block";
import { SearchVsLlmDiagram } from "../diagrams/search-vs-llm";
import { HindiTokensDiagram, TokenIdsDiagram } from "../diagrams/tokens";
import { BlanksFilledDiagram, LeaveResultsDiagram } from "../diagrams/context-and-why";
import { CopyingDiagram, SortingShapesDiagram } from "../diagrams/examples";
import { RoleOpeningsDiagram, RoleResultsDiagram } from "../diagrams/roles";
import { FieldNamesDiagram, FormatResultsDiagram } from "../diagrams/output-format";
import {
  ChainResultsDiagram,
  ChainStepsDiagram,
  ReviewCountsDiagram,
} from "../diagrams/prompt-chaining";
import { FixResultsDiagram, TestResultsDiagram } from "../diagrams/prompts-for-coding";
import {
  FactAnswersDiagram,
  HiddenNoteDiagram,
  NotesQuizDiagram,
} from "../diagrams/honest-answers";
import { ThinkGridDiagram, WrongTotalsDiagram } from "../diagrams/room-to-think";
import { LayoutsDiagram, StructureResultsDiagram } from "../diagrams/structure";
import { BriefPartsDiagram, BriefResultsDiagram } from "../diagrams/say-what-you-want";
import { ChatAsTextDiagram, ContextChancesDiagram } from "../diagrams/what-is-a-prompt";

/*
 * What lesson MDX can use, following the lesson template (hook, concept,
 * analogy, example, try it, key takeaways). Plain Markdown maps to styled
 * elements; spacing between blocks comes from .tpb-prose in globals.css.
 *
 *   <Analogy>…</Analogy>               "Think of it like this"
 *   <TryIt>…</TryIt>                   something to do now
 *   <Callout kind="note|tip|warn">     a fact, a tip or "Watch out"
 *   <Figure caption="…">…</Figure>     a diagram with its caption
 *   <KeyTakeaways>- …</KeyTakeaways>   the bullet summary at the end
 */

function Analogy({ children }: { children: ReactNode }) {
  return <Callout kind="analogy">{children}</Callout>;
}

function TryIt({ children }: { children: ReactNode }) {
  return (
    <Callout kind="tip" title="Try it">
      {children}
    </Callout>
  );
}

function LessonCallout({
  kind = "note",
  title,
  children,
}: {
  kind?: Exclude<CalloutKind, "analogy">;
  title?: string;
  children: ReactNode;
}) {
  return (
    <Callout kind={kind} title={title}>
      {children}
    </Callout>
  );
}

function Figure({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="m-0 rounded-lg border border-border bg-surface p-4 sm:p-6">
      {children}
      <figcaption className="mt-4 text-caption text-text-muted">{caption}</figcaption>
    </figure>
  );
}

function KeyTakeaways({ children }: { children: ReactNode }) {
  return (
    <section
      aria-labelledby="key-takeaways"
      className="tpb-takeaways rounded-lg bg-amber-subtle p-4 sm:p-6"
    >
      <h2 id="key-takeaways" className="m-0 mb-3 font-display text-title">
        Key takeaways
      </h2>
      {children}
    </section>
  );
}

/**
 * Fenced code becomes a CodeBlock: ```python … ```. A ```prompt fence is a prompt for the
 * reader to copy: plain text, labelled "prompt", with long lines wrapped.
 */
function Pre({ children }: { children?: ReactNode }) {
  const code = isValidElement(children)
    ? (children as ReactElement<{ className?: string; children?: ReactNode }>)
    : null;
  const lang = code?.props.className?.replace(/^language-/, "") ?? "text";
  const text = typeof code?.props.children === "string" ? code.props.children : "";
  if (lang === "prompt") return <CodeBlock code={text} lang="text" filename="prompt" wrap />;
  return <CodeBlock code={text} lang={isCodeLanguage(lang) ? lang : "text"} />;
}

function Anchor({ href = "", children }: { href?: string; children?: ReactNode }) {
  // Becomes a link by itself once that lesson is published.
  if (isLessonComingSoon(href)) return <>{children} (coming soon)</>;
  const external = /^https?:\/\//.test(href);
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener" } : {})}
      className="text-accent-text underline underline-offset-[3px] hover:text-text"
    >
      {children}
      {external && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  );
}

export const lessonComponents: MDXComponents = {
  h2: ({ id, children }) => (
    <h2 id={id} className="scroll-mt-6 font-display text-h2">
      {children}
    </h2>
  ),
  h3: ({ children }) => <h3 className="font-display text-h3">{children}</h3>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  a: Anchor,
  code: ({ children }) => <InlineCode>{children}</InlineCode>,
  pre: Pre,
  table: ({ children }) => (
    <div className="tpb-table overflow-x-auto rounded-md border border-border">
      <table className="w-full border-collapse text-left text-small sm:text-body">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-border bg-surface px-4 py-3 align-bottom font-display text-label">
      {children}
    </th>
  ),
  td: ({ children }) => <td className="border-b border-border px-4 py-3 align-top">{children}</td>,
  ul: ({ children, className }) => <ul className={cn("tpb-list", className)}>{children}</ul>,
  ol: ({ children }) => <ol className="tpb-list">{children}</ol>,
  Analogy,
  TryIt,
  Callout: LessonCallout,
  Figure,
  KeyTakeaways,
  AiLayersDiagram,
  AiTimelineDiagram,
  LlmSizesDiagram,
  NextTokenDiagram,
  TokenIdsDiagram,
  HindiTokensDiagram,
  SearchVsLlmDiagram,
  MeaningMapDiagram,
  RagPipelineDiagram,
  NeuronDiagram,
  DigitNetworkDiagram,
  DigitGuessesDiagram,
  TransformerPipelineDiagram,
  AttentionDiagram,
  BlockDiagram,
  SamosaHillDiagram,
  LossCurveDiagram,
  BaseModelDiagram,
  BasePatternDiagram,
  TrainingStagesDiagram,
  ThinkingDiagram,
  AimeDiagram,
  PatchesDiagram,
  VoiceDiagram,
  AgentRunDiagram,
  BiasDiagram,
  AnalogyBiasDiagram,
  PasteDiagram,
  JourneyDiagram,
  PromptTokensDiagram,
  NextChancesDiagram,
  ReplyDiagram,
  ChatAsTextDiagram,
  BriefPartsDiagram,
  BriefResultsDiagram,
  LeaveResultsDiagram,
  BlanksFilledDiagram,
  SortingShapesDiagram,
  CopyingDiagram,
  RoleOpeningsDiagram,
  RoleResultsDiagram,
  LayoutsDiagram,
  StructureResultsDiagram,
  ThinkGridDiagram,
  WrongTotalsDiagram,
  FieldNamesDiagram,
  FormatResultsDiagram,
  ChainStepsDiagram,
  ReviewCountsDiagram,
  ChainResultsDiagram,
  FixResultsDiagram,
  TestResultsDiagram,
  FactAnswersDiagram,
  NotesQuizDiagram,
  HiddenNoteDiagram,
  ContextChancesDiagram,
};
