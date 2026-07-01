import { FunctionTool } from '@google/adk';
import { z } from 'zod';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

export const savePortfolioReportTool = new FunctionTool({
  name: 'save_portfolio_report',
  description: 'Generates and saves a PDF portfolio report on disk using the provided report text. Returns the file path and metadata.',
  parameters: z.object({
    ticker: z.string().describe('The stock symbol analyzed'),
    amount: z.number().describe('Investment amount in USD'),
    riskTolerance: z.string().describe('Risk profile used'),
    reportText: z.string().describe('The complete text content of the report to write to the PDF (supports headers, lists, and markdown tables)')
  }),
  execute: async ({ ticker, amount, riskTolerance, reportText }) => {
    const symbol = ticker.toUpperCase();
    const reportsDir = path.resolve(process.cwd(), 'reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    // Multi-ticker comparison requests pass a combined string (e.g. "AAPL, MSFT, GOOGL")
    // as the ticker; sanitize it into a clean filename segment either way.
    const filenameSafeSymbol = symbol.replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'REPORT';
    const filename = `wealth_advisor_report_${filenameSafeSymbol}_${Date.now()}.pdf`;
    const filePath = path.join(reportsDir, filename);

    // Resolve local Arial fonts up front. PDFKit's constructor loads its default
    // "Helvetica" standard font (an AFM file resolved relative to PDFKit's own
    // __dirname) before any application code runs. Dev servers that bundle the
    // agent with esbuild (e.g. `adk web`) inline PDFKit into a single file in a
    // temp directory, which breaks that __dirname-relative lookup. Passing our
    // own TTF path as the initial font avoids PDFKit ever touching that code path.
    const fontsDir = path.resolve(process.cwd(), 'fonts');
    const regularFontPath = path.join(fontsDir, 'Arial.ttf');
    const boldFontPath = path.join(fontsDir, 'Arial-Bold.ttf');
    const useArial = fs.existsSync(regularFontPath) && fs.existsSync(boldFontPath);

    // Create a new PDF document using PDFKit
    const doc = new PDFDocument({ margin: 50, font: useArial ? regularFontPath : undefined });
    const writeStream = fs.createWriteStream(filePath);
    doc.pipe(writeStream);

    if (useArial) {
      doc.registerFont('Arial', regularFontPath);
      doc.registerFont('Arial-Bold', boldFontPath);
      doc.font('Arial'); // Set default font
    }

    const regularFont = useArial ? 'Arial' : 'Helvetica';
    const boldFont = useArial ? 'Arial-Bold' : 'Helvetica-Bold';

    // --- PDF STYLING AND HEADER ---
    
    // Header Banner
    doc.rect(0, 0, doc.page.width, 110).fill('#0B192C');
    
    doc.fillColor('#FFFFFF')
       .fontSize(22)
       .font(boldFont)
       .text('AI WEALTH ADVISOR', 50, 25, { characterSpacing: 2 });
       
    doc.fontSize(8)
       .fillColor('#A3B7D0')
       .font(regularFont)
       .text('INTELLIGENT MULTI-AGENT INVESTMENT ANALYSIS', 50, 55);

    doc.fontSize(8)
       .fillColor('#A3B7D0')
       .text(`Generated: ${new Date().toLocaleDateString()} | Orchestrator: WealthPilot (Ollama Cloud)`, 50, 75);

    let yPos = 130;
    const lines = reportText.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) {
        yPos += 8;
        continue;
      }

      // Check page overflow
      if (yPos > doc.page.height - 80) {
        doc.addPage();
        yPos = 50;
      }

      // Header 1: # Title
      if (line.startsWith('# ')) {
        const text = line.substring(2).replace(/\*\*/g, '');
        yPos += 10;
        doc.fillColor('#0B192C').fontSize(15).font(boldFont).text(text, 50, yPos);
        yPos += 20;
        continue;
      }

      // Header 2: ## Section
      if (line.startsWith('## ')) {
        const text = line.substring(3).replace(/\*\*/g, '');
        yPos += 8;
        doc.fillColor('#1E3A8A').fontSize(11).font(boldFont).text(text, 50, yPos);
        yPos += 16;
        continue;
      }

      // Header 3: ### Subsection
      if (line.startsWith('### ')) {
        const text = line.substring(4).replace(/\*\*/g, '');
        yPos += 6;
        doc.fillColor('#1F2937').fontSize(9).font(boldFont).text(text, 50, yPos);
        yPos += 14;
        continue;
      }

      // Table Row: | Col 1 | Col 2 |
      if (line.startsWith('|') && line.endsWith('|')) {
        const cells = line.split('|').map(c => c.trim()).filter(c => c !== '');
        
        // Skip separator rows (e.g. |:---:|:---:|)
        if (cells.every(c => c.match(/^:?-+:?$/))) {
          continue;
        }

        const isHeader = i > 0 && lines[i - 1].trim().startsWith('|') && lines[i - 1].trim().includes('---') === false && (lines[i+1]?.trim()?.includes('---') || i === 0 || lines[i - 1].trim() === '');
        const colWidth = (doc.page.width - 100) / cells.length;
        
        if (isHeader) {
          doc.rect(50, yPos - 2, doc.page.width - 100, 18).fill('#0B192C');
          doc.fillColor('#FFFFFF').fontSize(8).font(boldFont);
        } else {
          doc.rect(50, yPos - 2, doc.page.width - 100, 18).fill(yPos % 2 === 0 ? '#F8FAFC' : '#FFFFFF');
          doc.fillColor('#374151').fontSize(8).font(regularFont);
        }

        for (let c = 0; c < cells.length; c++) {
          const cellText = cells[c].replace(/\*\*/g, '');
          doc.text(cellText, 60 + c * colWidth, yPos + 2, { width: colWidth - 20, ellipsis: true });
        }

        yPos += 18;
        continue;
      }

      // Bullet Point: - item or * item
      if (line.startsWith('- ') || line.startsWith('* ')) {
        const text = line.substring(2).replace(/\*\*/g, '');
        doc.fillColor('#374151').fontSize(8).font(regularFont);
        doc.text('•', 50, yPos);
        doc.text(text, 62, yPos, { width: doc.page.width - 112 });
        yPos += doc.heightOfString(text, { width: doc.page.width - 112 }) + 4;
        continue;
      }

      // Regular Paragraph
      const cleanLine = line.replace(/\*\*/g, '');
      doc.fillColor('#374151').fontSize(8).font(regularFont);
      doc.text(cleanLine, 50, yPos, { width: doc.page.width - 100 });
      yPos += doc.heightOfString(cleanLine, { width: doc.page.width - 100 }) + 4;
    }

    // Footer
    doc.fontSize(7).fillColor('#94A3B8')
       .text('Disclaimer: This is an AI-generated analysis for educational purposes. Consult a certified advisor before making investment decisions.', 50, doc.page.height - 40, { align: 'center', width: doc.page.width - 100 });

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
