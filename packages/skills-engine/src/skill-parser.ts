import type { ParsedSkill, SkillParameter } from './types.js';

const FRONTMATTER_REGEX = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;

export class SkillParser {
  parse(content: string, filePath: string, source: 'bundled' | 'user' | 'marketplace' = 'bundled'): ParsedSkill {
    const match = content.match(FRONTMATTER_REGEX);
    if (!match) {
      throw new Error(`Invalid SKILL.md format: missing YAML frontmatter in ${filePath}`);
    }

    const [, yamlStr, body] = match;
    const metadata = this.parseYaml(yamlStr);

    return {
      name: String(metadata.name ?? 'unnamed'),
      description: String(metadata.description ?? ''),
      version: String(metadata.version ?? '1.0.0'),
      author: String(metadata.author ?? 'unknown'),
      category: String(metadata.category ?? 'general'),
      tags: this.parseArray(metadata.tags),
      operators: this.parseArray(metadata.operators),
      mcpServers: this.parseArray(metadata.mcpServers),
      securityTier: (Number(metadata.securityTier) || 1) as 0 | 1 | 2 | 3,
      triggers: this.parseArray(metadata.triggers),
      parameters: this.parseParameters(metadata.parameters),
      successRate: metadata.successRate != null ? String(metadata.successRate) : undefined,
      instructions: body.trim(),
      filePath,
      source,
      enabled: true,
    };
  }

  private parseYaml(yaml: string): Record<string, unknown> {
    const result: Record<string, unknown> = {};
    const lines = yaml.split('\n');

    for (const line of lines) {
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;
      const key = line.slice(0, colonIdx).trim();
      let value: string | string[] = line.slice(colonIdx + 1).trim();

      if (value.startsWith('[') && value.endsWith(']')) {
        value = value.slice(1, -1).split(',').map((v) => v.trim());
      }

      result[key] = value;
    }

    return result;
  }

  private parseArray(value: unknown): string[] {
    if (Array.isArray(value)) return value.map(String);
    if (typeof value === 'string' && value) return [value];
    return [];
  }

  private parseParameters(value: unknown): SkillParameter[] {
    if (!Array.isArray(value)) return [];
    return value.map((p: Record<string, unknown>) => ({
      name: String(p.name ?? ''),
      type: (p.type as SkillParameter['type']) ?? 'string',
      description: p.description ? String(p.description) : undefined,
      default: p.default,
      required: Boolean(p.required),
    }));
  }
}
