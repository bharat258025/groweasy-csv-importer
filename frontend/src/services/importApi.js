const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';

export class ImportApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/**
 * POSTs the CSV file to the backend's /api/import endpoint as multipart/form-data.
 * This is the ONLY point at which any network call happens during the flow -
 * it is only invoked after the user clicks "Confirm Import".
 * @param {File} file
 * @param {AbortSignal} [signal]
 * @returns {Promise<object>}
 */
export async function importCsvFile(file, signal) {
  const formData = new FormData();
  formData.append('file', file);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/api/import`, {
      method: 'POST',
      body: formData,
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ImportApiError(0, 'NETWORK_ERROR', 'Could not reach the import server. Is the backend running?');
  }

  if (!response.ok) {
    let parsed = null;
    try {
      parsed = await response.json();
    } catch {
      // response body wasn't JSON; fall through to generic error
    }
    throw new ImportApiError(
      response.status,
      parsed?.error?.code ?? 'UNKNOWN_ERROR',
      parsed?.error?.message ?? `Import failed with status ${response.status}`
    );
  }

  return response.json();
}
