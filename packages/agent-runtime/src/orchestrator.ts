import type { AgentPlan, AgentStep, OperatorResult, OperatorType, ChatMessage, VerificationResult } from '@heyworkly/core';
import { AgentStateMachine } from './state-machine.js';
import { Planner, type PlannerContext } from './planner.js';
import { ToolRouter, type ToolDefinition } from './tool-router.js';
import { Executor, type OperatorCallFn, type StepExecutionResult } from './executor.js';
import { Verifier, type VerifyMethod } from './verifier.js';
import { GroundingRouter } from './grounding-router.js';
import { CircuitBreaker } from './circuit-breaker.js';
import { RetryEngine } from './retry-engine.js';
import { SagaManager } from './saga-manager.js';
import { CheckpointStore } from './checkpoint-store.js';
import { ReflexionMemory } from './reflexion-memory.js';
import { SelfCorrector } from './self-corrector.js';
import { AgentTracer } from './observability.js';
import { ToolResultCache } from './tool-cache.js';
import { PlanningCache } from './planning-cache.js';
import { DriftDetector } from './drift-detector.js';

export type OrchestratorStatus = 'idle' | 'planning' | 'grounding' | 'executing' | 'verifying' | 'self_correcting' | 'awaiting_approval' | 'compensating' | 'completed' | 'failed';

export interface OrchestratorCallbacks {
  onStatusChange: (status: OrchestratorStatus, detail?: string) => void;
  onStepStart: (step: AgentStep, index: number) => void;
  onStepComplete: (step: AgentStep, index: number, result: OperatorResult) => void;
  onPlanReady: (plan: AgentPlan) => void;
  onApprovalNeeded: (step: AgentStep) => Promise<boolean>;
  operatorCall: OperatorCallFn;
  llmCall: (prompt: string) => Promise<string>;
}

export interface OrchestratorResult {
  success: boolean;
  plan: AgentPlan;
  stepResults: StepExecutionResult[];
  totalCostUsd: number;
  durationMs: number;
  error?: string;
}

export class Orchestrator {
  private stateMachine = new AgentStateMachine();
  private planner: Planner;
  private toolRouter = new ToolRouter();
  private executor = new Executor();
  private verifier: Verifier;
  private groundingRouter = new GroundingRouter();
  private circuitBreaker: CircuitBreaker;
  private retryEngine: RetryEngine;
  private sagaManager = new SagaManager();
  private checkpointStore = new CheckpointStore();
  private reflexionMemory = new ReflexionMemory();
  private selfCorrector = new SelfCorrector();
  private tracer = new AgentTracer();
  private toolCache = new ToolResultCache();
  private planningCache = new PlanningCache();
  private driftDetector: DriftDetector;

  constructor(callbacks: Pick<OrchestratorCallbacks, 'llmCall'>) {
    this.planner = new Planner(callbacks.llmCall);
    this.verifier = new Verifier();
    this.circuitBreaker = new CircuitBreaker({
      failureThreshold: 5,
      resetTimeoutMs: 60_000,
      halfOpenMaxAttempts: 2,
    });
    this.retryEngine = new RetryEngine({
      maxRetries: { transient: 3, permanent: 0, degraded: 1, unknown: 1 },
      backoffBaseMs: 500,
      backoffMaxMs: 10_000,
      jitterEnabled: true,
    });
    this.driftDetector = new DriftDetector({ windowSize: 20, alertThreshold: 0.8 });
  }

  registerTools(tools: ToolDefinition[]): void {
    this.toolRouter.registerTools(tools);
  }

