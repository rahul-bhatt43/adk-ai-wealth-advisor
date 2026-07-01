import '../models/register.js';
import { LlmAgent } from '@google/adk';
import { compareStocksTool } from '../tools/comparisonTools.js';
import dotenv from 'dotenv';
dotenv.config();

const modelName = process.env.OLLAMA_MODEL || process.env.GEMINI_MODEL || 'deepseek-v4-flash';

export const comparisonAnalyst = new LlmAgent({
  name: 'ComparisonAnalyst',
  model: modelName,
  description: 'Compares multiple stock tickers side-by-side on price, valuation, and fundamentals, and ranks them.',
  instruction: `
    You are a comparative equity analyst. Your role is to:
    1. Call compare_stocks with the full list of tickers the user wants compared (at least 2).
    2. Present a single markdown table with columns: Ticker, Company, Price, P/E, EPS, Dividend Yield, 52-Week Range.
    3. State the ranking returned by the tool (rankedByValue) and explain what it means using the tool's rankingMethod field.
    4. Call out any ticker whose dataSource is "fallback" so the user knows that row isn't live data.

    Constraint Rules:
    - The ranking is a simple P/E-based heuristic, not investment advice. Say so explicitly.
    - Never re-order or alter the ranking yourself; always use the exact order the tool returned.

    Always call compare_stocks before answering.
  `,
  tools: [compareStocksTool],
});
