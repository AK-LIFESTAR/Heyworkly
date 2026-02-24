import { getDb } from './db.js';

export interface UsageRow {
  id: number;
  model: string;
  task_id: string | null;
  prompt_tokens: number;
  completion_tokens: number;
  cost_usd: number;
  created_at: number;
}

export function recordUsage(usage: {
  model: string;
  taskId?: string;
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO usage_stats (model, task_id, prompt_tokens, completion_tokens, cost_usd)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(usage.model, usage.taskId ?? null, usage.promptTokens, usage.completionTokens, usage.costUsd);
}

export function getDailyCost(): number {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(cost_usd), 0) as total
       FROM usage_stats
       WHERE created_at >= strftime('%s', 'now', 'start of day')`,
    )
    .get() as { total: number };
  return row.total;
}

export function getMonthlyCost(): number {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(cost_usd), 0) as total
       FROM usage_stats
       WHERE created_at >= strftime('%s', 'now', 'start of month')`,
    )
    .get() as { total: number };
  return row.total;
}

export function getCostBreakdownByModel(): Array<{ model: string; total: number }> {
  const db = getDb();
  return db
    .prepare(
      `SELECT model, SUM(cost_usd) as total FROM usage_stats GROUP BY model ORDER BY total DESC`,
    )
    .all() as Array<{ model: string; total: number }>;
}

export function getWeeklyTrend(): Array<{ date: string; cost: number; count: number }> {
  const db = getDb();
  return db
    .prepare(
      `SELECT date(created_at, 'unixepoch') as date,
              COALESCE(SUM(cost_usd), 0) as cost,
              COUNT(*) as count
       FROM usage_stats
       WHERE created_at >= strftime('%s', 'now', '-7 days')
       GROUP BY date(created_at, 'unixepoch')
       ORDER BY date ASC`,
    )
    .all() as Array<{ date: string; cost: number; count: number }>;
}

export function getCostByAgent(): Array<{ agent_id: string; total: number; count: number }> {
  const db = getDb();
  return db
    .prepare(
      `SELECT COALESCE(r.agent_id, 'default') as agent_id,
              COALESCE(SUM(u.cost_usd), 0) as total,
              COUNT(*) as count
       FROM usage_stats u
       LEFT JOIN runs r ON u.task_id = r.id
       GROUP BY COALESCE(r.agent_id, 'default')
       ORDER BY total DESC`,
    )
    .all() as Array<{ agent_id: string; total: number; count: number }>;
}

export function getProjectedMonthlyCost(): { projected: number; dailyAvg: number; daysInMonth: number } {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT COALESCE(SUM(cost_usd), 0) as total,
              CAST(julianday('now') - julianday('now', 'start of month') + 1 AS INTEGER) as daysSoFar,
              CAST(julianday('now', 'start of month', '+1 month') - julianday('now', 'start of month') AS INTEGER) as daysInMonth
       FROM usage_stats
       WHERE created_at >= strftime('%s', 'now', 'start of month')`,
    )
    .get() as { total: number; daysSoFar: number; daysInMonth: number };

  const dailyAvg = row.daysSoFar > 0 ? row.total / row.daysSoFar : 0;
  return { projected: dailyAvg * row.daysInMonth, dailyAvg, daysInMonth: row.daysInMonth };
}
