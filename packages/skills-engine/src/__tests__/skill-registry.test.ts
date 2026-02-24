import { describe, it, expect } from 'vitest';
import { SkillRegistry } from '../skill-registry.js';
import type { ParsedSkill } from '../types.js';

function makeSkill(overrides: Partial<ParsedSkill> = {}): ParsedSkill {
  return {
    name: 'test-skill',
    description: 'A test skill',
    version: '1.0.0',
    author: 'test',
    category: 'general',
    tags: [],
    operators: [],
    mcpServers: [],
    securityTier: 1,
    triggers: ['manual'],
    parameters: [],
    instructions: 'Do the thing',
    filePath: '/test/SKILL.md',
    source: 'bundled',
    enabled: true,
    ...overrides,
  };
}

describe('SkillRegistry', () => {
  it('should register and retrieve skills', () => {
    const registry = new SkillRegistry();
    registry.register(makeSkill({ name: 'email-triage' }));
    registry.register(makeSkill({ name: 'file-organizer' }));
    expect(registry.size()).toBe(2);
    expect(registry.get('email-triage')).toBeDefined();
  });

  it('should search by category', () => {
    const registry = new SkillRegistry();
    registry.register(makeSkill({ name: 'a', category: 'email' }));
    registry.register(makeSkill({ name: 'b', category: 'file' }));
    registry.register(makeSkill({ name: 'c', category: 'email' }));
    expect(registry.search({ category: 'email' })).toHaveLength(2);
  });

  it('should search by query', () => {
    const registry = new SkillRegistry();
    registry.register(makeSkill({ name: 'email-triage', description: 'Categorize emails' }));
    registry.register(makeSkill({ name: 'file-org', description: 'Organize files' }));
    expect(registry.search({ query: 'email' })).toHaveLength(1);
  });

  it('should enable/disable skills', () => {
    const registry = new SkillRegistry();
    registry.register(makeSkill({ name: 'test' }));
    registry.disable('test');
    expect(registry.getEnabled()).toHaveLength(0);
    registry.enable('test');
    expect(registry.getEnabled()).toHaveLength(1);
  });

  it('should filter by operator', () => {
    const registry = new SkillRegistry();
    registry.register(makeSkill({ name: 'a', operators: ['mcp', 'filesystem'] }));
    registry.register(makeSkill({ name: 'b', operators: ['browser'] }));
    expect(registry.search({ operator: 'mcp' })).toHaveLength(1);
  });

  it('should list categories', () => {
    const registry = new SkillRegistry();
    registry.register(makeSkill({ name: 'a', category: 'email' }));
    registry.register(makeSkill({ name: 'b', category: 'file' }));
    registry.register(makeSkill({ name: 'c', category: 'email' }));
    expect(registry.getCategories()).toEqual(expect.arrayContaining(['email', 'file']));
  });
});
