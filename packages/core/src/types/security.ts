export type SecurityTier = 0 | 1 | 2 | 3;

export interface Permission {
  operator: string;
  action: string;
  resource?: string;
  granted: boolean;
}

export interface SecurityPolicy {
  tier: SecurityTier;
  allowedSites: string[];
  blockedSites: string[];
  allowedPaths: string[];
  blockedPaths: string[];
  allowedCommands: string[];
  blockedCommands: string[];
  maxActionsPerMinute: number;
  requireApproval: boolean;
}

export interface AuditEntry {
  id: string;
  timestamp: number;
  agentId: string;
  runId: string;
  stepId: string;
  operator: string;
  action: string;
  params: Record<string, unknown>;
  result: 'success' | 'failure' | 'denied' | 'approved' | 'timeout';
  screenshotBefore?: string;
  screenshotAfter?: string;
  modelUsed?: string;
  costUsd?: number;
  durationMs: number;
}

export interface CredentialEntry {
  id: string;
  name: string;
  service: string;
  agentScope: string[];
  createdAt: number;
  lastUsedAt?: number;
}
