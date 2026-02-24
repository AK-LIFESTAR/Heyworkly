import { describe, it, expect, beforeEach } from 'vitest';
import { AgentRegistry, type AgentConfig } from '../agent-registry.js';

describe('AgentRegistry', () => {
  let registry: AgentRegistry;

  const devAgent: AgentConfig = {
    id: 'dev-agent',
    name: 'Developer',
    description: 'Handles code, git, and devops tasks',
    operators: ['shell', 'filesystem'],
    skills: ['github', 'git', 'coding'],
    securityTier: 2,
    maxConcurrency: 3,
  };

  const browserAgent: AgentConfig = {
    id: 'browser-agent',
    name: 'Browser Agent',
    description: 'Navigates websites and scrapes data',
    operators: ['browser'],
    skills: ['scraping', 'web-testing'],
    securityTier: 1,
    maxConcurrency: 1,
  };

  const mcpAgent: AgentConfig = {
    id: 'mcp-agent',
    name: 'Integration Agent',
    description: 'Manages external integrations via MCP',
    operators: ['mcp'],
    skills: ['slack', 'gmail', 'notion'],
    securityTier: 2,
    maxConcurrency: 5,
  };

  beforeEach(() => {
    registry = new AgentRegistry();
  });

  it('registers and retrieves agents', () => {
    registry.register(devAgent);
    expect(registry.get('dev-agent')).toEqual(devAgent);
    expect(registry.getAll()).toHaveLength(1);
  });

  it('unregisters agents', () => {
    registry.register(devAgent);
    registry.unregister('dev-agent');
    expect(registry.get('dev-agent')).toBeUndefined();
    expect(registry.getAll()).toHaveLength(0);
  });

  it('returns all registered agents', () => {
    registry.register(devAgent);
    registry.register(browserAgent);
    registry.register(mcpAgent);
    expect(registry.getAll()).toHaveLength(3);
  });

  it('finds best agent by required operators', () => {
    registry.register(devAgent);
    registry.register(browserAgent);
    registry.register(mcpAgent);

    const result = registry.findBestAgent(['browser'], [], 'navigate to website');
    expect(result).not.toBeNull();
    expect(result!.agent.id).toBe('browser-agent');
    expect(result!.matchedOperators).toContain('browser');
  });

  it('finds best agent by required skills', () => {
    registry.register(devAgent);
    registry.register(browserAgent);
    registry.register(mcpAgent);

    const result = registry.findBestAgent([], ['slack'], 'send a slack message');
    expect(result).not.toBeNull();
    expect(result!.agent.id).toBe('mcp-agent');
  });

  it('scores agent by description keyword matching', () => {
    registry.register(devAgent);
    registry.register(browserAgent);

    const result = registry.findBestAgent([], [], 'write code and commit to git');
    expect(result).not.toBeNull();
    expect(result!.agent.id).toBe('dev-agent');
  });

  it('excludes specified agent ids', () => {
    registry.register(devAgent);
    registry.register(browserAgent);
    registry.register(mcpAgent);

    const result = registry.findBestAgent(['mcp'], ['slack'], 'send slack message', ['mcp-agent']);
    if (result) {
      expect(result.agent.id).not.toBe('mcp-agent');
    }
  });

  it('returns null when no agents registered', () => {
    const result = registry.findBestAgent(['shell'], [], 'some task');
    expect(result).toBeNull();
  });

  it('gets delegation targets excluding self', () => {
    registry.register(devAgent);
    registry.register(browserAgent);
    registry.register(mcpAgent);

    const targets = registry.getDelegationTargets('dev-agent');
    expect(targets).toHaveLength(2);
    expect(targets.map((t) => t.id)).not.toContain('dev-agent');
  });

  it('respects canDelegateFrom restrictions', () => {
    const restricted: AgentConfig = {
      ...mcpAgent,
      id: 'restricted-mcp',
      canDelegateFrom: ['dev-agent'],
    };
    registry.register(devAgent);
    registry.register(browserAgent);
    registry.register(restricted);

    const fromDev = registry.getDelegationTargets('dev-agent');
    expect(fromDev.map((t) => t.id)).toContain('restricted-mcp');

    const fromBrowser = registry.getDelegationTargets('browser-agent');
    expect(fromBrowser.map((t) => t.id)).not.toContain('restricted-mcp');
  });

  it('clears all agents', () => {
    registry.register(devAgent);
    registry.register(browserAgent);
    registry.clear();
    expect(registry.getAll()).toHaveLength(0);
  });
});
