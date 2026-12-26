import { ApiError, GoogleGenAI, ThinkingLevel } from "@google/genai";
import type { ThinkingLevel as LabThinkingLevel } from "./experiment.ts";
import { GenerateError, type Generate } from "./run.ts";

const THINKING: Record<LabThinkingLevel, ThinkingLevel> = {
  minimal: ThinkingLevel.MINIMAL,
  low: ThinkingLevel.LOW,
  medium: ThinkingLevel.MEDIUM,
  high: ThinkingLevel.HIGH,
};

/*
 * Sends a prompt to Gemini as a brand-new chat: no earlier messages, the model's default
 * settings, and no system prompt unless the experiment gives one, so the reply is what the
 * prompt (and its system prompt) alone produce.
 */

export function createGeminiGenerate({
  apiKey,
  model,
}: {
  apiKey: string;
  model: string;
}): Generate {
  // Retries are handled in runExperiment, so a quota error isn't retried several times.
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: 120_000, retryOptions: { attempts: 1 } },
  });

  return async (prompt, system, thinking, schema) => {
    try {
      const config = {
        ...(system ? { systemInstruction: system } : {}),
        ...(thinking ? { thinkingConfig: { thinkingLevel: THINKING[thinking] } } : {}),
        ...(schema ? { responseMimeType: "application/json", responseJsonSchema: schema } : {}),
      };
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        ...(Object.keys(config).length ? { config } : {}),
      });
      return {
        text: response.text ?? "",
        modelVersion: response.modelVersion,
        outputTokens: response.usageMetadata?.candidatesTokenCount,
        thoughtsTokens: response.usageMetadata?.thoughtsTokenCount,
      };
    } catch (error) {
      if (error instanceof ApiError) {
        const quota = error.status === 429;
        throw new GenerateError(
          quota
            ? "over the free-tier quota (HTTP 429); try again in a few minutes"
            : `HTTP ${error.status}: ${error.message.slice(0, 300)}`,
          { retry: !quota && (error.status >= 500 || error.status === 408) },
        );
      }
      throw new GenerateError((error as Error).message ?? String(error), { retry: true });
    }
  };
}
