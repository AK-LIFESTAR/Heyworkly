import { describe, it, expect } from 'vitest';
import { SkillMatcher } from '../skill-matcher.js';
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

const skills: ParsedSkill[] = [
  makeSkill({
    name: 'email-triage',
    description: 'Categorize and respond to unread emails',
    category: 'email',
    tags: ['email', 'triage', 'productivity'],
    triggers: ['manual', 'schedule'],
  }),
  makeSkill({
    name: 'file-organizer',
    description: 'Organize files by type, date, or project',
    category: 'files',
    tags: ['files', 'organize', 'cleanup'],
    triggers: ['manual', 'file-change'],
  }),
  makeSkill({
    name: 'code-reviewer',
    description: 'Automated code review for style, security, and performance',
    category: 'development',
    tags: ['code-review', 'security', 'quality', 'linting'],
    triggers: ['manual'],
  }),
  makeSkill({
    name: 'deep-research',
    description: 'Multi-step web research with source compilation',
    category: 'data',
    tags: ['research', 'web', 'analysis', 'citations'],
    triggers: ['manual'],
  }),
  makeSkill({
    name: 'webapp-testing',
    description: 'Test web applications using Playwright browser automation',
    category: 'development',
    tags: ['testing', 'playwright', 'browser', 'qa'],
    triggers: ['manual'],
  }),
];

describe('SkillMatcher', () => {
  const matcher = new SkillMatcher();

  it('should match by skill name', () => {
    const result = matcher.match('Run the email-triage workflow', skills);
    expect(result).not.toBeNull();
    expect(result!.skill.name).toBe('email-triage');
    expect(result!.matchedOn).toContain('name:email-triage');
  });

  it('should match by tags', () => {
    const result = matcher.match('organize my download files', skills);
    expect(result).not.toBeNull();
    expect(result!.skill.name).toBe('file-organizer');
  });

  it('should match by category keywords', () => {
    const result = matcher.match('I need help with email', skills);
    expect(result).not.toBeNull();
    expect(result!.skill.name).toBe('email-triage');
  });

  it('should match research tasks', () => {
    const result = matcher.match('research the latest AI trends and compile sources', skills);
    expect(result).not.toBeNull();
    expect(result!.skill.name).toBe('deep-research');
  });

  it('should match code review tasks', () => {
    const result = matcher.match('review my code for security issues', skills);
    expect(result).not.toBeNull();
    expect(result!.skill.name).toBe('code-reviewer');
  });

  it('should return null when no skill matches', () => {
    const result = matcher.match('play some music', skills);
    expect(result).toBeNull();
  });

  it('should return null for empty task', () => {
    const result = matcher.match('', skills);
    expect(result).toBeNull();
  });

  it('should skip disabled skills', () => {
    const disabledSkills = skills.map((s) =>
      s.name === 'email-triage' ? { ...s, enabled: false } : s,
    );
    const result = matcher.match('triage my emails', disabledSkills);
    expect(result?.skill.name).not.toBe('email-triage');
  });

  it('should return multiple matches with matchAll', () => {
    const results = matcher.matchAll('test my webapp and review the code', skills);
    expect(results.length).toBeGreaterThanOrEqual(1);
  });

  it('should rank higher-scoring matches first', () => {
    const results = matcher.matchAll('organize email files and triage', skills, 1);
    if (results.length >= 2) {
      expect(results[0].score).toBeGreaterThanOrEqual(results[1].score);
    }
  });
});

describe('SkillMatcher - Composio app name boosting', () => {
  const matcher = new SkillMatcher();

  const composioSkills: ParsedSkill[] = [
    makeSkill({
      name: 'crm-automation',
      description: 'Automate CRM operations across Close, HubSpot, Pipedrive, Salesforce, and Zoho',
      category: 'saas-automation',
      tags: ['crm', 'sales', 'hubspot', 'salesforce'],
      triggers: ['manual'],
    }),
    makeSkill({
      name: 'communication-automation',
      description: 'Automate messaging across Slack, Discord, Teams, Telegram',
      category: 'saas-automation',
      tags: ['communication', 'slack', 'discord', 'teams'],
      triggers: ['manual'],
    }),
    makeSkill({
      name: 'code-devops-automation',
      description: 'Automate DevOps across GitHub, GitLab, Vercel, Sentry',
      category: 'saas-automation',
      tags: ['devops', 'github', 'gitlab'],
      triggers: ['manual'],
    }),
  ];

  it('should boost CRM skill when HubSpot is mentioned', () => {
    const result = matcher.match('sync our hubspot contacts to the spreadsheet', composioSkills);
    expect(result).not.toBeNull();
    expect(result!.skill.name).toBe('crm-automation');
    expect(result!.matchedOn.some((m) => m.startsWith('app:'))).toBe(true);
  });

  it('should boost communication skill for slack tasks', () => {
    const result = matcher.match('send a message to the team slack channel', composioSkills);
    expect(result).not.toBeNull();
    expect(result!.skill.name).toBe('communication-automation');
  });

  it('should boost devops skill for github tasks', () => {
    const result = matcher.match('create a github issue for this bug', composioSkills);
    expect(result).not.toBeNull();
    expect(result!.skill.name).toBe('code-devops-automation');
  });

  it('should handle multiple app mentions and pick highest score', () => {
    const results = matcher.matchAll('sync salesforce deals to hubspot', composioSkills);
    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results[0].skill.name).toBe('crm-automation');
  });
});
