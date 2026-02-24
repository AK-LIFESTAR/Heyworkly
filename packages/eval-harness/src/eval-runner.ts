import type { EvalCase, EvalRunResult, EvalSuiteResult } from './types.js';

export type ExecutorFn = (input: string, model: string) => Promise<{ output: string; costUsd: number }>;

export class EvalRunner {
  private cases: EvalCase[] = [];

  addCase(evalCase: EvalCase): void {
    this.cases.push(evalCase);
  }

  addCases(cases: EvalCase[]): void {
    this.cases.push(...cases);
  }

  getCases(): EvalCase[] {
    return [...this.cases];
  }

  async runSuite(executor: ExecutorFn, model: string): Promise<EvalSuiteResult> {
    const suiteId = `suite-${Date.now()}`;
    const results: EvalRunResult[] = [];

    for (const evalCase of this.cases) {
      const result = await this.runCase(evalCase, executor, model, 1);
      results.push(result);
    }

    const passed = results.filter((r) => r.passed).length;
    const totalCost = results.reduce((s, r) => s + r.costUsd, 0);
    const avgDuration = results.length ? results.reduce((s, r) => s + r.durationMs, 0) / results.length : 0;

    return {
      suiteId,
      timestamp: Date.now(),
      totalCases: results.length,
      passedCases: passed,
      failedCases: results.length - passed,
      passRate: results.length ? passed / results.length : 0,
      totalCostUsd: totalCost,
      avgDurationMs: avgDuration,
      results,
    };
  }

  async runCase(
    evalCase: EvalCase,
    executor: ExecutorFn,
    model: string,
    attempt: number,
  ): Promise<EvalRunResult> {
    const start = Date.now();
    try {
      const { output, costUsd } = await executor(evalCase.input, model);
      const result: EvalRunResult = {
        caseId: evalCase.id,
        passed: false,
        output,
        durationMs: Date.now() - start,
        costUsd,
        model,
        attempt,
      };
      result.passed = evalCase.validationFn(result);
      return result;
    } catch (error) {
      return {
        caseId: evalCase.id,
        passed: false,
        output: (error as Error).message,
        durationMs: Date.now() - start,
        costUsd: 0,
        model,
        attempt,
      };
    }
  }
}
