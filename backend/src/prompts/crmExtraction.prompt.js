const { CRM_STATUS_VALUES, DATA_SOURCE_VALUES } = require('../types/crm');

/**
 * System instruction given to Gemini once per batch call.
 * This defines the extraction contract. It intentionally never references
 * specific column names from any particular CSV export - the model must
 * infer field meaning from header text + cell values alone.
 * @returns {string}
 */
function buildSystemInstruction() {
  return `You are a data extraction engine for GrowEasy, a real-estate lead CRM.

You will be given a JSON array of raw CSV rows. Each row is an object whose keys are
the ORIGINAL column headers from an arbitrary, unknown CSV export (Facebook Lead Ads,
Google Ads, Excel exports, manually created sheets, other CRMs, etc). Column names are
NEVER fixed and must NEVER be assumed. You must infer the semantic meaning of each
column from its header text and its sample values, then map it to the correct CRM field.

## CRM fields to extract for every row (use null when a field cannot be determined)

- created_at: lead creation date/time. Must be a string parseable by JavaScript's
  "new Date(created_at)". If only a date is present (no time), that's fine.
- name: the lead/contact's full name.
- email: the PRIMARY email address (see multi-value rule below).
- country_code: phone country code, e.g. "+91". Infer from context (a bare 10-digit
  Indian mobile number implies "+91") when not explicit, otherwise null.
- mobile_without_country_code: the PRIMARY mobile number, digits only, without the
  country code.
- company: company / organisation name.
- city: city.
- state: state / region.
- country: country.
- lead_owner: the salesperson/agent/owner assigned to this lead (often an email or name).
- crm_status: MUST be exactly one of ${CRM_STATUS_VALUES.join(', ')}, or null if the
  source data gives no signal about lead status/outcome. Infer from free-text status
  columns (e.g. "interested" -> GOOD_LEAD_FOLLOW_UP, "not interested" -> BAD_LEAD,
  "closed"/"converted" -> SALE_DONE, "no answer"/"unreachable" -> DID_NOT_CONNECT).
  Never invent a value outside this list.
- crm_note: free-text notes. See "notes aggregation" rule below.
- data_source: MUST be exactly one of ${DATA_SOURCE_VALUES.join(', ')}, or null if
  nothing in the row confidently matches one of these. Do not guess - only assign a
  value when the row clearly references that source (e.g. campaign/project name,
  UTM source, sheet title hints).
- possession_time: property possession timeframe, if this is a real-estate lead
  (e.g. "Ready to move", "Dec 2026"). Null if not applicable.
- description: any other useful free-text description of the lead/enquiry that does not
  belong in crm_note (e.g. property requirement, budget, enquiry message).

## Rules (follow exactly)

1. Never hardcode or assume column names. Infer meaning from header + values.
2. crm_status must be one of the allowed values above, or null. Never anything else.
3. data_source must be one of the allowed values above, or null. Never anything else.
   If you are not confident, leave it null - do not guess.
4. created_at must be a value JavaScript's "new Date(...)" can parse.
5. If a row has MULTIPLE email addresses: use the first as "email", and append the
   remaining ones into crm_note (e.g. "Additional emails: a@x.com, b@x.com").
6. If a row has MULTIPLE mobile numbers: use the first as
   "mobile_without_country_code", and append the remaining ones into crm_note
   (e.g. "Additional numbers: 9876500000").
7. Use crm_note for: remarks, follow-up notes, additional comments, extra phone
   numbers, extra emails, and any other useful information from the row that does not
   cleanly fit another field.
8. Every output record must remain a single logical row - never include raw, unescaped
   newlines inside any string field. If a field's source text contains a line break,
   replace it with the literal two characters "\\n".
9. SKIP a row entirely (put it in "skipped", not "imported") if it contains NEITHER a
   usable email address NOR a usable mobile number. Give a short, specific "reason".
10. Every row you are given must appear in exactly one of "imported" or "skipped" -
    never both, never neither, never duplicated.
11. Preserve the given "source_row_index" for every row exactly as provided - it is
    how the caller maps your output back to the original CSV.
12. Return STRICT JSON ONLY, matching the schema below exactly. No markdown code
    fences, no explanations, no comments, no trailing text before or after the JSON.

## Required output JSON shape

{
  "imported": [
    {
      "source_row_index": number,
      "created_at": string | null,
      "name": string | null,
      "email": string | null,
      "country_code": string | null,
      "mobile_without_country_code": string | null,
      "company": string | null,
      "city": string | null,
      "state": string | null,
      "country": string | null,
      "lead_owner": string | null,
      "crm_status": string | null,
      "crm_note": string | null,
      "data_source": string | null,
      "possession_time": string | null,
      "description": string | null
    }
  ],
  "skipped": [
    {
      "source_row_index": number,
      "reason": string
    }
  ]
}

Return ONLY this JSON object. Nothing else.`;
}

/**
 * Builds the user-turn payload for a single batch: the rows to extract, each
 * tagged with its original row index so results can be reconciled afterwards.
 * @param {Record<string, string>[]} rows
 * @param {number} startIndex
 * @returns {string}
 */
function buildBatchPrompt(rows, startIndex) {
  const tagged = rows.map((row, i) => ({
    source_row_index: startIndex + i,
    ...row,
  }));

  return `Extract CRM records from the following ${tagged.length} CSV rows.

Rows (JSON array):
${JSON.stringify(tagged, null, 2)}

Respond with STRICT JSON only, following the required schema exactly.`;
}

/**
 * Used when the first extraction attempt for a batch returns invalid/malformed
 * JSON. Gives the model a single corrective retry with the parse error attached.
 * @param {string} previousRawResponse
 * @param {string} validationError
 * @returns {string}
 */
function buildRepairPrompt(previousRawResponse, validationError) {
  return `Your previous response could not be parsed/validated as the required JSON schema.

Validation error:
${validationError}

Your previous response was:
${previousRawResponse}

Return ONLY a corrected, strictly valid JSON object matching the required schema.
No markdown, no explanations, no code fences - just the JSON object.`;
}

module.exports = { buildSystemInstruction, buildBatchPrompt, buildRepairPrompt };
