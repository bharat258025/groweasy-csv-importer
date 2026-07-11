function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Runs `fn` with exponential backoff retries. Attempt 1 is the initial call
 * (not a retry); up to `maxRetries` additional attempts follow, delayed by
 * baseDelayMs * 2^attempt (+ small jitter) between each.
 *
 * @template T
 * @param {() => Promise<T>} fn
 * @param {{ maxRetries: number, baseDelayMs?: number, onRetry?: (attempt: number, error: unknown) => void }} options
 * @returns {Promise<T>}
 */
async function withExponentialBackoff(fn, { maxRetries, baseDelayMs = 500, onRetry }) {
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const isLastAttempt = attempt === maxRetries;
      if (isLastAttempt) break;

      if (onRetry) onRetry(attempt + 1, error);
      const jitter = Math.random() * 100;
      const delay = baseDelayMs * 2 ** attempt + jitter;
      await sleep(delay);
    }
  }

  throw lastError;
}

module.exports = { withExponentialBackoff };
