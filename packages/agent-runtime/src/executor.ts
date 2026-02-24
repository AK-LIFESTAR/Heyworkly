import type { AgentStep, AgentStateMachineState, OperatorResult } from '@heyworkly/core';
import { AgentStateMachine } from './state-machine.js';
import { SagaManager } from './saga-manager.js';
import { CheckpointStore } from './checkpoint-store.js';
import { AgentTracer } from './observability.js';

export type OperatorCallFn = (
  operator: string,
  action: string,
  params: Record<string, unknown>,
) => Promise<OperatorResult>;

export interface ExecutionContext {
  runId: string;
  stateMachine: AgentStateMachine;
  sagaManager: SagaManager;
  checkpointStore: CheckpointStore;
  tracer: AgentTracer;
  operatorCall: OperatorCallFn;
  onStepStart?: (step: AgentStep, index: number) => void;
  onStepComplete?: (step: AgentStep, index: number, result: OperatorResult) => void;
}

export interface StepExecutionResult {
  step: AgentStep;
  result: OperatorResult;
  durationMs: number;
}

export class Executor {
  async executeStep(
    step: AgentStep,
    index: number,
    context: ExecutionContext,
  ): Promise<StepExecutionResult> {
    const spanId = context.tracer.startSpan(`step-${step.id}`, {
      'agent.step_id': step.id,
      'agent.run_id': context.runId,
      'tool.name': step.tool ?? step.operator,
    });

    context.onStepStart?.(step, index);
    step.status = 'running';

    const start = Date.now();
    try {
      const result = await context.operatorCall(
        step.operator,
        step.tool ?? step.operator,
        step.params,
      );

      const durationMs = Date.now() - start;
      step.status = result.success ? 'completed' : 'failed';
      step.result = result.data;
      step.error = result.error;

      context.sagaManager.record(step.id, step.description, step.params);
      context.checkpointStore.save(
        context.runId,
        context.stateMachine.state,
        index,
        { stepId: step.id, result: result.success },
      );

      context.tracer.endSpan(spanId, {
        'tool.success': result.success,
      });

      context.onStepComplete?.(step, index, result);

      return { step, result, durationMs };
    } catch (error) {
      const durationMs = Date.now() - start;
      step.status = 'failed';
      step.error = (error as Error).message;

      context.tracer.endSpan(spanId, {
        'tool.success': false,
        'error.message': (error as Error).message,
      });

      return {
        step,
        result: { success: false, error: (error as Error).message, durationMs },
        durationMs,
      };
    }
  }

  async executeSteps(
    steps: AgentStep[],
    context: ExecutionContext,
  ): Promise<StepExecutionResult[]> {
    const results: StepExecutionResult[] = [];

    for (let i = 0; i < steps.length; i++) {
      const stepResult = await this.executeStep(steps[i], i, context);
      results.push(stepResult);

      if (!stepResult.result.success) break;
    }

    return results;
  }
}
