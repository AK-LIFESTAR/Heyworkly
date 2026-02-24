export interface CostPerSuccessRecord {
  taskSignature: string;
  model: string;
  success: boolean;
  totalCostUsd: number;
  retryCount: number;
  durationMs: number;
  timestamp: number;
}

export interface CostPerSuccessMetrics {
  taskSignature: string;
  model: string;
  avgCostPerSuccess: number;
  avgCostPerAttempt: number;
  successRate: number;
  avgRetries: number;
  totalAttempts: number;
  shouldEscalate: boolean;
}

export class CostPerSuccessTracker {
  private records: CostPerSuccessRecord[] = [];
  private escalationThresholdUsd: number;

  constructor(escalationThresholdUsd = 1.0) {
    this.escalationThresholdUsd = escalationThresholdUsd;
  }

  record(entry: CostPerSuccessRecord): void {
    this.records.push(entry);
  }

  getMetrics(taskSignature: string, model: string): CostPerSuccessMetrics {
    const matching = this.records.filter(
      (r) => r.taskSignature === taskSignature && r.model === model,
    );

    if (matching.length === 0) {
      return {
        taskSignature,
        model,
        avgCostPerSuccess: 0,
        avgCostPerAttempt: 0,
        successRate: 0,
        avgRetries: 0,
        totalAttempts: 0,
        shouldEscalate: false,
      };
    }

    const successes = matching.filter((r) => r.success);
    const totalCost = matching.reduce((s, r) => s + r.totalCostUsd, 0);
    const avgRetries = matching.reduce((s, r) => s + r.retryCount, 0) / matching.length;
    const successRate = successes.length / matching.length;

    const avgCostPerSuccess = successes.length > 0 ? totalCost / successes.length : totalCost;
    const avgCostPerAttempt = totalCost / matching.length;

    return {
      taskSignature,
      model,
      avgCostPerSuccess,
      avgCostPerAttempt,
      successRate,
      avgRetries,
      totalAttempts: matching.length,
      shouldEscalate: avgCostPerSuccess > this.escalationThresholdUsd,
    };
  }

  recommendModel(taskSignature: string, availableModels: string[]): string | undefined {
    let bestModel: string | undefined;
    let bestCostPerSuccess = Infinity;

    for (const model of availableModels) {
      const metrics = this.getMetrics(taskSignature, model);
      if (metrics.totalAttempts === 0) continue;
      if (metrics.successRate > 0 && metrics.avgCostPerSuccess < bestCostPerSuccess) {
        bestCostPerSuccess = metrics.avgCostPerSuccess;
        bestModel = model;
      }
    }

    return bestModel;
  }

  getRecords(): CostPerSuccessRecord[] {
    return [...this.records];
  }

  clear(): void {
    this.records = [];
  }
}
