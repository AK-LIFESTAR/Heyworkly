import { OpenRouterClient } from '@heyworkly/model-router';
import type { ToolCallRecord, ChatWithToolsResponse } from '@heyworkly/model-router';
import { CostTracker, ModelSelector } from '@heyworkly/model-router';
import { PromptAssembler } from '@heyworkly/prompt-system';
import type { PromptAssemblyContext, PromptMode } from '@heyworkly/prompt-system';
import { createEventBus } from '@heyworkly/core';
import type { ChatMessage, BudgetLimit, TaskModelMap, AgentStateMachineState, OperatorResult, ToolDefinition as CoreToolDef } from '@heyworkly/core';
import { PermissionManager, AuditLogger } from '@heyworkly/security';
import type { SecurityPolicy } from '@heyworkly/core';
import { FilesystemOperator } from '@heyworkly/operator-filesystem';
import { ShellOperator } from '@heyworkly/operator-shell';
import { BrowserOperator } from '@heyworkly/operator-browser';
import { MCPClientManager, MCPServerConfigStore } from '@heyworkly/mcp-manager';
import {
  Orchestrator,
  type OrchestratorCallbacks,
  type ToolDefinition,
  AgentTracer,
  ToolSchemaGenerator,
} from '@heyworkly/agent-runtime';
import { SkillLoader, SkillRegistry, SkillMatcher } from '@heyworkly/skills-engine';
import type { MatchResult } from '@heyworkly/skills-engine';
import { getSetting, setSetting } from '../database/settings-repo.js';
import { insertMessage } from '../database/messages-repo.js';
import { recordUsage } from '../database/usage-repo.js';
import { insertAuditLog } from '../database/audit-repo.js';
import * as path from 'path';

const DEFAULT_MODEL_MAP: TaskModelMap = {
  planning: 'anthropic/claude-sonnet-4-6',
  execution: 'anthropic/claude-haiku-4-5',
  vision: 'openai/gpt-4o',
  coding: 'anthropic/claude-sonnet-4-6',
  conversation: 'openai/gpt-4o-mini',
  research: 'google/gemini-2.5-pro',
};

const DEFAULT_BUDGET: BudgetLimit = {
  daily: 5.0,
  perTask: 0.5,
  monthly: 100.0,
};

const DEFAULT_POLICY: SecurityPolicy = {
  tier: 1,
  allowedSites: [],
  blockedSites: [],
  allowedPaths: [],
  blockedPaths: ['/etc', '/usr/bin', '/System'],
  allowedCommands: ['ls', 'cat', 'echo', 'pwd'],
  blockedCommands: ['rm', 'sudo', 'chmod', 'chown', 'mkfs', 'dd'],
  maxActionsPerMinute: 30,
  requireApproval: true,
};

export interface AgentExecutionStatus {
  runId: string;
  state: AgentStateMachineState;
  currentStep?: string;
  stepsCompleted: number;
  stepsTotal: number;
  costUsd: number;
  pendingApproval?: { stepId: string; description: string; riskLevel: string };
}

export interface AgentToolCallEvent {
  runId: string;
  toolCallId: string;
  name: string;
  arguments: Record<string, unknown>;
  result?: string;
  success?: boolean;
  durationMs?: number;
  status: 'pending' | 'running' | 'success' | 'error';
}

export interface AgentApprovalEvent {
  runId: string;
  toolCallId: string;
  name: string;
  arguments: Record<string, unknown>;
  riskLevel: string;
  operator: string;
}

export interface AgenticResult {
  reply: string;
  model: string;
  toolCalls: ToolCallRecord[];
  costUsd: number;
  iterations: number;
}

export class AgentService {
  private client: OpenRouterClient | null = null;
  private costTracker: CostTracker;
  private modelSelector: ModelSelector;
  private promptAssembler: PromptAssembler;
  private permissionManager: PermissionManager;
  private auditLogger: AuditLogger;
  private eventBus = createEventBus();

  private filesystemOp = new FilesystemOperator();
  private shellOp: ShellOperator;
  private browserOp = new BrowserOperator(3);
  private mcpManager = new MCPClientManager();
  private mcpConfigStore = new MCPServerConfigStore();

  private orchestrator: Orchestrator;
  private schemaGen = new ToolSchemaGenerator(30);
  private skillLoader = new SkillLoader();
  private skillRegistry = new SkillRegistry();
  private skillMatcher = new SkillMatcher();
  private skillsLoaded = false;

