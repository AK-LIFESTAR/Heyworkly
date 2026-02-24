import { describe, it, expect } from 'vitest';
import { EvalRunner } from '../eval-runner.js';
import type { EvalCase } from '../types.js';

const mockExecutor = async (input: string, _model: string) => ({
  output: `Response to: ${input}`,
  costUsd: 0.01,
});

describe('EvalRunner', () => {
  it('should run a single eval case', async () => {
    const runner = new EvalRunner();
    const evalCase: EvalCase = {
      id: 'test-1',
      name: 'Test Case',
      category: 'test',
      input: 'Hello',
      expectedBehavior: 'Should respond',
      validationFn: (result) => result.output.includes('Response'),
    };
    runner.addCase(evalCase);

    const result = await runner.runSuite(mockExecutor, 'test-model');
    expect(result.totalCases).toBe(1);
    expect(result.passedCases).toBe(1);
    expect(result.passRate).toBe(1);
  });

  it('should handle failing cases', async () => {
    const runner = new EvalRunner();
    runner.addCase({
      id: 'fail-1',
      name: 'Failing Case',
      category: 'test',
      input: 'Hello',
      expectedBehavior: 'Should contain XYZ',
      validationFn: (result) => result.output.includes('XYZ_NOT_PRESENT'),
    });

    const result = await runner.runSuite(mockExecutor, 'test-model');
    expect(result.failedCases).toBe(1);
    expect(result.passRate).toBe(0);
  });

  it('should handle executor errors', async () => {
    const runner = new EvalRunner();
    runner.addCase({
      id: 'error-1',
      name: 'Error Case',
      category: 'test',
      input: 'crash',
      expectedBehavior: 'N/A',
      validationFn: () => false,
    });

    const errorExecutor = async () => { throw new Error('API down'); };
    const result = await runner.runSuite(errorExecutor, 'test-model');
    expect(result.failedCases).toBe(1);
    expect(result.results[0].output).toBe('API down');
  });

  it('should track total cost', async () => {
    const runner = new EvalRunner();
    runner.addCases([
      { id: 'a', name: 'A', category: 't', input: 'a', expectedBehavior: '', validationFn: () => true },
      { id: 'b', name: 'B', category: 't', input: 'b', expectedBehavior: '', validationFn: () => true },
    ]);
    const result = await runner.runSuite(mockExecutor, 'test-model');
    expect(result.totalCostUsd).toBeCloseTo(0.02);
  });
});
