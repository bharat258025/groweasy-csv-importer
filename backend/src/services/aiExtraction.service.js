const { geminiClient } = require('../ai/geminiClient');
const {
  buildSystemInstruction,
  buildBatchPrompt,
  buildRepairPrompt,
} = require('../prompts/crmExtraction.prompt');
const { validateAiBatchResponse } = require('./validation.service');
const { withExponentialBackoff } = require('../utils/retry');
const { config } = require('../config/env');

const systemInstruction = buildSystemInstruction();

/**
 * Runs one batch through Gemini, validating the response against the strict
 * schema. If the response is malformed JSON / fails validation, we give the
 * model exactly one "repair" retry with the validation error attached (per
 * spec: "Retry once if invalid"). Transient failures (network, 429, 5xx) are
 * separately retried with exponential backoff at the batch level.
 *
 * @param {Record<string, string>[]} rows
 * @param {number} startIndex
 * @returns {Promise<{ imported: object[], skipped: object[] }>}
 */
async function extractSingleBatch(rows, startIndex) {
  const userPrompt = buildBatchPrompt(rows, startIndex);
  const rawResponse = await geminiClient.generateJson(systemInstruction, userPrompt);

  let validation = validateAiBatchResponse(rawResponse);

  if (!validation.ok) {
    // One corrective retry, per spec: "Retry once if invalid"
    const repairPrompt = buildRepairPrompt(rawResponse, validation.error);
    const repairedResponse = await geminiClient.generateJson(systemInstruction, repairPrompt);
    validation = validateAiBatchResponse(repairedResponse);

    if (!validation.ok) {
      throw new Error(`AI response failed validation after repair attempt: ${validation.error}`);
    }
  }

  const rowIndexToRawRow = new Map();
  rows.forEach((row, i) => rowIndexToRawRow.set(startIndex + i, row));

  const imported = validation.data.imported.map((record) => ({ ...record }));

  const skipped = validation.data.skipped.map((s) => ({
    source_row_index: s.source_row_index,
    raw_row: rowIndexToRawRow.get(s.source_row_index) ?? {},
    reason: s.reason,
  }));

  return { imported, skipped };
}

/**
 * Processes a single batch with exponential-backoff retries for transient
 * failures (e.g. network errors, 429/5xx from Gemini). Never throws - always
 * resolves to an outcome object so the caller can continue processing the
 * remaining batches even if this one ultimately fails.
 *
 * @param {Record<string, string>[]} rows
 * @param {number} startIndex
 * @param {number} batchIndex
 * @returns {Promise<{ batchIndex: number, success: boolean, imported: object[], skipped: object[], error?: string }>}
 */
async function processBatch(rows, startIndex, batchIndex) {
  try {
    const { imported, skipped } = await withExponentialBackoff(
      () => extractSingleBatch(rows, startIndex),
      {
        maxRetries: config.aiBatchMaxRetries,
        baseDelayMs: 750,
        onRetry: (attempt, error) => {
          console.warn(
            `[batch ${batchIndex}] retry ${attempt}/${config.aiBatchMaxRetries} after error:`,
            error instanceof Error ? error.message : error
          );
        },
      }
    );

    return { batchIndex, success: true, imported, skipped };
  } catch (error) {
    return {
      batchIndex,
      success: false,
      imported: [],
      skipped: [],
      error: error instanceof Error ? error.message : 'Unknown error during AI extraction',
    };
  }
}

module.exports = { processBatch };