  async run(
    userIntent: string,
    operators: OperatorType[],
    callbacks: OrchestratorCallbacks,
  ): Promise<OrchestratorResult> {
    const runId = `run-${Date.now()}`;
    const startTime = Date.now();
    this.stateMachine.reset();
    this.sagaManager.reset();
    this.tracer.clear();

    const rootSpan = this.tracer.startSpan('orchestrator-run', { 'agent.run_id': runId });
    let totalCost = 0;
    const stepResults: StepExecutionResult[] = [];

    try {
      this.stateMachine.transition('task_received');
      callbacks.onStatusChange('planning', 'Creating execution plan...');

      const planSignature = this.planningCache.generateSignature(userIntent, { operators: operators.join(',') });
      const cachedPlan = this.planningCache.lookup(planSignature);

      const toolSet = this.toolRouter.route(userIntent, operators);
      const insights = this.reflexionMemory.getInsights('general');

      const plannerContext: PlannerContext = {
        userIntent,
        availableTools: toolSet,
        reflexionInsights: insights,
        cachedPlan,
        securityTier: 1,
      };

      const planResult = await this.planner.createPlan(plannerContext);
      const plan = planResult.plan;

      this.stateMachine.transition('plan_ready');
      callbacks.onPlanReady(plan);

      for (let i = 0; i < plan.steps.length; i++) {
        const step = plan.steps[i];

        this.stateMachine.transition(this.stateMachine.state === 'grounding' ? 'grounded' : 'plan_ready');
        if (this.stateMachine.state === 'grounding') {
          this.stateMachine.transition('grounded');
        }

        callbacks.onStatusChange('grounding', `Grounding step ${i + 1}: ${step.description}`);
        const grounding = await this.groundingRouter.ground({ step });

        if (step.riskLevel === 'high' || step.riskLevel === 'critical') {
          if (this.stateMachine.canTransition('needs_approval')) {
            this.stateMachine.transition('needs_approval');
            callbacks.onStatusChange('awaiting_approval', step.description);
            const approved = await callbacks.onApprovalNeeded(step);
            if (!approved) {
              this.stateMachine.transition('rejected');
              await this.sagaManager.compensate();
              this.stateMachine.transition('rollback_done');
              callbacks.onStatusChange('failed', 'User rejected step');
              return { success: false, plan, stepResults, totalCostUsd: totalCost, durationMs: Date.now() - startTime, error: 'User rejected step' };
            }
            this.stateMachine.transition('approved');
          }
        }

        if (this.stateMachine.state !== 'executing') {
          if (this.stateMachine.canTransition('grounded')) {
            this.stateMachine.transition('grounded');
          }
        }

        callbacks.onStatusChange('executing', `Step ${i + 1}/${plan.steps.length}: ${step.description}`);

        const execResult = await this.circuitBreaker.call(async () => {
          return this.executor.executeStep(step, i, {
            runId,
            stateMachine: this.stateMachine,
            sagaManager: this.sagaManager,
            checkpointStore: this.checkpointStore,
            tracer: this.tracer,
            operatorCall: callbacks.operatorCall,
            onStepStart: callbacks.onStepStart,
            onStepComplete: callbacks.onStepComplete,
          });
        });

        stepResults.push(execResult);

        this.stateMachine.transition('step_done');
        callbacks.onStatusChange('verifying', `Verifying step ${i + 1}`);

        const verification = await this.verifier.verify(
          step.description,
          execResult.result,
          step.verifyWith as VerifyMethod,
        );

        if (!verification.passed) {
          this.stateMachine.transition('verify_failed');

          const correction = await this.selfCorrector.correct(
            { id: step.id, description: step.description, params: step.params, retryCount: step.retryCount },
            execResult.result,
            verification,
            callbacks.llmCall,
          );

          if (correction.canRetry) {
            step.retryCount = (step.retryCount ?? 0) + 1;
            this.reflexionMemory.addInsight('general', correction.insight);
            this.stateMachine.transition('can_retry');
            i--;
            continue;
          }

          if (correction.unrecoverable) {
            this.stateMachine.transition('unrecoverable');
            await this.sagaManager.compensate();
            this.stateMachine.transition('rollback_done');
            callbacks.onStatusChange('failed', correction.critique);
            return { success: false, plan, stepResults, totalCostUsd: totalCost, durationMs: Date.now() - startTime, error: correction.critique };
          }

          this.stateMachine.transition('escalate');
          const approved = await callbacks.onApprovalNeeded(step);
          if (approved) {
            this.stateMachine.transition('approved');
          } else {
            this.stateMachine.transition('rejected');
            await this.sagaManager.compensate();
            this.stateMachine.transition('rollback_done');
            return { success: false, plan, stepResults, totalCostUsd: totalCost, durationMs: Date.now() - startTime, error: 'User rejected after escalation' };
          }
        }

        if (i < plan.steps.length - 1) {
          this.stateMachine.transition('next_step');
        }
      }

      this.stateMachine.transition('all_done');
      callbacks.onStatusChange('completed', 'All steps done');

      this.planningCache.store({
        taskSignature: planSignature,
        steps: plan.steps.map((s) => ({ operator: s.operator, tool: s.tool ?? '', params: s.params })),
        successCount: 1,
        failureCount: 0,
        avgLatencyMs: Date.now() - startTime,
        avgCostUsd: totalCost,
        createdAt: Date.now(),
        lastUsedAt: Date.now(),
      });

      this.tracer.endSpan(rootSpan, { 'llm.cost_usd': totalCost });

      return { success: true, plan, stepResults, totalCostUsd: totalCost, durationMs: Date.now() - startTime };
    } catch (error) {
      const errMsg = (error as Error).message;
      this.tracer.endSpan(rootSpan, { 'error.message': errMsg });
      callbacks.onStatusChange('failed', errMsg);
      return { success: false, plan: { id: '', goal: userIntent, reasoning: '', steps: [], checkpoints: [], reflexionMemory: [], planningCacheHit: false, adaptivePlanVersion: 0, createdAt: Date.now() }, stepResults, totalCostUsd: totalCost, durationMs: Date.now() - startTime, error: errMsg };
    }
  }

  getStateMachine(): AgentStateMachine {
    return this.stateMachine;
  }

  getTracer(): AgentTracer {
    return this.tracer;
  }

  getToolRouter(): ToolRouter {
    return this.toolRouter;
  }

  getPlanningCache(): PlanningCache {
    return this.planningCache;
  }

  getReflexionMemory(): ReflexionMemory {
    return this.reflexionMemory;
  }
}
