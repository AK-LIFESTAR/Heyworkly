import type { ChatMessage, ToolCall, ToolDefinition, CompletionResponse } from '@heyworkly/core';

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  tools?: ToolDefinition[];
  stream?: boolean;
  temperature?: number;
  maxTokens?: number;
}

export interface ToolCallRecord {
  toolCallId: string;
  name: string;
  arguments: Record<string, unknown>;
  result: string;
  durationMs: number;
  success: boolean;
}

export interface ChatWithToolsRequest {
  model: string;
  messages: ChatMessage[];
  tools: ToolDefinition[];
  toolExecutor: (
    name: string,
    args: Record<string, unknown>,
  ) => Promise<{ result: string; success: boolean }>;
  maxIterations?: number;
  temperature?: number;
  onToolCall?: (record: ToolCallRecord) => void;
}

export interface ChatWithToolsResponse {
  reply: string;
  model: string;
  toolCalls: ToolCallRecord[];
  usage: { promptTokens: number; completionTokens: number; totalTokens: number; costUsd: number };
  iterations: number;
}

export class OpenRouterClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(apiKey: string, baseUrl: string = OPENROUTER_BASE_URL) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
  }

  async chat(request: ChatRequest): Promise<CompletionResponse> {
    const body: Record<string, unknown> = {
      model: request.model,
      messages: request.messages,
      stream: request.stream ?? false,
    };

    if (request.tools?.length) {
      body.tools = request.tools;
    }
    if (request.temperature !== undefined) {
      body.temperature = request.temperature;
    }
    if (request.maxTokens !== undefined) {
      body.max_tokens = request.maxTokens;
    }

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://heyworkly.com',
        'X-Title': 'HeyWorkly',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message ?? `OpenRouter API error: ${response.status}`);
    }

    const data = await response.json();

    return {
      id: data.id,
      model: data.model,
      choices: data.choices.map((c: Record<string, unknown>) => {
        const msg = c.message as Record<string, unknown>;
        return {
          message: {
            role: msg.role as string,
            content: (msg.content ?? '') as string,
            toolCalls: (msg.tool_calls as ToolCall[] | undefined)?.map((tc: ToolCall) => ({
              id: tc.id,
              type: 'function' as const,
              function: { name: tc.function.name, arguments: tc.function.arguments },
            })),
          } as ChatMessage,
          finishReason: c.finish_reason as string,
        };
      }),
      usage: {
        promptTokens: data.usage?.prompt_tokens ?? 0,
        completionTokens: data.usage?.completion_tokens ?? 0,
        totalTokens: data.usage?.total_tokens ?? 0,
        costUsd: data.usage?.cost ?? 0,
      },
    };
  }

  async chatWithTools(request: ChatWithToolsRequest): Promise<ChatWithToolsResponse> {
    const maxIter = request.maxIterations ?? 15;
    const allToolCalls: ToolCallRecord[] = [];
    const messages: ChatMessage[] = [...request.messages];
    const totalUsage = { promptTokens: 0, completionTokens: 0, totalTokens: 0, costUsd: 0 };

    for (let i = 0; i < maxIter; i++) {
      const response = await this.chat({
        model: request.model,
        messages,
        tools: request.tools,
        temperature: request.temperature,
      });

      totalUsage.promptTokens += response.usage.promptTokens;
      totalUsage.completionTokens += response.usage.completionTokens;
      totalUsage.totalTokens += response.usage.totalTokens;
      totalUsage.costUsd += response.usage.costUsd;

      const assistantMsg = response.choices[0].message;
      messages.push(assistantMsg);

      if (!assistantMsg.toolCalls || assistantMsg.toolCalls.length === 0) {
        const reply = typeof assistantMsg.content === 'string' ? assistantMsg.content : '';
        return {
          reply,
          model: response.model,
          toolCalls: allToolCalls,
          usage: totalUsage,
          iterations: i + 1,
        };
      }

      for (const tc of assistantMsg.toolCalls) {
        const startTime = Date.now();
        let parsedArgs: Record<string, unknown> = {};
        try {
          parsedArgs = JSON.parse(tc.function.arguments);
        } catch {
          parsedArgs = { raw: tc.function.arguments };
        }

        let result: { result: string; success: boolean };
        try {
          result = await request.toolExecutor(tc.function.name, parsedArgs);
        } catch (error) {
          result = { result: `Error: ${(error as Error).message}`, success: false };
        }

        const record: ToolCallRecord = {
          toolCallId: tc.id,
          name: tc.function.name,
          arguments: parsedArgs,
          result: result.result,
          durationMs: Date.now() - startTime,
          success: result.success,
        };
        allToolCalls.push(record);
        request.onToolCall?.(record);

        messages.push({
          role: 'tool',
          content: result.result,
          toolCallId: tc.id,
        });
      }
    }

    return {
      reply: 'Max tool calling iterations reached.',
      model: request.model,
      toolCalls: allToolCalls,
      usage: totalUsage,
      iterations: maxIter,
    };
  }

  async *chatStream(request: ChatRequest): AsyncGenerator<string, void, unknown> {
    const body: Record<string, unknown> = {
      model: request.model,
      messages: request.messages,
      stream: true,
    };

    if (request.tools?.length) body.tools = request.tools;
    if (request.temperature !== undefined) body.temperature = request.temperature;
    if (request.maxTokens !== undefined) body.max_tokens = request.maxTokens;

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://heyworkly.com',
        'X-Title': 'HeyWorkly',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message ?? `OpenRouter API error: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response body');

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        const data = trimmed.slice(6);
        if (data === '[DONE]') return;

        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) yield content;
        } catch {
          // skip malformed chunks
        }
      }
    }
  }

  async listModels(): Promise<Array<{ id: string; name: string; pricing: Record<string, string> }>> {
    const response = await fetch(`${this.baseUrl}/models`, {
      headers: { Authorization: `Bearer ${this.apiKey}` },
    });

    if (!response.ok) {
      throw new Error(`Failed to list models: ${response.status}`);
    }

    const data = await response.json();
    return data.data;
  }

  setApiKey(apiKey: string): void {
    this.apiKey = apiKey;
  }
}
