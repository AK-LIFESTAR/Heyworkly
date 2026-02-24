export type MCPTransport = 'stdio' | 'streamable-http';

export interface MCPServerConfig {
  id: string;
  name: string;
  transport: MCPTransport;
  command?: string;
  args?: string[];
  url?: string;
  env?: Record<string, string>;
  autoStart: boolean;
  restartOnCrash: boolean;
  maxRestarts: number;
}

export interface MCPTool {
  serverId: string;
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface MCPToolCallResult {
  content: Array<{ type: string; text?: string }>;
  isError: boolean;
}

export type MCPServerStatus = 'disconnected' | 'connecting' | 'connected' | 'error' | 'restarting';

export interface MCPServerState {
  config: MCPServerConfig;
  status: MCPServerStatus;
  tools: MCPTool[];
  error?: string;
  restartCount: number;
  lastConnectedAt?: number;
}
