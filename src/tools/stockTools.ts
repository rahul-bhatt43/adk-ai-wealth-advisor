import { FunctionTool } from '@google/adk';
import { z } from 'zod';
import { fetchLivePrice, fetchFundamentals } from './marketData.js';

export const fetchStockPriceTool = new FunctionTool({
  name: 'fetch_stock_price',
  description: 'Fetches live stock price and 52-week range for a given ticker. Reports whether the data came from a live source or a fallback.',
  parameters: z.object({
    ticker: z.string().describe('The stock ticker symbol (e.g. AAPL, MSFT, GOOGL, TSLA)'),
  }),
  execute: async ({ ticker }) => fetchLivePrice(ticker),
});

export const fetchStockFundamentalsTool = new FunctionTool({
  name: 'fetch_stock_fundamentals',
  description: 'Fetches real company fundamentals (P/E ratio, EPS, market cap, dividend yield) from Financial Modeling Prep. Reports whether the data came from a live source or a fallback.',
  parameters: z.object({
    ticker: z.string().describe('The stock ticker symbol (e.g. AAPL, MSFT, GOOGL, TSLA)'),
  }),
  execute: async ({ ticker }) => fetchFundamentals(ticker),
});
