/**
 * Gemini is asked for responseMimeType "application/json", but as a safety net
 * this strips common wrapping artifacts (markdown fences, stray prose) in case
 * the model still emits them.
 * @param {string} raw
 * @returns {string}
 */
function extractJsonPayload(raw) {
  let text = raw.trim();

  const fencedMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch) {
    text = fencedMatch[1].trim();
  }

  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }

  return text;
}

/**
 * @param {string} raw
 * @returns {{ ok: true, value: unknown } | { ok: false, error: string }}
 */
function safeJsonParse(raw) {
  try {
    const cleaned = extractJsonPayload(raw);
    return { ok: true, value: JSON.parse(cleaned) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown JSON parse error' };
  }
}

module.exports = { extractJsonPayload, safeJsonParse };
