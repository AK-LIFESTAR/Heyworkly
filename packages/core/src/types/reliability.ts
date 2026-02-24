export type AgentStateMachineState =
  | 'idle'
  | 'planning'
  | 'grounding'
  | 'executing'
  | 'verifying'
  | 'self_correcting'
  | 'awaiting_approval'
  | 'compensating'
  | 'completed'
  | 'failed';

export interface StateCheckpoint {
  id: string;
  state: AgentStateMachineState;
  stepIndex: number;
  context: Record<string, unknown>;
  timestamp: number;
}

export interface SagaStep {
  stepId: string;
  action: string;
  compensationAction?: string;
  completed: boolean;
  result?: unknown;
}

export type CircuitBreakerState = 'closed' | 'open' | 'half_open';

export interface CircuitBreakerConfig {
  failureThreshold: number;
  resetTimeoutMs: number;
  halfOpenMaxAttempts: number;
}

export interface ReflexionInsight {
  id: string;
  taskType: string;
  failureDescription: string;
  insight: string;
  createdAt: number;
  useCount: number;
}

export interface VerificationResult {
  passed: boolean;
  confidence: number;
  method: 'screenshot-diff' | 'api-response' | 'file-check' | 'multi-model' | 'schema';
  details: string;
}

export interface ConsensusResult {
  action: 'proceed' | 'retry' | 'escalate_to_human';
  confidence: number;
  modelVotes: Array<{
    model: string;
    vote: 'approve' | 'reject' | 'uncertain';
    reasoning: string;
  }>;
}

export interface EscalationRequest {
  id: string;
  reason: string;
  stepId: string;
  context: Record<string, unknown>;
  suggestedAction?: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  timestamp: number;
}

export type ErrorClass = 'transient' | 'permanent' | 'degraded' | 'unknown';

export interface RetryPolicy {
  maxRetries: Record<ErrorClass, number>;
  backoffBaseMs: number;
  backoffMaxMs: number;
  jitterEnabled: boolean;
}
