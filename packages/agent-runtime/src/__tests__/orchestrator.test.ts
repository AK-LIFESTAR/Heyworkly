import { describe, it, expect, vi } from 'vitest';
import { Orchestrator } from '../orchestrator.js';

describe('Orchestrator', () => {
  function makeCallbacks(overrides: Record<string, unknown> = {}) {
    return {
      onStatusChange: vi.fn(),
      onStepStart: vi.fn(),
      onStepComplete: vi.fn(),
      onPlanReady: vi.fn(),
      onApprovalNeeded: vi.fn().mockResolvedValue(true),
      operatorCall: vi.fn().mockResolvedValue({ success: true, data: 'ok', durationMs: 10 }),
      llmCall: vi.fn().mockResolvedValue('1. Read the file from /tmp/data.txt'),
      ...overrides,
    };
  }

  it('should run a simple task end-to-end', async () => {
    const callbacks = makeCallbacks();
    const orchestrator = new Orchestrator({ llmCall: callbacks.llmCall });
    orchestrator.registerTools([
      { name: 'read_file', description: 'Read a file', operator: 'filesystem', inputSchema: {}, readOnly: true, riskLevel: 'low', cacheable: true },
    ]);

    const result = await orchestrator.run('Read my data file', ['filesystem'], callbacks);
    expect(result.success).toBe(true);
    expect(result.plan.steps.length).toBeGreaterThan(0);
    expect(callbacks.onStatusChange).toHaveBeenCalled();
    expect(callbacks.onPlanReady).toHaveBeenCalled();
  });

  it('should handle operator failures gracefully', async () => {
    const callbacks = makeCallbacks({
      operatorCall: vi.fn().mockResolvedValue({ success: false, error: 'not found', durationMs: 5 }),
    });
    const orchestrator = new Orchestrator({ llmCall: callbacks.llmCall });

    const result = await orchestrator.run('Read missing file', ['filesystem'], callbacks);
    expect(result.success).toBe(false);
  });

  it('should use planning cache on repeat tasks', async () => {
    const callbacks = makeCallbacks();
    const orchestrator = new Orchestrator({ llmCall: callbacks.llmCall });

    await orchestrator.run('Sort downloads', ['filesystem'], callbacks);
    const cached = orchestrator.getPlanningCache().getMetrics();
    expect(cached.totalEntries).toBeGreaterThanOrEqual(1);
  });

  it('should expose tool router', () => {
    const orchestrator = new Orchestrator({ llmCall: async () => '' });
    orchestrator.registerTools([
      { name: 'test', description: 'Test tool', operator: 'shell', inputSchema: {}, readOnly: false, riskLevel: 'low', cacheable: false },
    ]);
    expect(orchestrator.getToolRouter().getAllTools()).toHaveLength(1);
  });
});
