import { describe, it, expect } from 'vitest';
import { PlanningCache, type CachedPlan } from '../planning-cache.js';

describe('PlanningCache', () => {
  it('should store and retrieve plans', () => {
    const cache = new PlanningCache();
    const plan: CachedPlan = {
      taskSignature: 'test-sig', steps: [{ operator: 'mcp', tool: 'gmail.list', params: {} }],
      successCount: 1, failureCount: 0, avgLatencyMs: 2000, avgCostUsd: 0.05, createdAt: Date.now(), lastUsedAt: Date.now(),
    };
    cache.store(plan);
    expect(cache.lookup('test-sig')).toBeDefined();
    expect(cache.lookup('missing')).toBeUndefined();
  });

  it('should invalidate after 3 consecutive failures', () => {
    const cache = new PlanningCache();
    cache.store({ taskSignature: 'x', steps: [], successCount: 5, failureCount: 0, avgLatencyMs: 100, avgCostUsd: 0.01, createdAt: Date.now(), lastUsedAt: Date.now() });
    cache.recordFailure('x');
    cache.recordFailure('x');
    cache.recordFailure('x');
    expect(cache.lookup('x')).toBeUndefined();
  });

  it('should generate consistent signatures', () => {
    const cache = new PlanningCache();
    const s1 = cache.generateSignature('organize downloads', { path: '/downloads' });
    const s2 = cache.generateSignature('organize downloads', { path: '/downloads' });
    const s3 = cache.generateSignature('organize downloads', { path: '/documents' });
    expect(s1).toBe(s2);
    expect(s1).not.toBe(s3);
  });

  it('should track hit rate', () => {
    const cache = new PlanningCache();
    cache.store({ taskSignature: 't', steps: [], successCount: 1, failureCount: 0, avgLatencyMs: 100, avgCostUsd: 0.01, createdAt: Date.now(), lastUsedAt: Date.now() });
    cache.lookup('t');
    cache.lookup('t');
    cache.lookup('miss');
    const m = cache.getMetrics();
    expect(m.hits).toBe(2);
    expect(m.misses).toBe(1);
    expect(m.hitRate).toBeCloseTo(2 / 3);
  });
});
