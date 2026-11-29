import { ApiError, GoogleGenAI } from "@google/genai";
import { GenerateError, type Generate } from "./run.ts";

/*
 * Sends a prompt to Gemini as a brand-new chat: no system prompt, no earlier messages and
 * the model's default settings, so the reply is what the prompt alone produces.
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

  return async (prompt) => {
    try {
      const response = await ai.models.generateContent({ model, contents: prompt });
      return { text: response.text ?? "", modelVersion: response.modelVersion };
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
