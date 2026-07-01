import { FunctionTool } from '@google/adk';
import { z } from 'zod';

export const calculateAllocationTool = new FunctionTool({
  name: 'calculate_allocation',
  description: 'Calculates the optimal asset allocation percentages (e.g. Stock vs Bonds/Cash) based on the stock ticker, investment amount, and risk tolerance.',
  parameters: z.object({
    ticker: z.string().describe('The stock ticker symbol'),
    amount: z.number().describe('Total investment amount in USD'),
    riskTolerance: z.enum(['conservative', 'moderate', 'aggressive']).describe('User risk profile'),
  }),
  execute: async ({ ticker, amount, riskTolerance }) => {
    const symbol = ticker.toUpperCase();
    let stockPercentage = 60;
    let bondPercentage = 40;
    let cashPercentage = 0;

    if (riskTolerance === 'conservative') {
      stockPercentage = 30;
      bondPercentage = 50;
      cashPercentage = 20;
    } else if (riskTolerance === 'moderate') {
      stockPercentage = 60;
      bondPercentage = 30;
      cashPercentage = 10;
    } else if (riskTolerance === 'aggressive') {
      stockPercentage = 85;
      bondPercentage = 15;
      cashPercentage = 0;
    }

    const stockValue = parseFloat((amount * (stockPercentage / 100)).toFixed(2));
    const bondValue = parseFloat((amount * (bondPercentage / 100)).toFixed(2));
    const cashValue = parseFloat((amount * (cashPercentage / 100)).toFixed(2));

    console.log(`[Tool calculate_allocation] Calculated allocation for ${amount} USD with ${riskTolerance} risk tolerance`);

    return {
      riskTolerance,
      allocation: {
        stocks: {
          percentage: stockPercentage,
          value: stockValue,
          asset: symbol
        },
        bonds: {
          percentage: bondPercentage,
          value: bondValue,
          asset: 'Treasury Bonds & Fixed Income'
        },
        cash: {
          percentage: cashPercentage,
          value: cashValue,
          asset: 'High-Yield Cash / Money Market'
        }
      }
    };
  }
});

// Annualized return volatility (standard deviation) assumed per risk profile.
// These are illustrative, not derived from live historical data - documented
// here so the assumption is visible to whoever tunes it next.
const RISK_VOLATILITY: Record<string, number> = {
  conservative: 0.06,
  moderate: 0.12,
  aggressive: 0.22,
};

const SIMULATION_PATHS = 2000;

/** Standard-normal random variable via the Box-Muller transform. */
function sampleStandardNormal(): number {
  const u1 = Math.random() || Number.EPSILON;
  const u2 = Math.random();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function percentileOf(sortedValues: number[], p: number): number {
  const idx = Math.min(sortedValues.length - 1, Math.floor(p * (sortedValues.length - 1)));
  return parseFloat(sortedValues[idx].toFixed(2));
}

export const simulatePortfolioGrowthTool = new FunctionTool({
  name: 'simulate_portfolio_growth',
  description: 'Runs a Monte Carlo simulation of portfolio growth over a time horizon and returns a probabilistic range (10th/50th/90th percentile), instead of a single deterministic compound-interest number.',
  parameters: z.object({
    amount: z.number().describe('Initial principal amount in USD'),
    annualReturnRate: z.number().describe('Expected mean annual return rate as a decimal (e.g. 0.08 for 8%)'),
    riskTolerance: z.enum(['conservative', 'moderate', 'aggressive']).describe('Used to select the annual return volatility for the simulation'),
    years: z.number().describe('Investment horizon in years'),
  }),
  execute: async ({ amount, annualReturnRate, riskTolerance, years }) => {
    const sigma = RISK_VOLATILITY[riskTolerance] ?? RISK_VOLATILITY.moderate;

    const finalValues: number[] = [];
    // One sorted sample array per year, so we can report a percentile band
    // for the whole trajectory, not just the final year.
    const yearlySamples: number[][] = Array.from({ length: years }, () => []);

    for (let sim = 0; sim < SIMULATION_PATHS; sim++) {
      let balance = amount;
      for (let year = 0; year < years; year++) {
        const yearlyReturn = annualReturnRate + sigma * sampleStandardNormal();
        balance = balance * (1 + yearlyReturn);
        yearlySamples[year].push(balance);
      }
      finalValues.push(balance);
    }

    finalValues.sort((a, b) => a - b);
    const yearlyBreakdown = yearlySamples.map((samples, idx) => {
      const sorted = [...samples].sort((a, b) => a - b);
      return {
        year: idx + 1,
        pessimistic10th: percentileOf(sorted, 0.10),
        median50th: percentileOf(sorted, 0.50),
        optimistic90th: percentileOf(sorted, 0.90),
      };
    });

    const deterministicEstimate = parseFloat((amount * Math.pow(1 + annualReturnRate, years)).toFixed(2));

    console.log(`[Tool simulate_portfolio_growth] ${SIMULATION_PATHS} simulations for $${amount} over ${years}yr @ mean ${annualReturnRate * 100}% / vol ${sigma * 100}%`);

    return {
      initialPrincipal: amount,
      meanAnnualReturn: annualReturnRate,
      assumedVolatility: sigma,
      simulations: SIMULATION_PATHS,
      years,
      // Kept for reference/backwards comparison against the old flat-rate model.
      deterministicEstimate,
      projection: {
        pessimistic10th: percentileOf(finalValues, 0.10),
        median50th: percentileOf(finalValues, 0.50),
        optimistic90th: percentileOf(finalValues, 0.90),
      },
      yearlyBreakdown,
    };
  }
});
