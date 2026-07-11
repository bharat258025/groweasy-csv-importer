const { Readable } = require('stream');
const csvParser = require('csv-parser');
const { ApiError } = require('../types/errors');

/**
 * Parses a CSV buffer into an array of raw row objects (header -> cell value).
 * Streams through csv-parser rather than loading the whole thing into a single
 * string/regex pass, so large files (1000+ rows) are handled efficiently.
 * @param {Buffer} buffer
 * @returns {Promise<Record<string, string>[]>}
 */
function parseCsvBuffer(buffer) {
  return new Promise((resolve, reject) => {
    const rows = [];
    let headerSeen = false;

    const stream = Readable.from(buffer)
      .pipe(csvParser({ mapHeaders: ({ header }) => header.trim() }))
      .on('headers', (headers) => {
        headerSeen = true;
        if (headers.length === 0 || headers.every((h) => !h)) {
          stream.destroy();
          reject(new ApiError(422, 'MALFORMED_CSV', 'CSV file has no valid header row.'));
        }
      })
      .on('data', (row) => {
        rows.push(row);
      })
      .on('end', () => {
        if (!headerSeen) {
          reject(new ApiError(422, 'EMPTY_CSV', 'CSV file appears to be empty.'));
          return;
        }
        if (rows.length === 0) {
          reject(new ApiError(422, 'EMPTY_CSV', 'CSV file has a header but no data rows.'));
          return;
        }
        resolve(rows);
      })
      .on('error', (err) => {
        reject(new ApiError(422, 'MALFORMED_CSV', `Failed to parse CSV: ${err.message}`));
      });
  });
}

/**
 * Splits rows into fixed-size batches for AI processing.
 * @template T
 * @param {T[]} rows
 * @param {number} batchSize
 * @returns {T[][]}
 */
function chunkRows(rows, batchSize) {
  const batches = [];
  for (let i = 0; i < rows.length; i += batchSize) {
    batches.push(rows.slice(i, i + batchSize));
  }
  return batches;
}

module.exports = { parseCsvBuffer, chunkRows };
