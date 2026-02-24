import type { MCPServerConfig } from './types.js';

const BUILTIN_CONFIGS: MCPServerConfig[] = [
  {
    id: 'composio-rube',
    name: 'Composio (78+ Apps)',
    transport: 'streamable-http',
    url: 'https://rube.app/mcp',
    autoStart: false,
    restartOnCrash: true,
    maxRestarts: 3,
  },
];

export class MCPServerConfigStore {
  private configs: MCPServerConfig[] = [...BUILTIN_CONFIGS];

  addConfig(config: MCPServerConfig): void {
    const existing = this.configs.findIndex((c) => c.id === config.id);
    if (existing >= 0) {
      this.configs[existing] = config;
    } else {
      this.configs.push(config);
    }
  }

  removeConfig(serverId: string): void {
    this.configs = this.configs.filter((c) => c.id !== serverId);
  }

  getConfig(serverId: string): MCPServerConfig | undefined {
    return this.configs.find((c) => c.id === serverId);
  }

  getAllConfigs(): MCPServerConfig[] {
    return [...this.configs];
  }

  getAutoStartConfigs(): MCPServerConfig[] {
    return this.configs.filter((c) => c.autoStart);
  }

  toJSON(): string {
    return JSON.stringify(this.configs, null, 2);
  }

  static fromJSON(json: string): MCPServerConfigStore {
    const store = new MCPServerConfigStore();
    const configs = JSON.parse(json) as MCPServerConfig[];
    for (const config of configs) {
      store.addConfig(config);
    }
    return store;
  }
}
