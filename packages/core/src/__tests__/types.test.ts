import { describe, it, expect } from 'vitest';
import type { AgentConfig, AgentStep, SecurityPolicy, HeyWorklyEvent } from '../index.js';

describe('Core Types', () => {
  it('should create a valid AgentConfig', () => {
    const config: AgentConfig = {
      id: 'agent-1',
      name: 'Email Agent',
      description: 'Triages email',
      avatar: 'mail',
      operators: ['mcp', 'browser'],
      mcpServers: ['gmail'],
      skills: ['email-triage'],
      securityTier: 2,
      allowedSites: ['mail.google.com'],
      allowedPaths: ['~/Documents/emails'],
      budgetPerTask: 0.25,
      triggers: [{ type: 'schedule', config: { cron: '0 7 * * *' } }],
    };
    expect(config.name).toBe('Email Agent');
    expect(config.securityTier).toBe(2);
  });

  it('should create a valid AgentStep', () => {
    const step: AgentStep = {
      id: 'step-1',
      description: 'Fetch unread emails',
      operator: 'mcp',
      executionStrategy: 'ai_workflow',
      groundingStrategy: 'auto',
      params: { server: 'gmail', tool: 'list_unread' },
      verifyWith: 'api-response',
      riskLevel: 'low',
      reversible: true,
      maxRetries: 3,
      status: 'pending',
    };
    expect(step.operator).toBe('mcp');
    expect(step.status).toBe('pending');
  });

  it('should create a valid SecurityPolicy', () => {
    const policy: SecurityPolicy = {
      tier: 2,
      allowedSites: ['*.google.com'],
      blockedSites: [],
      allowedPaths: ['/Users/test/Documents'],
      blockedPaths: ['/etc', '/usr'],
      allowedCommands: ['ls', 'cat'],
      blockedCommands: ['rm', 'sudo'],
      maxActionsPerMinute: 30,
      requireApproval: false,
    };
    expect(policy.tier).toBe(2);
    expect(policy.requireApproval).toBe(false);
  });

  it('should create a valid HeyWorklyEvent', () => {
    const event: HeyWorklyEvent = {
      type: 'agent:started',
      timestamp: Date.now(),
      agentId: 'agent-1',
      runId: 'run-1',
      data: { goal: 'Triage email' },
    };
    expect(event.type).toBe('agent:started');
  });
});
