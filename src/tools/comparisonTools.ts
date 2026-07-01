import { FunctionTool } from '@google/adk';
import { z } from 'zod';
import { fetchLivePrice, fetchFundamentals } from './marketData.js';

export const compareStocksTool = new FunctionTool({
  name: 'compare_stocks',
  description: 'Fetches live price and fundamentals for multiple tickers in parallel and ranks them side-by-side for comparison.',
  parameters: z.object({
    tickers: z.array(z.string()).min(2).max(8).describe('List of 2-8 stock ticker symbols to compare, e.g. ["AAPL", "MSFT", "GOOGL"]'),
  }),
  execute: async ({ tickers }) => {
    const results = await Promise.all(
      tickers.map(async (ticker) => {
        const [price, fundamentals] = await Promise.all([
          fetchLivePrice(ticker),
          fetchFundamentals(ticker),
        ]);
        return {
          ticker: price.ticker,
          companyName: price.companyName,
          currentPrice: price.currentPrice,
          range52Week: price.range52Week,
          peRatio: fundamentals.peRatio,
          eps: fundamentals.eps,
          marketCap: fundamentals.marketCap,
          dividendYield: fundamentals.dividendYield,
          dataSource: price.dataSource === 'live' && fundamentals.dataSource === 'live' ? 'live' : 'fallback',
        };
      })
    );

    // Heuristic-only ranking: lower P/E first (cheaper relative to earnings).
    // Missing P/E values are sorted last rather than treated as "cheapest".
    const rankedByValue = [...results]
      .sort((a, b) => (a.peRatio ?? Infinity) - (b.peRatio ?? Infinity))
      .map((r) => r.ticker);

    console.log(`[Tool compare_stocks] Compared ${results.length} tickers: ${results.map(r => r.ticker).join(', ')}`);

    return {
      comparedAt: new Date().toISOString(),
      tickers: results,
      rankedByValue,
      rankingMethod: 'Ascending P/E ratio (lower = cheaper relative to earnings). This is a simple valuation heuristic, not investment advice.',
    };
  },
});
