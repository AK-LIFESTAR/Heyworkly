import { describe, it, expect } from 'vitest';
import { Planner } from '../planner.js';
import type { ToolDefinition } from '../tool-router.js';

describe('Planner', () => {
  const mockLLM = async (prompt: string) => {
    return `1. Read the config file from /etc/app.conf
2. Modify the database connection string
3. Write the updated config back
4. Run the migration script`;
  };

  it('should create a plan from LLM response', async () => {
    const planner = new Planner(mockLLM);
    const result = await planner.createPlan({
      userIntent: 'Update the database config',
      availableTools: { tools: [], totalAvailable: 0, filterReason: '' },
      reflexionInsights: [],
      securityTier: 1,
    });
    expect(result.plan.steps.length).toBe(4);
    expect(result.usedCache).toBe(false);
    expect(result.plan.goal).toBe('Update the database config');
  });

  it('should infer filesystem operator for file operations', async () => {
    const planner = new Planner(mockLLM);
    const result = await planner.createPlan({
      userIntent: 'Read and update a file',
      availableTools: { tools: [], totalAvailable: 0, filterReason: '' },
      reflexionInsights: [],
      securityTier: 1,
    });
    const fsSteps = result.plan.steps.filter((s) => s.operator === 'filesystem');
    expect(fsSteps.length).toBeGreaterThan(0);
  });

  it('should infer risk levels', async () => {
    const planner = new Planner(async () => '1. Delete the old files\n2. Read the new data');
    const result = await planner.createPlan({
      userIntent: 'Clean up old files',
      availableTools: { tools: [], totalAvailable: 0, filterReason: '' },
      reflexionInsights: [],
      securityTier: 1,
    });
    const deleteStep = result.plan.steps.find((s) => s.description.includes('Delete'));
    expect(deleteStep?.riskLevel).toBe('high');
    const readStep = result.plan.steps.find((s) => s.description.includes('Read'));
    expect(readStep?.riskLevel).toBe('low');
  });

  it('should use cached plan when available', async () => {
    const planner = new Planner(async () => 'unused');
    const result = await planner.createPlan({
      userIntent: 'Sort my downloads',
      availableTools: { tools: [], totalAvailable: 0, filterReason: '' },
      reflexionInsights: [],
      cachedPlan: {
        taskSignature: 'test',
        steps: [{ operator: 'filesystem', tool: 'list_dir', params: { path: '/downloads' } }],
        successCount: 3,
        failureCount: 0,
        avgLatencyMs: 500,
        avgCostUsd: 0.01,
        createdAt: Date.now(),
        lastUsedAt: Date.now(),
      },
      securityTier: 1,
    });
    expect(result.usedCache).toBe(true);
    expect(result.plan.steps).toHaveLength(1);
    expect(result.plan.planningCacheHit).toBe(true);
  });

  it('should create fallback step when LLM returns empty', async () => {
    const planner = new Planner(async () => '');
    const result = await planner.createPlan({
      userIntent: 'do something vague',
      availableTools: { tools: [], totalAvailable: 0, filterReason: '' },
      reflexionInsights: [],
      securityTier: 1,
    });
    expect(result.plan.steps.length).toBe(1);
  });
});
