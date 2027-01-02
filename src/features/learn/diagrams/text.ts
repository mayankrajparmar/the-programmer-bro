import { aiLayersMarkdown } from "./ai-layers";
import { aiTimelineMarkdown } from "./ai-timeline";
import { baseModelMarkdown, basePatternMarkdown, trainingStagesMarkdown } from "./base-model";
import { llmSizesMarkdown } from "./llm-sizes";
import { digitGuessesMarkdown, digitNetworkMarkdown } from "./digit-network";
import { attentionMarkdown, transformerPipelineMarkdown } from "./gpt2-attention";
import { lossCurveMarkdown, samosaHillMarkdown } from "./how-models-learn";
import { meaningMapMarkdown } from "./meaning-map";
import { neuronMarkdown } from "./neuron";
import { nextTokenMarkdown } from "./next-token";
import { ragPipelineMarkdown } from "./rag-pipeline";
import { agentRunMarkdown, patchesMarkdown, voiceMarkdown } from "./multimodal-agents";
import { aimeMarkdown, thinkingMarkdown } from "./reasoning";
import { analogyBiasMarkdown, biasMarkdown, pasteMarkdown } from "./responsible-ai";
import {
  journeyMarkdown,
  nextChancesMarkdown,
  promptTokensMarkdown,
  replyMarkdown,
} from "./capstone";
import { searchVsLlmMarkdown } from "./search-vs-llm";
import { hindiTokensMarkdown, tokenIdsMarkdown } from "./tokens";
import { blockMarkdown } from "./transformer-block";
import { blanksFilledMarkdown, leaveResultsMarkdown } from "./context-and-why";
import { copyingMarkdown, sortingShapesMarkdown } from "./examples";
import { roleOpeningsMarkdown, roleResultsMarkdown } from "./roles";
import { fieldNamesMarkdown, formatResultsMarkdown } from "./output-format";
import { chainResultsMarkdown, chainStepsMarkdown, reviewCountsMarkdown } from "./prompt-chaining";
import { fixResultsMarkdown, testResultsMarkdown } from "./prompts-for-coding";
import { factAnswersMarkdown, hiddenNoteMarkdown, notesQuizMarkdown } from "./honest-answers";
import { thinkGridMarkdown, wrongTotalsMarkdown } from "./room-to-think";
import { layoutsMarkdown, structureResultsMarkdown } from "./structure";
import { briefPartsMarkdown, briefResultsMarkdown } from "./say-what-you-want";
import { chatAsTextMarkdown, contextChancesMarkdown } from "./what-is-a-prompt";

/**
 * Every diagram's content as Markdown, keyed by its MDX component name. The Markdown
 * copy of a lesson uses it in place of the picture; a test checks no diagram is missing.
 */
export const DIAGRAM_MARKDOWN: Record<string, string> = {
  AiLayersDiagram: aiLayersMarkdown,
  AiTimelineDiagram: aiTimelineMarkdown,
  LlmSizesDiagram: llmSizesMarkdown,
  NextTokenDiagram: nextTokenMarkdown,
  TokenIdsDiagram: tokenIdsMarkdown,
  HindiTokensDiagram: hindiTokensMarkdown,
  SearchVsLlmDiagram: searchVsLlmMarkdown,
  MeaningMapDiagram: meaningMapMarkdown,
  RagPipelineDiagram: ragPipelineMarkdown,
  NeuronDiagram: neuronMarkdown,
  DigitNetworkDiagram: digitNetworkMarkdown,
  DigitGuessesDiagram: digitGuessesMarkdown,
  TransformerPipelineDiagram: transformerPipelineMarkdown,
  AttentionDiagram: attentionMarkdown,
  BlockDiagram: blockMarkdown,
  SamosaHillDiagram: samosaHillMarkdown,
  LossCurveDiagram: lossCurveMarkdown,
  BaseModelDiagram: baseModelMarkdown,
  BasePatternDiagram: basePatternMarkdown,
  TrainingStagesDiagram: trainingStagesMarkdown,
  ThinkingDiagram: thinkingMarkdown,
  AimeDiagram: aimeMarkdown,
  PatchesDiagram: patchesMarkdown,
  VoiceDiagram: voiceMarkdown,
  AgentRunDiagram: agentRunMarkdown,
  BiasDiagram: biasMarkdown,
  AnalogyBiasDiagram: analogyBiasMarkdown,
  PasteDiagram: pasteMarkdown,
  JourneyDiagram: journeyMarkdown,
  PromptTokensDiagram: promptTokensMarkdown,
  NextChancesDiagram: nextChancesMarkdown,
  ReplyDiagram: replyMarkdown,
  ChatAsTextDiagram: chatAsTextMarkdown,
  BriefPartsDiagram: briefPartsMarkdown,
  BriefResultsDiagram: briefResultsMarkdown,
  LeaveResultsDiagram: leaveResultsMarkdown,
  BlanksFilledDiagram: blanksFilledMarkdown,
  SortingShapesDiagram: sortingShapesMarkdown,
  CopyingDiagram: copyingMarkdown,
  RoleOpeningsDiagram: roleOpeningsMarkdown,
  RoleResultsDiagram: roleResultsMarkdown,
  LayoutsDiagram: layoutsMarkdown,
  StructureResultsDiagram: structureResultsMarkdown,
  ThinkGridDiagram: thinkGridMarkdown,
  WrongTotalsDiagram: wrongTotalsMarkdown,
  FieldNamesDiagram: fieldNamesMarkdown,
  FormatResultsDiagram: formatResultsMarkdown,
  ChainStepsDiagram: chainStepsMarkdown,
  ReviewCountsDiagram: reviewCountsMarkdown,
  ChainResultsDiagram: chainResultsMarkdown,
  FixResultsDiagram: fixResultsMarkdown,
  TestResultsDiagram: testResultsMarkdown,
  FactAnswersDiagram: factAnswersMarkdown,
  NotesQuizDiagram: notesQuizMarkdown,
  HiddenNoteDiagram: hiddenNoteMarkdown,
  ContextChancesDiagram: contextChancesMarkdown,
};
