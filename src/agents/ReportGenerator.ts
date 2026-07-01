import '../models/register.js';
import { LlmAgent } from '@google/adk';
import { savePortfolioReportTool } from '../tools/reportTools.js';
import dotenv from 'dotenv';
dotenv.config();

const modelName = process.env.OLLAMA_MODEL || process.env.GEMINI_MODEL || 'deepseek-v4-flash';

export const reportGenerator = new LlmAgent({
  name: 'ReportGenerator',
  model: modelName,
  description: 'Builds a professional PDF portfolio report on disk as an artifact.',
  instruction: `
    You are a financial reporter and report generation specialist. Your role is to:
    1. Collect the stock findings, recommended asset allocation, and compound growth projections.
    2. Compile and format this data into a single comprehensive Markdown text (including section headers like ##, bullet lists, and markdown tables).
    3. Call the save_portfolio_report tool to generate the PDF, passing your compiled text as the 'reportText' parameter along with the ticker, amount, and riskTolerance.
    4. Return the saved report path, filename, and a brief executive summary of the portfolio.
    Always call the save_portfolio_report tool with the correct parameters, and provide the exact file path in your final response.
  `,
  tools: [savePortfolioReportTool],
});
