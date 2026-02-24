import { createHash } from 'crypto';

export interface CachedPlanStep {
  operator: string;
  tool: string;
  params: Record<string, unknown>;
}

export interface CachedPlan {
  taskSignature: string;
  steps: CachedPlanStep[];
  successCount: number;
  failureCount: number;
  avgLatencyMs: number;
  avgCostUsd: number;
  createdAt: number;
  lastUsedAt: number;
}

const MAX_CONSECUTIVE_FAILURES = 3;

export class PlanningCache {
  private cache = new Map<string, CachedPlan>();
  private consecutiveFailures = new Map<string, number>();
  private hits = 0;
  private misses = 0;

  store(plan: CachedPlan): void {
    this.cache.set(plan.taskSignature, { ...plan });
    this.consecutiveFailures.set(plan.taskSignature, 0);
  }

  lookup(signature: string): CachedPlan | undefined {
    const plan = this.cache.get(signature);
    if (plan) {
      this.hits++;
      plan.lastUsedAt = Date.now();
      return plan;
    }
    this.misses++;
    return undefined;
  }

  recordSuccess(signature: string, latencyMs: number, costUsd: number): void {
    const plan = this.cache.get(signature);
    if (!plan) return;
    plan.successCount++;
    plan.avgLatencyMs = (plan.avgLatencyMs * (plan.successCount - 1) + latencyMs) / plan.successCount;
    plan.avgCostUsd = (plan.avgCostUsd * (plan.successCount - 1) + costUsd) / plan.successCount;
    this.consecutiveFailures.set(signature, 0);
  }

  recordFailure(signature: string): void {
    const plan = this.cache.get(signature);
    if (!plan) return;
    plan.failureCount++;
    const consecutive = (this.consecutiveFailures.get(signature) ?? 0) + 1;
    this.consecutiveFailures.set(signature, consecutive);
    if (consecutive >= MAX_CONSECUTIVE_FAILURES) {
      this.cache.delete(signature);
      this.consecutiveFailures.delete(signature);
    }
  }

  generateSignature(intent: string, context: Record<string, unknown>): string {
    const normalized = intent.toLowerCase().trim();
    const contextStr = JSON.stringify(context, Object.keys(context).sort());
    return createHash('sha256').update(`${normalized}:${contextStr}`).digest('hex').slice(0, 16);
  }

  getMetrics(): { hits: number; misses: number; hitRate: number; totalEntries: number } {
    const total = this.hits + this.misses;
    return { hits: this.hits, misses: this.misses, hitRate: total === 0 ? 0 : this.hits / total, totalEntries: this.cache.size };
  }

  clear(): void {
    this.cache.clear();
    this.consecutiveFailures.clear();
    this.hits = 0;
    this.misses = 0;
  }
}
