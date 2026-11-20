const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = "deepseek/deepseek-chat-v3-0324";
const TIMEOUT_MS = Number(process.env.OPENROUTER_TIMEOUT_MS) || 180_000;
const MAX_TOKENS = Number(process.env.OPENROUTER_MAX_TOKENS) || 16_000;

export class AiError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = "AiError";
    this.status = status;
  }
}

/**
 * Sends a chat completion request to OpenRouter and returns the assistant's text.
 * @param {Array<{role: string, content: string}> | string} messages
 */
export const generateResponse = async (messages) => {
  const chat = typeof messages === "string" ? [{ role: "user", content: messages }] : messages;

  let res;
  try {
    res = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.FRONTEND_URL?.split(",")[0]?.trim() || "",
        "X-Title": "WebGenAI",
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || DEFAULT_MODEL,
        messages: [{ role: "system", content: "You must return ONLY valid raw JSON." }, ...chat],
        temperature: 0.2,
        max_tokens: MAX_TOKENS,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      throw new AiError("The AI took too long to respond. Please try again.", 504);
    }
    throw new AiError("Could not reach the AI service. Please try again.");
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error(`OpenRouter error ${res.status}: ${body.slice(0, 500)}`);
    if (res.status === 401 || res.status === 403) {
      throw new AiError("AI service is misconfigured. Please contact the site owner.");
    }
    if (res.status === 402) {
      throw new AiError("AI service is out of credits. Please try again later.");
    }
    if (res.status === 429) {
      throw new AiError("AI service is busy. Please wait a moment and try again.", 503);
    }
    throw new AiError("AI service returned an error. Please try again.");
  }

  const data = await res.json().catch(() => null);
  const choice = data?.choices?.[0];
  const content = choice?.message?.content;
  if (!content) {
    console.error("OpenRouter returned no content:", JSON.stringify(data)?.slice(0, 500));
    throw new AiError("AI returned an empty response. Please try again.");
  }
  if (choice.finish_reason === "length") {
    console.warn("OpenRouter response was truncated (finish_reason=length)");
  }
  return content;
};