  private activeRunId: string | null = null;
  private pendingApprovalResolve: ((approved: boolean) => void) | null = null;
  private agenticApprovalResolve: ((approved: boolean) => void) | null = null;
  private autoApproveAll = false;
  private statusListeners: Array<(status: AgentExecutionStatus) => void> = [];
  private toolCallListeners: Array<(event: AgentToolCallEvent) => void> = [];
  private approvalListeners: Array<(event: AgentApprovalEvent) => void> = [];

  constructor() {
    this.costTracker = new CostTracker(DEFAULT_BUDGET);
    this.modelSelector = new ModelSelector(DEFAULT_MODEL_MAP, [
      'anthropic/claude-sonnet-4-6',
      'openai/gpt-4o',
      'google/gemini-2.5-pro',
    ]);
    this.promptAssembler = new PromptAssembler();
    this.permissionManager = new PermissionManager(DEFAULT_POLICY);
    this.auditLogger = new AuditLogger();
    this.shellOp = new ShellOperator(
      DEFAULT_POLICY.allowedCommands,
      DEFAULT_POLICY.blockedCommands,
    );

    this.orchestrator = new Orchestrator({
      llmCall: (prompt: string) => this.llmCall(prompt),
    });

    this.registerOperatorTools();
  }

  initialize(): void {
    const apiKey = getSetting('apiKey');
    if (apiKey) {
      this.client = new OpenRouterClient(apiKey);
    }

    const defaultModel = getSetting('defaultModel');
    if (defaultModel) {
      this.modelSelector.setModelForTask('conversation', defaultModel);
    }

    const budget = this.loadBudget();
    this.costTracker.setBudgetLimit(budget);
  }

  onStatusChange(listener: (status: AgentExecutionStatus) => void): () => void {
    this.statusListeners.push(listener);
    return () => {
      this.statusListeners = this.statusListeners.filter((l) => l !== listener);
    };
  }

  private emitStatus(status: AgentExecutionStatus): void {
    for (const listener of this.statusListeners) {
      listener(status);
    }
  }

  async executeTask(
    userMessage: string,
    onStatus: (status: AgentExecutionStatus) => void,
  ): Promise<{ success: boolean; result: string; costUsd: number }> {
    this.activeRunId = `run-${Date.now()}`;
    let stepsCompleted = 0;
    let stepsTotal = 0;

    const callbacks: OrchestratorCallbacks = {
      onStatusChange: (status, detail) => {
        onStatus({
          runId: this.activeRunId!,
          state: status as AgentStateMachineState,
          currentStep: detail,
          stepsCompleted,
          stepsTotal,
          costUsd: 0,
        });
      },
      onStepStart: (_step, index) => {
        stepsCompleted = index;
      },
      onStepComplete: (_step, index) => {
        stepsCompleted = index + 1;
      },
      onPlanReady: (plan) => {
        stepsTotal = plan.steps.length;
        onStatus({
          runId: this.activeRunId!,
          state: 'planning',
          currentStep: `Plan: ${plan.steps.length} steps`,
          stepsCompleted: 0,
          stepsTotal: plan.steps.length,
          costUsd: 0,
        });
      },
      onApprovalNeeded: async (step) => {
        onStatus({
          runId: this.activeRunId!,
          state: 'awaiting_approval',
          currentStep: step.description,
          stepsCompleted,
          stepsTotal,
          costUsd: 0,
          pendingApproval: { stepId: step.id, description: step.description, riskLevel: step.riskLevel },
        });
        return new Promise<boolean>((resolve) => {
          this.pendingApprovalResolve = resolve;
        });
      },
      operatorCall: (operator, action, params) => this.routeOperatorCall(operator, action, params),
      llmCall: (prompt: string) => this.llmCall(prompt),
    };

    try {
      const result = await this.orchestrator.run(
        userMessage,
        ['filesystem', 'shell', 'browser'],
        callbacks,
      );

      this.activeRunId = null;

      const summaryParts = result.stepResults
        .filter((sr) => sr.result.success)
        .map((sr) => sr.step.description);
      const summary = result.success
        ? (summaryParts.length > 0 ? `Completed: ${summaryParts.join(', ')}` : 'Task completed')
        : result.error ?? 'Task failed';

      return { success: result.success, result: summary, costUsd: result.totalCostUsd };
    } catch (error) {
      this.activeRunId = null;
      const errMsg = error instanceof Error ? error.message : String(error);
      return { success: false, result: errMsg, costUsd: 0 };
    }
  }

