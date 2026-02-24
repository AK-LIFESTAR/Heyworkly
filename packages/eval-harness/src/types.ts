export interface EvalCase {
  id: string;
  name: string;
  category: string;
  input: string;
  expectedBehavior: string;
  validationFn: (result: EvalRunResult) => boolean;
  timeout?: number;
}

export interface EvalRunResult {
  caseId: string;
  passed: boolean;
  output: string;
  durationMs: number;
  costUsd: number;
  model: string;
  attempt: number;
}

export interface EvalSuiteResult {
  suiteId: string;
  timestamp: number;
  totalCases: number;
  passedCases: number;
  failedCases: number;
  passRate: number;
  totalCostUsd: number;
  avgDurationMs: number;
  results: EvalRunResult[];
}

export interface PassAtKResult {
  caseId: string;
  k: number;
  n: number;
  passCount: number;
  passAtK: number;
}

export interface RegressionReport {
  baselineId: string;
  currentId: string;
  timestamp: number;
  regressions: Array<{ caseId: string; baselinePassed: boolean; currentPassed: boolean }>;
  improvements: Array<{ caseId: string; baselinePassed: boolean; currentPassed: boolean }>;
  unchanged: number;
  summary: string;
}
