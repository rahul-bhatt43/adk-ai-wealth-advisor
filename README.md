# AI Wealth Advisor Multi-Agent System (Google ADK)

A code-first multi-agent system built using the **Google Agent Development Kit (ADK)** in TypeScript. The system orchestrates a team of specialized financial sub-agents to analyze stock tickers, calculate asset allocations based on risk profiles, and compile the final recommendations into a beautifully formatted PDF report.

---

## Architecture Diagram

The system employs a hierarchical coordinator-subagent architecture. The root agent, `WealthPilot`, is equipped with three sub-agents wrapped as tools using `AgentTool`:

```mermaid
graph TD
    User([User]) -->|1. Analyze AAPL, $50K, moderate risk| WP[WealthPilot - Root Agent]
    
    subgraph Multi-Agent Team
        WP -->|Delegates Stock Analysis| SA[StockAnalyst]
        WP -->|Delegates Allocation & Math| PA[PortfolioAdvisor]
        WP -->|Delegates Report Compilation| RG[ReportGenerator]
    end

    subgraph Tools & Services
        SA -->|Calls| FSP[fetch_stock_price]
        PA -->|Calls| CA[calculate_allocation]
        PA -->|Calls| CCG[calculate_compound_growth]
        RG -->|Calls| SPR[save_portfolio_report]
    end

    SPR -->|Outputs| PDF[PDF Portfolio Report]
    PDF -->|2. Delivered Artifact| User

    style WP fill:#1E293B,stroke:#0EA5E9,stroke-width:2px,color:#FFF
    style SA fill:#0F172A,stroke:#3B82F6,stroke-width:1px,color:#FFF
    style PA fill:#0F172A,stroke:#EC4899,stroke-width:1px,color:#FFF
    style RG fill:#0F172A,stroke:#F59E0B,stroke-width:1px,color:#FFF
    style PDF fill:#047857,stroke:#10B981,stroke-width:2px,color:#FFF
```

---

## Request Flow Sequence

This sequence diagram depicts how a user query flows through the multi-agent system, matching the exact reasoning loop shown in your sequence diagram:

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant WealthPilot as WealthPilot (Root Agent)
    participant StockAnalyst as StockAnalyst
    participant PortfolioAdvisor as PortfolioAdvisor
    participant ReportGenerator as ReportGenerator

    User->>WealthPilot: "Analyze AAPL, $50K, moderate risk"
    Note over WealthPilot: Plans steps using ReAct reasoning
    
    WealthPilot->>StockAnalyst: "Get me the data on AAPL"
    Note over StockAnalyst: calls fetch_stock_price()
    StockAnalyst-->>WealthPilot: returns price, P/E, 52-week range & analysis
    
    WealthPilot->>PortfolioAdvisor: "Build a portfolio with this data"
    Note over PortfolioAdvisor: calls calculate_allocation()
    Note over PortfolioAdvisor: calls calculate_compound_growth()
    PortfolioAdvisor-->>WealthPilot: returns 60% AAPL / 40% Bonds -> $67K in 5yr
    
    WealthPilot->>ReportGenerator: "Create the final report"
    Note over ReportGenerator: calls save_portfolio_report()
    ReportGenerator-->>User: 📄 PDF Report delivered to local directory
    ReportGenerator-->>WealthPilot: returns filepath & summary
    
    WealthPilot-->>User: returns final executive summary & PDF location
```

---

## Features

1. **`WealthPilot` (Root Coordinator)**
   - Powered by Gemini (`gemini-2.5-pro` by default).
   - Coordinates specialized sub-agents using ReAct tool-calling loops.
2. **`StockAnalyst` (Sub-agent)**
   - Fetches live/simulated market data (Price, P/E ratio, 52-week highs/lows).
   - Analyzes fundamentals and ticker health.
3. **`PortfolioAdvisor` (Sub-agent)**
   - Calculates custom asset allocations (Stocks, Bonds, Cash) tailored to Risk Profiles (`conservative`, `moderate`, `aggressive`).
   - Forecasts 5-year compounding growth based on profile return rates.
4. **`ReportGenerator` (Sub-agent)**
   - Compiles text and numeric outputs into a structured PDF document.
   - Generates the PDF dynamically using `pdfkit` (including styled tables, headers, and metadata).

---

## Directory Structure

```text
├── src/
│   ├── agents/
│   │   ├── WealthPilot.ts      # Root orchestrator using AgentTool
│   │   ├── StockAnalyst.ts     # Fetches & analyzes stock metrics
│   │   ├── PortfolioAdvisor.ts # Calculates allocations & projected growth
│   │   └── ReportGenerator.ts  # Compiles findings into PDF
│   ├── tools/
│   │   ├── stockTools.ts       # fetch_stock_price Tool
│   │   ├── portfolioTools.ts   # calculate_allocation & calculate_compound_growth Tools
│   │   └── reportTools.ts      # save_portfolio_report Tool
│   └── index.ts                # Application entry point
├── dist/                       # Compiled output
├── reports/                    # Generated PDF reports output folder
├── tsconfig.json               # TypeScript configuration
├── package.json                # Project dependencies and npm scripts
└── .env                        # Local environment credentials
```

---

## Setup and Installation

### Prerequisites
- Node.js 18+ or Bun
- Gemini API Key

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
Fill in your credentials:
```env
GEMINI_API_KEY=your-actual-api-key-here
# Optional: Change the default model
# GEMINI_MODEL=gemini-2.5-flash
```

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
npx adk web
```
This runs the web interface where you can visualize execution steps in real-time.
