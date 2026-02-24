import { describe, it, expect } from 'vitest';
import { PassAtKEvaluator } from '../pass-at-k.js';
import type { EvalCase } from '../types.js';

describe('PassAtKEvaluator', () => {
  it('should compute pass@1 correctly', () => {
    const evaluator = new PassAtKEvaluator();
    expect(evaluator.computePassAtK(10, 5, 1)).toBeCloseTo(0.5);
    expect(evaluator.computePassAtK(10, 10, 1)).toBe(1);
    expect(evaluator.computePassAtK(10, 0, 1)).toBe(0);
  });

  it('should compute pass@k for k>1', () => {
    const evaluator = new PassAtKEvaluator();
    const result = evaluator.computePassAtK(10, 3, 3);
    expect(result).toBeGreaterThan(0);
    expect(result).toBeLessThanOrEqual(1);
  });

  it('should run pass@k evaluation', async () => {
    let callCount = 0;
    const executor = async (input: string, _model: string) => {
      callCount++;
      return { output: callCount % 2 === 0 ? 'correct answer' : 'wrong', costUsd: 0.01 };
    };

    const evalCase: EvalCase = {
      id: 'pk-test',
      name: 'Pass@K Test',
      category: 'test',
      input: 'compute',
      expectedBehavior: 'correct',
      validationFn: (r) => r.output.includes('correct'),
    };

    const evaluator = new PassAtKEvaluator();
    const result = await evaluator.evaluate(evalCase, executor, 'model', 6, 2);
    expect(result.n).toBe(6);
    expect(result.k).toBe(2);
    expect(result.passCount).toBe(3);
    expect(result.passAtK).toBeGreaterThan(0);
  });

  it('should return 1 when all pass', async () => {
    const evaluator = new PassAtKEvaluator();
    expect(evaluator.computePassAtK(5, 5, 1)).toBe(1);
    expect(evaluator.computePassAtK(5, 5, 3)).toBe(1);
  });
});
