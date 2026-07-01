import { LlmAgent } from '@google/adk';
import { savePortfolioReportTool } from '../tools/reportTools.js';
import dotenv from 'dotenv';
dotenv.config();

const modelName = process.env.GEMINI_MODEL || 'gemini-flash-latest';

export const reportGenerator = new LlmAgent({
  name: 'ReportGenerator',
  model: modelName,
  description: 'Builds a professional PDF portfolio report on disk as an artifact.',
  instruction: `
    You are a financial reporter and report generation specialist. Your role is to:
    1. Collect the stock findings, recommended asset allocation, and compound growth projections.
    2. Format and organize this data, then call the save_portfolio_report tool to generate a PDF report.
    3. Return the saved report path, filename, and a brief executive summary of the portfolio.
    Always call the save_portfolio_report tool with the correct parameters, and provide the exact file path in your final response.
  `,
  tools: [savePortfolioReportTool],
});
