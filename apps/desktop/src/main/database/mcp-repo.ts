import { getDb } from './db.js';

export interface MCPServerRow {
  id: string;
  name: string;
  transport: string;
  url: string | null;
  command: string | null;
  args: string;
  env: string;
  auto_start: number;
  restart_on_crash: number;
  max_restarts: number;
  is_builtin: number;
  created_at: number;
  updated_at: number;
}

export function insertMCPServer(server: {
  id: string;
  name: string;
  transport: string;
  url?: string;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  autoStart?: boolean;
  restartOnCrash?: boolean;
  maxRestarts?: number;
  isBuiltin?: boolean;
}): void {
  const db = getDb();
  db.prepare(
    'INSERT OR REPLACE INTO mcp_servers (id, name, transport, url, command, args, env, auto_start, restart_on_crash, max_restarts, is_builtin, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(
    server.id,
    server.name,
    server.transport,
    server.url ?? null,
    server.command ?? null,
    JSON.stringify(server.args ?? []),
    JSON.stringify(server.env ?? {}),
    server.autoStart ? 1 : 0,
    server.restartOnCrash !== false ? 1 : 0,
    server.maxRestarts ?? 3,
    server.isBuiltin ? 1 : 0,
    Date.now(),
    Date.now(),
  );
}

export function getMCPServer(id: string): MCPServerRow | undefined {
  const db = getDb();
  return db.prepare('SELECT * FROM mcp_servers WHERE id = ?').get(id) as MCPServerRow | undefined;
}

export function getAllMCPServers(): MCPServerRow[] {
  const db = getDb();
  return db.prepare('SELECT * FROM mcp_servers ORDER BY is_builtin DESC, name ASC').all() as MCPServerRow[];
}

export function updateMCPServer(
  id: string,
  updates: { name?: string; url?: string; autoStart?: boolean; env?: Record<string, string> },
): void {
  const db = getDb();
  const current = getMCPServer(id);
  if (!current) return;

  db.prepare(
    'UPDATE mcp_servers SET name = ?, url = ?, auto_start = ?, env = ?, updated_at = ? WHERE id = ?',
  ).run(
    updates.name ?? current.name,
    updates.url ?? current.url,
    updates.autoStart !== undefined ? (updates.autoStart ? 1 : 0) : current.auto_start,
    updates.env ? JSON.stringify(updates.env) : current.env,
    Date.now(),
    id,
  );
}

export function deleteMCPServer(id: string): void {
  const db = getDb();
  db.prepare('DELETE FROM mcp_servers WHERE id = ? AND is_builtin = 0').run(id);
}