  async approveStep(_runId: string, _stepId: string): Promise<void> {
    if (this.pendingApprovalResolve) {
      this.pendingApprovalResolve(true);
      this.pendingApprovalResolve = null;
    }
  }

  stopExecution(): void {
    if (this.pendingApprovalResolve) {
      this.pendingApprovalResolve(false);
      this.pendingApprovalResolve = null;
    }
    this.activeRunId = null;
  }

  getExecutionState(): AgentStateMachineState {
    return this.orchestrator.getStateMachine().state;
  }

  getTracer(): AgentTracer {
    return this.orchestrator.getTracer();
  }

  getOperators() {
    return {
      filesystem: this.filesystemOp,
      shell: this.shellOp,
      browser: this.browserOp,
      mcp: this.mcpManager,
    };
  }

  private async routeOperatorCall(operator: string, action: string, params: Record<string, unknown>): Promise<OperatorResult> {
    this.auditLogger.log({
      action: `${operator}.${action}`,
      resource: JSON.stringify(params).slice(0, 200),
      allowed: true,
    });

    switch (operator) {
      case 'filesystem': {
        const path = (params.path ?? params.filePath ?? '') as string;
        switch (action) {
          case 'read': case 'read_file': return this.filesystemOp.read(path);
          case 'write': case 'write_file': return this.filesystemOp.write(path, (params.content ?? '') as string);
          case 'list': case 'list_directory': return this.filesystemOp.list(path, params.recursive as boolean);
          case 'move': return this.filesystemOp.move(path, (params.to ?? params.destination ?? '') as string);
          case 'remove': case 'delete': return this.filesystemOp.remove(path);
          case 'search': return this.filesystemOp.search(path, (params.pattern ?? '') as string);
          case 'stat': return this.filesystemOp.stat(path);
          default: return { success: false, error: `Unknown filesystem action: ${action}`, durationMs: 0 };
        }
      }
      case 'shell': {
        const command = (params.command ?? params.raw ?? '') as string;
        return this.shellOp.execute(command, { cwd: params.cwd as string, timeout: params.timeout as number });
      }
      case 'browser': {
        switch (action) {
          case 'navigate': return this.browserOp.navigate((params.url ?? '') as string);
          case 'click': return this.browserOp.click((params.elementId ?? 0) as number);
          case 'type': return this.browserOp.type((params.elementId ?? 0) as number, (params.text ?? '') as string);
          case 'screenshot': return this.browserOp.screenshot();
          default: return { success: false, error: `Unknown browser action: ${action}`, durationMs: 0 };
        }
      }
      case 'mcp': {
        const server = (params.server ?? '') as string;
        const tool = action;
        try {
          const result = await this.mcpManager.callTool(server, tool, params);
          return { success: !result.isError, data: result.content, durationMs: 0 };
        } catch (error) {
          return { success: false, error: (error as Error).message, durationMs: 0 };
        }
      }
      default:
        return { success: false, error: `Unknown operator: ${operator}`, durationMs: 0 };
    }
  }

