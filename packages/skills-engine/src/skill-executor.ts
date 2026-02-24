import type { ParsedSkill, SkillParameter } from './types.js';

export interface SkillExecutionContext {
  skillName: string;
  instructions: string;
  parameters: Record<string, unknown>;
  operators: string[];
  mcpServers: string[];
  securityTier: 0 | 1 | 2 | 3;
}

export class SkillExecutor {
  prepareContext(skill: ParsedSkill, params: Record<string, unknown> = {}): SkillExecutionContext {
    const resolvedParams = this.resolveParameters(skill.parameters, params);
    const instructions = this.interpolateInstructions(skill.instructions, resolvedParams);

    return {
      skillName: skill.name,
      instructions,
      parameters: resolvedParams,
      operators: skill.operators,
      mcpServers: skill.mcpServers,
      securityTier: skill.securityTier,
    };
  }

  toPromptSection(context: SkillExecutionContext): string {
    const lines = [
      `## Active Skill: ${context.skillName}`,
      '',
      context.instructions,
      '',
    ];

    if (Object.keys(context.parameters).length > 0) {
      lines.push('### Parameters');
      for (const [key, value] of Object.entries(context.parameters)) {
        lines.push(`- **${key}**: ${JSON.stringify(value)}`);
      }
    }

    if (context.operators.length > 0) {
      lines.push('', `### Required Operators: ${context.operators.join(', ')}`);
    }

    if (context.mcpServers.length > 0) {
      lines.push(`### Required MCP Servers: ${context.mcpServers.join(', ')}`);
    }

    return lines.join('\n');
  }

  private resolveParameters(
    definitions: SkillParameter[],
    provided: Record<string, unknown>,
  ): Record<string, unknown> {
    const resolved: Record<string, unknown> = {};
    for (const param of definitions) {
      if (provided[param.name] !== undefined) {
        resolved[param.name] = provided[param.name];
      } else if (param.default !== undefined) {
        resolved[param.name] = param.default;
      } else if (param.required) {
        throw new Error(`Required parameter "${param.name}" not provided for skill`);
      }
    }
    return resolved;
  }

  private interpolateInstructions(template: string, params: Record<string, unknown>): string {
    let result = template;
    for (const [key, value] of Object.entries(params)) {
      result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), String(value));
    }
    return result;
  }
}
