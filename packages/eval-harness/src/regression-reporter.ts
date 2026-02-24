import type { EvalSuiteResult, RegressionReport } from './types.js';

export class RegressionReporter {
  compare(baseline: EvalSuiteResult, current: EvalSuiteResult): RegressionReport {
    const baselineMap = new Map(baseline.results.map((r) => [r.caseId, r]));
    const currentMap = new Map(current.results.map((r) => [r.caseId, r]));

    const regressions: RegressionReport['regressions'] = [];
    const improvements: RegressionReport['improvements'] = [];
    let unchanged = 0;

    const allCaseIds = new Set([...baselineMap.keys(), ...currentMap.keys()]);

    for (const caseId of allCaseIds) {
      const base = baselineMap.get(caseId);
      const curr = currentMap.get(caseId);

      if (!base || !curr) continue;

      if (base.passed && !curr.passed) {
        regressions.push({ caseId, baselinePassed: true, currentPassed: false });
      } else if (!base.passed && curr.passed) {
        improvements.push({ caseId, baselinePassed: false, currentPassed: true });
      } else {
        unchanged++;
      }
    }

    const summary = [
      `Regression Report: ${baseline.suiteId} vs ${current.suiteId}`,
      `Regressions: ${regressions.length}`,
      `Improvements: ${improvements.length}`,
      `Unchanged: ${unchanged}`,
      `Baseline pass rate: ${(baseline.passRate * 100).toFixed(1)}%`,
      `Current pass rate: ${(current.passRate * 100).toFixed(1)}%`,
    ].join('\n');

    return {
      baselineId: baseline.suiteId,
      currentId: current.suiteId,
      timestamp: Date.now(),
      regressions,
      improvements,
      unchanged,
      summary,
    };
  }
}
