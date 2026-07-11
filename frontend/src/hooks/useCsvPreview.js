import { useCallback, useState } from 'react';
import Papa from 'papaparse';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB, mirrors backend limit
const PREVIEW_ROW_LIMIT = 50;

/**
 * Client-side-only preview parsing. This NEVER sends anything to the backend -
 * it exists purely so the user can see their data before confirming import.
 */
export function useCsvPreview() {
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState(null);

  const parseFile = useCallback(async (file) => {
    setParseError(null);

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setParseError('Only .csv files are supported.');
      return null;
    }
    if (file.size === 0) {
      setParseError('This file is empty.');
      return null;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setParseError(`File is too large. Maximum size is ${MAX_FILE_SIZE_BYTES / (1024 * 1024)}MB.`);
      return null;
    }

    setIsParsing(true);

    return new Promise((resolve) => {
      const previewRows = [];
      let headers = [];
      let totalRows = 0;
      let sawHeader = false;

      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        worker: true,
        step: (results) => {
          if (!sawHeader) {
            headers = results.meta.fields ?? [];
            sawHeader = true;
          }
          totalRows += 1;
          // Only the first PREVIEW_ROW_LIMIT rows are retained in memory for
          // display; we still stream through the rest once to get an accurate
          // total count, but discard those rows immediately rather than
          // buffering the whole file. The full file is re-parsed for real on
          // the backend after Confirm.
          if (previewRows.length < PREVIEW_ROW_LIMIT) {
            previewRows.push(results.data);
          }
        },
        complete: () => {
          setIsParsing(false);
          if (!sawHeader || headers.length === 0) {
            setParseError('Could not detect a header row in this CSV.');
            resolve(null);
            return;
          }
          if (previewRows.length === 0) {
            setParseError('This CSV has a header row but no data rows.');
            resolve(null);
            return;
          }
          resolve({ headers, previewRows, totalRows });
        },
        error: (error) => {
          setIsParsing(false);
          setParseError(`Failed to parse CSV: ${error.message}`);
          resolve(null);
        },
      });
    });
  }, []);

  const clearError = useCallback(() => setParseError(null), []);

  return { isParsing, parseError, parseFile, clearError };
}
