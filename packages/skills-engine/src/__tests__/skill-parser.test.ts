import { describe, it, expect } from 'vitest';
import { SkillParser } from '../skill-parser.js';

const SAMPLE_SKILL = `---
name: email-triage
description: Categorize and respond to unread emails
version: 1.0.0
author: HeyWorkly
category: email
tags: [email, triage, productivity]
operators: [mcp]
mcpServers: [gmail]
securityTier: 1
triggers: [manual, schedule]
successRate: 82%
---
# Email Triage

## Instructions
1. List unread emails (max: {{maxEmails}})
2. Categorize each as: urgent, action-needed, fyi, spam
3. Draft replies for urgent emails
`;

describe('SkillParser', () => {
  const parser = new SkillParser();

  it('should parse SKILL.md with frontmatter', () => {
    const skill = parser.parse(SAMPLE_SKILL, '/skills/email-triage/SKILL.md');
    expect(skill.name).toBe('email-triage');
    expect(skill.description).toBe('Categorize and respond to unread emails');
    expect(skill.version).toBe('1.0.0');
    expect(skill.category).toBe('email');
    expect(skill.securityTier).toBe(1);
    expect(skill.successRate).toBe('82%');
  });

  it('should parse operators and mcpServers as arrays', () => {
    const skill = parser.parse(SAMPLE_SKILL, '/test/SKILL.md');
    expect(skill.operators).toEqual(['mcp']);
    expect(skill.mcpServers).toEqual(['gmail']);
  });

  it('should parse tags as array', () => {
    const skill = parser.parse(SAMPLE_SKILL, '/test/SKILL.md');
    expect(skill.tags).toEqual(['email', 'triage', 'productivity']);
  });

  it('should extract instructions body', () => {
    const skill = parser.parse(SAMPLE_SKILL, '/test/SKILL.md');
    expect(skill.instructions).toContain('Email Triage');
    expect(skill.instructions).toContain('Categorize each as');
  });

  it('should throw on invalid format', () => {
    expect(() => parser.parse('no frontmatter here', '/bad.md')).toThrow('Invalid SKILL.md format');
  });

  it('should default missing fields', () => {
    const minimal = `---
name: test
---
Instructions here`;
    const skill = parser.parse(minimal, '/test/SKILL.md');
    expect(skill.version).toBe('1.0.0');
    expect(skill.author).toBe('unknown');
    expect(skill.category).toBe('general');
    expect(skill.operators).toEqual([]);
  });
});
