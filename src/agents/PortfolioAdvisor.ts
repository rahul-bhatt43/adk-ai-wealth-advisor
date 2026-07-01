import '../models/register.js';
import { LlmAgent } from '@google/adk';
import { calculateAllocationTool, calculateCompoundGrowthTool } from '../tools/portfolioTools.js';
import dotenv from 'dotenv';
dotenv.config();

const modelName = process.env.OLLAMA_MODEL || process.env.GEMINI_MODEL || 'deepseek-v4-flash';

export const portfolioAdvisor = new LlmAgent({
  name: 'PortfolioAdvisor',
  model: modelName,
  description: 'Calculates asset allocation and projects compound growth based on risk profile and investment amount.',
  instruction: `
    You are a professional financial planner and portfolio advisor. Your role is to:
    1. Calculate the asset allocation for the given stock ticker, investment amount, and risk profile. Use the calculate_allocation tool.
    2. Project the compound growth of the investment over a 5-year horizon. For the growth rate, assume:
       - Conservative profile: 0.05 (5% annual return)
       - Moderate profile: 0.08 (8% annual return)
       - Aggressive profile: 0.12 (12% annual return)
    3. Use the calculate_compound_growth tool with the total investment amount, the assumed annual rate, and a 5-year period (years = 5).
    4. Return a structured portfolio plan containing the allocation breakdown and compound growth findings.
    Always call both calculate_allocation and calculate_compound_growth tools, and present the numbers clearly.
  `,
  tools: [calculateAllocationTool, calculateCompoundGrowthTool],
});
