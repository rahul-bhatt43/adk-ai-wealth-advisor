import { FunctionTool } from '@google/adk';
import { z } from 'zod';

interface NewsHeadline {
  headline: string;
  source: string;
  url: string;
  publishedAt: string;
  summary: string;
}

/**
 * Returns YYYY-MM-DD for `daysAgo` days before now. Finnhub's company-news
 * endpoint requires an explicit from/to date range.
 */
function isoDateDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export const fetchStockNewsTool = new FunctionTool({
  name: 'fetch_stock_news',
  description: 'Fetches recent news headlines for a stock ticker from Finnhub, for downstream sentiment analysis. Reports whether the data came from a live source or a fallback.',
  parameters: z.object({
    ticker: z.string().describe('The stock ticker symbol (e.g. AAPL, MSFT, GOOGL, TSLA)'),
  }),
  execute: async ({ ticker }) => {
    const symbol = ticker.toUpperCase();
    const apiKey = process.env.FINNHUB_API_KEY;

    if (apiKey) {
      try {
        const from = isoDateDaysAgo(7);
        const to = isoDateDaysAgo(0);
        const response = await fetch(
          `https://finnhub.io/api/v1/company-news?symbol=${symbol}&from=${from}&to=${to}&token=${apiKey}`
        );
        if (response.ok) {
          const data = await response.json() as any[];
          if (Array.isArray(data) && data.length > 0) {
            const headlines: NewsHeadline[] = data
              .slice(0, 8)
              .map((item) => ({
                headline: item.headline,
                source: item.source,
                url: item.url,
                publishedAt: new Date(item.datetime * 1000).toISOString(),
                summary: item.summary,
              }));

            console.log(`[Tool fetch_stock_news] Fetched ${headlines.length} live headlines for ${symbol} (Finnhub)`);

            return {
              ticker: symbol,
              headlines,
              dataSource: 'live' as const,
              provider: 'finnhub',
            };
          }
        }
      } catch (err) {
        console.warn(`[Tool fetch_stock_news] Live news fetch failed for ${symbol}, using fallback.`, err);
      }
    }

    return {
      ticker: symbol,
      headlines: [] as NewsHeadline[],
      dataSource: 'fallback' as const,
      provider: apiKey ? 'finnhub' : 'none (FINNHUB_API_KEY not set)',
      note: 'No live headlines available. Sentiment analysis should be skipped or clearly marked as unavailable rather than invented.',
    };
  },
});
