# AI Wealth Advisor Multi-Agent System (Google ADK)

[![Google ADK](https://img.shields.io/badge/Google%20ADK-1.3.0-blue.svg)](https://github.com/google/adk-js)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)
[![Ollama](https://img.shields.io/badge/Ollama-Cloud-orange.svg)](https://ollama.com)
[![Model](https://img.shields.io/badge/Model-DeepSeek--v4--Flash-red.svg)](https://deepseek.com)
[![License](https://img.shields.io/badge/License-Apache%202.0-green.svg)](LICENSE)

A code-first multi-agent system built using the **Google Agent Development Kit (ADK)** in TypeScript. The system orchestrates a team of specialized financial sub-agents to fetch live market data, analyze news sentiment, calculate asset allocations based on risk profiles, run Monte Carlo growth simulations, compare multiple tickers, and compile the final recommendations into a beautifully formatted PDF report.

---

## Architecture Diagram

The system employs a hierarchical coordinator-subagent architecture. The root agent, `WealthPilot`, is equipped with five sub-agents wrapped as tools using `AgentTool`, and branches between a single-ticker flow and a multi-ticker comparison flow.

```mermaid
graph TD
    User([User]) -->|Analyze AAPL, $50K, moderate risk OR Compare AAPL vs MSFT vs GOOGL| WP[WealthPilot - Root Agent]

    subgraph "Single-Ticker Flow"
        WP -->|1\. Live price + real fundamentals| SA[StockAnalyst]
        WP -->|2\. News sentiment| NS[NewsSentimentAnalyst]
        WP -->|3\. Allocation + Monte Carlo growth| PA[PortfolioAdvisor]
    end

    subgraph "Multi-Ticker Flow"
        WP -->|1\. Side-by-side ranking| CA[ComparisonAnalyst]
    end

    WP -->|Final step, both flows| RG[ReportGenerator]

    subgraph "Tools & Services"
        SA -->|Yahoo Finance chart API| FSP[fetch_stock_price]
        SA -->|Financial Modeling Prep| FSF[fetch_stock_fundamentals]
        NS -->|Finnhub company-news| FSN[fetch_stock_news]
        PA -->|Rule-based by risk tier| CAL[calculate_allocation]
        PA -->|2000-path Monte Carlo simulation| SPG[simulate_portfolio_growth]
        CA -->|Parallel fetch + P/E ranking| CS[compare_stocks]
        RG -->|pdfkit| SPR[save_portfolio_report]
    end

    SPR -->|Outputs| PDF[PDF Portfolio Report]
    PDF -->|Delivered Artifact| User

    style WP fill:#1E293B,stroke:#0EA5E9,stroke-width:2px,color:#FFF
    style SA fill:#0F172A,stroke:#3B82F6,stroke-width:1px,color:#FFF
    style NS fill:#0F172A,stroke:#8B5CF6,stroke-width:1px,color:#FFF
    style PA fill:#0F172A,stroke:#EC4899,stroke-width:1px,color:#FFF
    style CA fill:#0F172A,stroke:#22C55E,stroke-width:1px,color:#FFF
    style RG fill:#0F172A,stroke:#F59E0B,stroke-width:1px,color:#FFF
    style PDF fill:#047857,stroke:#10B981,stroke-width:2px,color:#FFF
```

---

## Request Flow Sequence (Single-Ticker)

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant WealthPilot as WealthPilot (Root Agent)
    participant StockAnalyst as StockAnalyst
    participant NewsSentimentAnalyst as NewsSentimentAnalyst
    participant PortfolioAdvisor as PortfolioAdvisor
    participant ReportGenerator as ReportGenerator

    User->>WealthPilot: "Analyze AAPL, $50K, moderate risk"
    Note over WealthPilot: Detects TYPE A (single ticker)

    WealthPilot->>StockAnalyst: "Get me the data on AAPL"
    Note over StockAnalyst: fetch_stock_price() [Yahoo, live]
    Note over StockAnalyst: fetch_stock_fundamentals() [FMP, live/fallback]
    StockAnalyst-->>WealthPilot: price, P/E, EPS, dividend yield, dataSource

    WealthPilot->>NewsSentimentAnalyst: "What's the news sentiment on AAPL?"
    Note over NewsSentimentAnalyst: fetch_stock_news() [Finnhub, live/fallback]
    NewsSentimentAnalyst-->>WealthPilot: sentiment verdict + supporting headlines (or "unavailable")

    WealthPilot->>PortfolioAdvisor: "Build a portfolio with this data"
    Note over PortfolioAdvisor: calculate_allocation()
    Note over PortfolioAdvisor: simulate_portfolio_growth() [2000-path Monte Carlo]
    PortfolioAdvisor-->>WealthPilot: 60% AAPL / 40% Bonds -> $Xk-$Zk range in 5yr (p10/p50/p90)

    WealthPilot->>ReportGenerator: "Create the final report"
    Note over ReportGenerator: save_portfolio_report() incl. Data Sources section
    ReportGenerator-->>User: 📄 PDF Report delivered to local directory
    ReportGenerator-->>WealthPilot: returns filepath & summary

    WealthPilot-->>User: returns final executive summary & PDF location
```

---

## Capabilities

1. **Live stock price & range** - real-time quote pulled from Yahoo Finance's public chart API (no key required).
2. **Real fundamentals** - live P/E ratio, EPS, market cap, and dividend yield from Financial Modeling Prep (requires `FMP_API_KEY`).
3. **News sentiment analysis** - recent headlines from Finnhub, summarized into a Positive/Neutral/Negative verdict with supporting citations (requires `FINNHUB_API_KEY`).
4. **Monte Carlo growth projection** - 2,000 simulated return paths per request produce a probabilistic range (10th/50th/90th percentile) instead of one deterministic number, using a risk-tier volatility assumption.
5. **Multi-ticker comparison** - ask to compare 2-8 tickers side-by-side; results are fetched in parallel and ranked by a P/E-based valuation heuristic.
6. **Data source transparency** - every data point is tagged `live` or `fallback` end-to-end, and the final PDF includes a dedicated Data Sources section whenever fallback data was used, so estimated figures are never presented as real-time.
7. **PDF report generation** - all of the above compiled into a styled PDF via `pdfkit`.

### What's still rule-based (by design, not a live model)
- **Asset allocation percentages** (stocks/bonds/cash split by risk tier) are fixed rules, not portfolio optimization.
- **P/E-based comparison ranking** is a simple heuristic, not investment advice.

### Example Prompts
- `Analyze LMT for $2000` - single-ticker flow (price, fundamentals, sentiment, allocation, Monte Carlo range, PDF).
- `Analyze TSLA for $10000, aggressive risk` - same flow with an explicit risk profile.
- `Compare AAPL vs MSFT vs GOOGL` - multi-ticker comparison flow (ranked table, PDF).

---

## Features (Agents)

1. **`WealthPilot` (Root Coordinator)**
   - Detects single-ticker vs multi-ticker requests and routes to the right sub-agent sequence.
   - Coordinates specialized sub-agents using ReAct tool-calling loops.
   - Carries `dataSource` (live/fallback) flags through the entire pipeline into the final report.
2. **`StockAnalyst` (Sub-agent)**
   - Fetches live price/52-week range (Yahoo Finance) and real fundamentals (Financial Modeling Prep).
3. **`NewsSentimentAnalyst` (Sub-agent)**
   - Fetches recent headlines (Finnhub) and summarizes sentiment with citations; explicitly reports when no live news is available rather than inventing a verdict.
4. **`PortfolioAdvisor` (Sub-agent)**
   - Calculates custom asset allocations (Stocks, Bonds, Cash) tailored to risk profiles (`conservative`, `moderate`, `aggressive`).
   - Runs a Monte Carlo simulation (2,000 paths) for the 5-year growth projection, returning a percentile range instead of a single number.
5. **`ComparisonAnalyst` (Sub-agent)**
   - Fetches price + fundamentals for multiple tickers in parallel and ranks them.
6. **`ReportGenerator` (Sub-agent)**
   - Compiles all upstream findings - including a Data Sources transparency section - into a structured PDF via `pdfkit`.

---

## Directory Structure

```text
├── agent.ts                        # ADK CLI discovery entry point (re-exports rootAgent + sub-agents)
├── src/
│   ├── agents/
│   │   ├── WealthPilot.ts          # Root orchestrator - branches single-ticker vs comparison flow
│   │   ├── StockAnalyst.ts         # Live price + real fundamentals
│   │   ├── NewsSentimentAnalyst.ts # News headline sentiment analysis
│   │   ├── PortfolioAdvisor.ts     # Allocation + Monte Carlo growth simulation
│   │   ├── ComparisonAnalyst.ts    # Multi-ticker side-by-side ranking
│   │   └── ReportGenerator.ts      # Compiles findings into PDF
│   ├── tools/
│   │   ├── marketData.ts           # Shared fetchLivePrice/fetchFundamentals (Yahoo + FMP), used by stockTools & comparisonTools
│   │   ├── stockTools.ts           # fetch_stock_price, fetch_stock_fundamentals
│   │   ├── newsTools.ts            # fetch_stock_news (Finnhub)
│   │   ├── portfolioTools.ts       # calculate_allocation, simulate_portfolio_growth (Monte Carlo)
│   │   ├── comparisonTools.ts      # compare_stocks (multi-ticker)
│   │   └── reportTools.ts          # save_portfolio_report Tool
│   ├── models/
│   │   ├── OllamaLlm.ts            # Custom BaseLlm adapter for Ollama-compatible chat endpoints
│   │   └── register.ts             # Registers OllamaLlm with the ADK LLMRegistry
│   └── index.ts                    # Application entry point
├── fonts/                          # Bundled Arial TTFs (avoids a PDFKit/esbuild __dirname bundling bug - see below)
├── dist/                           # Compiled output
├── reports/                        # Generated PDF reports output folder
├── tsconfig.json                   # TypeScript configuration
├── package.json                    # Project dependencies and npm scripts
└── .env                            # Local environment credentials
```

---

## Setup and Installation

### Prerequisites
- Node.js 18+ or Bun
- A Gemini API key, or an Ollama-compatible endpoint (local or cloud)

### Step 1: Install Dependencies
Clone the repository, navigate to the folder, and run:
```bash
npm install
```

### Step 2: Configure Environment Variables
Create a `.env` file at the root:
```bash
cp .env.example .env
```

Required for the model:
```env
GEMINI_API_KEY=your-actual-api-key-here
# --- OR, to use Ollama Cloud / a local Ollama instead of Gemini ---
# OLLAMA_BASE_URL=https://ollama.com/v1
# OLLAMA_API_KEY=your-ollama-api-key
# OLLAMA_MODEL=deepseek-v4-flash
```

Optional, for real (rather than fallback) fundamentals and news:
```env
# Get a free key at https://site.financialmodelingprep.com/developer/docs
FMP_API_KEY=your-fmp-api-key

# Get a free key at https://finnhub.io/register
FINNHUB_API_KEY=your-finnhub-api-key
```

If `FMP_API_KEY` / `FINNHUB_API_KEY` are left unset, the app still works end-to-end - `StockAnalyst`, `NewsSentimentAnalyst`, and
`ComparisonAnalyst` fall back to static/estimated data (or, for news, an explicit "no live data" note) and the report clearly
labels those figures as `fallback` rather than presenting them as live.

---

## Running the Application

To run the TypeScript simulation directly:
```bash
npm run dev
```

This will trigger `src/index.ts`, executing the Multi-Agent flow. The final response will be printed to your terminal and a PDF file will be created under the `/reports` directory.

### Checking in ADK Developer Web UI
To inspect agent traces, execution graphs, and tool calls using Google's interactive Developer UI:
```bash
npx adk web .
```
This runs the web interface where you can visualize execution steps in real-time.

**Known quirk:** `adk web` bundles the agent code with esbuild into a temp-directory file before running it. PDFKit's default
"Helvetica" standard font is resolved relative to its own `__dirname`, which breaks once bundled into a relocated temp file.
`reportTools.ts` works around this by always passing the bundled `fonts/Arial.ttf` as PDFKit's initial font (see the comment
at the top of `savePortfolioReportTool`), so this only matters if you ever remove the `fonts/` directory.
