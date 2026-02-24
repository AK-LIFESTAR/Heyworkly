import { describe, it, expect } from 'vitest';
import { CostTracker, ModelSelector } from '@heyworkly/model-router';
import { Planner, ToolRouter, AgentRegistry, MultiAgentSupervisor } from '@heyworkly/agent-runtime';
import { SkillParser, SkillRegistry, SkillMatcher } from '@heyworkly/skills-engine';
import { PromptAssembler } from '@heyworkly/prompt-system';
import { PermissionManager } from '@heyworkly/security';

describe('E2E Smoke Tests', () => {
  describe('CostTracker budget enforcement', () => {
    it('allows execution within budget', () => {
      const tracker = new CostTracker({ daily: 5, perTask: 1, monthly: 100 });
      expect(tracker.isWithinBudget('task-1', 0.50)).toBe(true);
    });

    it('blocks execution when per-task budget exceeded', () => {
      const tracker = new CostTracker({ daily: 5, perTask: 0.10, monthly: 100 });
      tracker.recordUsage('task-1', 'test-model', 0.08);
      expect(tracker.isWithinBudget('task-1', 0.05)).toBe(false);
    });

    it('blocks execution when daily budget exceeded', () => {
      const tracker = new CostTracker({ daily: 0.10, perTask: 5, monthly: 100 });
      tracker.recordUsage('task-1', 'test-model', 0.09);
      expect(tracker.isWithinBudget('task-2', 0.02)).toBe(false);
    });

    it('tracks cost breakdown by model', () => {
      const tracker = new CostTracker({ daily: 10, perTask: 5, monthly: 100 });
      tracker.recordUsage('t1', 'gpt-4o', 0.03);
      tracker.recordUsage('t2', 'claude-sonnet', 0.05);
      tracker.recordUsage('t3', 'gpt-4o', 0.02);
      const bd = tracker.getCostBreakdown();
      expect(bd['gpt-4o']).toBeCloseTo(0.05);
      expect(bd['claude-sonnet']).toBeCloseTo(0.05);
    });
  });

  describe('ModelSelector', () => {
    it('selects model for different task types', () => {
      const selector = new ModelSelector(
        {
          planning: 'anthropic/claude-sonnet-4-6',
          execution: 'openai/gpt-4o',
          vision: 'openai/gpt-4o',
          coding: 'anthropic/claude-sonnet-4-6',
          conversation: 'openai/gpt-4o-mini',
          research: 'google/gemini-2.5-pro',
        },
        ['openai/gpt-4o', 'anthropic/claude-sonnet-4-6'],
      );
      expect(selector.getModelForTask('planning')).toBe('anthropic/claude-sonnet-4-6');
      expect(selector.getModelForTask('execution')).toBe('openai/gpt-4o');
      expect(selector.getModelForTask('conversation')).toBe('openai/gpt-4o-mini');
    });
  });

  describe('ToolRouter', () => {
    const makeTool = (name: string, operator: string, readOnly = true) => ({
      name,
      description: `${name} tool`,
      operator: operator as any,
      riskLevel: 'low' as const,
      readOnly,
      cacheable: false,
      inputSchema: {},
    });

    it('registers and retrieves tools', () => {
      const router = new ToolRouter();
      router.registerTools([makeTool('read_file', 'filesystem')]);
      const tools = router.getAllTools();
      expect(tools).toHaveLength(1);
      expect(tools[0].name).toBe('read_file');
    });

    it('filters tools by operator', () => {
      const router = new ToolRouter();
      router.registerTools([makeTool('read_file', 'filesystem'), makeTool('run_cmd', 'shell', false)]);
      expect(router.getToolsByOperator('filesystem')).toHaveLength(1);
      expect(router.getToolsByOperator('shell')).toHaveLength(1);
    });

    it('removes tools by name', () => {
      const router = new ToolRouter();
      router.registerTools([makeTool('test_tool', 'mcp')]);
      router.removeTool('test_tool', 'mcp');
      expect(router.getAllTools()).toHaveLength(0);
    });
  });

  describe('AgentRegistry + MultiAgentSupervisor', () => {
    it('registers agents and finds best match', () => {
      const registry = new AgentRegistry();
      registry.register({
        id: 'dev',
        name: 'Developer',
        description: 'Code and devops',
        operators: ['shell', 'filesystem'],
        skills: ['github'],
        securityTier: 2,
        maxConcurrency: 3,
      });
      registry.register({
        id: 'browser',
        name: 'Browser Agent',
        description: 'Web automation',
        operators: ['browser'],
        skills: ['scraping'],
        securityTier: 1,
        maxConcurrency: 1,
      });
      const best = registry.findBestAgent(['shell'], ['github'], 'commit code');
      expect(best).not.toBeNull();
      expect(best!.agent.id).toBe('dev');
    });

    it('delegates tasks between agents', async () => {
      const registry = new AgentRegistry();
      registry.register({
        id: 'parent',
        name: 'Parent',
        description: 'Orchestrator',
        operators: ['shell'],
        skills: [],
        securityTier: 2,
        maxConcurrency: 3,
      });
      registry.register({
        id: 'child',
        name: 'Child',
        description: 'Specialist',
        operators: ['browser'],
        skills: ['web'],
        securityTier: 2,
        maxConcurrency: 1,
      });

      const supervisor = new MultiAgentSupervisor(registry, async (_agentId, task) => {
        return { reply: `Completed: ${task}`, costUsd: 0.01 };
      });

      const result = await supervisor.delegate({
        parentAgentId: 'parent',
        parentRunId: 'run-1',
        targetAgentId: 'child',
        task: 'Open browser',
        context: { parentGoal: 'test', relevantData: {} },
        securityCeiling: 2,
      });

      expect(result.success).toBe(true);
      expect(result.result).toContain('Completed');
    });
  });

  describe('Planner', () => {
    it('parses a numbered plan from LLM output', () => {
      const planner = new Planner(async (prompt) => prompt);
      const plan = planner.parsePlan(
        '1. Read the file at /tmp/test.txt\n2. Modify the contents\n3. Write the updated file',
        'Update a file',
      );
      expect(plan.steps).toHaveLength(3);
      expect(plan.steps[0].description).toContain('Read the file');
      expect(plan.steps[0].operator).toBe('filesystem');
    });

    it('parses delegation steps', () => {
      const planner = new Planner(async (prompt) => prompt);
      const plan = planner.parsePlan(
        '1. Gather requirements\n2. DELEGATE_TO=browser-agent: Navigate to the docs site\n3. Compile results',
        'Research task',
      );
      expect(plan.steps).toHaveLength(3);
      expect(plan.steps[1].delegateTo).toBe('browser-agent');
    });
  });

  describe('Skills pipeline', () => {
    it('parses a SKILL.md and registers it', () => {
      const parser = new SkillParser();
      const skill = parser.parse(
        '---\nname: Test Skill\ndescription: A test\ncategory: testing\ntags: test, smoke\noperators: shell\n---\nDo the thing.',
        '/tmp/test-skill/SKILL.md',
        'bundled',
      );
      expect(skill.name).toBe('Test Skill');
      expect(skill.category).toBe('testing');

      const registry = new SkillRegistry();
      registry.register(skill);
      expect(registry.getAll()).toHaveLength(1);
      expect(registry.getEnabled()).toHaveLength(1);
    });

    it('SkillMatcher matches skills by keyword overlap', () => {
      const parser = new SkillParser();
      const skill = parser.parse(
        '---\nname: GitHub Automation\ndescription: Automate GitHub operations\ncategory: devops\ntags: github, git, code\noperators: shell\n---\nCreate PRs and manage issues on GitHub.',
        '/tmp/github/SKILL.md',
        'bundled',
      );
      const registry = new SkillRegistry();
      registry.register(skill);
      const matcher = new SkillMatcher();
      const match = matcher.match('automate github pull requests', registry.getEnabled());
      expect(match).not.toBeNull();
    });
  });

  describe('PromptAssembler', () => {
    it('assembles a prompt with all sections', () => {
      const assembler = new PromptAssembler();
      const prompt = assembler.assembleText({
        mode: 'full',
        agent: {
          id: 'test-agent',
          name: 'Test Agent',
          description: 'Smoke test agent',
          avatar: 'bot',
          operators: ['filesystem', 'shell'],
          mcpServers: [],
          skills: [],
          securityTier: 2,
          budgetPerTask: 0.5,
          triggers: [],
        },
        runtime: {
          os: 'macOS 15',
          appVersion: '0.1.0',
          currentModel: 'test-model',
          currentTime: 'Monday Feb 23, 2026',
          timezone: 'UTC',
          workspace: '/tmp/test',
        },
        connectedMCPServers: [],
        availableOperators: [
          { type: 'filesystem', status: 'active', tools: [{ name: 'read_file', description: 'Read a file' }] },
        ],
        skills: [],
        reflexionInsights: [],
        userPreferences: {},
        securityPolicy: {
          tier: 2,
          allowedSites: [],
          blockedSites: [],
          allowedPaths: [],
          blockedPaths: [],
          allowedCommands: [],
          blockedCommands: [],
          maxActionsPerMinute: 60,
          requireApproval: false,
        },
        budgetRemaining: { dailyRemaining: 4.5, perTaskRemaining: 0.5, monthlyRemaining: 95 },
      });
      expect(prompt).toContain('HeyWorkly');
      expect(prompt.length).toBeGreaterThan(200);
    });
  });

  describe('PermissionManager', () => {
    it('blocks write ops in tier 0 (read-only)', () => {
      const pm = new PermissionManager({
        tier: 0,
        allowedSites: [],
        blockedSites: [],
        allowedPaths: ['/tmp'],
        blockedPaths: [],
        allowedCommands: [],
        blockedCommands: [],
        maxActionsPerMinute: 60,
        requireApproval: true,
      });
      expect(pm.canExecute('filesystem', 'read', '/tmp/foo.txt')).toBe(true);
      expect(pm.canExecute('filesystem', 'write', '/tmp/foo.txt')).toBe(false);
      expect(pm.canExecute('shell', 'execute', 'ls')).toBe(false);
    });

    it('allows everything in tier 3', () => {
      const pm = new PermissionManager({
        tier: 3,
        allowedSites: [],
        blockedSites: [],
        allowedPaths: [],
        blockedPaths: [],
        allowedCommands: [],
        blockedCommands: [],
        maxActionsPerMinute: 120,
        requireApproval: false,
      });
      expect(pm.canExecute('filesystem', 'write', '/tmp/foo.txt')).toBe(true);
      expect(pm.canExecute('shell', 'execute', 'rm -rf /')).toBe(true);
    });
  });
});
