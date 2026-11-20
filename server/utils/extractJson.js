/**
 * Extracts `{ message, code }` from an AI response.
 *
 * The model is asked for raw JSON, but in practice it may wrap it in markdown fences,
 * add prose around it, or emit HTML inside "code" with unescaped quotes/newlines that
 * make the JSON invalid. In that case we fall back to pulling the HTML document out directly.
 *
 * @param {string} text
 * @returns {{ message: string, code: string } | null}
 */
const extractJson = (text) => {
  if (!text || typeof text !== "string") return null;

  const cleaned = text
    .replace(/```(?:json|html)?/gi, "")
    .trim();

  // 1) Strict JSON between the first "{" and the last "}".
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first !== -1 && last > first) {
    try {
      const parsed = JSON.parse(cleaned.slice(first, last + 1));
      if (parsed && typeof parsed.code === "string" && parsed.code.trim()) {
        return {
          message: typeof parsed.message === "string" && parsed.message.trim()
            ? parsed.message.trim()
            : "Here is your website.",
          code: parsed.code,
        };
      }
    } catch {
      // fall through to the HTML fallback
    }
  }

  // 2) Fallback: grab a full HTML document from the raw text.
  const htmlMatch = cleaned.match(/<!DOCTYPE html[\s\S]*<\/html>/i) || cleaned.match(/<html[\s\S]*<\/html>/i);
  if (!htmlMatch) return null;

  let code = htmlMatch[0];
  // If the HTML came from inside a broken JSON string, it may still contain JSON escapes.
  const escapedNewlines = (code.match(/\\n/g) || []).length;
  const realNewlines = (code.match(/\n/g) || []).length;
  if (escapedNewlines > realNewlines || /=\\"/.test(code)) {
    code = code
      .replace(/\\r/g, "")
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, "\t")
      .replace(/\\"/g, '"')
      .replace(/\\\//g, "/")
      .replace(/\\\\/g, "\\");
  }

  const msgMatch = cleaned.match(/"message"\s*:\s*"((?:[^"\\]|\\.)*)"/);
  return {
    message: msgMatch ? msgMatch[1].replace(/\\"/g, '"') : "Here is your website.",
    code,
  };
};

export default extractJson;
