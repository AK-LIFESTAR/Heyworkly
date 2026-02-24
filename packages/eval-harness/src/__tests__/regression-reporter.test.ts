import { describe, it, expect } from 'vitest';
import { RegressionReporter } from '../regression-reporter.js';
import type { EvalSuiteResult, EvalRunResult } from '../types.js';

function makeResult(caseId: string, passed: boolean): EvalRunResult {
  return { caseId, passed, output: '', durationMs: 100, costUsd: 0.01, model: 'test', attempt: 1 };
}

describe('RegressionReporter', () => {
  it('should detect regressions', () => {
    const reporter = new RegressionReporter();
    const baseline: EvalSuiteResult = {
      suiteId: 'base', timestamp: 1, totalCases: 2, passedCases: 2, failedCases: 0,
      passRate: 1, totalCostUsd: 0.02, avgDurationMs: 100,
      results: [makeResult('a', true), makeResult('b', true)],
    };
    const current: EvalSuiteResult = {
      suiteId: 'curr', timestamp: 2, totalCases: 2, passedCases: 1, failedCases: 1,
      passRate: 0.5, totalCostUsd: 0.02, avgDurationMs: 100,
      results: [makeResult('a', true), makeResult('b', false)],
    };
    const report = reporter.compare(baseline, current);
    expect(report.regressions).toHaveLength(1);
    expect(report.regressions[0].caseId).toBe('b');
    expect(report.improvements).toHaveLength(0);
    expect(report.unchanged).toBe(1);
  });

  it('should detect improvements', () => {
    const reporter = new RegressionReporter();
    const baseline: EvalSuiteResult = {
      suiteId: 'base', timestamp: 1, totalCases: 2, passedCases: 0, failedCases: 2,
      passRate: 0, totalCostUsd: 0.02, avgDurationMs: 100,
      results: [makeResult('a', false), makeResult('b', false)],
    };
    const current: EvalSuiteResult = {
      suiteId: 'curr', timestamp: 2, totalCases: 2, passedCases: 1, failedCases: 1,
      passRate: 0.5, totalCostUsd: 0.02, avgDurationMs: 100,
      results: [makeResult('a', true), makeResult('b', false)],
    };
    const report = reporter.compare(baseline, current);
    expect(report.improvements).toHaveLength(1);
    expect(report.regressions).toHaveLength(0);
  });

  it('should generate summary', () => {
    const reporter = new RegressionReporter();
    const baseline: EvalSuiteResult = {
      suiteId: 'v1', timestamp: 1, totalCases: 1, passedCases: 1, failedCases: 0,
      passRate: 1, totalCostUsd: 0.01, avgDurationMs: 100,
      results: [makeResult('a', true)],
    };
    const current: EvalSuiteResult = {
      suiteId: 'v2', timestamp: 2, totalCases: 1, passedCases: 1, failedCases: 0,
      passRate: 1, totalCostUsd: 0.01, avgDurationMs: 100,
      results: [makeResult('a', true)],
    };
    const report = reporter.compare(baseline, current);
    expect(report.summary).toContain('v1');
    expect(report.summary).toContain('v2');
    expect(report.summary).toContain('100.0%');
  });
});
