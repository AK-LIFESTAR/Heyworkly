import type { AgentStateMachineState } from '@heyworkly/core';

export interface Checkpoint {
  id: string;
  runId: string;
  state: AgentStateMachineState;
  stepIndex: number;
  context: Record<string, unknown>;
  timestamp: number;
}

export class CheckpointStore {
  private checkpoints = new Map<string, Checkpoint>();

  save(runId: string, state: AgentStateMachineState, stepIndex: number, context: Record<string, unknown>): string {
    const id = `cp-${runId}-${stepIndex}`;
    this.checkpoints.set(id, { id, runId, state, stepIndex, context, timestamp: Date.now() });
    return id;
  }

  getLatest(runId: string): Checkpoint | undefined {
    return [...this.checkpoints.values()]
      .filter((cp) => cp.runId === runId)
      .sort((a, b) => b.timestamp - a.timestamp)[0];
  }

  get(checkpointId: string): Checkpoint | undefined {
    return this.checkpoints.get(checkpointId);
  }

  getAll(runId: string): Checkpoint[] {
    return [...this.checkpoints.values()].filter((cp) => cp.runId === runId).sort((a, b) => a.stepIndex - b.stepIndex);
  }
}
