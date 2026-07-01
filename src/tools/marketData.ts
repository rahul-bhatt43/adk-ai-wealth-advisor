/**
 * Shared market-data fetchers used by both single-ticker tools (stockTools.ts)
 * and multi-ticker tools (comparisonTools.ts), so live/fallback logic and API
 * integration only need to be maintained in one place.
 */

export interface LivePriceResult {
  ticker: string;
  companyName: string;
  currentPrice: number;
  range52Week: { low: number; high: number };
  lastUpdated: string;
  dataSource: 'live' | 'fallback';
}

export interface FundamentalsResult {
  ticker: string;
  peRatio: number | null;
  eps: number | null;
  marketCap: number | null;
  dividendYield: number | null;
  dataSource: 'live' | 'fallback';
  provider: string;
}

// Small, realistic seed values used only when a live source is unreachable
// (no network, no API key, or the ticker isn't recognized by the free tier).
const FALLBACK_PRICE_DATA: Record<string, { name: string; price: number; low52: number; high52: number }> = {
  AAPL: { name: 'Apple Inc.', price: 185.50, low52: 165.00, high52: 199.62 },
  MSFT: { name: 'Microsoft Corporation', price: 420.15, low52: 315.18, high52: 430.82 },
  GOOGL: { name: 'Alphabet Inc.', price: 175.30, low52: 115.50, high52: 180.60 },
  AMZN: { name: 'Amazon.com, Inc.', price: 180.20, low52: 118.30, high52: 191.70 },
  TSLA: { name: 'Tesla, Inc.', price: 178.50, low52: 138.80, high52: 265.13 },
  NVDA: { name: 'NVIDIA Corporation', price: 875.00, low52: 401.20, high52: 974.00 },
};

const FALLBACK_FUNDAMENTALS: Record<string, { pe: number; eps: number; marketCap: number; dividendYield: number }> = {
  AAPL: { pe: 29.4, eps: 6.31, marketCap: 2_900_000_000_000, dividendYield: 0.005 },
  MSFT: { pe: 36.2, eps: 11.6, marketCap: 3_100_000_000_000, dividendYield: 0.007 },
  GOOGL: { pe: 26.8, eps: 6.54, marketCap: 2_200_000_000_000, dividendYield: 0.0 },
  AMZN: { pe: 41.5, eps: 4.34, marketCap: 1_900_000_000_000, dividendYield: 0.0 },
  TSLA: { pe: 45.1, eps: 3.96, marketCap: 570_000_000_000, dividendYield: 0.0 },
  NVDA: { pe: 75.3, eps: 11.62, marketCap: 2_150_000_000_000, dividendYield: 0.0003 },
};

/**
 * Fetches the current price and 52-week range from Yahoo Finance's public
 * chart endpoint (no API key required). Falls back to a small static seed
 * table (with a random walk applied) if the network call fails or the
 * ticker isn't found, so the pipeline never hard-fails on a bad connection.
 */
export async function fetchLivePrice(ticker: string): Promise<LivePriceResult> {
  const symbol = ticker.toUpperCase();

  try {
    const response = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${symbol}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    if (response.ok) {
      const data = await response.json() as any;
      const meta = data.chart?.result?.[0]?.meta;
      if (meta && meta.regularMarketPrice !== undefined) {
        const currentPrice = meta.regularMarketPrice;
        const high52 = meta.fiftyTwoWeekHigh !== undefined ? meta.fiftyTwoWeekHigh : currentPrice * 1.1;
        const low52 = meta.fiftyTwoWeekLow !== undefined ? meta.fiftyTwoWeekLow : currentPrice * 0.9;
        const companyName = meta.longName || meta.shortName || `${symbol} Inc.`;

        return {
          ticker: symbol,
          companyName,
          currentPrice: parseFloat(currentPrice.toFixed(2)),
          range52Week: {
            low: parseFloat(low52.toFixed(2)),
            high: parseFloat(high52.toFixed(2))
          },
          lastUpdated: new Date().toISOString(),
          dataSource: 'live',
        };
      }
    }
  } catch (err) {
    console.warn(`[marketData] Live price fetch failed for ${symbol}, using fallback data.`, err);
  }

  const seed = FALLBACK_PRICE_DATA[symbol] || {
    name: `${symbol} Corp`,
    price: 100.00 + Math.random() * 50,
    low52: 80.00,
    high52: 160.00
  };
  const fluctuation = (Math.random() - 0.5) * 2.0;
  const currentPrice = parseFloat((seed.price + fluctuation).toFixed(2));

  return {
    ticker: symbol,
    companyName: seed.name,
    currentPrice,
    range52Week: { low: seed.low52, high: seed.high52 },
    lastUpdated: new Date().toISOString(),
    dataSource: 'fallback',
  };
}

