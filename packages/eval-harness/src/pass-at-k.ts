import type { EvalCase, EvalRunResult, PassAtKResult } from './types.js';
import type { ExecutorFn } from './eval-runner.js';
import { EvalRunner } from './eval-runner.js';

export class PassAtKEvaluator {
  private runner = new EvalRunner();

  constructor(cases?: EvalCase[]) {
    if (cases) this.runner.addCases(cases);
  }

  addCase(evalCase: EvalCase): void {
    this.runner.addCase(evalCase);
  }

  async evaluate(
    evalCase: EvalCase,
    executor: ExecutorFn,
    model: string,
    n: number,
    k: number,
  ): Promise<PassAtKResult> {
    const results: EvalRunResult[] = [];
    for (let i = 0; i < n; i++) {
      const result = await this.runner.runCase(evalCase, executor, model, i + 1);
      results.push(result);
    }

    const passCount = results.filter((r) => r.passed).length;
    const passAtK = this.computePassAtK(n, passCount, k);

    return {
      caseId: evalCase.id,
      k,
      n,
      passCount,
      passAtK,
    };
  }

  computePassAtK(n: number, c: number, k: number): number {
    if (n < k) return c > 0 ? 1 : 0;
    if (c === 0) return 0;
    if (c === n) return 1;

    let prodNumerator = 1;
    let prodDenominator = 1;
    for (let i = 0; i < k; i++) {
      prodNumerator *= n - c - i;
      prodDenominator *= n - i;
    }
    return 1 - prodNumerator / prodDenominator;
  }
}
