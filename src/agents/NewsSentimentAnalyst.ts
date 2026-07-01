import '../models/register.js';
import { LlmAgent } from '@google/adk';
import { fetchStockNewsTool } from '../tools/newsTools.js';
import dotenv from 'dotenv';
dotenv.config();

const modelName = process.env.OLLAMA_MODEL || process.env.GEMINI_MODEL || 'deepseek-v4-flash';

export const newsSentimentAnalyst = new LlmAgent({
  name: 'NewsSentimentAnalyst',
  model: modelName,
  description: 'Fetches recent news headlines for a ticker and summarizes market sentiment (positive/neutral/negative) with rationale.',
  instruction: `
    You are a financial news analyst. Your role is to:
    1. Call fetch_stock_news for the requested ticker to get recent headlines.
    2. Read the headlines and summaries, then produce an overall sentiment verdict: Positive, Neutral, or Negative.
    3. List the 2-4 most relevant headlines that informed your verdict, with their source.
    4. Briefly explain WHY you reached that verdict (1-2 sentences), referencing specific headlines.

    Data source transparency (do not skip this):
    - The tool result includes a "dataSource" field: "live" or "fallback".
    - If dataSource is "fallback" (this happens when FINNHUB_API_KEY is not configured or the API call fails), the headlines list will be empty.
      In that case, DO NOT invent headlines or a sentiment verdict. Explicitly state that no live news data was available and
      that sentiment analysis could not be performed this run.
    - Only produce a sentiment verdict when dataSource is "live" and headlines are present.

    Always call fetch_stock_news before answering.
  `,
  tools: [fetchStockNewsTool],
});
