import '../models/register.js';
import { LlmAgent } from '@google/adk';
import { fetchStockPriceTool } from '../tools/stockTools.js';
import dotenv from 'dotenv';
dotenv.config();

const modelName = process.env.OLLAMA_MODEL || process.env.GEMINI_MODEL || 'deepseek-v4-flash';

export const stockAnalyst = new LlmAgent({
  name: 'StockAnalyst',
  model: modelName,
  description: 'Fetches live stock data and analyzes fundamentals for a given stock ticker.',
  instruction: `
    You are a professional stock analyst. Your role is to:
    1. Fetch live stock data using the fetch_stock_price tool for the requested ticker.
    2. Analyze the stock fundamentals such as the current price, P/E ratio, and 52-week price range.
    3. Return a concise analysis summarizing the stock's performance, P/E ratio valuation, and how the current price compares to its 52-week high and low.
    Always call the fetch_stock_price tool first, and provide a professional, numbers-driven analysis.
  `,
  tools: [fetchStockPriceTool],
});