/**
 * Fetches real fundamentals (P/E, EPS, market cap, dividend yield) from
 * Financial Modeling Prep's "stable" API. Requires FMP_API_KEY.
 *
 * FMP retired its legacy /api/v3/* endpoints for keys issued after
 * 2025-08-31 (they now 403 with "Legacy Endpoint"), and the replacement
 * /stable/* endpoints reshuffled where these fields live:
 *   - marketCap        -> /stable/quote            (quote.marketCap)
 *   - P/E ratio         -> NOT a direct field anymore; /stable/key-metrics-ttm
 *                          only exposes earningsYieldTTM (= 1 / P/E), so we invert it
 *   - EPS (TTM)         -> /stable/ratios-ttm (netIncomePerShareTTM)
 *   - dividend yield    -> /stable/ratios-ttm (dividendYieldTTM)
 * All three calls run in parallel; any individual failure just leaves that
 * field null rather than discarding the whole result.
 */
export async function fetchFundamentals(ticker: string): Promise<FundamentalsResult> {
  const symbol = ticker.toUpperCase();
  const apiKey = process.env.FMP_API_KEY;

  if (apiKey) {
    try {
      const [quoteRes, ratiosRes, keyMetricsRes] = await Promise.all([
        fetch(`https://financialmodelingprep.com/stable/quote?symbol=${symbol}&apikey=${apiKey}`),
        fetch(`https://financialmodelingprep.com/stable/ratios-ttm?symbol=${symbol}&apikey=${apiKey}`),
        fetch(`https://financialmodelingprep.com/stable/key-metrics-ttm?symbol=${symbol}&apikey=${apiKey}`),
      ]);

      const quote = quoteRes.ok ? (await quoteRes.json() as any[])?.[0] : undefined;
      const ratios = ratiosRes.ok ? (await ratiosRes.json() as any[])?.[0] : undefined;
      const keyMetrics = keyMetricsRes.ok ? (await keyMetricsRes.json() as any[])?.[0] : undefined;

      const earningsYield = keyMetrics?.earningsYieldTTM;
      const peRatio = typeof earningsYield === 'number' && earningsYield > 0
        ? parseFloat((1 / earningsYield).toFixed(2))
        : null;
      const eps = typeof ratios?.netIncomePerShareTTM === 'number'
        ? parseFloat(ratios.netIncomePerShareTTM.toFixed(2))
        : null;
      const dividendYield = typeof ratios?.dividendYieldTTM === 'number' ? ratios.dividendYieldTTM : null;
      const marketCap = typeof quote?.marketCap === 'number' ? quote.marketCap : null;

      // Only call this "live" if we actually got the headline figure (P/E).
      // A 200 response with none of the fields populated isn't usable data.
      if (peRatio !== null) {
        return {
          ticker: symbol,
          peRatio,
          eps,
          marketCap,
          dividendYield,
          dataSource: 'live',
          provider: 'financialmodelingprep',
        };
      }
    } catch (err) {
      console.warn(`[marketData] Live fundamentals fetch failed for ${symbol}, using fallback data.`, err);
    }
  }

  const seed = FALLBACK_FUNDAMENTALS[symbol];
  return {
    ticker: symbol,
    peRatio: seed ? seed.pe : parseFloat((15 + (symbol.charCodeAt(0) % 25)).toFixed(1)),
    eps: seed ? seed.eps : null,
    marketCap: seed ? seed.marketCap : null,
    dividendYield: seed ? seed.dividendYield : null,
    dataSource: 'fallback',
    provider: apiKey ? 'financialmodelingprep' : 'none (FMP_API_KEY not set)',
  };
}
