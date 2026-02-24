import { describe, it, expect } from 'vitest';
import { AgentStateMachine } from '../state-machine.js';

describe('AgentStateMachine', () => {
  it('should start in idle state', () => {
    const sm = new AgentStateMachine();
    expect(sm.state).toBe('idle');
  });

  it('should transition through happy path', () => {
    const sm = new AgentStateMachine();
    sm.transition('task_received');
    expect(sm.state).toBe('planning');
    sm.transition('plan_ready');
    expect(sm.state).toBe('grounding');
    sm.transition('grounded');
    expect(sm.state).toBe('executing');
    sm.transition('step_done');
    expect(sm.state).toBe('verifying');
    sm.transition('all_done');
    expect(sm.state).toBe('completed');
  });

  it('should handle self-correction path', () => {
    const sm = new AgentStateMachine();
    sm.transition('task_received');
    sm.transition('plan_ready');
    sm.transition('grounded');
    sm.transition('step_done');
    sm.transition('verify_failed');
    expect(sm.state).toBe('self_correcting');
    sm.transition('can_retry');
    expect(sm.state).toBe('grounding');
  });

  it('should handle compensation path', () => {
    const sm = new AgentStateMachine();
    sm.transition('task_received');
    sm.transition('plan_ready');
    sm.transition('grounded');
    sm.transition('step_done');
    sm.transition('verify_failed');
    sm.transition('unrecoverable');
    expect(sm.state).toBe('compensating');
    sm.transition('rollback_done');
    expect(sm.state).toBe('failed');
  });

  it('should reject invalid transitions', () => {
    const sm = new AgentStateMachine();
    expect(() => sm.transition('plan_ready')).toThrow('Invalid transition');
  });

  it('should track history', () => {
    const sm = new AgentStateMachine();
    sm.transition('task_received');
    sm.transition('plan_ready');
    expect(sm.getHistory()).toHaveLength(2);
  });
});
