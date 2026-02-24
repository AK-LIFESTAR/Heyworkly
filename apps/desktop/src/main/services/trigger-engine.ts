import { getEnabledTriggers, updateTriggerLastRun, type TriggerRow } from '../database/triggers-repo.js';
import * as fs from 'fs';
import * as http from 'http';

export interface TriggerEngineConfig {
  onTriggerFired: (triggerId: string, workflowId: string, payload?: Record<string, unknown>) => Promise<void>;
  webhookPort?: number;
}

interface ScheduleHandle {
  timer: ReturnType<typeof setInterval>;
}

interface FileWatchHandle {
  watcher: fs.FSWatcher;
}

export class TriggerEngine {
  private config: TriggerEngineConfig;
  private scheduleHandles = new Map<string, ScheduleHandle>();
  private fileWatchHandles = new Map<string, FileWatchHandle>();
  private webhookServer: http.Server | null = null;
  private webhookTriggers = new Map<string, TriggerRow>();
  private running = false;

  constructor(config: TriggerEngineConfig) {
    this.config = config;
  }

  async start(): Promise<void> {
    if (this.running) return;
    this.running = true;
    await this.loadAndActivate();
  }

  async stop(): Promise<void> {
    this.running = false;

    for (const [id, handle] of this.scheduleHandles) {
      clearInterval(handle.timer);
      this.scheduleHandles.delete(id);
    }

    for (const [id, handle] of this.fileWatchHandles) {
      handle.watcher.close();
      this.fileWatchHandles.delete(id);
    }

    if (this.webhookServer) {
      await new Promise<void>((resolve) => this.webhookServer!.close(() => resolve()));
      this.webhookServer = null;
    }

    this.webhookTriggers.clear();
  }

  async reload(): Promise<void> {
    await this.stop();
    await this.start();
  }

  private async loadAndActivate(): Promise<void> {
    const triggers = getEnabledTriggers();
    let needsWebhookServer = false;

    for (const trigger of triggers) {
      const config = JSON.parse(trigger.config);

      switch (trigger.type) {
        case 'schedule':
          this.activateSchedule(trigger, config);
          break;
        case 'file-change':
          this.activateFileWatch(trigger, config);
          break;
        case 'webhook':
          this.webhookTriggers.set(trigger.id, trigger);
          needsWebhookServer = true;
          break;
      }
    }

    if (needsWebhookServer && !this.webhookServer) {
      this.startWebhookServer();
    }
  }

  private activateSchedule(trigger: TriggerRow, config: { intervalMs?: number; cron?: string }): void {
    const intervalMs = config.intervalMs ?? 3600000;

    const timer = setInterval(async () => {
      if (!this.running) return;
      const now = Math.floor(Date.now() / 1000);
      const nextRun = now + Math.floor(intervalMs / 1000);
      updateTriggerLastRun(trigger.id, now, nextRun);
      await this.config.onTriggerFired(trigger.id, trigger.workflow_id, { type: 'schedule' });
    }, intervalMs);

    const nextRun = Math.floor(Date.now() / 1000) + Math.floor(intervalMs / 1000);
    updateTriggerLastRun(trigger.id, trigger.last_run ?? 0, nextRun);
    this.scheduleHandles.set(trigger.id, { timer });
  }

  private activateFileWatch(trigger: TriggerRow, config: { path?: string; events?: string[] }): void {
    const watchPath = config.path;
    if (!watchPath) return;

    try {
      const watcher = fs.watch(watchPath, { recursive: true }, async (eventType, filename) => {
        if (!this.running) return;
        const events = config.events ?? ['change', 'rename'];
        if (!events.includes(eventType)) return;
        const now = Math.floor(Date.now() / 1000);
        updateTriggerLastRun(trigger.id, now, null);
        await this.config.onTriggerFired(trigger.id, trigger.workflow_id, {
          type: 'file-change',
          event: eventType,
          filename: filename ?? '',
        });
      });
      this.fileWatchHandles.set(trigger.id, { watcher });
    } catch {
      // Path may not exist
    }
  }

  private startWebhookServer(): void {
    const port = this.config.webhookPort ?? 9876;

    this.webhookServer = http.createServer(async (req, res) => {
      if (req.method !== 'POST') {
        res.writeHead(405);
        res.end('Method not allowed');
        return;
      }

      const triggerId = (req.url ?? '').replace(/^\//, '').split('/')[0];
      const trigger = this.webhookTriggers.get(triggerId);
      if (!trigger) {
        res.writeHead(404);
        res.end('Trigger not found');
        return;
      }

      const config = JSON.parse(trigger.config);
      const authHeader = req.headers['authorization'];
      if (config.secret && authHeader !== `Bearer ${config.secret}`) {
        res.writeHead(401);
        res.end('Unauthorized');
        return;
      }

      let body = '';
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', async () => {
        let payload: Record<string, unknown> = {};
        try { payload = JSON.parse(body); } catch { /* empty body */ }

        const now = Math.floor(Date.now() / 1000);
        updateTriggerLastRun(trigger.id, now, null);
        await this.config.onTriggerFired(trigger.id, trigger.workflow_id, {
          type: 'webhook',
          ...payload,
        });

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, triggerId: trigger.id }));
      });
    });

    this.webhookServer.listen(port);
  }

  getActiveTriggerCount(): number {
    return this.scheduleHandles.size + this.fileWatchHandles.size + this.webhookTriggers.size;
  }
}
