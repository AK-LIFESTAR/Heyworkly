import type { TaskModelMap } from './model.js';

export type AgentStatus = 'idle' | 'planning' | 'executing' | 'waiting_approval' | 'error' | 'completed';

export type OperatorType = 'computer-use' | 'browser' | 'mcp' | 'filesystem' | 'shell';

export type ExecutionStrategy = 'hard_coded' | 'rule_based' | 'ai_workflow' | 'autonomous';

export type VerifyMethod = 'screenshot-diff' | 'api-response' | 'file-check' | 'multi-model' | 'schema' | 'none';

export type GroundingStrategy = 'visual' | 'textual' | 'structural' | 'auto';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface AgentStep {
  id: string;
  description: string;
  operator: OperatorType;
  tool?: string;
  mcpServer?: string;
  skillRef?: string;
  executionStrategy: ExecutionStrategy;
  groundingStrategy: GroundingStrategy;
  delegateTo?: string;
  params: Record<string, unknown>;
  verifyWith: VerifyMethod;
  riskLevel: RiskLevel;
  reversible: boolean;
  compensationAction?: AgentStep;
  fallback?: AgentStep;
  maxRetries: number;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  result?: unknown;
  error?: string;
  costUsd?: number;
  retryCount?: number;
}

export interface AgentPlan {
  id: string;
  goal: string;
  reasoning: string;
  steps: AgentStep[];
  parallelGroups?: string[][];
  checkpoints: string[];
  reflexionMemory: string[];
  planningCacheHit: boolean;
  adaptivePlanVersion: number;
  createdAt: number;
}

export interface AgentConfig {
  id: string;
  name: string;
  description: string;
  avatar: string;
  operators: OperatorType[];
  mcpServers: string[];
  skills: string[];
  securityTier: 0 | 1 | 2 | 3;
  allowedSites?: string[];
  allowedPaths?: string[];
  budgetPerTask: number;
  triggers: AgentTrigger[];
  modelOverrides?: Partial<TaskModelMap>;
}

export interface AgentTrigger {
  type: 'manual' | 'schedule' | 'webhook' | 'file-change';
  config: Record<string, unknown>;
}

export interface AgentRun {
  id: string;
  agentId: string;
  plan: AgentPlan;
  status: AgentStatus;
  startedAt: number;
  completedAt?: number;
  totalCostUsd: number;
  actionCount: number;
}
