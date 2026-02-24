import type { PromptSection, MCPServerInfo, OperatorInfo } from '../types.js';

export function renderToolDefinitions(
  operators: OperatorInfo[],
  mcpServers: MCPServerInfo[],
): PromptSection {
  const parts: string[] = ['## Available Tools\n'];

  const availableOps = operators.filter((o) => o.available);
  const connectedServers = mcpServers.filter((s) => s.connected);

  if (availableOps.length === 0 && connectedServers.length === 0) {
    parts.push('No tools are currently available. You can only respond with text.');
    return buildSection(parts);
  }

  for (const op of availableOps) {
    parts.push(`### ${op.name} Operator`);
    parts.push(`Type: ${op.type} | Actions: ${op.actions.length}\n`);

    for (const action of op.actions) {
      parts.push(`**${op.type}.${action.name}**`);
      parts.push(`  ${action.description}`);
    }
    parts.push('');
  }

  if (connectedServers.length > 0) {
    parts.push('### Connected MCP Servers\n');
    for (const server of connectedServers) {
      parts.push(`**${server.name}** (${server.tools.length} tools)`);
      for (const tool of server.tools) {
        parts.push(`  - **${server.name}.${tool.name}**: ${tool.description}`);
        if (tool.parameters) {
          const params = Object.entries(tool.parameters);
          if (params.length > 0) {
            for (const [key, schema] of params) {
              const s = schema as Record<string, unknown>;
              const type = s.type ?? 'unknown';
              const required = s.required ? ' (required)' : '';
              parts.push(`    - ${key} (${type}${required}): ${s.description ?? ''}`);
            }
          }
        }
      }
      parts.push('');
    }
  }

  parts.push(`### Tool Usage Reminders`);
  parts.push(`- Always use the most specific tool available for the task.`);
  parts.push(`- Provide all required parameters. Check parameter types.`);
  parts.push(`- For file paths, use absolute paths unless the tool documentation says otherwise.`);
  parts.push(`- If a tool call fails, read the error message carefully before retrying.`);

  return buildSection(parts);
}

function buildSection(parts: string[]): PromptSection {
  return {
    id: 'tool-definitions',
    title: 'Tool Definitions',
    priority: 4,
    modes: ['full', 'minimal', 'planning'],
    content: parts.join('\n'),
  };
}
