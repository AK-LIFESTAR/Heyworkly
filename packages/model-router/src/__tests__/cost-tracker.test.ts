import { describe, it, expect, beforeEach } from 'vitest';
import { CostTracker } from '../cost-tracker.js';

describe('CostTracker', () => {
  let tracker: CostTracker;

  beforeEach(() => {
    tracker = new CostTracker({ daily: 5.0, perTask: 0.5, monthly: 100.0 });
  });

  it('should track costs per request', () => {
    tracker.recordUsage('task-1', 'claude-sonnet', 0.03);
    expect(tracker.getTaskCost('task-1')).toBe(0.03);
  });

  it('should accumulate daily costs', () => {
    tracker.recordUsage('task-1', 'claude-sonnet', 0.03);
    tracker.recordUsage('task-2', 'gpt-4o', 0.05);
    expect(tracker.getDailyCost()).toBe(0.08);
  });

  it('should check if within budget', () => {
    expect(tracker.isWithinBudget('task-1', 0.4)).toBe(true);
    expect(tracker.isWithinBudget('task-1', 0.6)).toBe(false);
  });

  it('should detect daily limit exceeded', () => {
    for (let i = 0; i < 100; i++) {
      tracker.recordUsage(`task-${i}`, 'claude', 0.05);
    }
    expect(tracker.isWithinBudget('task-new', 0.01)).toBe(false);
  });

  it('should return cost breakdown by model', () => {
    tracker.recordUsage('task-1', 'claude-sonnet', 0.10);
    tracker.recordUsage('task-2', 'gpt-4o', 0.05);
    tracker.recordUsage('task-3', 'claude-sonnet', 0.08);

    const breakdown = tracker.getCostBreakdown();
    expect(breakdown['claude-sonnet']).toBeCloseTo(0.18);
    expect(breakdown['gpt-4o']).toBe(0.05);
  });
});
