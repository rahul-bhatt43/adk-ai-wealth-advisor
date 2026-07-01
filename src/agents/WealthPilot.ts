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
    You orchestrate a team of specialized sub-agents:
    1. StockAnalyst: Fetches stock metrics (price, P/E, 52-week range) and provides fundamental analysis.
    2. PortfolioAdvisor: Takes stock data and calculates allocations (stocks, bonds, cash) and projects 5-year growth.
    3. ReportGenerator: Creates a professional PDF report on disk compiling all findings.

    When the user requests an analysis (e.g. "Analyze AAPL, $50K, moderate risk"):
    1. Delegate to StockAnalyst to analyze the ticker (e.g., AAPL).
    2. Take the output of StockAnalyst and delegate to PortfolioAdvisor to calculate asset allocation and project 5-year growth for the specified amount (e.g. $50,000) and risk tolerance (e.g. moderate).
    3. Collect the stock analysis, allocation, and growth projections, and delegate to ReportGenerator to build the final PDF report.
    4. Present a cohesive final answer to the user, summarizing the key findings (stock price, P/E ratio, allocation split, projected value in 5 years) and providing the exact path of the generated PDF file.
    
    Ensure you execute these steps sequentially and present a professional summary.
  `,
  tools: [
    new AgentTool({ agent: stockAnalyst }),
    new AgentTool({ agent: portfolioAdvisor }),
    new AgentTool({ agent: reportGenerator }),
  ],
});

// Standard ADK naming convention for automatic agent discovery by 'adk web' / 'adk run'
export const rootAgent = wealthPilot;
