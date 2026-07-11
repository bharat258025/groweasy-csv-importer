const { AiBatchResponseSchema } = require('../types/crm');
const { safeJsonParse } = require('../utils/json');

/**
 * Parses + validates a raw AI response string against the strict CRM batch
 * schema. Returns a structured result rather than throwing, so callers can
 * decide whether to retry/repair.
 * @param {string} raw
 * @returns {{ ok: true, data: object } | { ok: false, error: string }}
 */
function validateAiBatchResponse(raw) {
  const parsed = safeJsonParse(raw);
  if (!parsed.ok) {
    return { ok: false, error: `Invalid JSON: ${parsed.error}` };
  }

  const result = AiBatchResponseSchema.safeParse(parsed.value);
  if (!result.success) {
    return {
      ok: false,
      error: result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
    };
  }

  return { ok: true, data: result.data };
}

module.exports = { validateAiBatchResponse };
