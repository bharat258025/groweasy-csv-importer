const { GoogleGenerativeAI } = require('@google/generative-ai');
const { config } = require('../config/env');

/**
 * Thin wrapper around the Gemini SDK so the rest of the app never talks to
 * the SDK directly. Keeps model config (temperature, JSON mode) in one place.
 */
class GeminiClient {
  constructor() {
    this.client = null;
  }

  getClient() {
    if (!config.geminiApiKey) {
      throw new Error('GEMINI_API_KEY is not configured');
    }
    if (!this.client) {
      this.client = new GoogleGenerativeAI(config.geminiApiKey);
    }
    return this.client;
  }

  /**
   * Sends a single-turn request (system instruction + user prompt) and
   * returns the raw text response. No parsing/validation happens here -
   * that's the caller's job.
   * @param {string} systemInstruction
   * @param {string} userPrompt
   * @returns {Promise<string>}
   */
  async generateJson(systemInstruction, userPrompt) {
    const model = this.getClient().getGenerativeModel({
      model: config.geminiModel,
      systemInstruction,
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    });

    const result = await model.generateContent(userPrompt);
    const text = result.response.text();
    if (!text) {
      throw new Error('Gemini returned an empty response');
    }
    return text;
  }
}

module.exports = { geminiClient: new GeminiClient() };
