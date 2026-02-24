export interface ModelConfig {
  provider: 'openrouter';
  apiKey: string;
  defaultModel: string;
  taskModelMap: TaskModelMap;
  fallbackChain: string[];
  budgetLimit: BudgetLimit;
}

export interface TaskModelMap {
  planning: string;
  execution: string;
  vision: string;
  coding: string;
  conversation: string;
  research: string;
}

export interface BudgetLimit {
  daily: number;
  perTask: number;
  monthly: number;
}

export interface ModelInfo {
  id: string;
  name: string;
  provider: string;
  contextLength: number;
  pricing: {
    prompt: number;
    completion: number;
  };
  capabilities: ('chat' | 'vision' | 'tools' | 'streaming')[];
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | ContentPart[];
  toolCallId?: string;
  toolCalls?: ToolCall[];
}

export interface ContentPart {
  type: 'text' | 'image_url';
  text?: string;
  image_url?: { url: string };
}

export interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export interface CompletionResponse {
  id: string;
  model: string;
  choices: {
    message: ChatMessage;
    finishReason: string;
  }[];
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    costUsd: number;
  };
}
