import { InMemoryRunner, stringifyContent, getFunctionCalls, getFunctionResponses } from '@google/adk';
import { wealthPilot } from './agents/WealthPilot.js';
import dotenv from 'dotenv';
dotenv.config();

// Check for API Key
if (!process.env.GEMINI_API_KEY) {
  console.warn('WARNING: GEMINI_API_KEY environment variable is not set.');
  console.warn('Please create a .env file containing: GEMINI_API_KEY=your_key\n');
}

console.log('===========================================================');
console.log('Initializing AI Wealth Advisor Multi-Agent System (Google ADK)');
console.log('===========================================================');

async function main() {
  const runner = new InMemoryRunner({
    agent: wealthPilot,
    appName: 'ai-wealth-advisor',
  });

  const session = await runner.sessionService.createSession({
    appName: 'ai-wealth-advisor',
    userId: 'client-1',
  });

  const prompt = 'Analyze AAPL for $50K, moderate risk';
  console.log(`\n[Client Request]: "${prompt}"`);
  console.log('Orchestrating agent collaboration and tools (streaming steps):\n');

  try {
    const eventStream = runner.runAsync({
      userId: 'client-1',
      sessionId: session.id,
      newMessage: {
        role: 'user',
        parts: [{ text: prompt }],
      },
    });

    let eventCount = 0;
    for await (const event of eventStream) {
      eventCount++;
      console.log(`\n[DEBUG EVENT #${eventCount}] Author: "${event.author}"`);
      console.log(JSON.stringify(event, null, 2));
    }

    console.log(`\nTotal events processed: ${eventCount}`);
    console.log('===========================================================');
    console.log('                    EXECUTION COMPLETED                    ');
    console.log('===========================================================');
  } catch (error) {
    console.error('\nExecution error encountered:', error);
  }
}

main().catch(err => {
  console.error('Fatal initialization error:', err);
});
