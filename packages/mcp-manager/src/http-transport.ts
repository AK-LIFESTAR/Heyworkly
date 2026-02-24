import type { MCPTool, MCPToolCallResult } from './types.js';

export interface MCPHttpTransportConfig {
  url: string;
  headers?: Record<string, string>;
  timeout?: number;
}

export class MCPHttpTransport {
  private url: string;
  private headers: Record<string, string>;
  private timeout: number;

  constructor(config: MCPHttpTransportConfig) {
    this.url = config.url;
    this.headers = {
      'Content-Type': 'application/json',
      ...config.headers,
    };
    this.timeout = config.timeout ?? 30000;
  }

  async discoverTools(serverId: string): Promise<MCPTool[]> {
    try {
      const response = await fetch(this.url, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/list',
          params: {},
        }),
        signal: AbortSignal.timeout(this.timeout),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = (await response.json()) as {
        result?: {
          tools?: Array<{
            name: string;
            description?: string;
            inputSchema?: Record<string, unknown>;
          }>;
        };
      };
      const tools = data.result?.tools ?? [];

      return tools.map((t) => ({
        serverId,
        name: t.name,
        description: t.description ?? '',
        inputSchema: t.inputSchema ?? {},
      }));
    } catch (error) {
      if ((error as Error).name === 'TimeoutError') {
        throw new Error(`Connection to ${this.url} timed out after ${this.timeout}ms`);
      }
      throw error;
    }
  }

  async callTool(toolName: string, args: Record<string, unknown>): Promise<MCPToolCallResult> {
    try {
      const response = await fetch(this.url, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/call',
          params: { name: toolName, arguments: args },
        }),
        signal: AbortSignal.timeout(this.timeout),
      });

      if (!response.ok) {
        return {
          content: [{ type: 'text', text: `HTTP Error ${response.status}: ${response.statusText}` }],
          isError: true,
        };
      }

      const data = (await response.json()) as {
        result?: { content?: Array<{ type: string; text?: string }>; isError?: boolean };
        error?: { message?: string };
      };

      if (data.error) {
        return {
          content: [{ type: 'text', text: data.error.message ?? 'Unknown MCP error' }],
          isError: true,
        };
      }

      return {
        content: data.result?.content ?? [{ type: 'text', text: 'No content returned' }],
        isError: data.result?.isError ?? false,
      };
    } catch (error) {
      return {
        content: [{ type: 'text', text: `Transport error: ${(error as Error).message}` }],
        isError: true,
      };
    }
  }
}
