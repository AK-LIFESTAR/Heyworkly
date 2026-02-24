import type { SecurityPolicy, SkillMetadata, ReflexionInsight, AgentConfig } from '@heyworkly/core';

export type PromptMode = 'full' | 'minimal' | 'planning';

export interface RuntimeInfo {
  os: string;
  appVersion: string;
  currentModel: string;
  currentTime: string;
  timezone: string;
  workspace: string;
}

export interface MCPServerInfo {
  name: string;
  tools: Array<{ name: string; description: string; parameters?: Record<string, unknown> }>;
  connected: boolean;
}

export interface OperatorInfo {
  type: string;
  name: string;
  actions: Array<{ name: string; description: string }>;
  available: boolean;
}

export interface BudgetInfo {
  dailyRemaining: number;
  perTaskRemaining: number;
  monthlyRemaining: number;
}

export interface ActiveSkillContext {
  name: string;
  instructions: string;
  operators: string[];
  parameters: Record<string, unknown>;
}

export interface PromptAssemblyContext {
  mode: PromptMode;
  agent: AgentConfig;
  runtime: RuntimeInfo;
  connectedMCPServers: MCPServerInfo[];
  availableOperators: OperatorInfo[];
  skills: SkillMetadata[];
  activeSkill?: ActiveSkillContext;
  reflexionInsights: ReflexionInsight[];
  userPreferences: Record<string, string>;
  securityPolicy: SecurityPolicy;
  budgetRemaining: BudgetInfo;
}

export interface PromptSection {
  id: string;
  title: string;
  content: string;
  priority: number;
  modes: PromptMode[];
}
