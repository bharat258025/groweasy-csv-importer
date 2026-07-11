const { runImportPipeline } = require('../services/import.service');
const { ApiError } = require('../types/errors');
const { assertGeminiConfigured } = require('../config/env');

async function importCsvHandler(req, res, next) {
  try {
    assertGeminiConfigured();

    if (!req.file) {
      throw new ApiError(
        400,
        'NO_FILE_UPLOADED',
        'No CSV file was uploaded. Attach a file under field "file".'
      );
    }

    const result = await runImportPipeline(req.file.buffer);
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof Error && error.message.includes('GEMINI_API_KEY')) {
      next(new ApiError(500, 'AI_EXTRACTION_FAILED', error.message));
      return;
    }
    if (error instanceof Error && /rate limit|429|quota/i.test(error.message)) {
      next(
        new ApiError(
          429,
          'RATE_LIMITED',
          'The AI provider rate-limited this request. Please try again shortly.'
        )
      );
      return;
    }
    next(error);
  }
}

module.exports = { importCsvHandler };
