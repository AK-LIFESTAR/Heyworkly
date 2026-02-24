import type { PromptSection, RuntimeInfo, BudgetInfo } from '../types.js';

export function renderRuntime(runtime: RuntimeInfo, budget: BudgetInfo): PromptSection {
  return {
    id: 'runtime',
    title: 'Runtime Context',
    priority: 1,
    modes: ['full', 'minimal', 'planning'],
    content: `Runtime: ${runtime.os} | HeyWorkly ${runtime.appVersion} | Model: ${runtime.currentModel}
Current time: ${runtime.currentTime} ${runtime.timezone}
Workspace: ${runtime.workspace}
Budget remaining: $${budget.dailyRemaining.toFixed(2)} daily / $${budget.perTaskRemaining.toFixed(2)} per-task / $${budget.monthlyRemaining.toFixed(2)} monthly`,
  };
}
