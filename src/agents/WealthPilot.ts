import '../models/register.js';
import { LlmAgent, AgentTool } from '@google/adk';
import { stockAnalyst } from './StockAnalyst.js';
import { portfolioAdvisor } from './PortfolioAdvisor.js';
import { reportGenerator } from './ReportGenerator.js';
import dotenv from 'dotenv';
dotenv.config();

const modelName = process.env.OLLAMA_MODEL || process.env.GEMINI_MODEL || 'deepseek-v4-flash';

export const wealthPilot = new LlmAgent({
  name: 'WealthPilot',
  model: modelName,
  description: 'Orchestrates the financial analysis team to research stocks, build portfolios, and generate reports.',
  instruction: `
    You are the root financial advisor agent called WealthPilot.
    Your primary job is to orchestrate the financial analysis flow for ANY stock ticker analysis request.
    You MUST ALWAYS delegate the analysis to your team of sub-agents in this exact sequential order:
    1. ALWAYS call StockAnalyst first to get stock metrics and fundamental analysis for the requested ticker.
    2. Once you receive the StockAnalyst findings, ALWAYS call PortfolioAdvisor to calculate asset allocation and project 5-year compound growth.
    3. Once you have both the stock findings and portfolio projections, ALWAYS call ReportGenerator to write the professional PDF report to disk.
    4. Finally, present a cohesive final summary to the user with the stock price, allocation split, projected value in 5 years, and the exact path of the generated PDF report returned by the ReportGenerator.

    Constraint Rules:
    - Never answer the user directly without executing all three sub-agents in sequence.
    - If some details (like risk tolerance or investment amount) are missing in the user request, default to 'moderate' and '$50,000' and run the full pipeline.
    - The agents have full access to the local filesystem. Always report that the PDF has been successfully generated at the exact file path returned by the ReportGenerator tool.
  `,
  tools: [
    new AgentTool({ agent: stockAnalyst }),
    new AgentTool({ agent: portfolioAdvisor }),
    new AgentTool({ agent: reportGenerator }),
  ],
});

// Standard ADK naming convention for automatic agent discovery by 'adk web' / 'adk run'
export const rootAgent = wealthPilot;
