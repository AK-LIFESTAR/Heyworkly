import { describe, it, expect, vi } from 'vitest';
import { Executor } from '../executor.js';
import { AgentStateMachine } from '../state-machine.js';
import { SagaManager } from '../saga-manager.js';
import { CheckpointStore } from '../checkpoint-store.js';
import { AgentTracer } from '../observability.js';
import type { AgentStep } from '@heyworkly/core';

function makeStep(id: string, desc: string): AgentStep {
  return {
    id,
    description: desc,
    operator: 'filesystem',
    executionStrategy: 'ai_workflow',
    groundingStrategy: 'textual',
    params: {},
    verifyWith: 'schema',
    riskLevel: 'low',
    reversible: false,
    maxRetries: 2,
    status: 'pending',
  };
}

describe('Executor', () => {
  it('should execute a step successfully', async () => {
    const executor = new Executor();
    const operatorCall = vi.fn().mockResolvedValue({ success: true, data: 'ok', durationMs: 10 });
    const sm = new AgentStateMachine();

    const result = await executor.executeStep(makeStep('s1', 'read file'), 0, {
      runId: 'run-1',
      stateMachine: sm,
      sagaManager: new SagaManager(),
      checkpointStore: new CheckpointStore(),
      tracer: new AgentTracer(),
      operatorCall,
    });

    expect(result.result.success).toBe(true);
    expect(result.step.status).toBe('completed');
    expect(operatorCall).toHaveBeenCalledOnce();
  });

  it('should handle step failure', async () => {
    const executor = new Executor();
    const operatorCall = vi.fn().mockResolvedValue({ success: false, error: 'denied', durationMs: 5 });

    const result = await executor.executeStep(makeStep('s2', 'write file'), 0, {
      runId: 'run-2',
      stateMachine: new AgentStateMachine(),
      sagaManager: new SagaManager(),
      checkpointStore: new CheckpointStore(),
      tracer: new AgentTracer(),
      operatorCall,
    });

    expect(result.result.success).toBe(false);
    expect(result.step.status).toBe('failed');
  });

  it('should execute multiple steps and stop on failure', async () => {
    const executor = new Executor();
    let callCount = 0;
    const operatorCall = vi.fn().mockImplementation(async () => {
      callCount++;
      if (callCount === 2) return { success: false, error: 'fail', durationMs: 5 };
      return { success: true, data: 'ok', durationMs: 5 };
    });

    const steps = [makeStep('s1', 'step 1'), makeStep('s2', 'step 2'), makeStep('s3', 'step 3')];
    const results = await executor.executeSteps(steps, {
      runId: 'run-3',
      stateMachine: new AgentStateMachine(),
      sagaManager: new SagaManager(),
      checkpointStore: new CheckpointStore(),
      tracer: new AgentTracer(),
      operatorCall,
    });

    expect(results).toHaveLength(2);
    expect(results[0].result.success).toBe(true);
    expect(results[1].result.success).toBe(false);
  });

  it('should record saga steps', async () => {
    const executor = new Executor();
    const saga = new SagaManager();
    const operatorCall = vi.fn().mockResolvedValue({ success: true, data: 'ok', durationMs: 5 });

    await executor.executeStep(makeStep('s1', 'create file'), 0, {
      runId: 'run-4',
      stateMachine: new AgentStateMachine(),
      sagaManager: saga,
      checkpointStore: new CheckpointStore(),
      tracer: new AgentTracer(),
      operatorCall,
    });

    expect(saga.completedSteps).toHaveLength(1);
    expect(saga.completedSteps[0].stepId).toBe('s1');
  });
});
