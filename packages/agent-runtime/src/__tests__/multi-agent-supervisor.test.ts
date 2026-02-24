import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AgentRegistry, type AgentConfig } from '../agent-registry.js';
import { MultiAgentSupervisor, type AgenticExecutor, type SharedContext } from '../multi-agent-supervisor.js';

describe('MultiAgentSupervisor', () => {
  let registry: AgentRegistry;
  let supervisor: MultiAgentSupervisor;
  let mockExecutor: AgenticExecutor;

  const parentAgent: AgentConfig = {
    id: 'parent',
    name: 'Parent Agent',
    description: 'Orchestrates tasks',
    operators: ['shell'],
    skills: ['planning'],
    securityTier: 2,
    maxConcurrency: 3,
  };

  const childAgent: AgentConfig = {
    id: 'child',
    name: 'Child Agent',
    description: 'Handles browser tasks',
    operators: ['browser'],
    skills: ['scraping'],
    securityTier: 2,
    maxConcurrency: 1,
  };

  const sharedContext: SharedContext = {
    parentGoal: 'Test task',
    relevantData: {},
  };

  beforeEach(() => {
    registry = new AgentRegistry();
    registry.register(parentAgent);
    registry.register(childAgent);

    mockExecutor = vi.fn().mockResolvedValue({ reply: 'Task done', costUsd: 0.01 });
    supervisor = new MultiAgentSupervisor(registry, mockExecutor);
  });

  it('delegates successfully to a target agent', async () => {
    const result = await supervisor.delegate({
      parentAgentId: 'parent',
      parentRunId: 'run-1',
      targetAgentId: 'child',
      task: 'Scrape the page',
      context: sharedContext,
      securityCeiling: 2,
    });

    expect(result.success).toBe(true);
    expect(result.agentId).toBe('child');
    expect(result.result).toBe('Task done');
    expect(result.costUsd).toBe(0.01);
    expect(mockExecutor).toHaveBeenCalledWith('child', 'Scrape the page', sharedContext, 2);
  });

  it('fails when target agent is not found', async () => {
    const result = await supervisor.delegate({
      parentAgentId: 'parent',
      parentRunId: 'run-2',
      targetAgentId: 'nonexistent',
      task: 'Do something',
      context: sharedContext,
      securityCeiling: 2,
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain('not found');
  });

  it('enforces security tier ceiling', async () => {
    const lowSecChild: AgentConfig = { ...childAgent, id: 'low-sec', securityTier: 3 };
    registry.register(lowSecChild);

    await supervisor.delegate({
      parentAgentId: 'parent',
      parentRunId: 'run-3',
      targetAgentId: 'low-sec',
      task: 'Do something risky',
      context: sharedContext,
      securityCeiling: 1,
    });

    expect(mockExecutor).toHaveBeenCalledWith('low-sec', 'Do something risky', sharedContext, 1);
  });

  it('handles executor errors gracefully', async () => {
    mockExecutor = vi.fn().mockRejectedValue(new Error('Execution failed'));
    supervisor = new MultiAgentSupervisor(registry, mockExecutor);

    const result = await supervisor.delegate({
      parentAgentId: 'parent',
      parentRunId: 'run-4',
      targetAgentId: 'child',
      task: 'Fail task',
      context: sharedContext,
      securityCeiling: 2,
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Execution failed');
  });

  it('auto-delegates when parent cannot handle required operators', async () => {
    const result = await supervisor.autoDelegateIfNeeded(
      'parent',
      'run-5',
      'Navigate to website',
      ['browser'],
      ['scraping'],
      sharedContext,
      2,
    );

    expect(result).not.toBeNull();
    expect(result!.success).toBe(true);
    expect(result!.agentId).toBe('child');
  });

  it('returns null when parent can handle required operators', async () => {
    const result = await supervisor.autoDelegateIfNeeded(
      'parent',
      'run-6',
      'Run a command',
      ['shell'],
      [],
      sharedContext,
      2,
    );

    expect(result).toBeNull();
  });

  it('reports active delegations', async () => {
    let resolveExecution: (value: { reply: string; costUsd: number }) => void;
    mockExecutor = vi.fn().mockReturnValue(
      new Promise((resolve) => { resolveExecution = resolve; }),
    );
    supervisor = new MultiAgentSupervisor(registry, mockExecutor);

    const delegatePromise = supervisor.delegate({
      parentAgentId: 'parent',
      parentRunId: 'run-7',
      targetAgentId: 'child',
      task: 'Long task',
      context: sharedContext,
      securityCeiling: 2,
    });

    expect(supervisor.getActiveDelegations()).toHaveLength(1);
    expect(supervisor.isAgentBusy('child')).toBe(true);

    resolveExecution!({ reply: 'Done', costUsd: 0 });
    await delegatePromise;

    expect(supervisor.getActiveDelegations()).toHaveLength(0);
    expect(supervisor.isAgentBusy('child')).toBe(false);
  });
});
