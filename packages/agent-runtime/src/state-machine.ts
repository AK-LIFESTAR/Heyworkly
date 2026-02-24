import type { AgentStateMachineState } from '@heyworkly/core';

type Transition = { from: AgentStateMachineState; to: AgentStateMachineState; event: string };

const VALID_TRANSITIONS: Transition[] = [
  { from: 'idle', to: 'planning', event: 'task_received' },
  { from: 'planning', to: 'grounding', event: 'plan_ready' },
  { from: 'grounding', to: 'executing', event: 'grounded' },
  { from: 'grounding', to: 'awaiting_approval', event: 'needs_approval' },
  { from: 'awaiting_approval', to: 'executing', event: 'approved' },
  { from: 'awaiting_approval', to: 'compensating', event: 'rejected' },
  { from: 'executing', to: 'verifying', event: 'step_done' },
  { from: 'verifying', to: 'grounding', event: 'next_step' },
  { from: 'verifying', to: 'completed', event: 'all_done' },
  { from: 'verifying', to: 'self_correcting', event: 'verify_failed' },
  { from: 'self_correcting', to: 'grounding', event: 'can_retry' },
  { from: 'self_correcting', to: 'awaiting_approval', event: 'escalate' },
  { from: 'self_correcting', to: 'compensating', event: 'unrecoverable' },
  { from: 'compensating', to: 'failed', event: 'rollback_done' },
];

export class AgentStateMachine {
  private _state: AgentStateMachineState = 'idle';
  private history: Array<{ from: AgentStateMachineState; to: AgentStateMachineState; event: string; timestamp: number }> = [];

  get state(): AgentStateMachineState {
    return this._state;
  }

  transition(event: string): AgentStateMachineState {
    const valid = VALID_TRANSITIONS.find((t) => t.from === this._state && t.event === event);
    if (!valid) {
      throw new Error(`Invalid transition: ${this._state} --[${event}]--> ? (no valid target)`);
    }
    this.history.push({ from: this._state, to: valid.to, event, timestamp: Date.now() });
    this._state = valid.to;
    return this._state;
  }

  canTransition(event: string): boolean {
    return VALID_TRANSITIONS.some((t) => t.from === this._state && t.event === event);
  }

  getHistory(): typeof this.history {
    return [...this.history];
  }

  reset(): void {
    this._state = 'idle';
    this.history = [];
  }
}
