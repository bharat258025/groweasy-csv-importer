const { parseCsvBuffer, chunkRows } = require('./csvParser.service');
const { processBatch } = require('./aiExtraction.service');
const { config } = require('../config/env');

/**
 * Full pipeline: CSV buffer -> rows -> batches -> sequential AI extraction
 * (with per-batch retry) -> merged structured result.
 *
 * A failed batch (after all retries) does NOT abort the import - its rows are
 * recorded as skipped with a clear reason, and every other batch still runs.
 *
 * @param {Buffer} fileBuffer
 * @returns {Promise<object>}
 */
async function runImportPipeline(fileBuffer) {
  const rows = await parseCsvBuffer(fileBuffer);
  const batches = chunkRows(rows, config.aiBatchSize);

  const imported = [];
  const skipped = [];
  const warnings = [];
  let failedBatches = 0;

  // Batches are processed sequentially to stay within Gemini rate limits by
  // default; this can be swapped for Promise.all with a concurrency limiter
  // (e.g. p-limit) for higher-throughput deployments.
  for (let i = 0; i < batches.length; i++) {
    const startIndex = i * config.aiBatchSize;
    const outcome = await processBatch(batches[i], startIndex, i);

    if (outcome.success) {
      imported.push(...outcome.imported);
      skipped.push(...outcome.skipped);
    } else {
      failedBatches++;
      warnings.push(`Batch ${i + 1} of ${batches.length} failed after retries: ${outcome.error}`);
      // Record every row in the failed batch as skipped, so totals still reconcile.
      batches[i].forEach((rawRow, offset) => {
        skipped.push({
          source_row_index: startIndex + offset,
          raw_row: rawRow,
          reason: 'AI extraction failed for this batch after all retries.',
        });
      });
    }
  }

  imported.sort((a, b) => a.source_row_index - b.source_row_index);
  skipped.sort((a, b) => a.source_row_index - b.source_row_index);

  return {
    summary: {
      totalRows: rows.length,
      totalImported: imported.length,
      totalSkipped: skipped.length,
      totalBatches: batches.length,
      failedBatches,
    },
    imported,
    skipped,
    warnings,
  };
}

module.exports = { runImportPipeline };
