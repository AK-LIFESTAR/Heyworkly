import type { MCPServerConfig, MCPServerState, MCPTool, MCPToolCallResult } from './types.js';
import { MCPHttpTransport } from './http-transport.js';

export class MCPClientManager {
  private servers = new Map<string, MCPServerState>();
  private toolRegistry = new Map<string, MCPTool>();
  private transports = new Map<string, MCPHttpTransport>();

  async connect(config: MCPServerConfig): Promise<void> {
    const state: MCPServerState = {
      config,
      status: 'connecting',
      tools: [],
      restartCount: 0,
    };
    this.servers.set(config.id, state);

    try {
      if (config.transport === 'streamable-http' && config.url) {
        const transport = new MCPHttpTransport({
          url: config.url,
          headers: config.env,
          timeout: 30000,
        });
        this.transports.set(config.id, transport);
      }

      const tools = await this.discoverTools(config);
      state.tools = tools;
      state.status = 'connected';
      state.lastConnectedAt = Date.now();

      for (const tool of tools) {
        this.toolRegistry.set(`${config.id}.${tool.name}`, tool);
      }
    } catch (error) {
      state.status = 'error';
      state.error = error instanceof Error ? error.message : String(error);
      throw error;
    }
  }

  async disconnect(serverId: string): Promise<void> {
    const state = this.servers.get(serverId);
    if (!state) return;

    for (const tool of state.tools) {
      this.toolRegistry.delete(`${serverId}.${tool.name}`);
    }
    this.transports.delete(serverId);
    state.status = 'disconnected';
    state.tools = [];
  }

  async reconnect(serverId: string): Promise<void> {
    const state = this.servers.get(serverId);
    if (!state) throw new Error(`Server ${serverId} not found`);

    if (state.restartCount >= state.config.maxRestarts) {
      state.status = 'error';
      state.error = `Max restarts (${state.config.maxRestarts}) exceeded`;
      throw new Error(state.error);
    }

    state.status = 'restarting';
    state.restartCount++;

    await this.disconnect(serverId);
    await this.connect(state.config);
  }

  async callTool(serverId: string, toolName: string, args: Record<string, unknown>): Promise<MCPToolCallResult> {
    const state = this.servers.get(serverId);
    if (!state || state.status !== 'connected') {
      throw new Error(`Server ${serverId} is not connected`);
    }

    const tool = state.tools.find((t) => t.name === toolName);
    if (!tool) {
      throw new Error(`Tool ${toolName} not found on server ${serverId}`);
    }

    const transport = this.transports.get(serverId);
    if (transport) {
      return transport.callTool(toolName, args);
    }

    return {
      content: [{ type: 'text', text: `No transport available for ${serverId}. Configure stdio or HTTP transport.` }],
      isError: true,
    };
  }

  getServerState(serverId: string): MCPServerState | undefined {
    return this.servers.get(serverId);
  }

  getAllServers(): MCPServerState[] {
    return Array.from(this.servers.values());
  }

  getConnectedServers(): MCPServerState[] {
    return this.getAllServers().filter((s) => s.status === 'connected');
  }

  getAllTools(): MCPTool[] {
    return Array.from(this.toolRegistry.values());
  }

  getToolsByServer(serverId: string): MCPTool[] {
    return this.servers.get(serverId)?.tools ?? [];
  }

  findTool(qualifiedName: string): MCPTool | undefined {
    return this.toolRegistry.get(qualifiedName);
  }

  private async discoverTools(config: MCPServerConfig): Promise<MCPTool[]> {
    const transport = this.transports.get(config.id);
    if (transport) {
      return transport.discoverTools(config.id);
    }
    return [];
  }
}
