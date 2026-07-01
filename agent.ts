// Import custom Ollama LLM provider registration before loading agents
import './src/models/register.js';

// Re-export the WealthPilot root agent under the standard name 'rootAgent'
// This enables the Google ADK CLI ('adk web' and 'adk run') to automatically discover the agent.
export { rootAgent } from './src/agents/WealthPilot.js';
export { stockAnalyst } from './src/agents/StockAnalyst.js';
export { newsSentimentAnalyst } from './src/agents/NewsSentimentAnalyst.js';
export { portfolioAdvisor } from './src/agents/PortfolioAdvisor.js';
export { comparisonAnalyst } from './src/agents/ComparisonAnalyst.js';
export { reportGenerator } from './src/agents/ReportGenerator.js';
