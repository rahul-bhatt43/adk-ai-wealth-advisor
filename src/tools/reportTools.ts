import { FunctionTool } from '@google/adk';
import { z } from 'zod';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

export const savePortfolioReportTool = new FunctionTool({
  name: 'save_portfolio_report',
  description: 'Generates and saves a PDF portfolio report on disk. Returns the file path and metadata.',
  parameters: z.object({
    ticker: z.string().describe('The stock symbol analyzed'),
    amount: z.number().describe('Investment amount in USD'),
    riskTolerance: z.string().describe('Risk profile used'),
    allocation: z.any().describe('The asset allocation details object'),
    growthProjections: z.any().describe('The compound growth projection details object'),
    stockData: z.any().describe('The stock analyst findings object')
  }),
  execute: async ({ ticker, amount, riskTolerance, allocation, growthProjections, stockData }) => {
    const symbol = ticker.toUpperCase();
    const reportsDir = path.resolve(process.cwd(), 'reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    const filename = `wealth_advisor_report_${symbol}_${Date.now()}.pdf`;
    const filePath = path.join(reportsDir, filename);

    // Create a new PDF document using PDFKit
    const doc = new PDFDocument({ margin: 50 });
    const writeStream = fs.createWriteStream(filePath);
    doc.pipe(writeStream);

    // --- PDF STYLING AND CONTENT ---
    
    // Header Banner
    doc.rect(0, 0, doc.page.width, 120).fill('#0B192C');
    
    doc.fillColor('#FFFFFF')
       .fontSize(24)
       .text('AI WEALTH ADVISOR', 50, 35, { characterSpacing: 2 });
       
    doc.fontSize(10)
       .fillColor('#A3B7D0')
       .text('INTELLIGENT MULTI-AGENT INVESTMENT ANALYSIS', 50, 68);

    doc.fontSize(8)
       .fillColor('#A3B7D0')
       .text(`Generated: ${new Date().toLocaleDateString()} | Orchestrator: WealthPilot`, 50, 90);

    // Document Title
    doc.fillColor('#0F172A')
       .fontSize(18)
       .text(`Investment Analysis Report: ${symbol}`, 50, 150, { underline: true });

    // Section 1: Executive Summary
    doc.fontSize(12)
       .fillColor('#1E293B')
       .text(`This report provides a tailored investment strategy for a principal of $${amount.toLocaleString()} with a ${riskTolerance} risk profile, incorporating analysis of ${stockData.companyName || symbol}.`, 50, 185, { lineGap: 4 });

    // Section 2: Stock Analysis Findings
    doc.rect(50, 240, doc.page.width - 100, 110).fill('#F8FAFC');
    doc.fillColor('#0F172A').fontSize(11).text('1. STOCK ANALYST FINDINGS', 60, 250);
    
    doc.fontSize(9).fillColor('#334155');
    doc.text(`Company Name: ${stockData.companyName || symbol}`, 60, 270);
    doc.text(`Ticker Symbol: ${symbol}`, 60, 285);
    doc.text(`Current Stock Price: $${stockData.currentPrice}`, 60, 300);
    doc.text(`Price-to-Earnings (P/E) Ratio: ${stockData.peRatio}`, 60, 315);
    doc.text(`52-Week Range: $${stockData.range52Week.low} - $${stockData.range52Week.high}`, 60, 330);

    // Section 3: Recommended Asset Allocation
    doc.fillColor('#0F172A').fontSize(11).text('2. TAILORED ASSET ALLOCATION', 50, 370);
    
    let yPos = 395;
    const alloc = allocation.allocation || allocation;
    
    for (const [key, details] of Object.entries(alloc)) {
      const detailObj = details as any;
      doc.rect(50, yPos, doc.page.width - 100, 25).fill('#F1F5F9');
      doc.fillColor('#1E293B').fontSize(9).text(`${key.toUpperCase()}: ${detailObj.asset}`, 60, yPos + 8);
      doc.fillColor('#0F172A').fontSize(9).text(`${detailObj.percentage}%`, 400, yPos + 8);
      doc.text(`$${detailObj.value.toLocaleString()}`, 480, yPos + 8);
      yPos += 30;
    }

    // Section 4: 5-Year Compound Growth Forecast
    doc.fillColor('#0F172A').fontSize(11).text('3. INVESTMENT GROWTH FORECAST (5 YEARS)', 50, 510);
    
    doc.fontSize(9).fillColor('#334155')
       .text(`Initial Investment: $${growthProjections.initialPrincipal.toLocaleString()}`, 50, 530)
       .text(`Assumed Annual Return Rate: ${(growthProjections.growthRate * 100).toFixed(1)}%`, 50, 545)
       .text(`Projected Value (5 Yrs): $${growthProjections.finalValue.toLocaleString()}`, 50, 560)
       .text(`Total Projected Gain: $${growthProjections.totalGain.toLocaleString()}`, 50, 575);

    // Growth Table
    let tableY = 600;
    doc.rect(50, tableY, doc.page.width - 100, 20).fill('#0B192C');
    doc.fillColor('#FFFFFF').fontSize(8)
       .text('Year', 60, tableY + 6)
       .text('Starting Balance', 150, tableY + 6)
       .text('Annual Earnings', 300, tableY + 6)
       .text('Ending Balance', 450, tableY + 6);
    
    tableY += 20;
    const breakdown = growthProjections.yearlyBreakdown || [];
    breakdown.forEach((row: any) => {
      doc.rect(50, tableY, doc.page.width - 100, 18).fill(row.year % 2 === 0 ? '#F8FAFC' : '#FFFFFF');
      doc.fillColor('#1E293B').fontSize(8)
         .text(`Year ${row.year}`, 60, tableY + 5)
         .text(`$${row.startingBalance.toLocaleString()}`, 150, tableY + 5)
         .text(`$${row.earnings.toLocaleString()}`, 300, tableY + 5)
         .text(`$${row.endingBalance.toLocaleString()}`, 450, tableY + 5);
      tableY += 18;
    });

    // Footer
    doc.fontSize(8).fillColor('#94A3B8')
       .text('Disclaimer: This is an AI-generated analysis for educational purposes. Consult a certified advisor before making investment decisions.', 50, doc.page.height - 50, { align: 'center', width: doc.page.width - 100 });

    doc.end();

    // Wait for the stream to write completely
    await new Promise((resolve, reject) => {
      writeStream.on('finish', resolve);
      writeStream.on('error', reject);
    });

    console.log(`[Tool save_portfolio_report] Generated PDF at ${filePath}`);

    return {
      success: true,
      reportPath: filePath,
      reportFilename: filename,
      summary: `Tailored portfolio report for ${symbol} ($${amount} USD, ${riskTolerance} profile) saved successfully.`
    };
  }
});
