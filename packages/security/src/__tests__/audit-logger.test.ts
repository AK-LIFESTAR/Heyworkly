import { describe, it, expect } from 'vitest';
import { AuditLogger } from '../audit-logger.js';

describe('AuditLogger', () => {
  it('should log an audit entry', () => {
    const logger = new AuditLogger();
    logger.log({
      agentId: 'agent-1', runId: 'run-1', stepId: 'step-1',
      operator: 'filesystem', action: 'write', params: { path: '/tmp/test.txt' },
      result: 'success', durationMs: 50,
    });

    const entries = logger.getEntries();
    expect(entries).toHaveLength(1);
    expect(entries[0].operator).toBe('filesystem');
    expect(entries[0].id).toBeDefined();
    expect(entries[0].timestamp).toBeDefined();
  });

  it('should filter entries by agent', () => {
    const logger = new AuditLogger();
    logger.log({ agentId: 'a1', runId: 'r1', stepId: 's1', operator: 'fs', action: 'read', params: {}, result: 'success', durationMs: 10 });
    logger.log({ agentId: 'a2', runId: 'r2', stepId: 's2', operator: 'fs', action: 'read', params: {}, result: 'success', durationMs: 10 });

    expect(logger.getEntriesByAgent('a1')).toHaveLength(1);
    expect(logger.getEntriesByAgent('a2')).toHaveLength(1);
  });

  it('should return daily summary', () => {
    const logger = new AuditLogger();
    logger.log({ agentId: 'a1', runId: 'r1', stepId: 's1', operator: 'fs', action: 'read', params: {}, result: 'success', durationMs: 10, costUsd: 0.01 });
    logger.log({ agentId: 'a1', runId: 'r1', stepId: 's2', operator: 'browser', action: 'click', params: {}, result: 'failure', durationMs: 20, costUsd: 0.02 });
    logger.log({ agentId: 'a1', runId: 'r1', stepId: 's3', operator: 'mcp', action: 'tool', params: {}, result: 'denied', durationMs: 5 });

    const summary = logger.getDailySummary();
    expect(summary.totalActions).toBe(3);
    expect(summary.successes).toBe(1);
    expect(summary.failures).toBe(1);
    expect(summary.denials).toBe(1);
    expect(summary.totalCostUsd).toBeCloseTo(0.03);
  });
});
