// Token counts for a single model response.
export type Usage = {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
};

// Why generation stopped. Matches the AI SDK finish reasons.
export type StopReason =
  | 'stop'
  | 'length'
  | 'content-filter'
  | 'tool-calls'
  | 'error'
  | 'interrupted'
  | 'other';

export type UserMessage = {
  role: 'user';
  content: string;
};

export type ToolCall = {
  id: string;
  name: string;
  args: unknown;
};

export type AssistantMessage = {
  role: 'assistant';
  content: string;
  toolCalls?: ToolCall[];
};

export type Message = UserMessage | AssistantMessage;

// Events emitted while a response is being streamed.
export type StreamEvent =
  | { type: 'text-delta'; text: string }
  | { type: 'tool-call'; toolCall: ToolCall }
  | { type: 'tool-result'; toolCallId: string; result: unknown }
  | { type: 'usage'; usage: Usage }
  | { type: 'finish'; stopReason: StopReason }
  | { type: 'error'; error: Error };

// Options accepted by a provider when starting a stream.
export type StreamOptions = {
  model?: string;
  messages: Message[];
  instructions?: string;
  tools?: string[];
  maxSteps?: number;
  signal?: AbortSignal;
};

// A model provider that can stream a response for the given options.
export interface Provider {
  readonly name: string;
  stream(options: StreamOptions): AsyncIterable<StreamEvent>;
}
