import type { AuditEntry } from '@heyworkly/core';

type AuditInput = Omit<AuditEntry, 'id' | 'timestamp'>;

export interface DailySummary {
  totalActions: number;
  successes: number;
  failures: number;
  denials: number;
  totalCostUsd: number;
  totalDurationMs: number;
}

export class AuditLogger {
  private entries: AuditEntry[] = [];
  private idCounter = 0;

  log(input: AuditInput): AuditEntry {
    const entry: AuditEntry = {
      ...input,
      id: `audit-${++this.idCounter}`,
      timestamp: Date.now(),
    };
    this.entries.push(entry);
    return entry;
  }

  getEntries(): AuditEntry[] {
    return [...this.entries];
  }

  getEntriesByAgent(agentId: string): AuditEntry[] {
    return this.entries.filter((e) => e.agentId === agentId);
  }

  getEntriesByRun(runId: string): AuditEntry[] {
    return this.entries.filter((e) => e.runId === runId);
  }

  getDailySummary(): DailySummary {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const todayEntries = this.entries.filter((e) => e.timestamp >= startOfDay.getTime());

    return {
      totalActions: todayEntries.length,
      successes: todayEntries.filter((e) => e.result === 'success').length,
      failures: todayEntries.filter((e) => e.result === 'failure').length,
      denials: todayEntries.filter((e) => e.result === 'denied').length,
      totalCostUsd: todayEntries.reduce((sum, e) => sum + (e.costUsd ?? 0), 0),
      totalDurationMs: todayEntries.reduce((sum, e) => sum + e.durationMs, 0),
    };
  }
}
