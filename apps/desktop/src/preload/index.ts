import { contextBridge, ipcRenderer } from 'electron';

const api = {
  settings: {
    get: (key: string) => ipcRenderer.invoke('settings:get', key),
    set: (key: string, value: string) => ipcRenderer.invoke('settings:set', key, value),
    getAll: () => ipcRenderer.invoke('settings:getAll'),
  },
  chat: {
    send: (message: string, model: string) => ipcRenderer.invoke('chat:send', message, model),
    history: (limit?: number) => ipcRenderer.invoke('chat:history', limit),
    onStreamChunk: (callback: (chunk: string) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, chunk: string) => callback(chunk);
      ipcRenderer.on('chat:stream-chunk', handler);
      return () => ipcRenderer.removeListener('chat:stream-chunk', handler);
    },
  },
  agent: {
    execute: (message: string) => ipcRenderer.invoke('agent:execute', message),
    executeAgentic: (message: string, history?: unknown[]) => ipcRenderer.invoke('agent:executeAgentic', message, history),
    approve: (runId: string, stepId: string) => ipcRenderer.invoke('agent:approve', runId, stepId),
    resolveApproval: (approved: boolean, approveAll?: boolean) => ipcRenderer.invoke('agent:resolveApproval', approved, approveAll),
    stop: () => ipcRenderer.invoke('agent:stop'),
    getState: () => ipcRenderer.invoke('agent:state'),
    onStatus: (callback: (status: unknown) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, status: unknown) => callback(status);
      ipcRenderer.on('agent:status', handler);
      return () => ipcRenderer.removeListener('agent:status', handler);
    },
    onToolCall: (callback: (event: unknown) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, toolCallEvent: unknown) => callback(toolCallEvent);
      ipcRenderer.on('agent:tool-call', handler);
      return () => ipcRenderer.removeListener('agent:tool-call', handler);
    },
    onApprovalNeeded: (callback: (event: unknown) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, approvalEvent: unknown) => callback(approvalEvent);
      ipcRenderer.on('agent:approval-needed', handler);
      return () => ipcRenderer.removeListener('agent:approval-needed', handler);
    },
    onEmergencyStop: (callback: () => void) => {
      const handler = () => callback();
      ipcRenderer.on('agent:emergency-stop', handler);
      return () => ipcRenderer.removeListener('agent:emergency-stop', handler);
    },
  },
  operators: {
    fs: {
      read: (filePath: string) => ipcRenderer.invoke('operator:fs:read', filePath),
      write: (filePath: string, content: string) => ipcRenderer.invoke('operator:fs:write', filePath, content),
      list: (dirPath: string, recursive?: boolean) => ipcRenderer.invoke('operator:fs:list', dirPath, recursive),
    },
    shell: {
      execute: (command: string, options?: { cwd?: string; timeout?: number }) =>
        ipcRenderer.invoke('operator:shell:execute', command, options),
    },
    browser: {
      navigate: (url: string) => ipcRenderer.invoke('operator:browser:navigate', url),
      screenshot: () => ipcRenderer.invoke('operator:browser:screenshot'),
    },
    mcp: {
      servers: () => ipcRenderer.invoke('operator:mcp:servers'),
      tools: () => ipcRenderer.invoke('operator:mcp:tools'),
    },
  },
  agents: {
    list: () => ipcRenderer.invoke('agents:list'),
    get: (id: string) => ipcRenderer.invoke('agents:get', id),
    create: (agent: { id: string; name: string; description: string; config: Record<string, unknown> }) => ipcRenderer.invoke('agents:create', agent),
    update: (id: string, updates: { name?: string; description?: string; config?: Record<string, unknown> }) => ipcRenderer.invoke('agents:update', id, updates),
    delete: (id: string) => ipcRenderer.invoke('agents:delete', id),
  },
  workflows: {
    list: () => ipcRenderer.invoke('workflows:list'),
    get: (id: string) => ipcRenderer.invoke('workflows:get', id),
    create: (workflow: { id: string; name: string; description: string; definition: string; triggerConfig?: string }) => ipcRenderer.invoke('workflows:create', workflow),
    update: (id: string, updates: { name?: string; description?: string; definition?: string; triggerConfig?: string }) => ipcRenderer.invoke('workflows:update', id, updates),
    delete: (id: string) => ipcRenderer.invoke('workflows:delete', id),
  },
  runs: {
    recent: (limit?: number) => ipcRenderer.invoke('runs:recent', limit),
    byWorkflow: (workflowId: string, limit?: number) => ipcRenderer.invoke('runs:byWorkflow', workflowId, limit),
    successRate: (workflowId?: string) => ipcRenderer.invoke('runs:successRate', workflowId),
    avgCost: (workflowId?: string) => ipcRenderer.invoke('runs:avgCost', workflowId),
    record: (run: { id: string; workflowId?: string; agentId?: string; status: string; success: boolean; costUsd: number; durationMs: number; stepsTotal: number; stepsCompleted: number; error?: string }) => ipcRenderer.invoke('runs:record', run),
  },
  audit: {
    list: (limit?: number, offset?: number) => ipcRenderer.invoke('audit:list', limit, offset),
    byOperator: (operator: string, limit?: number) => ipcRenderer.invoke('audit:byOperator', operator, limit),
    byRun: (runId: string) => ipcRenderer.invoke('audit:byRun', runId),
    count: () => ipcRenderer.invoke('audit:count'),
  },
  mcpServers: {
    list: () => ipcRenderer.invoke('mcp:listServers'),
    add: (server: { id: string; name: string; transport: string; url?: string; command?: string; autoStart?: boolean }) => ipcRenderer.invoke('mcp:addServer', server),
    update: (id: string, updates: { name?: string; url?: string; autoStart?: boolean }) => ipcRenderer.invoke('mcp:updateServer', id, updates),
    remove: (id: string) => ipcRenderer.invoke('mcp:removeServer', id),
    connect: (serverId: string) => ipcRenderer.invoke('mcp:connect', serverId),
    disconnect: (serverId: string) => ipcRenderer.invoke('mcp:disconnect', serverId),
    status: () => ipcRenderer.invoke('mcp:status'),
  },
  triggers: {
    list: () => ipcRenderer.invoke('triggers:list'),
    byWorkflow: (workflowId: string) => ipcRenderer.invoke('triggers:byWorkflow', workflowId),
    create: (trigger: { id: string; workflowId: string; type: string; config: Record<string, unknown> }) => ipcRenderer.invoke('triggers:create', trigger),
    enable: (id: string) => ipcRenderer.invoke('triggers:enable', id),
    disable: (id: string) => ipcRenderer.invoke('triggers:disable', id),
    delete: (id: string) => ipcRenderer.invoke('triggers:delete', id),
  },
  usage: {
    daily: () => ipcRenderer.invoke('usage:daily'),
    monthly: () => ipcRenderer.invoke('usage:monthly'),
    breakdown: () => ipcRenderer.invoke('usage:breakdown'),
    weeklyTrend: () => ipcRenderer.invoke('usage:weeklyTrend'),
    byAgent: () => ipcRenderer.invoke('usage:byAgent'),
    projection: () => ipcRenderer.invoke('usage:projection'),
  },
  skills: {
    browse: (category?: string, query?: string) => ipcRenderer.invoke('skills:browse', category, query),
    categories: () => ipcRenderer.invoke('skills:categories'),
    installed: () => ipcRenderer.invoke('skills:installed'),
    install: (skillId: string) => ipcRenderer.invoke('skills:install', skillId),
    uninstall: (skillId: string) => ipcRenderer.invoke('skills:uninstall', skillId),
    checkUpdates: () => ipcRenderer.invoke('skills:checkUpdates'),
    isInstalled: (skillId: string) => ipcRenderer.invoke('skills:isInstalled', skillId),
  },
  system: {
    platform: () => ipcRenderer.invoke('system:platform'),
    version: () => ipcRenderer.invoke('system:version'),
  },
};

contextBridge.exposeInMainWorld('heyworkly', api);

export type HeyWorklyAPI = typeof api;
