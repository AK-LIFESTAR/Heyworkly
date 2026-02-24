import { describe, it, expect, beforeEach } from 'vitest';
import { MCPClientManager } from '../mcp-client-manager.js';
import type { MCPServerConfig } from '../types.js';

const testConfig: MCPServerConfig = {
  id: 'test-server',
  name: 'Test Server',
  transport: 'stdio',
  command: 'node',
  args: ['server.js'],
  autoStart: true,
  restartOnCrash: true,
  maxRestarts: 3,
};

describe('MCPClientManager', () => {
  let manager: MCPClientManager;

  beforeEach(() => {
    manager = new MCPClientManager();
  });

  it('should connect to a server', async () => {
    await manager.connect(testConfig);
    const state = manager.getServerState('test-server');
    expect(state).toBeDefined();
    expect(state!.status).toBe('connected');
  });

  it('should disconnect from a server', async () => {
    await manager.connect(testConfig);
    await manager.disconnect('test-server');
    const state = manager.getServerState('test-server');
    expect(state!.status).toBe('disconnected');
  });

  it('should track all connected servers', async () => {
    await manager.connect(testConfig);
    await manager.connect({ ...testConfig, id: 'server-2', name: 'Server 2' });
    expect(manager.getConnectedServers()).toHaveLength(2);
  });

  it('should fail reconnect after max restarts', async () => {
    await manager.connect(testConfig);
    const state = manager.getServerState('test-server')!;
    state.restartCount = 3;
    await expect(manager.reconnect('test-server')).rejects.toThrow('Max restarts');
  });

  it('should throw when calling tool on disconnected server', async () => {
    await expect(
      manager.callTool('nonexistent', 'some-tool', {}),
    ).rejects.toThrow('not connected');
  });
});
