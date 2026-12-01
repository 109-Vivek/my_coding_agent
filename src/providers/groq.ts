import { createGroq } from '@ai-sdk/groq';
import { isStepCount, streamText, type AssistantModelMessage, type ModelMessage, type ToolSet } from 'ai';
import { tools as defaultTools } from '../tools/index.ts';
import type { Message, Provider, StreamEvent, StreamOptions } from '../types.ts';

export type GroqProviderConfig = {
  apiKey?: string;
  defaultModel?: string;
  tools?: ToolSet;
};

function toModelMessages(messages: Message[]): ModelMessage[] {
  return messages.map((message) => {
    if (message.role === 'user') {
      return { role: 'user', content: message.content };
    }

    const content: AssistantModelMessage['content'] = [
      { type: 'text', text: message.content },
      ...(message.toolCalls ?? []).map((call) => ({
        type: 'tool-call' as const,
        toolCallId: call.id,
        toolName: call.name,
        input: call.args,
      })),
    ];

    return { role: 'assistant', content };
  });
}

// Creates a provider backed by Groq.
export function createGroqProvider(config: GroqProviderConfig = {}): Provider {
  const client = createGroq(config.apiKey ? { apiKey: config.apiKey } : undefined);
  const availableTools = config.tools ?? defaultTools;

  return {
    name: 'groq',

    async *stream(options: StreamOptions): AsyncIterable<StreamEvent> {
      const tools = Object.fromEntries(
        Object.entries(availableTools).filter(
          ([name]) => !options.tools || options.tools.includes(name),
        ),
      );

      const toolStartedAt = new Map<string, { name: string; at: number }>();

      const logTool = (message: string) => {
        console.error(`[${new Date().toISOString()}] ${message}`);
      };

      const logToolStopped = (toolCallId: string, toolName: string, outcome: string) => {
        const started = toolStartedAt.get(toolCallId);
        const duration = started ? `${Date.now() - started.at}ms` : 'unknown duration';
        logTool(`tool stopped: ${toolName} (${toolCallId}) after ${duration} — ${outcome}`);
        toolStartedAt.delete(toolCallId);
      };

      const result = streamText({
        model: client(options.model ?? config.defaultModel ?? 'openai/gpt-oss-120b'),
        instructions: options.instructions,
        messages: toModelMessages(options.messages),
        tools,
        abortSignal: options.signal,
        stopWhen: isStepCount(options.maxSteps ?? 10),
      });

      for await (const part of result.fullStream) {
        switch (part.type) {
          case 'text-delta':
            yield { type: 'text-delta', text: part.text };
            break;
          case 'tool-call':
            toolStartedAt.set(part.toolCallId, { name: part.toolName, at: Date.now() });
            logTool(`tool started: ${part.toolName} (${part.toolCallId})`);
            yield {
              type: 'tool-call',
              toolCall: {
                id: part.toolCallId,
                name: part.toolName,
                args: part.input ?? {},
              },
            };
            break;
          case 'tool-result':
            logToolStopped(part.toolCallId, part.toolName, 'success');
            yield {
              type: 'tool-result',
              toolCallId: part.toolCallId,
              result: part.output,
            };
            break;
          case 'tool-error':
            logToolStopped(part.toolCallId, part.toolName, 'error');
            yield {
              type: 'error',
              error: part.error instanceof Error ? part.error : new Error(String(part.error)),
            };
            break;
          case 'error':
            yield {
              type: 'error',
              error: part.error instanceof Error ? part.error : new Error(String(part.error)),
            };
            break;
        }
      }

      const usage = await result.usage;
      const inputTokens = usage.inputTokens ?? 0;
      const outputTokens = usage.outputTokens ?? 0;

      yield {
        type: 'usage',
        usage: { inputTokens, outputTokens, totalTokens: inputTokens + outputTokens },
      };
      yield { type: 'finish', stopReason: await result.finishReason };
    },
  };
}

export const groqProvider = createGroqProvider();