  private async llmCall(prompt: string): Promise<string> {
    if (!this.client) {
      const apiKey = getSetting('apiKey');
      if (!apiKey) throw new Error('No API key configured.');
      this.client = new OpenRouterClient(apiKey);
    }

    const model = this.modelSelector.getModelForTask('planning');
    const systemPrompt = this.buildSystemPrompt('full');
    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: prompt },
    ];

    const response = await this.client.chat({ model, messages });
    const reply = typeof response.choices[0].message.content === 'string'
      ? response.choices[0].message.content : '';

    this.costTracker.recordUsage(`llm-${Date.now()}`, model, response.usage.costUsd);
    return reply;
  }

  private registerOperatorTools(): void {
    const tools: ToolDefinition[] = [
      { name: 'read_file', description: 'Read file contents', operator: 'filesystem', inputSchema: { filePath: 'string' }, readOnly: true, riskLevel: 'low', cacheable: true, cacheTTL: 15 },
      { name: 'write_file', description: 'Write content to a file', operator: 'filesystem', inputSchema: { filePath: 'string', content: 'string' }, readOnly: false, riskLevel: 'medium', cacheable: false },
      { name: 'list_directory', description: 'List directory contents', operator: 'filesystem', inputSchema: { path: 'string', recursive: 'boolean' }, readOnly: true, riskLevel: 'low', cacheable: true, cacheTTL: 30 },
      { name: 'move_file', description: 'Move or rename a file', operator: 'filesystem', inputSchema: { path: 'string', to: 'string' }, readOnly: false, riskLevel: 'medium', cacheable: false },
      { name: 'delete_file', description: 'Delete a file or directory', operator: 'filesystem', inputSchema: { path: 'string' }, readOnly: false, riskLevel: 'high', cacheable: false },
      { name: 'search_files', description: 'Search files by regex pattern', operator: 'filesystem', inputSchema: { path: 'string', pattern: 'string' }, readOnly: true, riskLevel: 'low', cacheable: true, cacheTTL: 30 },
      { name: 'file_info', description: 'Get file metadata', operator: 'filesystem', inputSchema: { path: 'string' }, readOnly: true, riskLevel: 'low', cacheable: true, cacheTTL: 30 },
      { name: 'execute_command', description: 'Run a shell command', operator: 'shell', inputSchema: { command: 'string', cwd: 'string' }, readOnly: false, riskLevel: 'high', cacheable: false },
      { name: 'navigate', description: 'Navigate browser to a URL', operator: 'browser', inputSchema: { url: 'string' }, readOnly: false, riskLevel: 'low', cacheable: false },
      { name: 'click_element', description: 'Click a web page element by ID', operator: 'browser', inputSchema: { elementId: 'number' }, readOnly: false, riskLevel: 'low', cacheable: false },
      { name: 'type_text', description: 'Type text into a web element', operator: 'browser', inputSchema: { elementId: 'number', text: 'string' }, readOnly: false, riskLevel: 'low', cacheable: false },
      { name: 'take_screenshot', description: 'Capture browser screenshot', operator: 'browser', inputSchema: {}, readOnly: true, riskLevel: 'low', cacheable: false },
    ];
    this.orchestrator.registerTools(tools);
  }

  async chat(
    userMessage: string,
    model?: string,
    onChunk?: (chunk: string) => void,
  ): Promise<{ reply: string; model: string; costUsd: number }> {
    if (!this.client) {
      const apiKey = getSetting('apiKey');
      if (!apiKey) throw new Error('No API key configured. Please set your OpenRouter API key in Settings.');
      this.client = new OpenRouterClient(apiKey);
    }

    const selectedModel = model || this.modelSelector.getModelForTask('conversation');
    const taskId = `chat-${Date.now()}`;

    if (!this.costTracker.isWithinBudget(taskId, 0.01)) {
      throw new Error('Budget limit reached. Check your budget settings.');
    }

    insertMessage({ role: 'user', content: userMessage });

    const systemPrompt = this.buildSystemPrompt('minimal');
    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage },
    ];

    if (onChunk) {
      let fullReply = '';
      for await (const chunk of this.client.chatStream({
        model: selectedModel,
        messages,
      })) {
        fullReply += chunk;
        onChunk(chunk);
      }

      insertMessage({ role: 'assistant', content: fullReply, model: selectedModel });
      return { reply: fullReply, model: selectedModel, costUsd: 0 };
    }

    const response = await this.client.chat({
      model: selectedModel,
      messages,
    });

    const reply =
      typeof response.choices[0].message.content === 'string'
        ? response.choices[0].message.content
        : '';

    const costUsd = response.usage.costUsd;

    this.costTracker.recordUsage(taskId, selectedModel, costUsd);
    recordUsage({
      model: selectedModel,
      taskId,
      promptTokens: response.usage.promptTokens,
      completionTokens: response.usage.completionTokens,
      costUsd,
    });

    insertMessage({ role: 'assistant', content: reply, model: selectedModel, costUsd });

    return { reply, model: selectedModel, costUsd };
  }

  updateApiKey(key: string): void {
    setSetting('apiKey', key);
    this.client = key ? new OpenRouterClient(key) : null;
  }

  updateModel(model: string): void {
    setSetting('defaultModel', model);
    this.modelSelector.setModelForTask('conversation', model);
  }

  getModelSelector(): ModelSelector {
    return this.modelSelector;
  }

  getCostTracker(): CostTracker {
    return this.costTracker;
  }

  getAuditLogger(): AuditLogger {
    return this.auditLogger;
  }

  getMCPManager(): MCPClientManager {
    return this.mcpManager;
  }

  getMCPConfigStore(): MCPServerConfigStore {
    return this.mcpConfigStore;
  }

  getOrchestrator(): Orchestrator {
    return this.orchestrator;
  }

  getSkillRegistry(): SkillRegistry {
    return this.skillRegistry;
  }

  onToolCall(listener: (event: AgentToolCallEvent) => void): () => void {
    this.toolCallListeners.push(listener);
    return () => { this.toolCallListeners = this.toolCallListeners.filter((l) => l !== listener); };
  }

  private emitToolCall(event: AgentToolCallEvent): void {
    for (const l of this.toolCallListeners) l(event);
  }

  onApprovalNeeded(listener: (event: AgentApprovalEvent) => void): () => void {
    this.approvalListeners.push(listener);
    return () => { this.approvalListeners = this.approvalListeners.filter((l) => l !== listener); };
  }

  private emitApprovalNeeded(event: AgentApprovalEvent): void {
    for (const l of this.approvalListeners) l(event);
  }

  resolveAgenticApproval(approved: boolean, approveAll = false): void {
    if (approveAll) this.autoApproveAll = true;
    this.agenticApprovalResolve?.(approved);
    this.agenticApprovalResolve = null;
  }

  private async requestApproval(
    runId: string,
    callId: string,
    name: string,
    args: Record<string, unknown>,
    riskLevel: string,
    operator: string,
  ): Promise<boolean> {
    if (this.autoApproveAll) return true;

    const event: AgentApprovalEvent = { runId, toolCallId: callId, name, arguments: args, riskLevel, operator };
    this.emitApprovalNeeded(event);

    return new Promise<boolean>((resolve) => {
      this.agenticApprovalResolve = resolve;
      setTimeout(() => {
        if (this.agenticApprovalResolve === resolve) {
          this.agenticApprovalResolve = null;
          resolve(false);
        }
      }, 120_000);
    });
  }

  async loadSkills(): Promise<void> {
    if (this.skillsLoaded) return;
    const skillsDir = path.join(process.cwd(), 'skills');
    try {
      const skills = await this.skillLoader.loadFromDirectory(skillsDir, 'bundled');
      this.skillRegistry.registerAll(skills);
      this.skillsLoaded = true;
    } catch { /* skills dir missing */ }
  }

  registerMCPTools(): void {
    const connected = this.mcpManager.getConnectedServers();
    const mcpDefs: ToolDefinition[] = [];

    for (const srv of connected) {
      for (const tool of srv.tools) {
        mcpDefs.push({
          name: `mcp__${srv.config.id}__${tool.name}`,
          description: `[MCP: ${srv.config.name}] ${tool.description}`,
          operator: 'mcp',
          server: srv.config.id,
          inputSchema: (tool as any).inputSchema ?? {},
          readOnly: false,
          riskLevel: 'medium',
          cacheable: false,
        });
      }
    }

    const existing = this.orchestrator.getToolRouter().getToolsByOperator('mcp');
    for (const old of existing) {
      this.orchestrator.getToolRouter().getAllTools();
    }
    this.orchestrator.registerTools(mcpDefs);
  }

  unregisterMCPTools(serverId: string): void {
    const router = this.orchestrator.getToolRouter();
    const mcpTools = router.getToolsByOperator('mcp').filter((t) => t.server === serverId);
    for (const tool of mcpTools) {
      router.removeTool(tool.name, 'mcp', serverId);
    }
  }

  /**
   * The core agentic execution loop — makes HeyWorkly a real agent.
   * Uses structured tool calling: LLM receives tool schemas, returns tool_calls,
   * we execute them and loop until LLM emits a final text response.
   */
  async executeAgentic(
    userMessage: string,
    conversationHistory: ChatMessage[] = [],
    onToolCall?: (event: AgentToolCallEvent) => void,
  ): Promise<AgenticResult> {
    if (!this.client) {
      const apiKey = getSetting('apiKey');
      if (!apiKey) throw new Error('No API key configured. Please set your OpenRouter API key in Settings.');
      this.client = new OpenRouterClient(apiKey);
    }

    await this.loadSkills();
    this.registerMCPTools();

    const runId = `agentic-${Date.now()}`;
    this.activeRunId = runId;
    this.autoApproveAll = false;

    const budget = this.loadBudget();
    this.costTracker.setBudgetLimit(budget);

    if (!this.costTracker.isWithinBudget(runId, 0.001)) {
      throw new Error(
        'Budget limit reached. Daily: $' + this.costTracker.getDailyCost().toFixed(2) +
        '/$' + budget.daily.toFixed(2) +
        ' | Monthly: $' + this.costTracker.getMonthlyCost().toFixed(2) +
        '/$' + budget.monthly.toFixed(2) +
        '. Adjust your limits in Settings.',
      );
    }

    const skillMatch = this.skillMatcher.match(userMessage, this.skillRegistry.getEnabled());
    const activeSkillContent = skillMatch ? skillMatch.skill.content : undefined;

    const systemPrompt = this.buildSystemPrompt('full', activeSkillContent);
    const model = this.modelSelector.getModelForTask('execution');

    const routerTools = this.orchestrator.getToolRouter().getAllTools();
    const connectedMCP = this.mcpManager.getConnectedServers();
    const mcpFlatTools = connectedMCP.flatMap((s) =>
      s.tools.map((t) => ({ name: t.name, description: t.description, inputSchema: (t as any).inputSchema, serverId: s.config.id }))
    );
    const toolSchemas = this.schemaGen.generateCombined(routerTools, mcpFlatTools);

    const securityTier = Number(getSetting('securityTier')) || 1;

    if (securityTier === 0) {
      const readOnlySchemas = toolSchemas.filter((s) => {
        const tool = routerTools.find((t) => t.name === s.function.name);
        return tool?.readOnly ?? false;
      });
      toolSchemas.length = 0;
      toolSchemas.push(...readOnlySchemas);
    }

    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory,
      { role: 'user', content: userMessage },
    ];

    const toolExecutor = async (name: string, args: Record<string, unknown>): Promise<{ result: string; success: boolean }> => {
      if (!this.costTracker.isWithinBudget(runId, 0.001)) {
        return { result: 'Budget limit exceeded — stopping execution. Adjust limits in Settings.', success: false };
      }

      const callId = `tc-${Date.now()}`;
      const event: AgentToolCallEvent = { runId, toolCallId: callId, name, arguments: args, status: 'running' };
      this.emitToolCall(event);
      onToolCall?.(event);

      const startMs = Date.now();

      const mcpParsed = this.schemaGen.parseMCPToolCallName(name);
      let operatorResult: OperatorResult;

      if (mcpParsed) {
        operatorResult = await this.routeOperatorCall('mcp', mcpParsed.toolName, { ...args, server: mcpParsed.serverId });
      } else {
        const tool = routerTools.find((t) => t.name === name);
        if (!tool) {
          operatorResult = { success: false, error: `Unknown tool: ${name}`, durationMs: 0 };
        } else {
          if (securityTier === 1 && !tool.readOnly) {
            const riskLevel = tool.riskLevel ?? 'medium';
            const approved = await this.requestApproval(runId, callId, name, args, riskLevel, tool.operator);
            if (!approved) {
              const doneMs = Date.now() - startMs;
              const rejectedEvent: AgentToolCallEvent = { ...event, status: 'error', durationMs: doneMs, result: 'Rejected by user' };
              this.emitToolCall(rejectedEvent);
              onToolCall?.(rejectedEvent);
              return { result: `Tool call "${name}" was rejected by the user.`, success: false };
            }
          }
          operatorResult = await this.routeOperatorCall(tool.operator, name, args);
        }
      }

      const durationMs = Date.now() - startMs;
      const resultStr = operatorResult.success
        ? (typeof operatorResult.data === 'string' ? operatorResult.data : JSON.stringify(operatorResult.data ?? 'OK'))
        : `Error: ${operatorResult.error ?? 'Unknown error'}`;

      insertAuditLog({
        id: callId,
        agentId: 'default',
        runId,
        stepId: name,
        operator: mcpParsed ? 'mcp' : (routerTools.find((t) => t.name === name)?.operator ?? 'unknown'),
        action: name,
        params: args,
        result: resultStr.slice(0, 2000),
        durationMs,
        costUsd: 0,
      });

      const doneEvent: AgentToolCallEvent = {
        runId, toolCallId: callId, name, arguments: args,
        result: resultStr.slice(0, 500), success: operatorResult.success,
        durationMs, status: operatorResult.success ? 'success' : 'error',
      };
      this.emitToolCall(doneEvent);
      onToolCall?.(doneEvent);

      return { result: resultStr, success: operatorResult.success };
    };

    const response: ChatWithToolsResponse = await this.client.chatWithTools({
      model,
      messages,
      tools: toolSchemas,
      toolExecutor,
      maxIterations: 15,
      onToolCall: (record) => {
        this.costTracker.recordUsage(`tool-${record.toolCallId}`, model, 0);
      },
    });

    this.costTracker.recordUsage(runId, model, response.usage.costUsd);
    recordUsage({
      model: response.model,
      taskId: runId,
      promptTokens: response.usage.promptTokens,
      completionTokens: response.usage.completionTokens,
      costUsd: response.usage.costUsd,
    });

    insertMessage({ role: 'user', content: userMessage });
    insertMessage({ role: 'assistant', content: response.reply, model: response.model, costUsd: response.usage.costUsd });

    this.activeRunId = null;

    return {
      reply: response.reply,
      model: response.model,
      toolCalls: response.toolCalls,
      costUsd: response.usage.costUsd,
      iterations: response.iterations,
    };
  }

  private buildSystemPrompt(mode: PromptMode, activeSkillContent?: string): string {
    const connectedMCP = this.mcpManager.getConnectedServers().map((s) => ({
      id: s.config.id,
      name: s.config.name,
      tools: s.tools.map((t) => ({ name: t.name, description: t.description })),
    }));

    const context: PromptAssemblyContext = {
      mode,
      agent: {
        id: 'default',
        name: 'Workly',
        description: 'Default HeyWorkly assistant',
        avatar: 'bot',
        operators: ['filesystem', 'shell', 'browser', 'mcp'],
        mcpServers: connectedMCP.map((s) => s.id),
        skills: [],
        securityTier: (Number(getSetting('securityTier')) || 1) as 0 | 1 | 2 | 3,
        budgetPerTask: Number(getSetting('perTaskBudget')) || 0.5,
        triggers: [],
      },
      runtime: {
        os: `${process.platform} ${process.arch}`,
        appVersion: '0.1.0',
        currentModel: this.modelSelector.getModelForTask('conversation'),
        currentTime: new Date().toLocaleString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        workspace: process.cwd(),
      },
      connectedMCPServers: connectedMCP,
      availableOperators: [
        {
          type: 'filesystem',
          name: 'Filesystem',
          available: true,
          actions: [
            { name: 'read', description: 'Read a file' },
            { name: 'write', description: 'Write a file' },
            { name: 'list', description: 'List directory contents' },
            { name: 'move', description: 'Move or rename a file' },
            { name: 'remove', description: 'Delete a file or directory' },
            { name: 'search', description: 'Search files by pattern' },
            { name: 'stat', description: 'Get file information' },
          ],
        },
        {
          type: 'shell',
          name: 'Shell',
          available: true,
          actions: [
            { name: 'execute', description: 'Run a shell command' },
          ],
        },
        {
          type: 'browser',
          name: 'Browser',
          available: true,
          actions: [
            { name: 'navigate', description: 'Navigate to a URL' },
            { name: 'click', description: 'Click an element' },
            { name: 'type', description: 'Type text into an element' },
            { name: 'screenshot', description: 'Take a screenshot' },
          ],
        },
      ],
      skills: activeSkillContent ? [{ name: 'active-skill', instructions: activeSkillContent }] : [],
      reflexionInsights: this.orchestrator.getReflexionMemory().getInsights('general'),
      userPreferences: {},
      securityPolicy: this.permissionManager.getPolicy(),
      budgetRemaining: {
        dailyRemaining: Math.max(0, DEFAULT_BUDGET.daily - this.costTracker.getDailyCost()),
        perTaskRemaining: DEFAULT_BUDGET.perTask,
        monthlyRemaining: Math.max(0, DEFAULT_BUDGET.monthly - this.costTracker.getMonthlyCost()),
      },
    };

    return this.promptAssembler.assembleText(context);
  }

  private loadBudget(): BudgetLimit {
    return {
      daily: Number(getSetting('dailyBudget')) || DEFAULT_BUDGET.daily,
      perTask: Number(getSetting('perTaskBudget')) || DEFAULT_BUDGET.perTask,
      monthly: Number(getSetting('monthlyBudget')) || DEFAULT_BUDGET.monthly,
    };
  }
}
