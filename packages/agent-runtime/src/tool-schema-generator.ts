import type { ToolDefinition as CoreToolDef } from '@heyworkly/core';
import type { ToolDefinition } from './tool-router.js';

/**
 * Converts internal ToolDefinition[] from ToolRouter into OpenAI-compatible
 * function schemas that can be sent to the LLM for structured tool calling.
 */
export class ToolSchemaGenerator {
  private maxTools: number;

  constructor(maxTools = 30) {
    this.maxTools = maxTools;
  }

  generate(tools: ToolDefinition[]): CoreToolDef[] {
    const capped = tools.slice(0, this.maxTools);

    return capped.map((tool) => ({
      type: 'function' as const,
      function: {
        name: tool.name,
        description: this.buildDescription(tool),
        parameters: this.normalizeSchema(tool.inputSchema),
      },
    }));
  }

  generateFromMCPTools(
    mcpTools: Array<{ name: string; description: string; inputSchema?: Record<string, unknown>; serverId: string }>,
  ): CoreToolDef[] {
    return mcpTools.slice(0, this.maxTools).map((tool) => ({
      type: 'function' as const,
      function: {
        name: `mcp__${tool.serverId}__${tool.name}`,
        description: `[MCP: ${tool.serverId}] ${tool.description}`,
        parameters: this.normalizeSchema(tool.inputSchema ?? {}),
      },
    }));
  }

  generateCombined(
    routerTools: ToolDefinition[],
    mcpTools: Array<{ name: string; description: string; inputSchema?: Record<string, unknown>; serverId: string }>,
  ): CoreToolDef[] {
    const schemas: CoreToolDef[] = [];
    const budget = this.maxTools;

    const routerCount = Math.min(routerTools.length, Math.ceil(budget * 0.6));
    const mcpCount = Math.min(mcpTools.length, budget - routerCount);

    schemas.push(...this.generate(routerTools.slice(0, routerCount)));
    schemas.push(...this.generateFromMCPTools(mcpTools.slice(0, mcpCount)));

    return schemas;
  }

  parseMCPToolCallName(fnName: string): { serverId: string; toolName: string } | null {
    const match = fnName.match(/^mcp__([^_]+(?:__[^_]+)*)__(.+)$/);
    if (!match) return null;

    const parts = fnName.split('__');
    if (parts.length < 3 || parts[0] !== 'mcp') return null;
    return { serverId: parts[1], toolName: parts.slice(2).join('__') };
  }

  private buildDescription(tool: ToolDefinition): string {
    let desc = tool.description;
    if (tool.readOnly) desc += ' [read-only]';
    if (tool.riskLevel === 'high' || tool.riskLevel === 'critical') {
      desc += ` [risk: ${tool.riskLevel} — may need approval]`;
    }
    return desc;
  }

  private normalizeSchema(schema: Record<string, unknown>): Record<string, unknown> {
    if (schema.type === 'object' && schema.properties) return schema;

    const properties: Record<string, unknown> = {};
    const required: string[] = [];

    for (const [key, val] of Object.entries(schema)) {
      if (typeof val === 'string') {
        properties[key] = { type: val };
        required.push(key);
      } else if (typeof val === 'object' && val !== null) {
        properties[key] = val;
      }
    }

    return {
      type: 'object',
      properties,
      required,
    };
  }
}
