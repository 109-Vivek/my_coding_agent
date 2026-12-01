import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { groqProvider } from './providers/groq.ts';
import type { Message, StopReason, Usage } from './types.ts';

// load the .env next to the code, so mypi works from any folder
config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });

const userPrompt = process.argv.slice(2).join(' ').trim();

if (!userPrompt) {
  console.error('Usage: node bin/mypi.js "<your prompt>"');
  process.exit(1);
}

const messages: Message[] = [{ role: 'user', content: userPrompt }];

let usage: Usage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };
let stopReason: StopReason = 'other';

for await (const event of groqProvider.stream({
  messages,
  instructions: 'You are a helpful coding agent. Use readFile to inspect files and runBash to run commands when needed.',
  tools: ['runBash', 'readFile'],
})) {
  switch (event.type) {
    case 'text-delta':
      process.stdout.write(event.text);
      break;
    case 'tool-call':
    case 'tool-result':
      // Tool execution is handled by the provider; results are fed back to the model.
      break;
    case 'error':
      console.error(`\nError: ${event.error.message}`);
      stopReason = 'error';
      break;
    case 'usage':
      usage = event.usage;
      break;
    case 'finish':
      stopReason = event.stopReason;
      break;
  }
}

console.log(`\n\nInput tokens: ${usage.inputTokens}`);
console.log(`Output tokens: ${usage.outputTokens}`);
console.log(`Stop reason: ${stopReason}`);
