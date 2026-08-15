import { GoogleGenerativeAI, FinishReason, type GenerationConfig } from "@google/generative-ai";

/**
 * gemini-2.5-* models "think" before emitting, and those thinking tokens count
 * against maxOutputTokens. Left unbounded, a long reasoning pass can eat the
 * whole envelope and truncate the JSON. Cap thinking so most of the budget is
 * reserved for the actual output. `thinkingConfig` isn't in the v0.21 SDK types
 * yet, but the SDK forwards generationConfig verbatim to the REST API.
 */
const jsonGenerationConfig = {
  responseMimeType: "application/json",
  temperature: 0.7,
  maxOutputTokens: 65536,
  thinkingConfig: { thinkingBudget: 4096 },
} as GenerationConfig & { thinkingConfig: { thinkingBudget: number } };

/**
 * Fast mode for high-volume verification calls: disables the model's
 * thinking pass (thinkingBudget 0) and shrinks the output envelope, so each
 * call returns in a fraction of the time of a full reasoning run. The
 * downstream deterministic validation gate still guards the answers.
 */
const fastJsonGenerationConfig = {
  responseMimeType: "application/json",
  temperature: 0.1,
  maxOutputTokens: 8192,
  thinkingConfig: { thinkingBudget: 0 },
} as GenerationConfig & { thinkingConfig: { thinkingBudget: number } };

const apiKey = process.env.GEMINI_API_KEY?.trim();
const modelName = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

let client: GoogleGenerativeAI | null = null;

/** True when a Gemini API key is configured. */
export function isGeminiEnabled(): boolean {
  return !!apiKey;
}

function getClient(): GoogleGenerativeAI {
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set.");
  if (!client) client = new GoogleGenerativeAI(apiKey);
  return client;
}

/** Strip ```json fences and surrounding prose, returning the JSON substring. */
function extractJsonBlock(raw: string): string {
  let s = raw.trim();
  // Remove code fences
  s = s.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  // Grab the outermost array or object if extra prose is present.
  const firstArr = s.indexOf("[");
  const firstObj = s.indexOf("{");
  const start =
    firstArr === -1 ? firstObj : firstObj === -1 ? firstArr : Math.min(firstArr, firstObj);
  if (start > 0) s = s.slice(start);
  const lastArr = s.lastIndexOf("]");
  const lastObj = s.lastIndexOf("}");
  const end = Math.max(lastArr, lastObj);
  if (end !== -1 && end < s.length - 1) s = s.slice(0, end + 1);
  return s;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Retry transient errors (429 rate limit, 503 high demand) with backoff. */
function isTransient(err: unknown): boolean {
  const status = (err as { status?: number })?.status;
  return status === 429 || status === 503 || status === 500;
}

/**
 * Call Gemini with a prompt expecting JSON output and parse it.
 * Retries transient errors; returns null on failure so callers fall back.
 * Pass `fast: true` to use the low-thinking-budget fast config (used by
 * high-volume verification passes).
 */
export async function generateJSON<T = unknown>(
  prompt: string,
  retries = 2,
  systemInstruction?: string,
  fast = false,
): Promise<T | null> {
  if (!isGeminiEnabled()) return null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const model = getClient().getGenerativeModel({
        model: modelName,
        generationConfig: fast ? fastJsonGenerationConfig : jsonGenerationConfig,
        systemInstruction,
      });
      const result = await model.generateContent(prompt);
      // Surface truncation: a MAX_TOKENS finish means the JSON is cut off and
      // JSON.parse will throw below, silently falling back to the rule-based
      // quiz. Log it so the cause isn't invisible.
      if (result.response.candidates?.[0]?.finishReason === FinishReason.MAX_TOKENS) {
        console.error(
          "[gemini] response hit MAX_TOKENS — JSON truncated. Reduce question count or raise the token budget."
        );
      }
      const text = result.response.text();
      return JSON.parse(extractJsonBlock(text)) as T;
    } catch (err) {
      if (isTransient(err) && attempt < retries) {
        await sleep(1500 * (attempt + 1));
        continue;
      }
      console.error("[gemini] generateJSON failed:", err);
      return null;
    }
  }
  return null;
}

/** Plain-text generation helper (used later for explanations). Returns null on failure. */
export async function generateText(prompt: string): Promise<string | null> {
  if (!isGeminiEnabled()) return null;
  try {
    const model = getClient().getGenerativeModel({ model: modelName });
    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (err) {
    console.error("[gemini] generateText failed:", err);
    return null;
  }
}
