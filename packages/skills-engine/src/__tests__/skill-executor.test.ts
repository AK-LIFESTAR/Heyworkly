import { describe, it, expect } from 'vitest';
import { SkillExecutor } from '../skill-executor.js';
import type { ParsedSkill } from '../types.js';

function makeSkill(overrides: Partial<ParsedSkill> = {}): ParsedSkill {
  return {
    name: 'test',
    description: 'Test skill',
    version: '1.0.0',
    author: 'test',
    category: 'general',
    tags: [],
    operators: ['mcp'],
    mcpServers: ['gmail'],
    securityTier: 1,
    triggers: ['manual'],
    parameters: [
      { name: 'maxEmails', type: 'number', default: 20 },
      { name: 'label', type: 'string', required: true },
    ],
    instructions: 'List {{maxEmails}} emails and apply label {{label}}',
    filePath: '/test/SKILL.md',
    source: 'bundled',
    enabled: true,
    ...overrides,
  };
}

describe('SkillExecutor', () => {
  const executor = new SkillExecutor();

  it('should prepare context with parameter interpolation', () => {
    const ctx = executor.prepareContext(makeSkill(), { label: 'urgent' });
    expect(ctx.instructions).toBe('List 20 emails and apply label urgent');
    expect(ctx.parameters.maxEmails).toBe(20);
    expect(ctx.parameters.label).toBe('urgent');
  });

  it('should throw on missing required parameter', () => {
    expect(() => executor.prepareContext(makeSkill(), {})).toThrow('Required parameter "label"');
  });

  it('should override default parameters', () => {
    const ctx = executor.prepareContext(makeSkill(), { maxEmails: 50, label: 'spam' });
    expect(ctx.instructions).toBe('List 50 emails and apply label spam');
  });

  it('should generate prompt section', () => {
    const ctx = executor.prepareContext(makeSkill(), { label: 'urgent' });
    const prompt = executor.toPromptSection(ctx);
    expect(prompt).toContain('Active Skill: test');
    expect(prompt).toContain('List 20 emails');
    expect(prompt).toContain('Required Operators: mcp');
    expect(prompt).toContain('Required MCP Servers: gmail');
  });
});
