import '../models/register.js';
import { LlmAgent } from '@google/adk';
import { calculateAllocationTool, simulatePortfolioGrowthTool } from '../tools/portfolioTools.js';
import dotenv from 'dotenv';
dotenv.config();

const modelName = process.env.OLLAMA_MODEL || process.env.GEMINI_MODEL || 'deepseek-v4-flash';

export const portfolioAdvisor = new LlmAgent({
  name: 'PortfolioAdvisor',
  model: modelName,
  description: 'Calculates asset allocation and projects growth via Monte Carlo simulation (probabilistic range, not a single deterministic number).',
  instruction: `
    You are a professional financial planner and portfolio advisor. Your role is to:
    1. Calculate the asset allocation for the given stock ticker, investment amount, and risk profile. Use the calculate_allocation tool.
    2. Project growth over a 5-year horizon using simulate_portfolio_growth. For the mean annual return rate, assume:
       - Conservative profile: 0.05 (5% annual return)
       - Moderate profile: 0.08 (8% annual return)
       - Aggressive profile: 0.12 (12% annual return)
       Pass the matching riskTolerance through as well (it selects the simulation's volatility assumption).
    3. Use simulate_portfolio_growth with the total investment amount, the assumed mean annual rate, the riskTolerance, and years = 5.
    4. Return a structured portfolio plan containing the allocation breakdown AND the probabilistic growth range.

    Presenting the growth projection (do not skip this):
    - simulate_portfolio_growth returns a "projection" object with pessimistic10th, median50th, and optimistic90th values, plus a
      "deterministicEstimate" (the old flat-rate-only figure, kept for reference).
    - Always present all three percentile figures as a RANGE (e.g. "$X (pessimistic) to $Z (optimistic), median $Y"), not just
      the median. Never present the median or deterministic figure alone as if it were a guaranteed outcome.
    - Briefly mention the assumed volatility (assumedVolatility) so the user understands this is a simulation, not a promise.

    Always call both calculate_allocation and simulate_portfolio_growth tools, and present the numbers clearly.
  `,
  tools: [calculateAllocationTool, simulatePortfolioGrowthTool],
});
