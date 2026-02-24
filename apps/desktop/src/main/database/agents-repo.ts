import { getDb } from './db.js';

export interface AgentRow {
  id: string;
  name: string;
  description: string;
  config: string;
  created_at: number;
  updated_at: number;
}

export function insertAgent(agent: {
  id: string;
  name: string;
  description: string;
  config: Record<string, unknown>;
}): void {
  const db = getDb();
  db.prepare(
    'INSERT OR REPLACE INTO agents (id, name, description, config, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(agent.id, agent.name, agent.description, JSON.stringify(agent.config), Date.now(), Date.now());
}

export function getAgent(id: string): AgentRow | undefined {
  const db = getDb();
  return db.prepare('SELECT * FROM agents WHERE id = ?').get(id) as AgentRow | undefined;
}

export function getAllAgents(): AgentRow[] {
  const db = getDb();
  return db.prepare('SELECT * FROM agents ORDER BY created_at DESC').all() as AgentRow[];
}

export function updateAgent(
  id: string,
  updates: { name?: string; description?: string; config?: Record<string, unknown> },
): void {
  const db = getDb();
  const current = getAgent(id);
  if (!current) return;

  db.prepare(
    'UPDATE agents SET name = ?, description = ?, config = ?, updated_at = ? WHERE id = ?',
  ).run(
    updates.name ?? current.name,
    updates.description ?? current.description,
    updates.config ? JSON.stringify(updates.config) : current.config,
    Date.now(),
    id,
  );
}

export function deleteAgent(id: string): void {
  const db = getDb();
  db.prepare('DELETE FROM agents WHERE id = ?').run(id);
}
