import { getDb } from './db.js';

export interface WorkflowRow {
  id: string;
  name: string;
  description: string;
  definition: string;
  trigger_config: string;
  created_at: number;
  updated_at: number;
}

export function insertWorkflow(workflow: {
  id: string;
  name: string;
  description: string;
  definition: string;
  triggerConfig?: string;
}): void {
  const db = getDb();
  db.prepare(
    'INSERT OR REPLACE INTO workflows (id, name, description, definition, trigger_config, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(
    workflow.id,
    workflow.name,
    workflow.description,
    workflow.definition,
    workflow.triggerConfig ?? '{}',
    Date.now(),
    Date.now(),
  );
}

export function getWorkflow(id: string): WorkflowRow | undefined {
  const db = getDb();
  return db.prepare('SELECT * FROM workflows WHERE id = ?').get(id) as WorkflowRow | undefined;
}

export function getAllWorkflows(): WorkflowRow[] {
  const db = getDb();
  return db.prepare('SELECT * FROM workflows ORDER BY updated_at DESC').all() as WorkflowRow[];
}

export function updateWorkflow(
  id: string,
  updates: { name?: string; description?: string; definition?: string; triggerConfig?: string },
): void {
  const db = getDb();
  const current = getWorkflow(id);
  if (!current) return;

  db.prepare(
    'UPDATE workflows SET name = ?, description = ?, definition = ?, trigger_config = ?, updated_at = ? WHERE id = ?',
  ).run(
    updates.name ?? current.name,
    updates.description ?? current.description,
    updates.definition ?? current.definition,
    updates.triggerConfig ?? current.trigger_config,
    Date.now(),
    id,
  );
}

export function deleteWorkflow(id: string): void {
  const db = getDb();
  db.prepare('DELETE FROM workflows WHERE id = ?').run(id);
}
