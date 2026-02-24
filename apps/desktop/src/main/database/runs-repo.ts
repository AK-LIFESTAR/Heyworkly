import { getDb } from './db.js';

export interface RunRow {
  id: string;
  workflow_id: string;
  agent_id: string;
  status: string;
  success: number;
  cost_usd: number;
  duration_ms: number;
  steps_total: number;
  steps_completed: number;
  error: string | null;
  created_at: number;
}

export function insertRun(run: {
  id: string;
  workflowId?: string;
  agentId?: string;
  status: string;
  success: boolean;
  costUsd: number;
  durationMs: number;
  stepsTotal: number;
  stepsCompleted: number;
  error?: string;
}): void {
  const db = getDb();
  db.prepare(
    'INSERT INTO agent_runs (id, workflow_id, agent_id, status, success, cost_usd, duration_ms, steps_total, steps_completed, error, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(
    run.id,
    run.workflowId ?? '',
    run.agentId ?? 'default',
    run.status,
    run.success ? 1 : 0,
    run.costUsd,
    run.durationMs,
    run.stepsTotal,
    run.stepsCompleted,
    run.error ?? null,
    Date.now(),
  );
}

export function getRecentRuns(limit = 50): RunRow[] {
  const db = getDb();
  return db
    .prepare('SELECT * FROM agent_runs ORDER BY created_at DESC LIMIT ?')
    .all(limit) as RunRow[];
}

export function getRunsByWorkflow(workflowId: string, limit = 20): RunRow[] {
  const db = getDb();
  return db
    .prepare('SELECT * FROM agent_runs WHERE workflow_id = ? ORDER BY created_at DESC LIMIT ?')
    .all(workflowId, limit) as RunRow[];
}

export function getSuccessRate(workflowId?: string): {
  total: number;
  successful: number;
  rate: number;
} {
  const db = getDb();
  let row: { total: number; successful: number };

  if (workflowId) {
    row = db
      .prepare(
        'SELECT COUNT(*) as total, SUM(success) as successful FROM agent_runs WHERE workflow_id = ?',
      )
      .get(workflowId) as { total: number; successful: number };
  } else {
    row = db
      .prepare('SELECT COUNT(*) as total, SUM(success) as successful FROM agent_runs')
      .get() as { total: number; successful: number };
  }

  return {
    total: row.total,
    successful: row.successful ?? 0,
    rate: row.total > 0 ? (row.successful ?? 0) / row.total : 0,
  };
}

export function getAverageCost(workflowId?: string): number {
  const db = getDb();
  let row: { avg_cost: number | null };

  if (workflowId) {
    row = db
      .prepare('SELECT AVG(cost_usd) as avg_cost FROM agent_runs WHERE workflow_id = ?')
      .get(workflowId) as { avg_cost: number | null };
  } else {
    row = db
      .prepare('SELECT AVG(cost_usd) as avg_cost FROM agent_runs')
      .get() as { avg_cost: number | null };
  }

  return row.avg_cost ?? 0;
}
