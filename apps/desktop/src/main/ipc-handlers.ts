import type { IpcMain } from 'electron';
import { getSetting, setSetting, getAllSettings } from './database/settings-repo.js';
import { getRecentMessages } from './database/messages-repo.js';
import { getDailyCost, getMonthlyCost, getCostBreakdownByModel, getWeeklyTrend, getCostByAgent, getProjectedMonthlyCost } from './database/usage-repo.js';
import { AgentService } from './services/agent-service.js';
import { SkillMarketplace } from '@heyworkly/skills-engine';
import path from 'path';
import { app } from 'electron';
import { insertAgent, getAgent as getAgentRow, getAllAgents, updateAgent as updateAgentRow, deleteAgent as deleteAgentRow } from './database/agents-repo.js';
import { insertWorkflow, getWorkflow, getAllWorkflows, updateWorkflow as updateWorkflowRow, deleteWorkflow as deleteWorkflowRow } from './database/workflows-repo.js';
import { insertRun, getRecentRuns, getRunsByWorkflow, getSuccessRate, getAverageCost } from './database/runs-repo.js';
import { insertMCPServer, getAllMCPServers, updateMCPServer, deleteMCPServer } from './database/mcp-repo.js';
import { getAuditLogs, getAuditLogsByOperator, getAuditLogsByRun, getAuditLogCount } from './database/audit-repo.js';
import { getAllTriggers, insertTrigger, updateTrigger, deleteTrigger, getTriggersByWorkflow } from './database/triggers-repo.js';

let agentService: AgentService | null = null;

function getAgent(): AgentService {
  if (!agentService) {
    agentService = new AgentService();
    agentService.initialize();
  }
  return agentService;
}

export function getAgentService(): AgentService | null {
  return agentService;
}

let marketplace: SkillMarketplace | null = null;

function getMarketplace(): SkillMarketplace {
  if (!marketplace) {
    const installDir = path.join(app.getPath('userData'), 'skills');
    const catalogPath = path.join(process.cwd(), 'skills', 'marketplace.json');
    marketplace = new SkillMarketplace(installDir, catalogPath);
    marketplace.loadCatalog().catch(() => {});
  }
  return marketplace;
}

