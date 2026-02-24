import { getDb } from './db.js';

export interface ChatMessageRow {
  id: number;
  run_id: string | null;
  role: string;
  content: string;
  tool_calls: string | null;
  model: string | null;
  cost_usd: number | null;
  created_at: number;
}

export function insertMessage(msg: {
  runId?: string;
  role: string;
  content: string;
  toolCalls?: string;
  model?: string;
  costUsd?: number;
}): number {
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO chat_messages (run_id, role, content, tool_calls, model, cost_usd)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(msg.runId ?? null, msg.role, msg.content, msg.toolCalls ?? null, msg.model ?? null, msg.costUsd ?? null);
  return Number(result.lastInsertRowid);
}

export function getMessages(runId?: string, limit = 100): ChatMessageRow[] {
  const db = getDb();
  if (runId) {
    return db
      .prepare('SELECT * FROM chat_messages WHERE run_id = ? ORDER BY created_at ASC LIMIT ?')
      .all(runId, limit) as ChatMessageRow[];
  }
  return db
    .prepare('SELECT * FROM chat_messages ORDER BY created_at DESC LIMIT ?')
    .all(limit) as ChatMessageRow[];
}

export function getRecentMessages(limit = 50): ChatMessageRow[] {
  const db = getDb();
  return db
    .prepare('SELECT * FROM chat_messages ORDER BY created_at DESC LIMIT ?')
    .all(limit) as ChatMessageRow[];
}
