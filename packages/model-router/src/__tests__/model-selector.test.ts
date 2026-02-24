import { describe, it, expect } from 'vitest';
import { ModelSelector } from '../model-selector.js';
import type { TaskModelMap } from '@heyworkly/core';

describe('ModelSelector', () => {
  const taskModelMap: TaskModelMap = {
    planning: 'anthropic/claude-sonnet-4-6',
    execution: 'anthropic/claude-haiku-4-5',
    vision: 'openai/gpt-4o',
    coding: 'anthropic/claude-sonnet-4-6',
    conversation: 'openai/gpt-4o-mini',
    research: 'google/gemini-2.5-pro',
  };

  const fallbackChain = [
    'anthropic/claude-sonnet-4-6',
    'openai/gpt-4o',
    'google/gemini-2.5-pro',
  ];

  it('should select model for task type', () => {
    const selector = new ModelSelector(taskModelMap, fallbackChain);
    expect(selector.getModelForTask('planning')).toBe('anthropic/claude-sonnet-4-6');
    expect(selector.getModelForTask('vision')).toBe('openai/gpt-4o');
  });

  it('should return fallback chain', () => {
    const selector = new ModelSelector(taskModelMap, fallbackChain);
    const chain = selector.getFallbackChain('planning');
    expect(chain[0]).toBe('anthropic/claude-sonnet-4-6');
    expect(chain.length).toBe(3);
  });

  it('should allow overriding model for task', () => {
    const selector = new ModelSelector(taskModelMap, fallbackChain);
    selector.setModelForTask('planning', 'openai/gpt-4o');
    expect(selector.getModelForTask('planning')).toBe('openai/gpt-4o');
  });
});
