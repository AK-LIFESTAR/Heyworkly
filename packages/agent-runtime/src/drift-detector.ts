export interface DriftDetectorConfig {
  windowSize: number;
  alertThreshold: number;
}

export class DriftDetector {
  private windows = new Map<string, boolean[]>();
  private config: DriftDetectorConfig;

  constructor(config: DriftDetectorConfig) {
    this.config = config;
  }

  record(taskType: string, model: string, passed: boolean): void {
    const k = `${taskType}:${model}`;
    let window = this.windows.get(k);
    if (!window) { window = []; this.windows.set(k, window); }
    window.push(passed);
    if (window.length > this.config.windowSize) window.shift();
  }

  getAccuracy(taskType: string, model: string): number {
    const window = this.windows.get(`${taskType}:${model}`);
    if (!window || window.length === 0) return 1;
    return window.filter((r) => r).length / window.length;
  }

  isDrifting(taskType: string, model: string): boolean {
    return this.getAccuracy(taskType, model) < this.config.alertThreshold;
  }

  recommendFallback(taskType: string, currentModel: string): string | undefined {
    const currentAccuracy = this.getAccuracy(taskType, currentModel);
    let bestModel: string | undefined;
    let bestAccuracy = currentAccuracy;
    for (const [key, window] of this.windows) {
      const [tt, model] = key.split(':');
      if (tt !== taskType || model === currentModel) continue;
      const accuracy = window.filter((r) => r).length / window.length;
      if (accuracy > bestAccuracy) { bestAccuracy = accuracy; bestModel = model; }
    }
    return bestModel;
  }
}
