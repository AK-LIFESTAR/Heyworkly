import type { AgentPlan, AgentStep, OperatorType, RiskLevel } from '@heyworkly/core';
import type { ToolDefinition, RoutedToolSet } from './tool-router.js';
import type { CachedPlan } from './planning-cache.js';
import type { ReflexionInsight } from '@heyworkly/core';

export interface AvailableAgent {
  id: string;
  name: string;
  description: string;
  operators: string[];
  skills: string[];
}

export interface PlannerContext {
  userIntent: string;
  availableTools: RoutedToolSet;
  reflexionInsights: ReflexionInsight[];
  cachedPlan?: CachedPlan;
  securityTier: 0 | 1 | 2 | 3;
  availableAgents?: AvailableAgent[];
}

export interface PlannerResult {
  plan: AgentPlan;
  reasoning: string;
  usedCache: boolean;
}

type LLMPlanCall = (prompt: string) => Promise<string>;

export class Planner {
  constructor(private llmCall: LLMPlanCall) {}

  async createPlan(context: PlannerContext): Promise<PlannerResult> {
    if (context.cachedPlan) {
      return this.fromCachedPlan(context.cachedPlan, context.userIntent);
    }

    const prompt = this.buildPlanPrompt(context);
    const llmResponse = await this.llmCall(prompt);
    const plan = this.parsePlan(llmResponse, context.userIntent);

    return { plan, reasoning: llmResponse, usedCache: false };
  }

  private fromCachedPlan(cached: CachedPlan, userIntent: string): PlannerResult {
    const steps: AgentStep[] = cached.steps.map((cs, i) => ({
      id: `step-${i}`,
      description: `${cs.tool}(${JSON.stringify(cs.params)})`,
      operator: cs.operator as OperatorType,
      tool: cs.tool,
      executionStrategy: 'rule_based',
      groundingStrategy: 'textual',
      params: cs.params,
      verifyWith: 'schema',
      riskLevel: 'low',
      reversible: true,
      maxRetries: 2,
      status: 'pending',
    }));

    const plan: AgentPlan = {
      id: `plan-${Date.now()}`,
      goal: userIntent,
      reasoning: 'Reused from planning cache',
      steps,
      checkpoints: [],
      reflexionMemory: [],
      planningCacheHit: true,
      adaptivePlanVersion: 1,
      createdAt: Date.now(),
    };

    return { plan, reasoning: 'Cache hit', usedCache: true };
  }

  parsePlan(llmResponse: string, userIntent: string): AgentPlan {
    const lines = llmResponse.split('\n').filter((l) => l.trim());
    const steps: AgentStep[] = [];
    let stepIdx = 0;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) continue;

      const step = this.parseStepLine(trimmed, stepIdx);
      if (step) {
        steps.push(step);
        stepIdx++;
      }
    }

    if (steps.length === 0) {
      steps.push({
        id: 'step-0',
        description: userIntent,
        operator: 'shell',
        executionStrategy: 'ai_workflow',
        groundingStrategy: 'textual',
        params: { intent: userIntent },
        verifyWith: 'schema',
        riskLevel: 'low',
        reversible: false,
        maxRetries: 2,
        status: 'pending',
      });
    }

    return {
      id: `plan-${Date.now()}`,
      goal: userIntent,
      reasoning: llmResponse,
      steps,
      checkpoints: steps.filter((_, i) => i % 3 === 0).map((s) => s.id),
      reflexionMemory: [],
      planningCacheHit: false,
      adaptivePlanVersion: 1,
      createdAt: Date.now(),
    };
  }

  private parseStepLine(line: string, idx: number): AgentStep | null {
    const numbered = line.match(/^\d+[\.\)]\s*(.+)/);
    const content = numbered ? numbered[1] : line;
    if (content.length < 3) return null;

    const delegateMatch = content.match(/DELEGATE_TO=(\S+):\s*(.+)/);
    if (delegateMatch) {
      return {
        id: `step-${idx}`,
        description: delegateMatch[2].trim(),
        operator: 'shell',
        executionStrategy: 'ai_workflow',
        groundingStrategy: 'textual',
        params: { raw: delegateMatch[2].trim() },
        delegateTo: delegateMatch[1],
        verifyWith: 'schema',
        riskLevel: 'medium',
        reversible: false,
        maxRetries: 1,
        status: 'pending',
      };
    }

    const operator = this.inferOperator(content);
    const riskLevel = this.inferRisk(content);

    return {
      id: `step-${idx}`,
      description: content,
      operator,
      executionStrategy: 'ai_workflow',
      groundingStrategy: 'textual',
      params: { raw: content },
      verifyWith: 'schema',
      riskLevel,
      reversible: operator === 'filesystem',
      maxRetries: riskLevel === 'critical' ? 0 : 2,
      status: 'pending',
    };
  }

  private inferOperator(text: string): OperatorType {
    const lower = text.toLowerCase();
    if (lower.includes('file') || lower.includes('read') || lower.includes('write') || lower.includes('folder') || lower.includes('directory')) return 'filesystem';
    if (lower.includes('browse') || lower.includes('navigate') || lower.includes('click') || lower.includes('web') || lower.includes('url')) return 'browser';
    if (lower.includes('run') || lower.includes('command') || lower.includes('execute') || lower.includes('script') || lower.includes('terminal')) return 'shell';
    return 'shell';
  }

  private inferRisk(text: string): RiskLevel {
    const lower = text.toLowerCase();
    if (lower.includes('delete') || lower.includes('remove') || lower.includes('drop')) return 'high';
    if (lower.includes('modify') || lower.includes('update') || lower.includes('write') || lower.includes('send')) return 'medium';
    return 'low';
  }

  private buildPlanPrompt(context: PlannerContext): string {
    const toolList = context.availableTools.tools
      .map((t) => `- ${t.name}: ${t.description} [${t.operator}] risk=${t.riskLevel}`)
      .join('\n');

    const insights = context.reflexionInsights.length
      ? `\nLessons from past failures:\n${context.reflexionInsights.map((i) => `- ${i.insight}`).join('\n')}`
      : '';

    const agentSection = context.availableAgents?.length
      ? [
          '',
          'AVAILABLE AGENTS FOR DELEGATION:',
          ...context.availableAgents.map((a) =>
            `- ${a.id} (${a.name}): ${a.description} [operators: ${a.operators.join(', ')}] [skills: ${a.skills.join(', ')}]`,
          ),
          '',
          'If a step requires capabilities outside your tools, you may delegate to a specialist agent.',
          'Mark delegation steps with: DELEGATE_TO=<agent_id>: <task description>',
        ].join('\n')
      : '';

    return [
      `Create a step-by-step plan to accomplish this task.`,
      ``,
      `TASK: ${context.userIntent}`,
      ``,
      `AVAILABLE TOOLS:`,
      toolList,
      insights,
      agentSection,
      ``,
      `Output a numbered list of steps. Each step should be a single action.`,
      `Consider risk levels and mark dangerous operations.`,
    ].join('\n');
  }
}
