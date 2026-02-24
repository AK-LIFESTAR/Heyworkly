import type { ReflexionInsight } from '@heyworkly/core';

export class ReflexionMemory {
  private insights = new Map<string, ReflexionInsight[]>();
  private idCounter = 0;

  addInsight(taskType: string, insight: string, useCount = 0): ReflexionInsight {
    const entry: ReflexionInsight = {
      id: `ref-${++this.idCounter}`,
      taskType,
      failureDescription: '',
      insight,
      createdAt: Date.now(),
      useCount,
    };
    if (!this.insights.has(taskType)) this.insights.set(taskType, []);
    this.insights.get(taskType)!.push(entry);
    return entry;
  }

  getInsights(taskType: string): ReflexionInsight[] {
    return [...(this.insights.get(taskType) ?? [])];
  }

  markUsed(insightId: string): void {
    for (const insights of this.insights.values()) {
      const insight = insights.find((i) => i.id === insightId);
      if (insight) { insight.useCount++; break; }
    }
  }

  prune(taskType: string, minUseCount: number): void {
    const insights = this.insights.get(taskType);
    if (insights) {
      this.insights.set(taskType, insights.filter((i) => i.useCount >= minUseCount));
    }
  }
}