export function registerIpcHandlers(ipcMain: IpcMain): void {
  ipcMain.handle('settings:get', async (_event, key: string) => {
    return getSetting(key);
  });

  ipcMain.handle('settings:set', async (_event, key: string, value: string) => {
    setSetting(key, value);
    if (key === 'apiKey') getAgent().updateApiKey(value);
    if (key === 'defaultModel') getAgent().updateModel(value);
    return true;
  });

  ipcMain.handle('settings:getAll', async () => {
    return getAllSettings();
  });

  ipcMain.handle('chat:send', async (event, message: string, model: string) => {
    const agent = getAgent();
    const sender = event.sender;

    try {
      const result = await agent.chat(message, model, (chunk) => {
        sender.send('chat:stream-chunk', chunk);
      });
      return result;
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Unknown error';
      return { reply: errMsg, model, costUsd: 0, error: true };
    }
  });

  ipcMain.handle('chat:history', async (_event, limit?: number) => {
    return getRecentMessages(limit);
  });

  ipcMain.handle('agent:execute', async (event, message: string) => {
    const agent = getAgent();
    const sender = event.sender;

    try {
      const result = await agent.executeTask(message, (status) => {
        sender.send('agent:status', status);
      });
      return result;
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Unknown error';
      return { success: false, result: errMsg, costUsd: 0 };
    }
  });

  ipcMain.handle('agent:executeAgentic', async (event, message: string, history?: any[]) => {
    const agent = getAgent();
    const sender = event.sender;

    const removeApprovalListener = agent.onApprovalNeeded((approvalEvent) => {
      sender.send('agent:approval-needed', approvalEvent);
    });

    try {
      const result = await agent.executeAgentic(
        message,
        history ?? [],
        (toolCallEvent) => { sender.send('agent:tool-call', toolCallEvent); },
      );
      return result;
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Unknown error';
      return { reply: errMsg, model: '', toolCalls: [], costUsd: 0, iterations: 0, error: true };
    } finally {
      removeApprovalListener();
    }
  });

  ipcMain.handle('agent:resolveApproval', async (_event, approved: boolean, approveAll?: boolean) => {
    const agent = getAgent();
    agent.resolveAgenticApproval(approved, approveAll);
    return true;
  });

  ipcMain.handle('agent:approve', async (_event, runId: string, stepId: string) => {
    const agent = getAgent();
    await agent.approveStep(runId, stepId);
    return true;
  });

  ipcMain.handle('agent:stop', async () => {
    const agent = getAgent();
    agent.stopExecution();
    return true;
  });

  ipcMain.handle('agent:state', async () => {
    const agent = getAgent();
    return agent.getExecutionState();
  });

  ipcMain.handle('operator:fs:read', async (_event, filePath: string) => {
    return getAgent().getOperators().filesystem.read(filePath);
  });

  ipcMain.handle('operator:fs:write', async (_event, filePath: string, content: string) => {
    return getAgent().getOperators().filesystem.write(filePath, content);
  });

  ipcMain.handle('operator:fs:list', async (_event, dirPath: string, recursive?: boolean) => {
    return getAgent().getOperators().filesystem.list(dirPath, recursive);
  });

  ipcMain.handle('operator:shell:execute', async (_event, command: string, options?: { cwd?: string; timeout?: number }) => {
    return getAgent().getOperators().shell.execute(command, options);
  });

  ipcMain.handle('operator:browser:navigate', async (_event, url: string) => {
    return getAgent().getOperators().browser.navigate(url);
  });

  ipcMain.handle('operator:browser:screenshot', async () => {
    return getAgent().getOperators().browser.screenshot();
  });

  ipcMain.handle('operator:mcp:servers', async () => {
    return getAgent().getMCPManager().getAllServers().map((s) => ({
      id: s.config.id,
      name: s.config.name,
      status: s.status,
      tools: s.tools.length,
    }));
  });

  ipcMain.handle('operator:mcp:tools', async () => {
    return getAgent().getMCPManager().getAllTools();
  });

  ipcMain.handle('usage:daily', async () => {
    return getDailyCost();
  });

  ipcMain.handle('usage:monthly', async () => {
    return getMonthlyCost();
  });

  ipcMain.handle('usage:breakdown', async () => {
    return getCostBreakdownByModel();
  });

  ipcMain.handle('usage:weeklyTrend', async () => {
    return getWeeklyTrend();
  });

  ipcMain.handle('usage:byAgent', async () => {
    return getCostByAgent();
  });

  ipcMain.handle('usage:projection', async () => {
    return getProjectedMonthlyCost();
  });

  ipcMain.handle('system:platform', async () => {
    return process.platform;
  });

  ipcMain.handle('system:version', async () => {
    return '0.1.0';
  });

  // === Agent CRUD ===
  ipcMain.handle('agents:list', async () => {
    return getAllAgents();
  });

  ipcMain.handle('agents:get', async (_event, id: string) => {
    return getAgentRow(id);
  });

  ipcMain.handle('agents:create', async (_event, agent: { id: string; name: string; description: string; config: Record<string, unknown> }) => {
    insertAgent(agent);
    return true;
  });

  ipcMain.handle('agents:update', async (_event, id: string, updates: { name?: string; description?: string; config?: Record<string, unknown> }) => {
    updateAgentRow(id, updates);
    return true;
  });

  ipcMain.handle('agents:delete', async (_event, id: string) => {
    deleteAgentRow(id);
    return true;
  });

  // === Workflow CRUD ===
  ipcMain.handle('workflows:list', async () => {
    return getAllWorkflows();
  });

  ipcMain.handle('workflows:get', async (_event, id: string) => {
    return getWorkflow(id);
  });

  ipcMain.handle('workflows:create', async (_event, workflow: { id: string; name: string; description: string; definition: string; triggerConfig?: string }) => {
    insertWorkflow(workflow);
    return true;
  });

  ipcMain.handle('workflows:update', async (_event, id: string, updates: { name?: string; description?: string; definition?: string; triggerConfig?: string }) => {
    updateWorkflowRow(id, updates);
    return true;
  });

  ipcMain.handle('workflows:delete', async (_event, id: string) => {
    deleteWorkflowRow(id);
    return true;
  });

  // === Runs Analytics ===
  ipcMain.handle('runs:recent', async (_event, limit?: number) => {
    return getRecentRuns(limit);
  });

  ipcMain.handle('runs:byWorkflow', async (_event, workflowId: string, limit?: number) => {
    return getRunsByWorkflow(workflowId, limit);
  });

  ipcMain.handle('runs:successRate', async (_event, workflowId?: string) => {
    return getSuccessRate(workflowId);
  });

  ipcMain.handle('runs:avgCost', async (_event, workflowId?: string) => {
    return getAverageCost(workflowId);
  });

  ipcMain.handle('runs:record', async (_event, run: { id: string; workflowId?: string; agentId?: string; status: string; success: boolean; costUsd: number; durationMs: number; stepsTotal: number; stepsCompleted: number; error?: string }) => {
    insertRun(run);
    return true;
  });

  // === MCP Server Management ===
  ipcMain.handle('mcp:listServers', async () => {
    return getAllMCPServers();
  });

  ipcMain.handle('mcp:addServer', async (_event, server: { id: string; name: string; transport: string; url?: string; command?: string; autoStart?: boolean }) => {
    insertMCPServer(server);
    return true;
  });

  ipcMain.handle('mcp:updateServer', async (_event, id: string, updates: { name?: string; url?: string; autoStart?: boolean }) => {
    updateMCPServer(id, updates);
    return true;
  });

  ipcMain.handle('mcp:removeServer', async (_event, id: string) => {
    deleteMCPServer(id);
    return true;
  });

  ipcMain.handle('mcp:connect', async (_event, serverId: string) => {
    try {
      const agent = getAgent();
      const configs = agent.getMCPConfigStore().getAllConfigs();
      const config = configs.find((c: { id: string }) => c.id === serverId);
      if (!config) return { success: false, error: 'Server config not found' };
      await agent.getMCPManager().connect(config);
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });

  ipcMain.handle('mcp:disconnect', async (_event, serverId: string) => {
    try {
      const agent = getAgent();
      await agent.getMCPManager().disconnect(serverId);
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  });

  // === Audit Log ===
  ipcMain.handle('audit:list', async (_event, limit?: number, offset?: number) => {
    return getAuditLogs(limit ?? 100, offset ?? 0);
  });

  ipcMain.handle('audit:byOperator', async (_event, operator: string, limit?: number) => {
    return getAuditLogsByOperator(operator, limit ?? 100);
  });

  ipcMain.handle('audit:byRun', async (_event, runId: string) => {
    return getAuditLogsByRun(runId);
  });

  ipcMain.handle('audit:count', async () => {
    return getAuditLogCount();
  });

  // Trigger handlers
  ipcMain.handle('triggers:list', async () => {
    return getAllTriggers();
  });

  ipcMain.handle('triggers:byWorkflow', async (_event, workflowId: string) => {
    return getTriggersByWorkflow(workflowId);
  });

  ipcMain.handle('triggers:create', async (_event, trigger: { id: string; workflowId: string; type: string; config: Record<string, unknown> }) => {
    insertTrigger(trigger);
    return true;
  });

  ipcMain.handle('triggers:enable', async (_event, id: string) => {
    updateTrigger(id, { enabled: true });
    return true;
  });

  ipcMain.handle('triggers:disable', async (_event, id: string) => {
    updateTrigger(id, { enabled: false });
    return true;
  });

  ipcMain.handle('triggers:delete', async (_event, id: string) => {
    deleteTrigger(id);
    return true;
  });

  ipcMain.handle('mcp:status', async () => {
    const agent = getAgent();
    return agent.getMCPManager().getAllServers().map((s: { config: { id: string; name: string }; status: string; tools: unknown[]; error?: string }) => ({
      id: s.config.id,
      name: s.config.name,
      status: s.status,
      tools: s.tools.length,
      error: s.error,
    }));
  });

  // === Skill Marketplace ===
  ipcMain.handle('skills:browse', async (_event, category?: string, query?: string) => {
    const mp = getMarketplace();
    await mp.loadCatalog();
    return mp.browse(category, query);
  });

  ipcMain.handle('skills:categories', async () => {
    const mp = getMarketplace();
    await mp.loadCatalog();
    return mp.getCategories();
  });

  ipcMain.handle('skills:installed', async () => {
    const mp = getMarketplace();
    await mp.loadCatalog();
    return mp.getInstalledSkills();
  });

  ipcMain.handle('skills:install', async (_event, skillId: string) => {
    const mp = getMarketplace();
    return mp.install(skillId);
  });

  ipcMain.handle('skills:uninstall', async (_event, skillId: string) => {
    const mp = getMarketplace();
    return mp.uninstall(skillId);
  });

  ipcMain.handle('skills:checkUpdates', async () => {
    const mp = getMarketplace();
    await mp.loadCatalog();
    return mp.checkUpdates();
  });

  ipcMain.handle('skills:isInstalled', async (_event, skillId: string) => {
    const mp = getMarketplace();
    return mp.isInstalled(skillId);
  });
}
