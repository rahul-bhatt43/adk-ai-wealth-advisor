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

export const calculateCompoundGrowthTool = new FunctionTool({
  name: 'calculate_compound_growth',
  description: 'Projects the compound growth of an investment over a period of years given an annual return rate.',
  parameters: z.object({
    amount: z.number().describe('Initial principal amount in USD'),
    annualReturnRate: z.number().describe('Expected annual return rate as a decimal (e.g. 0.08 for 8%)'),
    years: z.number().describe('Investment horizon in years'),
  }),
  execute: async ({ amount, annualReturnRate, years }) => {
    let currentValue = amount;
    const yearlyBreakdown: Array<{ year: number; startingBalance: number; earnings: number; endingBalance: number }> = [];

    for (let i = 1; i <= years; i++) {
      const starting = currentValue;
      const earnings = currentValue * annualReturnRate;
      currentValue = currentValue + earnings;
      
      yearlyBreakdown.push({
        year: i,
        startingBalance: parseFloat(starting.toFixed(2)),
        earnings: parseFloat(earnings.toFixed(2)),
        endingBalance: parseFloat(currentValue.toFixed(2))
      });
    }

    console.log(`[Tool calculate_compound_growth] Projected growth for $${amount} over ${years} years at ${annualReturnRate * 100}% rate: $${currentValue.toFixed(2)}`);

    return {
      initialPrincipal: amount,
      growthRate: annualReturnRate,
      years,
      finalValue: parseFloat(currentValue.toFixed(2)),
      totalGain: parseFloat((currentValue - amount).toFixed(2)),
      yearlyBreakdown
    };
  }
});
