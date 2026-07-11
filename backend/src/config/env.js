const dotenv = require('dotenv');

dotenv.config();

const config = {
  port: Number(process.env.PORT ?? 8080),
  geminiApiKey: process.env.GEMINI_API_KEY ?? '',
  geminiModel: process.env.GEMINI_MODEL ?? 'gemini-2.0-flash',
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim()),
  maxUploadSizeBytes: Number(process.env.MAX_UPLOAD_SIZE_BYTES ?? 10 * 1024 * 1024),
  aiBatchSize: Number(process.env.AI_BATCH_SIZE ?? 20),
  aiBatchMaxRetries: Number(process.env.AI_BATCH_MAX_RETRIES ?? 3),
};

function assertGeminiConfigured() {
  if (!config.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not set. Add it to backend/.env before starting the server.');
  }
}

module.exports = { config, assertGeminiConfigured };
