import { describe, it, expect } from 'vitest';
import { CostPerSuccessTracker } from '../cost-per-success.js';

describe('CostPerSuccessTracker', () => {
  it('should track cost per success', () => {
    const tracker = new CostPerSuccessTracker();
    tracker.record({ taskSignature: 'email', model: 'claude', success: true, totalCostUsd: 0.05, retryCount: 0, durationMs: 2000, timestamp: Date.now() });
    tracker.record({ taskSignature: 'email', model: 'claude', success: false, totalCostUsd: 0.03, retryCount: 1, durationMs: 1500, timestamp: Date.now() });
    tracker.record({ taskSignature: 'email', model: 'claude', success: true, totalCostUsd: 0.04, retryCount: 0, durationMs: 1800, timestamp: Date.now() });

    const metrics = tracker.getMetrics('email', 'claude');
    expect(metrics.totalAttempts).toBe(3);
    expect(metrics.successRate).toBeCloseTo(2 / 3);
    expect(metrics.avgCostPerSuccess).toBeCloseTo(0.12 / 2);
  });

  it('should flag escalation when cost threshold exceeded', () => {
    const tracker = new CostPerSuccessTracker(0.10);
    tracker.record({ taskSignature: 'hard-task', model: 'gpt', success: false, totalCostUsd: 0.08, retryCount: 3, durationMs: 5000, timestamp: Date.now() });
    tracker.record({ taskSignature: 'hard-task', model: 'gpt', success: false, totalCostUsd: 0.07, retryCount: 2, durationMs: 4000, timestamp: Date.now() });
    tracker.record({ taskSignature: 'hard-task', model: 'gpt', success: true, totalCostUsd: 0.10, retryCount: 1, durationMs: 3000, timestamp: Date.now() });

    const metrics = tracker.getMetrics('hard-task', 'gpt');
    expect(metrics.shouldEscalate).toBe(true);
  });

  it('should recommend cheapest successful model', () => {
    const tracker = new CostPerSuccessTracker();
    tracker.record({ taskSignature: 'sort', model: 'claude', success: true, totalCostUsd: 0.10, retryCount: 0, durationMs: 2000, timestamp: Date.now() });
    tracker.record({ taskSignature: 'sort', model: 'gpt', success: true, totalCostUsd: 0.03, retryCount: 0, durationMs: 1500, timestamp: Date.now() });
    tracker.record({ taskSignature: 'sort', model: 'gemini', success: true, totalCostUsd: 0.05, retryCount: 0, durationMs: 1800, timestamp: Date.now() });

    const recommended = tracker.recommendModel('sort', ['claude', 'gpt', 'gemini']);
    expect(recommended).toBe('gpt');
  });

  it('should return empty metrics for unknown task', () => {
    const tracker = new CostPerSuccessTracker();
    const metrics = tracker.getMetrics('unknown', 'claude');
    expect(metrics.totalAttempts).toBe(0);
    expect(metrics.shouldEscalate).toBe(false);
  });
});
