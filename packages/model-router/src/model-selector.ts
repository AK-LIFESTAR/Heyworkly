import type { TaskModelMap } from '@heyworkly/core';

export type TaskType = keyof TaskModelMap;

export class ModelSelector {
  private taskModelMap: TaskModelMap;
  private fallbackChain: string[];

  constructor(taskModelMap: TaskModelMap, fallbackChain: string[]) {
    this.taskModelMap = { ...taskModelMap };
    this.fallbackChain = [...fallbackChain];
  }

  getModelForTask(taskType: TaskType): string {
    return this.taskModelMap[taskType];
  }

  getFallbackChain(taskType: TaskType): string[] {
    const primary = this.taskModelMap[taskType];
    return [primary, ...this.fallbackChain.filter((m) => m !== primary)];
  }

  setModelForTask(taskType: TaskType, model: string): void {
    this.taskModelMap[taskType] = model;
  }

  getTaskModelMap(): TaskModelMap {
    return { ...this.taskModelMap };
  }
}
