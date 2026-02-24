import type { BudgetLimit } from '@heyworkly/core';

interface UsageRecord {
  taskId: string;
  model: string;
  costUsd: number;
  timestamp: number;
}

export class CostTracker {
  private records: UsageRecord[] = [];
  private budgetLimit: BudgetLimit;

  constructor(budgetLimit: BudgetLimit) {
    this.budgetLimit = budgetLimit;
  }

  recordUsage(taskId: string, model: string, costUsd: number): void {
    this.records.push({ taskId, model, costUsd, timestamp: Date.now() });
  }

  getTaskCost(taskId: string): number {
    return this.records.filter((r) => r.taskId === taskId).reduce((sum, r) => sum + r.costUsd, 0);
  }

  getDailyCost(): number {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    return this.records
      .filter((r) => r.timestamp >= startOfDay.getTime())
      .reduce((sum, r) => sum + r.costUsd, 0);
  }

  getMonthlyCost(): number {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    return this.records
      .filter((r) => r.timestamp >= startOfMonth.getTime())
      .reduce((sum, r) => sum + r.costUsd, 0);
  }

  isWithinBudget(taskId: string, estimatedCost: number): boolean {
    const taskCost = this.getTaskCost(taskId) + estimatedCost;
    if (taskCost > this.budgetLimit.perTask) return false;

    const dailyCost = this.getDailyCost() + estimatedCost;
    if (dailyCost > this.budgetLimit.daily) return false;

    const monthlyCost = this.getMonthlyCost() + estimatedCost;
    if (monthlyCost > this.budgetLimit.monthly) return false;

    return true;
  }

  getCostBreakdown(): Record<string, number> {
    const breakdown: Record<string, number> = {};
    for (const record of this.records) {
      breakdown[record.model] = (breakdown[record.model] || 0) + record.costUsd;
    }
    return breakdown;
  }

  setBudgetLimit(limit: BudgetLimit): void {
    this.budgetLimit = limit;
  }
}
