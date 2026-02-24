import { describe, it, expect } from 'vitest';
import { PromptAssembler } from '../assembler.js';
import type { PromptAssemblyContext } from '../types.js';

function createTestContext(overrides: Partial<PromptAssemblyContext> = {}): PromptAssemblyContext {
  return {
    mode: 'full',
    agent: {
      id: 'agent-1',
      name: 'Test Agent',
      description: 'A test agent',
      avatar: 'bot',
      operators: ['mcp', 'filesystem'],
      mcpServers: ['gmail'],
      skills: ['email-triage'],
      securityTier: 2,
      budgetPerTask: 0.5,
      triggers: [],
    },
    runtime: {
      os: 'macOS 15.3',
      appVersion: '0.1.0',
      currentModel: 'claude-sonnet-4-6',
      currentTime: 'Monday Feb 23, 2026 3:14 PM',
      timezone: 'PST',
      workspace: '/Users/test',
    },
    connectedMCPServers: [
      {
        name: 'gmail',
        connected: true,
        tools: [
          { name: 'list_unread', description: 'List unread emails' },
          { name: 'send', description: 'Send an email' },
        ],
      },
    ],
    availableOperators: [
      {
        type: 'filesystem',
        name: 'Filesystem',
        available: true,
        actions: [
          { name: 'read_file', description: 'Read a file' },
          { name: 'write_file', description: 'Write a file' },
        ],
      },
    ],
    skills: [
      {
        name: 'email-triage',
        description: 'Categorize and respond to emails',
        version: '1.0.0',
        author: 'HeyWorkly',
        category: 'email',
        tags: ['email', 'triage'],
      },
    ],
    reflexionInsights: [
      {
        id: 'insight-1',
        taskType: 'email',
        failureDescription: 'Failed to paginate',
        insight: 'Gmail API returns max 100 results per page. Use pagination.',
        createdAt: Date.now() - 86400000,
        useCount: 2,
      },
    ],
    userPreferences: { style: 'concise' },
    securityPolicy: {
      tier: 2,
      allowedSites: ['mail.google.com'],
      blockedSites: [],
      allowedPaths: ['/Users/test/Documents'],
      blockedPaths: [],
      allowedCommands: ['ls'],
      blockedCommands: ['rm', 'sudo'],
      maxActionsPerMinute: 30,
      requireApproval: false,
    },
    budgetRemaining: { dailyRemaining: 4.67, perTaskRemaining: 0.45, monthlyRemaining: 89.33 },
    ...overrides,
  };
}

describe('PromptAssembler', () => {
  const assembler = new PromptAssembler();

  it('should assemble a full system prompt with all sections', () => {
    const ctx = createTestContext();
    const messages = assembler.assemble(ctx);

    expect(messages).toHaveLength(1);
    expect(messages[0].role).toBe('system');

    const content = messages[0].content as string;
    expect(content).toContain('HeyWorkly');
    expect(content).toContain('macOS 15.3');
    expect(content).toContain('TIER 2');
    expect(content).toContain('Filesystem Operator');
    expect(content).toContain('gmail.list_unread');
    expect(content).toContain('email-triage');
    expect(content).toContain('Gmail API returns max 100');
    expect(content).toContain('Assess complexity');
    expect(content).toContain('PLAN -> GROUND -> EXECUTE -> VERIFY');
    // New sections
    expect(content).toContain('Tool Calling Protocol');
    expect(content).toContain('Following Conventions');
    expect(content).toContain('Task Management');
    expect(content).toContain('Computer Use Protocol');
    expect(content).toContain('Communication Style');
  });

  it('should assemble a minimal prompt for sub-agents', () => {
    const ctx = createTestContext({ mode: 'minimal' });
    const messages = assembler.assemble(ctx);
    const content = messages[0].content as string;

    expect(content).toContain('HeyWorkly');
    expect(content).toContain('TIER 2');
    expect(content).toContain('Filesystem Operator');
    expect(content).toContain('Tool Calling Protocol');
    expect(content).toContain('Communication Style');
    // These should NOT be in minimal mode
    expect(content).not.toContain('Assess complexity');
    expect(content).not.toContain('email-triage');
    expect(content).not.toContain('Gmail API returns max 100');
    expect(content).not.toContain('Computer Use Protocol');
    expect(content).not.toContain('Following Conventions');
  });

  it('should include deep planning in planning mode', () => {
    const ctx = createTestContext({ mode: 'planning' });
    const messages = assembler.assemble(ctx);
    const content = messages[0].content as string;

    expect(content).toContain('deep planning mode');
    expect(content).toContain('Assess complexity');
    expect(content).toContain('PLAN -> GROUND -> EXECUTE -> VERIFY');
    expect(content).toContain('Tool Calling Protocol');
    expect(content).toContain('Computer Use Protocol');
  });

  it('should handle empty tools and skills gracefully', () => {
    const ctx = createTestContext({
      connectedMCPServers: [],
      availableOperators: [],
      skills: [],
      reflexionInsights: [],
      userPreferences: {},
    });
    const messages = assembler.assemble(ctx);
    const content = messages[0].content as string;

    expect(content).toContain('HeyWorkly');
    expect(content).toContain('No skills');
    expect(content).toContain('No stored insights');
    expect(content).toContain('No tools are currently available');
  });

  it('assembleText should return string directly', () => {
    const ctx = createTestContext();
    const text = assembler.assembleText(ctx);
    expect(typeof text).toBe('string');
    expect(text.length).toBeGreaterThan(500);
  });

  it('should include active skill instructions when provided', () => {
    const ctx = createTestContext({
      activeSkill: {
        name: 'email-triage',
        instructions: 'Categorize emails into urgent, action-needed, fyi, spam.',
        operators: ['mcp'],
        parameters: { maxEmails: 20 },
      },
    });
    const messages = assembler.assemble(ctx);
    const content = messages[0].content as string;

    expect(content).toContain('Active Skill: email-triage');
    expect(content).toContain('Categorize emails into urgent');
    expect(content).toContain('maxEmails');
  });

  it('should produce well-structured output with section separators', () => {
    const ctx = createTestContext();
    const text = assembler.assembleText(ctx);
    const sections = text.split('---');
    expect(sections.length).toBeGreaterThan(8);
  });
});
