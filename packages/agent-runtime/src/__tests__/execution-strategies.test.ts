import { describe, it, expect } from 'vitest';
import { ExecutionStrategyRegistry, RuleBasedStrategy } from '../execution-strategies.js';

describe('ExecutionStrategyRegistry', () => {
  it('should register and retrieve strategies', () => {
    const registry = new ExecutionStrategyRegistry();
    registry.register(new RuleBasedStrategy('file-organize', { rules: [{ match: '*.pdf', action: 'move', destination: 'Docs/' }] }));
    expect(registry.get('file-organize')).toBeDefined();
  });

  it('should execute rule-based strategy', async () => {
    const strategy = new RuleBasedStrategy('sort', { rules: [{ match: '*.pdf', action: 'move', destination: 'Docs/' }, { match: '*.jpg', action: 'move', destination: 'Images/' }] });
    const result = await strategy.execute({ files: ['report.pdf', 'photo.jpg', 'readme.txt'] });
    expect(result.actions).toHaveLength(2);
    expect(result.unmatched).toEqual(['readme.txt']);
  });

  it('should list for LLM context', () => {
    const registry = new ExecutionStrategyRegistry();
    registry.register(new RuleBasedStrategy('a', { rules: [] }));
    registry.register(new RuleBasedStrategy('b', { rules: [] }));
    expect(registry.listForLLM()).toHaveLength(2);
  });

  it('should support hardcoded strategies', () => {
    const registry = new ExecutionStrategyRegistry();
    registry.registerHardcoded('path-check', (p: unknown) => !(p as string).includes('/etc'));
    expect(registry.getHardcoded('path-check')!('/home/user')).toBe(true);
    expect(registry.getHardcoded('path-check')!('/etc/passwd')).toBe(false);
  });
});
