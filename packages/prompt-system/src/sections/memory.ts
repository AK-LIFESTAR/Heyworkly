import type { PromptSection } from '../types.js';
import type { ReflexionInsight } from '@heyworkly/core';

export function renderMemory(
  insights: ReflexionInsight[],
  preferences: Record<string, string>,
): PromptSection {
  const parts: string[] = [];

  if (insights.length > 0) {
    parts.push('Insights from past attempts (use these to avoid repeating mistakes):');
    for (const insight of insights.slice(0, 10)) {
      parts.push(`- [${new Date(insight.createdAt).toLocaleDateString()}] ${insight.taskType}: ${insight.insight}`);
    }
    parts.push('');
  }

  const prefEntries = Object.entries(preferences);
  if (prefEntries.length > 0) {
    parts.push('User preferences:');
    for (const [key, value] of prefEntries) {
      parts.push(`- ${key}: ${value}`);
    }
  }

  if (parts.length === 0) {
    return {
      id: 'memory',
      title: 'Memory',
      priority: 7,
      modes: ['full', 'planning'],
      content: 'No stored insights or preferences yet. Learn from this session.',
    };
  }

  return {
    id: 'memory',
    title: 'Memory and Reflexion',
    priority: 7,
    modes: ['full', 'planning'],
    content: parts.join('\n'),
  };
}
