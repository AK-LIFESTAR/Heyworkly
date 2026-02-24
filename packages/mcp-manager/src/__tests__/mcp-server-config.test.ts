import { describe, it, expect } from 'vitest';
import { MCPServerConfigStore } from '../mcp-server-config.js';
import type { MCPServerConfig } from '../types.js';

describe('MCPServerConfigStore', () => {
  it('should add and retrieve configs', () => {
    const store = new MCPServerConfigStore();
    store.addConfig({
      id: 'gmail', name: 'Gmail', transport: 'stdio',
      command: 'gmail-mcp', autoStart: true, restartOnCrash: true, maxRestarts: 3,
    });
    expect(store.getConfig('gmail')).toBeDefined();
    expect(store.getConfig('gmail')!.name).toBe('Gmail');
  });

  it('should update existing config', () => {
    const store = new MCPServerConfigStore();
    const baseCount = store.getAllConfigs().length;
    store.addConfig({ id: 'x', name: 'V1', transport: 'stdio', autoStart: false, restartOnCrash: false, maxRestarts: 0 });
    store.addConfig({ id: 'x', name: 'V2', transport: 'stdio', autoStart: true, restartOnCrash: false, maxRestarts: 0 });
    expect(store.getConfig('x')!.name).toBe('V2');
    expect(store.getAllConfigs()).toHaveLength(baseCount + 1);
  });

  it('should filter auto-start configs', () => {
    const store = new MCPServerConfigStore();
    store.addConfig({ id: 'a', name: 'A', transport: 'stdio', autoStart: true, restartOnCrash: false, maxRestarts: 0 });
    store.addConfig({ id: 'b', name: 'B', transport: 'stdio', autoStart: false, restartOnCrash: false, maxRestarts: 0 });
    expect(store.getAutoStartConfigs()).toHaveLength(1);
  });

  it('should serialize and deserialize', () => {
    const store = new MCPServerConfigStore();
    store.addConfig({ id: 'test', name: 'Test', transport: 'streamable-http', url: 'http://localhost:3000', autoStart: true, restartOnCrash: true, maxRestarts: 5 });
    const json = store.toJSON();
    const restored = MCPServerConfigStore.fromJSON(json);
    expect(restored.getConfig('test')!.url).toBe('http://localhost:3000');
  });
});
