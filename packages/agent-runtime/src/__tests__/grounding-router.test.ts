import { describe, it, expect } from 'vitest';
import { GroundingRouter } from '../grounding-router.js';
import type { AgentStep } from '@heyworkly/core';

function makeStep(overrides: Partial<AgentStep> = {}): AgentStep {
  return {
    id: 'step-0',
    description: 'test step',
    operator: 'filesystem',
    executionStrategy: 'ai_workflow',
    groundingStrategy: 'auto',
    params: {},
    verifyWith: 'schema',
    riskLevel: 'low',
    reversible: false,
    maxRetries: 2,
    status: 'pending',
    ...overrides,
  };
}

describe('GroundingRouter', () => {
  const router = new GroundingRouter();

  it('should auto-select textual for filesystem', () => {
    expect(router.selectStrategy(makeStep({ operator: 'filesystem' }))).toBe('textual');
  });

  it('should auto-select structural for browser', () => {
    expect(router.selectStrategy(makeStep({ operator: 'browser' }))).toBe('structural');
  });

  it('should respect explicit strategy', () => {
    expect(router.selectStrategy(makeStep({ groundingStrategy: 'visual' }))).toBe('visual');
  });

  it('should ground textually', async () => {
    const result = await router.ground({ step: makeStep() });
    expect(result.strategy).toBe('textual');
    expect(result.confidence).toBeGreaterThan(0);
  });

  it('should ground structurally with DOM snapshot', async () => {
    const result = await router.ground({
      step: makeStep({ operator: 'browser' }),
      domSnapshot: '[1] <button> Submit',
    });
    expect(result.strategy).toBe('structural');
    expect(result.elementRef).toBe(1);
  });

  it('should ground visually with screenshot', async () => {
    const result = await router.ground({
      step: makeStep({ groundingStrategy: 'visual' }),
      screenshot: 'base64data',
    });
    expect(result.strategy).toBe('visual');
    expect(result.confidence).toBeGreaterThan(0.5);
  });
});
