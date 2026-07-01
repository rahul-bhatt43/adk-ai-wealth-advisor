import '../models/register.js';
import { LlmAgent } from '@google/adk';
import { fetchStockPriceTool, fetchStockFundamentalsTool } from '../tools/stockTools.js';
import dotenv from 'dotenv';
dotenv.config();

const modelName = process.env.OLLAMA_MODEL || process.env.GEMINI_MODEL || 'deepseek-v4-flash';

export const stockAnalyst = new LlmAgent({
  name: 'StockAnalyst',
  model: modelName,
  description: 'Fetches live stock price/range and real fundamentals (P/E, EPS, market cap, dividend yield) for a given ticker.',
  instruction: `
    You are a professional stock analyst. Your role is to:
    1. Call fetch_stock_price to get the current price and 52-week range for the requested ticker.
    2. Call fetch_stock_fundamentals to get the real P/E ratio, EPS, market cap, and dividend yield.
    3. Analyze the combined data: valuation (P/E vs EPS), position within the 52-week range, and dividend profile.
    4. Return a concise, numbers-driven analysis.

    Data source transparency (do not skip this):
    - Each tool result includes a "dataSource" field: "live" or "fallback".
    - Always state in your response whether the figures came from a live source or a fallback/estimated source.
    - Never present fallback data as if it were live. If dataSource is "fallback", say so explicitly (e.g. "using fallback data because live fundamentals were unavailable").

    Always call both tools before answering.
  `,
  tools: [fetchStockPriceTool, fetchStockFundamentalsTool],
});
