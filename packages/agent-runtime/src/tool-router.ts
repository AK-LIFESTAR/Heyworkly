import type { OperatorType } from '@heyworkly/core';

export interface ToolDefinition {
  name: string;
  description: string;
  operator: OperatorType | 'mcp';
  server?: string;
  inputSchema: Record<string, unknown>;
  readOnly: boolean;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  cacheable: boolean;
  cacheTTL?: number;
}

export interface RoutedToolSet {
  tools: ToolDefinition[];
  totalAvailable: number;
  filterReason: string;
}

export class ToolRouter {
  private allTools: ToolDefinition[] = [];

  registerTools(tools: ToolDefinition[]): void {
    for (const tool of tools) {
      const existing = this.allTools.findIndex(
        (t) => t.name === tool.name && t.operator === tool.operator && t.server === tool.server,
      );
      if (existing >= 0) {
        this.allTools[existing] = tool;
      } else {
        this.allTools.push(tool);
      }
    }
  }

  route(intent: string, operators: OperatorType[], maxTools = 30): RoutedToolSet {
    const intentLower = intent.toLowerCase();
    const keywords = this.extractKeywords(intentLower);

    let filtered = this.allTools.filter((tool) => {
      if (tool.operator !== 'mcp' && !operators.includes(tool.operator)) return false;
      return true;
    });

    const scored = filtered.map((tool) => ({
      tool,
      score: this.scoreTool(tool, keywords, intentLower),
    }));

    scored.sort((a, b) => b.score - a.score);
    const selected = scored.slice(0, maxTools).map((s) => s.tool);

    return {
      tools: selected,
      totalAvailable: this.allTools.length,
      filterReason: `Selected ${selected.length}/${this.allTools.length} tools for: ${intent.slice(0, 50)}`,
    };
  }

  getAllTools(): ToolDefinition[] {
    return [...this.allTools];
  }

  getToolsByOperator(operator: OperatorType | 'mcp'): ToolDefinition[] {
    return this.allTools.filter((t) => t.operator === operator);
  }

  removeTool(name: string, operator?: OperatorType | 'mcp', server?: string): void {
    this.allTools = this.allTools.filter((t) => {
      if (t.name !== name) return true;
      if (operator && t.operator !== operator) return true;
      if (server && t.server !== server) return true;
      return false;
    });
  }

  removeToolsByServer(server: string): void {
    this.allTools = this.allTools.filter((t) => t.server !== server);
  }

  clear(): void {
    this.allTools = [];
  }

  private scoreTool(tool: ToolDefinition, keywords: string[], intent: string): number {
    let score = 0;
    const toolText = `${tool.name} ${tool.description}`.toLowerCase();

    for (const keyword of keywords) {
      if (toolText.includes(keyword)) score += 10;
    }

    if (intent.includes('read') && tool.readOnly) score += 5;
    if (intent.includes('write') && !tool.readOnly) score += 5;
    if (intent.includes('file') && tool.operator === 'filesystem') score += 8;
    if (intent.includes('browse') && tool.operator === 'browser') score += 8;
    if (intent.includes('web') && tool.operator === 'browser') score += 8;
    if (intent.includes('command') && tool.operator === 'shell') score += 8;
    if (intent.includes('run') && tool.operator === 'shell') score += 5;

    return score;
  }

  private extractKeywords(text: string): string[] {
    const stopWords = new Set(['the', 'a', 'an', 'to', 'for', 'and', 'or', 'but', 'in', 'on', 'at', 'my', 'is', 'it', 'of', 'that', 'this', 'with']);
    return text
      .split(/\s+/)
      .filter((w) => w.length > 2 && !stopWords.has(w))
      .slice(0, 15);
  }
}
