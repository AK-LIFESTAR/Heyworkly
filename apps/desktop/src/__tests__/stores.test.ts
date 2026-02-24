import { describe, it, expect } from 'vitest';

describe('Desktop App', () => {
  it('should export core types', async () => {
    const core = await import('@heyworkly/core');
    expect(core.createEventBus).toBeDefined();
  });

  it('should export model-router classes', async () => {
    const { OpenRouterClient, CostTracker, ModelSelector } = await import(
      '@heyworkly/model-router'
    );
    expect(OpenRouterClient).toBeDefined();
    expect(CostTracker).toBeDefined();
    expect(ModelSelector).toBeDefined();
  });

  it('should export security classes', async () => {
    const { PermissionManager, AuditLogger } = await import('@heyworkly/security');
    expect(PermissionManager).toBeDefined();
    expect(AuditLogger).toBeDefined();
  });

  it('should export prompt system', async () => {
    const { PromptAssembler } = await import('@heyworkly/prompt-system');
    expect(PromptAssembler).toBeDefined();
  });
});
