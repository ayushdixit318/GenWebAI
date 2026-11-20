const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
// v3.2 has several OpenRouter providers and is ~3x faster than v3-0324 (SiliconFlow only).
const DEFAULT_MODEL = "deepseek/deepseek-v3.2";
// Hard cap for one AI call. A full site is ~9k tokens; providers vary from ~30 to ~100 tok/s.
const TIMEOUT_MS = Number(process.env.OPENROUTER_TIMEOUT_MS) || 360_000;
// Fail fast if the stream goes silent (no tokens) for this long.
const IDLE_TIMEOUT_MS = Number(process.env.OPENROUTER_IDLE_TIMEOUT_MS) || 60_000;
const MAX_TOKENS = Number(process.env.OPENROUTER_MAX_TOKENS) || 16_000;

export class AiError extends Error {
  /**
   * @param {string} message user-facing message
   * @param {number} status HTTP status to send
   * @param {boolean} retryable whether another attempt might succeed
   */
  constructor(message, status = 502, retryable = false) {
    super(message);
    this.name = "AiError";
    this.status = status;
    this.retryable = retryable;
  }
}

const timeoutError = () =>
  new AiError("The AI took too long to respond. Try a shorter or simpler prompt.", 504);

/**
 * Sends a streaming chat completion request to OpenRouter and returns the full assistant text.
 *
 * Streaming matters here: a full website takes 1–4 minutes to generate and provider speed varies
 * a lot. With streaming we only give up if the model stops producing tokens for IDLE_TIMEOUT_MS
 * (or the hard cap is reached), instead of cutting off a slow-but-working generation.
 *
 * @param {Array<{role: string, content: string}> | string} messages
 * @param {{ timeoutMs?: number }} [options]
 */
export const generateResponse = async (messages, { timeoutMs = TIMEOUT_MS } = {}) => {
  const chat = typeof messages === "string" ? [{ role: "user", content: messages }] : messages;
  const started = Date.now();
  const elapsed = () => ((Date.now() - started) / 1000).toFixed(1);

  const controller = new AbortController();
  let abortReason = null; // "total" | "idle"
  const abort = (reason) => {
    abortReason = reason;
    controller.abort();
  };
  const totalTimer = setTimeout(() => abort("total"), timeoutMs);
  let idleTimer = setTimeout(() => abort("idle"), IDLE_TIMEOUT_MS);
  const touch = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => abort("idle"), IDLE_TIMEOUT_MS);
  };
  const cleanup = () => {
    clearTimeout(totalTimer);
    clearTimeout(idleTimer);
  };

  const failFromAbort = () => {
    console.error(`OpenRouter ${abortReason === "idle" ? "stalled (no tokens)" : "hit time limit"} after ${elapsed()}s`);
    return abortReason === "idle"
      ? new AiError("The AI stopped responding. Please try again.", 504, true)
      : timeoutError();
  };

  try {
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
          stream: true,
          // Route to the fastest available provider; slow providers made big sites time out.
          provider: { sort: "throughput" },
        }),
        signal: controller.signal,
      });
    } catch (error) {
      if (abortReason) throw failFromAbort();
      console.error("OpenRouter request failed:", error.message);
      throw new AiError("Could not reach the AI service. Please try again.", 502, true);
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
      throw new AiError("AI service returned an error. Please try again.", 502, res.status >= 500);
    }

    // Parse the Server-Sent Events stream: lines of `data: {json}`, `: keep-alive` comments, `data: [DONE]`.
    let content = "";
    let finishReason = null;
    let provider = "";
    let streamError = null;
    let buffer = "";
    const decoder = new TextDecoder();

    const handleLine = (line) => {
      if (!line.startsWith("data:")) return; // comments / keep-alives
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") return;
      let event;
      try {
        event = JSON.parse(payload);
      } catch {
        return;
      }
      if (event.error) streamError = event.error;
      provider = event.provider || provider;
      const choice = event.choices?.[0];
      if (choice?.delta?.content) content += choice.delta.content;
      if (choice?.finish_reason) finishReason = choice.finish_reason;
      if (choice?.finish_reason === "error" && choice.error) streamError = choice.error;
    };

    try {
      for await (const chunk of res.body) {
        touch();
        buffer += decoder.decode(chunk, { stream: true });
        let newline;
        while ((newline = buffer.indexOf("\n")) !== -1) {
          handleLine(buffer.slice(0, newline).trim());
          buffer = buffer.slice(newline + 1);
        }
      }
      handleLine(buffer.trim());
    } catch (error) {
      if (abortReason) throw failFromAbort();
      console.error(`OpenRouter stream dropped after ${elapsed()}s (${content.length} chars so far):`, error.message);
      throw new AiError("The connection to the AI service was interrupted. Please try again.", 502, true);
    }

    if (streamError) {
      console.error(`OpenRouter in-stream error after ${elapsed()}s:`, JSON.stringify(streamError).slice(0, 500));
      throw new AiError("The AI provider failed while generating. Please try again.", 502, true);
    }
    if (!content) {
      console.error(`OpenRouter returned no content after ${elapsed()}s (finish_reason=${finishReason}, provider=${provider})`);
      throw new AiError("AI returned an empty response. Please try again.", 502, true);
    }

    console.log(`OpenRouter ok in ${elapsed()}s (${content.length} chars, finish_reason=${finishReason}, provider=${provider})`);
    if (finishReason === "length") {
      console.warn("OpenRouter response was truncated (hit max_tokens)");
    }
    return content;
  } finally {
    cleanup();
  }
};
