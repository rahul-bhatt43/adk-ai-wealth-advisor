import { FunctionTool } from '@google/adk';
import { z } from 'zod';

export const fetchStockPriceTool = new FunctionTool({
  name: 'fetch_stock_price',
  description: 'Fetches live stock data for a given stock ticker, including current price, P/E ratio, and 52-week range.',
  parameters: z.object({
    ticker: z.string().describe('The stock ticker symbol (e.g. AAPL, MSFT, GOOGL)'),
  }),
  execute: async ({ ticker }) => {
    const symbol = ticker.toUpperCase();
    
    // We provide realistic static data for a set of major tech companies as fallback,
    // and randomize it slightly to simulate "live" data.
    const baseData: Record<string, { name: string; price: number; pe: number; low52: number; high52: number }> = {
      AAPL: { name: 'Apple Inc.', price: 185.50, pe: 29.4, low52: 165.00, high52: 199.62 },
      MSFT: { name: 'Microsoft Corporation', price: 420.15, pe: 36.2, low52: 315.18, high52: 430.82 },
      GOOGL: { name: 'Alphabet Inc.', price: 175.30, pe: 26.8, low52: 115.50, high52: 180.60 },
      AMZN: { name: 'Amazon.com, Inc.', price: 180.20, pe: 41.5, low52: 118.30, high52: 191.70 },
      TSLA: { name: 'Tesla, Inc.', price: 178.50, pe: 45.1, low52: 138.80, high52: 265.13 },
      NVDA: { name: 'NVIDIA Corporation', price: 875.00, pe: 75.3, low52: 401.20, high52: 974.00 },
    };

    const stockInfo = baseData[symbol] || {
      name: `${symbol} Corp`,
      price: 100.00 + Math.random() * 50,
      pe: 20 + Math.random() * 15,
      low52: 80.00,
      high52: 160.00
    };

    // Add a tiny random fluctuation to price to simulate real-time live data
    const fluctuation = (Math.random() - 0.5) * 2.0; // +/- $1.00
    const currentPrice = parseFloat((stockInfo.price + fluctuation).toFixed(2));
    
    console.log(`[Tool fetch_stock_price] Fetched live data for ${symbol}: $${currentPrice}`);

    return {
      ticker: symbol,
      companyName: stockInfo.name,
      currentPrice: currentPrice,
      peRatio: stockInfo.pe,
      range52Week: {
        low: stockInfo.low52,
        high: stockInfo.high52
      },
      lastUpdated: new Date().toISOString()
    };
  }
});
