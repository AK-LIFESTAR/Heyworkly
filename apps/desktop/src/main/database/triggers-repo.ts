import { getDb } from './db.js';

export interface TriggerRow {
  id: string;
  workflow_id: string;
  type: 'schedule' | 'file-change' | 'webhook';
  config: string;
  enabled: number;
  last_run: number | null;
  next_run: number | null;
  created_at: number;
  updated_at: number;
}

export function getAllTriggers(): TriggerRow[] {
  return getDb().prepare('SELECT * FROM triggers ORDER BY created_at DESC').all() as TriggerRow[];
}

export function getEnabledTriggers(): TriggerRow[] {
  return getDb().prepare('SELECT * FROM triggers WHERE enabled = 1 ORDER BY created_at DESC').all() as TriggerRow[];
}

export function getTriggersByWorkflow(workflowId: string): TriggerRow[] {
  return getDb().prepare('SELECT * FROM triggers WHERE workflow_id = ? ORDER BY created_at DESC').all(workflowId) as TriggerRow[];
}

export function insertTrigger(trigger: { id: string; workflowId: string; type: string; config: Record<string, unknown> }): void {
  getDb().prepare(
    `INSERT INTO triggers (id, workflow_id, type, config) VALUES (?, ?, ?, ?)`,
  ).run(trigger.id, trigger.workflowId, trigger.type, JSON.stringify(trigger.config));
}

export function updateTrigger(id: string, updates: { config?: Record<string, unknown>; enabled?: boolean }): void {
  const parts: string[] = ['updated_at = strftime(\'%s\', \'now\')'];
  const params: unknown[] = [];
  if (updates.config !== undefined) { parts.push('config = ?'); params.push(JSON.stringify(updates.config)); }
  if (updates.enabled !== undefined) { parts.push('enabled = ?'); params.push(updates.enabled ? 1 : 0); }
  params.push(id);
  getDb().prepare(`UPDATE triggers SET ${parts.join(', ')} WHERE id = ?`).run(...params);
}

export function updateTriggerLastRun(id: string, lastRun: number, nextRun: number | null): void {
  getDb().prepare('UPDATE triggers SET last_run = ?, next_run = ?, updated_at = strftime(\'%s\', \'now\') WHERE id = ?').run(lastRun, nextRun, id);
}

export function deleteTrigger(id: string): void {
  getDb().prepare('DELETE FROM triggers WHERE id = ?').run(id);
}
