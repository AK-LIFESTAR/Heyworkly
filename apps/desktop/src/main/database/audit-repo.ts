import { getDb } from './db.js';

export interface AuditLogRow {
  id: string;
  agent_id: string;
  run_id: string;
  step_id: string;
  operator: string;
  action: string;
  params: string;
  result: string;
  screenshot_before: string | null;
  screenshot_after: string | null;
  model_used: string | null;
  cost_usd: number | null;
  duration_ms: number;
  timestamp: number;
}

export function getAuditLogs(limit = 100, offset = 0): AuditLogRow[] {
  const db = getDb();
  return db.prepare('SELECT * FROM audit_log ORDER BY timestamp DESC LIMIT ? OFFSET ?').all(limit, offset) as AuditLogRow[];
}

export function getAuditLogsByOperator(operator: string, limit = 100): AuditLogRow[] {
  const db = getDb();
  return db.prepare('SELECT * FROM audit_log WHERE operator = ? ORDER BY timestamp DESC LIMIT ?').all(operator, limit) as AuditLogRow[];
}

export function getAuditLogsByRun(runId: string): AuditLogRow[] {
  const db = getDb();
  return db.prepare('SELECT * FROM audit_log WHERE run_id = ? ORDER BY timestamp ASC').all(runId) as AuditLogRow[];
}

export function getAuditLogCount(): number {
  const db = getDb();
  const row = db.prepare('SELECT COUNT(*) as count FROM audit_log').get() as { count: number };
  return row.count;
}

export function insertAuditLog(entry: {
  id: string;
  agentId: string;
  runId: string;
  stepId: string;
  operator: string;
  action: string;
  params: Record<string, unknown>;
  result: string;
  screenshotBefore?: string;
  screenshotAfter?: string;
  modelUsed?: string;
  costUsd?: number;
  durationMs: number;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO audit_log (id, agent_id, run_id, step_id, operator, action, params, result, screenshot_before, screenshot_after, model_used, cost_usd, duration_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    entry.id, entry.agentId, entry.runId, entry.stepId, entry.operator, entry.action,
    JSON.stringify(entry.params), entry.result,
    entry.screenshotBefore ?? null, entry.screenshotAfter ?? null,
    entry.modelUsed ?? null, entry.costUsd ?? null, entry.durationMs,
  );
}
