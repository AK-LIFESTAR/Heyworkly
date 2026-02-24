import { AgentRegistry, type AgentConfig } from './agent-registry.js';
import type { OperatorType } from '@heyworkly/core';

export interface DelegationRequest {
  parentAgentId: string;
  parentRunId: string;
  targetAgentId: string;
  task: string;
  context: SharedContext;
  securityCeiling: 0 | 1 | 2 | 3;
}

export interface DelegationResult {
  success: boolean;
  agentId: string;
  result?: string;
  error?: string;
  costUsd: number;
  durationMs: number;
}

export interface SharedContext {
  parentGoal: string;
  relevantData: Record<string, unknown>;
  conversationSummary?: string;
  constraints?: string[];
}

export type AgenticExecutor = (
  agentId: string,
  task: string,
  context: SharedContext,
  securityTier: 0 | 1 | 2 | 3,
) => Promise<{ reply: string; costUsd: number }>;

const MAX_DELEGATION_DEPTH = 3;

export class MultiAgentSupervisor {
  private registry: AgentRegistry;
  private executor: AgenticExecutor;
  private activeDelegations = new Map<string, DelegationRequest>();
  private delegationDepth = new Map<string, number>();

  constructor(registry: AgentRegistry, executor: AgenticExecutor) {
    this.registry = registry;
    this.executor = executor;
  }

  async delegate(request: DelegationRequest): Promise<DelegationResult> {
    const currentDepth = this.delegationDepth.get(request.parentRunId) ?? 0;
    if (currentDepth >= MAX_DELEGATION_DEPTH) {
      return {
        success: false,
        agentId: request.targetAgentId,
        error: `Max delegation depth (${MAX_DELEGATION_DEPTH}) reached`,
        costUsd: 0,
        durationMs: 0,
      };
    }

    const targetAgent = this.registry.get(request.targetAgentId);
    if (!targetAgent) {
      return {
        success: false,
        agentId: request.targetAgentId,
        error: `Agent "${request.targetAgentId}" not found in registry`,
        costUsd: 0,
        durationMs: 0,
      };
    }

    const effectiveTier = Math.min(request.securityCeiling, targetAgent.securityTier) as 0 | 1 | 2 | 3;

    const delegationId = `del-${Date.now()}-${request.targetAgentId}`;
    this.activeDelegations.set(delegationId, request);
    this.delegationDepth.set(delegationId, currentDepth + 1);

    const startMs = Date.now();

    try {
      const result = await this.executor(
        request.targetAgentId,
        request.task,
        request.context,
        effectiveTier,
      );

      return {
        success: true,
        agentId: request.targetAgentId,
        result: result.reply,
        costUsd: result.costUsd,
        durationMs: Date.now() - startMs,
      };
    } catch (err) {
      return {
        success: false,
        agentId: request.targetAgentId,
        error: err instanceof Error ? err.message : 'Unknown delegation error',
        costUsd: 0,
        durationMs: Date.now() - startMs,
      };
    } finally {
      this.activeDelegations.delete(delegationId);
      this.delegationDepth.delete(delegationId);
    }
  }

  async autoDelegateIfNeeded(
    parentAgentId: string,
    parentRunId: string,
    task: string,
    requiredOperators: OperatorType[],
    requiredSkills: string[],
    context: SharedContext,
    securityCeiling: 0 | 1 | 2 | 3,
  ): Promise<DelegationResult | null> {
    const parentAgent = this.registry.get(parentAgentId);
    if (!parentAgent) return null;

    const canHandle = requiredOperators.every((op) => parentAgent.operators.includes(op));
    if (canHandle) return null;

    const best = this.registry.findBestAgent(requiredOperators, requiredSkills, task, [parentAgentId]);
    if (!best || best.score === 0) return null;

    return this.delegate({
      parentAgentId,
      parentRunId,
      targetAgentId: best.agent.id,
      task,
      context,
      securityCeiling,
    });
  }

  getActiveDelegations(): DelegationRequest[] {
    return [...this.activeDelegations.values()];
  }

  isAgentBusy(agentId: string): boolean {
    return [...this.activeDelegations.values()].some(
      (d) => d.targetAgentId === agentId,
    );
  }
}
